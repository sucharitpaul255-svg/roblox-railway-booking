
import crypto from 'node:crypto';
import { validateBooking, validateCatalog } from './domain.mjs';

const DISCORD_API = 'https://discord.com/api/v10';
const PNR = /^SR[A-F0-9]{8}$/;

const text = x =>
  String(x ?? '—').replace(/[@`]/g, '').slice(0, 180);

const validNumber = (x, min, max) =>
  Number.isInteger(Number(x)) &&
  Number(x) >= min &&
  Number(x) <= max;

export function createSwiftUpgrade({
  db, env, auth, csrf, body, json, fail, getCatalog, audit
}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS swift_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    INSERT OR IGNORE INTO swift_settings(key,value)
    VALUES('booking_open','1');

    CREATE TABLE IF NOT EXISTS swift_coaches (
      train_id TEXT NOT NULL,
      class_name TEXT NOT NULL,
      seats INTEGER NOT NULL,
      coaches INTEGER NOT NULL,
      PRIMARY KEY(train_id,class_name)
    );

    CREATE TABLE IF NOT EXISTS swift_train_limits (
      train_id TEXT PRIMARY KEY,
      max_bookings INTEGER NOT NULL
        CHECK(max_bookings BETWEEN 1 AND 10000)
    );
  `);

  const send = (res, status, data) => {
    json(res, status, data);
    return true;
  };

  const isOpen = () =>
    db.prepare(
      "SELECT value FROM swift_settings WHERE key='booking_open'"
    ).get()?.value === '1';

  const train = id =>
    getCatalog().trains.find(t => t.id === id);

  // One limit per train, shared by all classes.
  const limit = id =>
    db.prepare(
      'SELECT max_bookings FROM swift_train_limits WHERE train_id=?'
    ).get(id)?.max_bookings ?? 10;

  function ticket(id) {
    const row = db.prepare(
      'SELECT body FROM bookings WHERE pnr=?'
    ).get(id);

    return row ? JSON.parse(row.body) : null;
  }

  // Pending and Confirmed both count towards the train limit.
  function occupiedCount(id, date) {
    return Number(
      db.prepare(`
        SELECT COUNT(*) AS n FROM bookings
        WHERE train_id=? AND date=?
          AND status IN ('Pending','Confirmed')
      `).get(id, date)?.n || 0
    );
  }

  function confirmedCount(id, date) {
    return Number(
      db.prepare(`
        SELECT COUNT(*) AS n FROM bookings
        WHERE train_id=? AND date=? AND status='Confirmed'
      `).get(id, date)?.n || 0
    );
  }

  // Physical seats are retained internally for staff allocation.
  function config(t, klass) {
    const row = db.prepare(`
      SELECT seats,coaches FROM swift_coaches
      WHERE train_id=? AND class_name=?
    `).get(t.id, klass);

    return {
      seats: row?.seats ?? Number(t.capacity || 72),
      coaches: row?.coaches ?? 1
    };
  }

  function reserved(id, date, klass) {
    const rows = db.prepare(`
      SELECT body FROM bookings
      WHERE train_id=? AND date=? AND coach=?
        AND status='Confirmed'
    `).all(id, date, klass);

    const used = new Map();

    for (const row of rows) {
      const b = JSON.parse(row.body);
      const coach = Number(b.coachNumber || 1);

      if (!used.has(coach)) {
        used.set(coach, new Set());
      }

      used.get(coach).add(Number(b.seat));
    }

    return used;
  }

  function physicalFree(t, date, klass) {
    const c = config(t, klass);
    const used = reserved(t.id, date, klass);

    let total = 0;

    for (let coach = 1; coach <= c.coaches; coach++) {
      for (let seat = 1; seat <= c.seats; seat++) {
        if (!used.get(coach)?.has(seat)) {
          total++;
        }
      }
    }

    return total;
  }

  function remaining(t, date, klass) {
    return Math.max(
      0,
      Math.min(
        physicalFree(t, date, klass),
        limit(t.id) - occupiedCount(t.id, date)
      )
    );
  }

  function update(b) {
    db.prepare(`
      UPDATE bookings
      SET coach=?, seat=?, status=?, body=?
      WHERE pnr=?
    `).run(
      b.coach,
      Number(b.seat || 0),
      b.status,
      JSON.stringify(b),
      b.pnr
    );
  }

  function seatAvailable(b, coach, seat) {
    const t = train(b.trainId);

    if (!t) {
      fail(409, 'This service has been removed.');
    }

    const c = config(t, b.coach);

    if (
      !validNumber(coach, 1, c.coaches) ||
      !validNumber(seat, 1, c.seats)
    ) {
      fail(400, 'Invalid coach or seat.');
    }

    return !reserved(
      b.trainId,
      b.date,
      b.coach
    ).get(Number(coach))?.has(Number(seat));
  }

  function firstSeat(b) {
    const t = train(b.trainId);
    if (!t) return null;

    const c = config(t, b.coach);
    const used = reserved(t.id, b.date, b.coach);

    for (let coach = 1; coach <= c.coaches; coach++) {
      for (let seat = 1; seat <= c.seats; seat++) {
        if (!used.get(coach)?.has(seat)) {
          return { coach, seat };
        }
      }
    }

    return null;
  }

  function confirmTicket(b, coach, seat) {
    if (!seatAvailable(b, coach, seat)) {
      fail(409, 'Seat already occupied. Refresh the seat map.');
    }

    if (
      confirmedCount(b.trainId, b.date) >= limit(b.trainId)
    ) {
      fail(409, 'Train booking limit has been reached.');
    }

    Object.assign(b, {
      coachNumber: Number(coach),
      seat: Number(seat),
      status: 'Confirmed',
      confirmedAt: new Date().toISOString()
    });

    delete b.reason;
    update(b);
  }

  function embed(b, kind = 'UPDATED') {
    const titles = {
      REQUESTED: '⏳ Booking Request Received',
      CONFIRMED: '✅ Ticket Confirmed',
      REJECTED: '❌ Booking Rejected',
      CANCELLED: '🚫 Ticket Cancelled',
      UPDATED: '🎫 Live Ticket Status'
    };

    const description =
      b.status === 'Pending'
        ? 'Your request is awaiting administrator approval and seat allocation.'
        : b.status === 'Confirmed'
          ? 'Your seat is confirmed. Enjoy your virtual journey!'
          : b.status === 'Rejected'
            ? `The administrator rejected your request. ${text(b.reason || '')}`
            : 'This is a virtual railway ticket.';

    return {
      title: `Swift Rail • ${titles[kind] || '🎫 Ticket Update'}`,
      color: {
        Pending: 0xf5a623,
        Confirmed: 0x22a06b,
        Rejected: 0xd83c3c,
        Cancelled: 0x69798d
      }[b.status] || 0x184473,
      description,
      fields: [
        {
          name: '🔖 PNR',
          value: `\`${text(b.pnr)}\``,
          inline: true
        },
        {
          name: '📌 Status',
          value: text(b.status),
          inline: true
        },
        {
          name: '🚆 Service',
          value: `${text(b.trainId)} · ${text(b.trainName)}`
        },
        {
          name: '🗺️ Route',
          value: `${text(b.from)} → ${text(b.to)}`
        },
        {
          name: '📅 Date',
          value: text(b.date),
          inline: true
        },
        {
          name: '💺 Seat',
          value: b.status === 'Confirmed'
            ? `${text(b.coach)} • Coach ${b.coachNumber || 1} • Seat ${b.seat}`
            : 'Awaiting allocation',
          inline: true
        }
      ],
      footer: {
        text: 'Swift Rail Roblox Roleplay · No real payments'
      },
      timestamp: new Date().toISOString()
    };
  }

  async function discordPost(route, data) {
    const response = await fetch(DISCORD_API + route, {
      method: 'POST',
      headers: {
        Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      throw Error(`Discord API HTTP ${response.status}`);
    }

    return response.json();
  }

  async function notify(b, kind) {
    if (!env.DISCORD_BOT_TOKEN || !b?.userId) {
      return false;
    }

    try {
      const dm = await discordPost('/users/@me/channels', {
        recipient_id: b.userId
      });

      await discordPost(`/channels/${dm.id}/messages`, {
        embeds: [embed(b, kind)],
        allowed_mentions: { parse: [] }
      });

      return true;
    } catch (e) {
      console.warn(
        'Swift Rail DM could not be delivered:',
        e.message
      );

      return false;
    }
  }

  const response = (data, privateReply = false) => ({
    type: 4,
    data: {
      embeds: [data],
      flags: privateReply ? 64 : 0,
      allowed_mentions: { parse: [] }
    }
  });

  function interaction(i) {
    if (i.type !== 2) return null;

    const sub = i.data?.options?.find(x => x.type === 1);
    const name = i.data?.name;

    if (
      (name === 'swift' && sub?.name === 'status') ||
      name === 'ticket-status'
    ) {
      const open = isOpen();

      return response({
        title: open
          ? '🟢 Swift Rail Booking OPEN'
          : '🔴 Swift Rail Booking CLOSED',
        description: open
          ? 'Virtual booking requests are open. Seats require administrator approval.'
          : 'Bookings are closed. Please wait for the next official announcement.',
        color: open ? 0x199b62 : 0xce3737
      });
    }

    if (
      (name === 'swift' && sub?.name === 'pnr') ||
      name === 'pnr'
    ) {
      const opt = name === 'swift'
        ? sub?.options
        : i.data?.options;

      const pnr = String(
        opt?.find(x => x.name === 'number')?.value || ''
      ).toUpperCase().trim();

      const uid =
        i.member?.user?.id ||
        i.user?.id;

      const b = PNR.test(pnr) ? ticket(pnr) : null;

      if (b && b.userId === uid) {
        return response(embed(b), true);
      }

      return response({
        title: '🔎 PNR Not Found',
        description: 'No matching ticket belongs to your Discord account.',
        color: 0xca3838
      }, true);
    }

    return null;
  }

  async function makePDF(res, b) {
    const { default: PDFDocument } = await import('pdfkit');

    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `Swift Rail ${b.pnr}`,
        Author: 'Swift Rail'
      }
    });

    doc.on('error', e => {
      console.error('Ticket PDF error:', e.message);

      if (!res.destroyed) {
        res.destroy(e);
      }
    });

    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition':
        `attachment; filename="SwiftRail-${b.pnr}.pdf"`,
      'Cache-Control': 'no-store'
    });

    doc.pipe(res);

    const navy = '#16335F';
    const orange = '#FF792C';
    const ink = '#162F51';

    doc.rect(0, 0, 595, 223).fill(navy);
    doc.rect(0, 0, 595, 10).fill(orange);

    doc
      .fillColor('white')
      .font('Helvetica-Bold')
      .fontSize(35)
      .text('SWIFT RAIL', 40, 40);

    doc
      .font('Helvetica')
      .fontSize(12)
      .fillColor('#B8D5FF')
      .text('VIRTUAL RAILWAY RESERVATION', 43, 96);

    doc.roundedRect(37, 130, 521, 61, 12)
      .fill('#214D84');

    doc
      .font('Helvetica-Bold')
      .fillColor('#FFFFFF')
      .fontSize(19)
      .text(b.pnr, 55, 147);

    doc
      .fontSize(12)
      .fillColor(
        b.status === 'Confirmed'
          ? '#92FFC3'
          : '#FFD38C'
      )
      .text(b.status.toUpperCase(), 380, 151, {
        width: 155,
        align: 'right'
      });

    doc.roundedRect(35, 245, 525, 414, 14)
      .fill('#F4F8FE');

    doc
      .fillColor(ink)
      .font('Helvetica-Bold')
      .fontSize(19)
      .text('JOURNEY DETAILS', 56, 266);

    doc.moveTo(56, 298)
      .lineTo(537, 298)
      .strokeColor('#B4C9DF')
      .stroke();

    doc.fontSize(20)
      .text(text(b.from), 57, 315, { width: 210 });

    doc
      .fillColor(orange)
      .fontSize(19)
      .text('>', 273, 318, {
        width: 45,
        align: 'center'
      });

    doc
      .fillColor(ink)
      .text(text(b.to), 331, 315, {
        width: 205,
        align: 'right'
      });

    const rows = [
      ['Passenger', b.passenger],
      ['Train', `${b.trainId} • ${b.trainName}`],
      ['Journey Date', b.date],
      ['Departure', b.departure],
      ['Class', b.coach],
      [
        'Coach / Seat',
        b.status === 'Confirmed'
          ? `Coach ${b.coachNumber || 1} / Seat ${b.seat}`
          : 'Not yet allocated'
      ]
    ];

    let y = 390;

    for (const [label, value] of rows) {
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#69809D')
        .text(label.toUpperCase(), 58, y, {
          width: 145
        });

      doc
        .font('Helvetica')
        .fontSize(12)
        .fillColor(ink)
        .text(text(value), 220, y - 2, {
          width: 315,
          ellipsis: true,
          height: 28
        });

      y += 39;
    }

    doc.roundedRect(42, 695, 511, 55, 11)
      .fill('#FFEDDD');

    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor(ink)
      .text(
        b.status === 'Confirmed'
          ? 'CONFIRMED VIRTUAL TICKET'
          : 'STAFF APPROVAL REQUIRED',
        58,
        714
      );

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#667C96')
      .text(
        'Roleplay ticket for Roblox only. Not valid on real trains. No payment.',
        42,
        785,
        {
          width: 511,
          align: 'center'
        }
      );

    doc.end();
  }

  const validTime = s =>
    /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s));

  function minutesFromTimes(dep, arr) {
    if (!validTime(dep) || !validTime(arr)) {
      fail(
        400,
        'Departure and arrival must use HH:MM (24-hour clock).'
      );
    }

    const [dh, dm] = dep.split(':').map(Number);
    const [ah, am] = arr.split(':').map(Number);

    const raw = ah * 60 + am - dh * 60 - dm;

    // An earlier arrival time means arrival on the following day.
    return raw > 0 ? raw : raw + 1440;
  }

  async function handle(req, res, p, url) {
    // Public booking status
    if (
      p === '/api/booking-status' &&
      req.method === 'GET'
    ) {
      return send(res, 200, {
        open: isOpen(),
        message: isOpen()
          ? 'Booking requests are open; staff approval required.'
          : 'Bookings closed; wait for an announcement.'
      });
    }

    // Administrator booking toggle
    if (
      p === '/api/admin/booking-status' &&
      req.method === 'PUT'
    ) {
      const s = await auth(req, true);
      csrf(req, s);

      const data = await body(req);

      if (typeof data.open !== 'boolean') {
        fail(400, 'open must be boolean.');
      }

      db.prepare(`
        UPDATE swift_settings SET value=?
        WHERE key='booking_open'
      `).run(data.open ? '1' : '0');

      audit(
        s,
        data.open ? 'Bookings opened' : 'Bookings closed'
      );

      return send(res, 200, { open: isOpen() });
    }

    // Availability enforces the TOTAL train limit.
    if (
      p === '/api/availability' &&
      req.method === 'GET'
    ) {
      const date = url.searchParams.get('date');

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
        fail(400, 'Invalid date.');
      }

      const trains = getCatalog().trains
        .filter(t => t.active)
        .map(t => ({
          trainId: t.id,
          coaches: Object.fromEntries(
            t.classes.map(klass => [
              klass,
              remaining(t, date, klass)
            ])
          ),
          remainingTrainBookings: Math.max(
            0,
            limit(t.id) - occupiedCount(t.id, date)
          )
        }));

      return send(res, 200, { date, trains });
    }

    // Every new booking starts as Pending.
    if (
      p === '/api/bookings' &&
      req.method === 'POST'
    ) {
      const s = await auth(req);
      csrf(req, s);

      if (!isOpen()) {
        fail(423, 'Booking requests are currently closed.');
      }

      const data = await body(req);
      const t = validateBooking(data, getCatalog());

      if (data.discordUsername !== s.user.username) {
        fail(400, 'Use your signed-in Discord username.');
      }

      if (data.quota === 'DP') {
        let allowed = false;

        try {
          const resp = await fetch(
            `${DISCORD_API}/guilds/${env.DISCORD_GUILD_ID}/members/${encodeURIComponent(s.user.id)}`,
            {
              headers: {
                Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`
              },
              signal: AbortSignal.timeout(10000)
            }
          );

          if (resp.ok) {
            const member = await resp.json();
            allowed = member.roles?.includes(
              env.DISCORD_STAFF_ROLE_ID
            ) === true;
          }
        } catch (e) {
          console.warn(
            'Duty Pass staff lookup failed:',
            e.message
          );
        }

        if (!allowed) {
          try {
            await auth(req, true);
            allowed = true;
          } catch {}
        }

        if (!allowed) {
          fail(
            403,
            'Duty Pass requires a staff role or Administrator permission.'
          );
        }
      }

      let b;

      db.exec('BEGIN IMMEDIATE');

      try {
        if (
          occupiedCount(t.id, data.date) >= limit(t.id)
        ) {
          fail(
            409,
            `This train has reached its maximum ${limit(t.id)} bookings for this date.`
          );
        }

        if (
          physicalFree(t, data.date, data.coach) < 1
        ) {
          fail(
            409,
            'No free seats remain in the selected class.'
          );
        }

        b = {
          pnr: 'SR' + crypto.randomBytes(4)
            .toString('hex').toUpperCase(),
          userId: s.user.id,
          trainId: t.id,
          trainName: t.name,
          from: t.from,
          to: t.to,
          departure: t.departure,
          minutes: t.minutes,
          date: data.date,
          coach: data.coach,
          quota: data.quota,
          passenger: String(data.passenger).trim(),
          discordUsername: s.user.username,
          robloxUsername: data.robloxUsername,
          preference: data.preference,
          coachNumber: null,
          seat: 0,
          status: 'Pending',
          createdAt: new Date().toISOString()
        };

        db.prepare(`
          INSERT INTO bookings
          VALUES(?,?,?,?,?,?,?,?)
        `).run(
          b.pnr,
          s.user.id,
          t.id,
          b.date,
          b.coach,
          0,
          'Pending',
          JSON.stringify(b)
        );

        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }

      void notify(b, 'REQUESTED');

      return send(res, 201, b);
    }

    // Get train-wide booking limits.
    if (
      p === '/api/admin/train-limits' &&
      req.method === 'GET'
    ) {
      await auth(req, true);

      const limits = Object.fromEntries(
        getCatalog().trains.map(t => [
          t.id,
          limit(t.id)
        ])
      );

      return send(res, 200, { limits });
    }

    // Add/Edit train and its limit as one transaction.
    if (
      p === '/api/admin/train-with-limit' &&
      req.method === 'PUT'
    ) {
      const s = await auth(req, true);
      csrf(req, s);

      const data = await body(req);
      const cap = Number(data.maxBookings);

      if (!validNumber(cap, 1, 10000)) {
        fail(
          400,
          'Total bookings per train must be 1–10,000.'
        );
      }

      const orig = String(data.originalId || '');
      const current = getCatalog();

      if (Number(data.revision) !== current.revision) {
        fail(
          409,
          'Catalog changed. Reload the Admin Portal.'
        );
      }

      const newTrain = data.train;

      if (!newTrain || typeof newTrain !== 'object') {
        fail(400, 'Train details required.');
      }

      if (orig && orig !== newTrain.id) {
        fail(
          400,
          'Train ID cannot be changed after creation.'
        );
      }

      const duration = minutesFromTimes(
        newTrain.departure,
        data.arrival
      );

      const old = orig
        ? current.trains.find(t => t.id === orig)
        : null;

      if (orig && !old) {
        fail(404, 'Train not found.');
      }

      if (
        !orig &&
        current.trains.some(t => t.id === newTrain.id)
      ) {
        fail(409, 'Train ID already exists.');
      }

      // Keep legacy technical fields internally.
      const merged = {
        ...old,
        ...newTrain,
        minutes: duration,
        capacity: old?.capacity || 72
      };

      const next = {
        ...current,
        trains: orig
          ? current.trains.map(t =>
              t.id === orig ? merged : t
            )
          : [...current.trains, merged]
      };

      const validCatalog = validateCatalog(next);

      const previousUsed = Number(
        db.prepare(`
          SELECT MAX(n) AS max_used
          FROM (
            SELECT COUNT(*) AS n FROM bookings
            WHERE train_id=?
              AND status IN ('Pending','Confirmed')
            GROUP BY date
          )
        `).get(merged.id)?.max_used || 0
      );

      if (previousUsed > cap) {
        fail(
          409,
          `Existing active requests already total ${previousUsed} on at least one date. Raise the limit first.`
        );
      }

      db.exec('BEGIN IMMEDIATE');

      try {
        db.prepare(`
          UPDATE catalog
          SET body=?, revision=revision+1
          WHERE id=1
        `).run(JSON.stringify(validCatalog));

        db.prepare(`
          INSERT INTO swift_train_limits
            (train_id,max_bookings)
          VALUES(?,?)
          ON CONFLICT(train_id)
          DO UPDATE SET
            max_bookings=excluded.max_bookings
        `).run(merged.id, cap);

        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }

      audit(
        s,
        `Train saved: ${merged.id}, maximum bookings ${cap}`
      );

      return send(res, 200, {
        ok: true,
        train: merged,
        maxBookings: cap,
        catalog: getCatalog()
      });
    }

    // Pending requests
    if (
      p === '/api/admin/pending' &&
      req.method === 'GET'
    ) {
      await auth(req, true);

      return send(
        res,
        200,
        db.prepare(`
          SELECT body FROM bookings
          WHERE status='Pending'
          ORDER BY rowid ASC
        `).all().map(r => JSON.parse(r.body))
      );
    }

    // Physical seat map
    if (
      p === '/api/admin/seat-map' &&
      req.method === 'GET'
    ) {
      await auth(req, true);

      const pnr = url.searchParams.get('pnr');

      if (!PNR.test(pnr || '')) {
        fail(400, 'Invalid PNR.');
      }

      const b = ticket(pnr);

      if (!b) {
        fail(404, 'Ticket not found.');
      }

      const t = train(b.trainId);

      if (!t) {
        fail(409, 'Train not found.');
      }

      const c = config(t, b.coach);
      const used = reserved(t.id, b.date, b.coach);

      return send(res, 200, {
        pnr,
        className: b.coach,
        config: c,
        remainingTrainBookings: Math.max(
          0,
          limit(t.id) - confirmedCount(t.id, b.date)
        ),
        coaches: Array.from(
          { length: c.coaches },
          (_, i) => ({
            number: i + 1,
            seats: Array.from(
              { length: c.seats },
              (_, j) => ({
                number: j + 1,
                taken: !!used.get(i + 1)?.has(j + 1)
              })
            )
          })
        )
      });
    }

    // Existing coach configuration API remains supported.
    if (
      p === '/api/admin/seat-config' &&
      req.method === 'GET'
    ) {
      await auth(req, true);

      const t = train(
        url.searchParams.get('trainId')
      );

      if (!t) {
        fail(404, 'Train not found.');
      }

      return send(res, 200, {
        trainId: t.id,
        classes: t.classes.map(klass => ({
          name: klass,
          ...config(t, klass)
        }))
      });
    }

    if (
      p === '/api/admin/seat-config' &&
      req.method === 'PUT'
    ) {
      const s = await auth(req, true);
      csrf(req, s);

      const data = await body(req);
      const t = train(data.trainId);

      if (
        !t ||
        !t.classes.includes(data.className)
      ) {
        fail(404, 'Train or class not found.');
      }

      if (
        !validNumber(data.seats, 1, 150) ||
        !validNumber(data.coaches, 1, 30)
      ) {
        fail(
          400,
          'Seats must be 1–150, coaches 1–30.'
        );
      }

      const rows = db.prepare(`
        SELECT body FROM bookings
        WHERE train_id=? AND coach=?
          AND status='Confirmed'
      `).all(t.id, data.className);

      for (const row of rows) {
        const b = JSON.parse(row.body);

        if (
          b.seat > data.seats ||
          (b.coachNumber || 1) > data.coaches
        ) {
          fail(
            409,
            'Capacity conflicts with existing seat assignments.'
          );
        }
      }

      db.prepare(`
        INSERT INTO swift_coaches
          (train_id,class_name,seats,coaches)
        VALUES(?,?,?,?)
        ON CONFLICT(train_id,class_name)
        DO UPDATE SET
          seats=excluded.seats,
          coaches=excluded.coaches
      `).run(
        t.id,
        data.className,
        Number(data.seats),
        Number(data.coaches)
      );

      audit(
        s,
        `Coach configuration updated: ${t.id}`
      );

      return send(res, 200, { ok: true });
    }

    // Admin approval / rejection
    const action = p.match(
      /^\/api\/admin\/tickets\/(SR[A-F0-9]{8})\/(confirm|reject)$/
    );

    if (action && req.method === 'POST') {
      const s = await auth(req, true);
      csrf(req, s);

      const data = await body(req);
      const b = ticket(action[1]);

      if (!b) {
        fail(404, 'Ticket not found.');
      }

      if (b.status !== 'Pending') {
        fail(
          409,
          'Only Pending requests may be reviewed.'
        );
      }

      db.exec('BEGIN IMMEDIATE');

      try {
        if (action[2] === 'confirm') {
          confirmTicket(
            b,
            data.coachNumber,
            data.seat
          );
        } else {
          b.status = 'Rejected';
          b.seat = 0;
          b.reason = String(
            data.reason || 'Rejected by staff'
          ).slice(0, 180);

          update(b);
        }

        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }

      audit(s, `${b.status}: ${b.pnr}`);

      void notify(
        b,
        b.status === 'Confirmed'
          ? 'CONFIRMED'
          : 'REJECTED'
      );

      return send(res, 200, b);
    }

    // Emergency auto-confirm, respecting train limits
    if (
      p === '/api/admin/auto-confirm' &&
      req.method === 'POST'
    ) {
      const s = await auth(req, true);
      csrf(req, s);

      const data = await body(req);

      if (
        data.confirm !== 'AUTO CONFIRM PENDING'
      ) {
        fail(400, 'Type AUTO CONFIRM PENDING.');
      }

      const list = db.prepare(`
        SELECT body FROM bookings
        WHERE status='Pending'
        ORDER BY rowid ASC
      `).all().map(r => JSON.parse(r.body));

      const done = [];
      const skipped = [];

      db.exec('BEGIN IMMEDIATE');

      try {
        for (const b of list) {
          if (
            confirmedCount(b.trainId, b.date) >=
            limit(b.trainId)
          ) {
            skipped.push(b.pnr);
            continue;
          }

          const place = firstSeat(b);

          if (!place) {
            skipped.push(b.pnr);
            continue;
          }

          confirmTicket(b, place.coach, place.seat);
          done.push(b);
        }

        db.exec('COMMIT');
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }

      audit(
        s,
        `Auto confirmed ${done.length} tickets`
      );

      for (const b of done) {
        void notify(b, 'CONFIRMED');
      }

      return send(res, 200, {
        confirmed: done.length,
        skipped: skipped.length,
        skippedPnrs: skipped
      });
    }

    // Remove All
    const remove = p.match(
      /^\/api\/admin\/remove-all-(trains|stations|destinations|faqs)$/
    );

    if (remove && req.method === 'POST') {
      const s = await auth(req, true);
      csrf(req, s);

      const data = await body(req);
      const kind = remove[1];
      const phrase = `REMOVE ALL ${kind.toUpperCase()}`;

      if (data.confirm !== phrase) {
        fail(
          400,
          `Type ${phrase} to proceed.`
        );
      }

      const current = getCatalog();

      if (
        kind === 'trains' &&
        db.prepare(`
          SELECT 1 FROM bookings
          WHERE status IN ('Pending','Confirmed')
          LIMIT 1
        `).get()
      ) {
        fail(
          409,
          'Active bookings exist. Reject/cancel them before removing all trains.'
        );
      }

      if (
        kind === 'stations' &&
        (
          current.trains.length ||
          current.destinations.length
        )
      ) {
        fail(
          409,
          'Remove trains and destinations before stations.'
        );
      }

      const next = {
        ...current,
        [kind]: []
      };

      db.prepare(`
        UPDATE catalog
        SET body=?, revision=revision+1
        WHERE id=1
      `).run(JSON.stringify(next));

      if (kind === 'trains') {
        db.prepare(
          'DELETE FROM swift_train_limits'
        ).run();
      }

      audit(s, `Removed all ${kind}`);

      return send(res, 200, {
        ok: true,
        kind
      });
    }

    // Actual PDF download
    const pdf = p.match(
      /^\/api\/bookings\/(SR[A-F0-9]{8})\/pdf$/
    );

    if (pdf && req.method === 'GET') {
      const s = await auth(req);
      const b = ticket(pdf[1]);

      if (
        !b ||
        b.userId !== s.user.id
      ) {
        fail(404, 'Ticket not found.');
      }

      await makePDF(res, b);
      return true;
    }

    // Additional admin ticket updates
    const edit = p.match(
      /^\/api\/admin\/ticket-update\/(SR[A-F0-9]{8})$/
    );

    if (edit && req.method === 'PATCH') {
      const s = await auth(req, true);
      csrf(req, s);

      const data = await body(req);
      const b = ticket(edit[1]);

      if (!b) {
        fail(404, 'Ticket not found.');
      }

      if (
        !['Rejected', 'Cancelled'].includes(data.status)
      ) {
        fail(
          400,
          'Use manual seat assignment to confirm tickets.'
        );
      }

      b.status = data.status;
      b.seat = 0;
      b.reason = String(
        data.reason || 'Updated by staff'
      ).slice(0, 180);

      update(b);

      audit(s, `Ticket updated: ${b.pnr}`);

      void notify(
        b,
        b.status === 'Rejected'
          ? 'REJECTED'
          : 'CANCELLED'
      );

      return send(res, 200, b);
    }

    return false;
  }

  return {
    isOpen,
    handle,
    interaction,
    notify
  };
}
