
import crypto from 'node:crypto';
import { validateBooking } from './domain.mjs';

const API = 'https://discord.com/api/v10';
const PNR_RE = /^SR[A-F0-9]{8}$/;

const clean = value =>
  String(value ?? 'N/A').replace(/[@`]/g, '').slice(0, 180);

const COLORS = {
  Pending: 0xf59e0b,
  Confirmed: 0x16a34a,
  Rejected: 0xdc2626,
  Cancelled: 0x64748b
};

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
  `);

  const isOpen = () =>
    db.prepare(
      "SELECT value FROM swift_settings WHERE key='booking_open'"
    ).get()?.value === '1';

  const reply = (res, status, data) => {
    json(res, status, data);
    return true;
  };

  function getTicket(pnr) {
    const row = db.prepare(
      'SELECT body FROM bookings WHERE pnr=?'
    ).get(pnr);

    return row ? JSON.parse(row.body) : null;
  }

  function trainBy(id) {
    return getCatalog().trains.find(t => t.id === id);
  }

  function configuration(train, className) {
    const row = db.prepare(`
      SELECT seats,coaches FROM swift_coaches
      WHERE train_id=? AND class_name=?
    `).get(train.id, className);

    return {
      seats: row?.seats ?? Number(train.capacity || 72),
      coaches: row?.coaches ?? 1
    };
  }

  function occupied(trainId, date, className) {
    const rows = db.prepare(`
      SELECT body FROM bookings
      WHERE train_id=? AND date=? AND coach=?
      AND status='Confirmed'
    `).all(trainId, date, className);

    const used = new Map();

    for (const row of rows) {
      const ticket = JSON.parse(row.body);
      const coachNo = Number(ticket.coachNumber || 1);

      if (!used.has(coachNo)) {
        used.set(coachNo, new Set());
      }

      used.get(coachNo).add(Number(ticket.seat));
    }

    return used;
  }

  function availableSeats(train, date, className) {
    const config = configuration(train, className);
    const used = occupied(train.id, date, className);

    let available = 0;

    for (let coach = 1; coach <= config.coaches; coach++) {
      for (let seat = 1; seat <= config.seats; seat++) {
        if (!used.get(coach)?.has(seat)) {
          available++;
        }
      }
    }

    return available;
  }

  function ticketEmbed(ticket, action = 'UPDATED') {
    const titles = {
      REQUESTED: '⏳ Swift Rail • Booking Request Received',
      CONFIRMED: '✅ Swift Rail • Ticket Confirmed',
      REJECTED: '❌ Swift Rail • Booking Rejected',
      CANCELLED: '🚫 Swift Rail • Ticket Cancelled',
      UPDATED: '🎫 Swift Rail • Live Ticket Status'
    };

    const description =
      ticket.status === 'Pending'
        ? 'Your booking request is awaiting staff approval and seat allocation.'
        : ticket.status === 'Confirmed'
          ? 'Your ticket has been confirmed and your seat has been assigned.'
          : ticket.status === 'Rejected'
            ? `Your booking was rejected. ${clean(ticket.reason || '')}`
            : 'Swift Rail virtual railway ticket information.';

    return {
      title: titles[action] || '🚆 Swift Rail • Ticket Update',
      color: COLORS[ticket.status] || COLORS.Pending,
      description,
      fields: [
        {
          name: '🔖 PNR',
          value: `\`${clean(ticket.pnr)}\``,
          inline: true
        },
        {
          name: '📌 Status',
          value: clean(ticket.status),
          inline: true
        },
        {
          name: '🚆 Train',
          value: `${clean(ticket.trainId)} · ${clean(ticket.trainName)}`
        },
        {
          name: '🗺️ Route',
          value: `${clean(ticket.from)} → ${clean(ticket.to)}`
        },
        {
          name: '📅 Journey Date',
          value: clean(ticket.date),
          inline: true
        },
        {
          name: '💺 Coach / Seat',
          value: ticket.status === 'Confirmed'
            ? `${clean(ticket.coach)} | Coach ${ticket.coachNumber || 1} | Seat ${ticket.seat}`
            : 'Awaiting allocation',
          inline: true
        },
        {
          name: '👤 Passenger',
          value: clean(ticket.passenger),
          inline: true
        }
      ],
      footer: {
        text: 'Swift Rail • Roblox roleplay • No real-money payment'
      },
      timestamp: new Date().toISOString()
    };
  }

  async function discordPost(route, data) {
    const response = await fetch(API + route, {
      method: 'POST',
      headers: {
        Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      throw new Error(`Discord API ${response.status}`);
    }

    return response.json();
  }

  async function notify(ticket, action) {
    if (!env.DISCORD_BOT_TOKEN || !ticket?.userId) {
      return false;
    }

    try {
      const channel = await discordPost(
        '/users/@me/channels',
        { recipient_id: ticket.userId }
      );

      await discordPost(
        `/channels/${channel.id}/messages`,
        {
          embeds: [ticketEmbed(ticket, action)],
          allowed_mentions: { parse: [] }
        }
      );

      return true;
    } catch (error) {
      console.warn('Ticket DM failed:', error.message);
      return false;
    }
  }

  function interaction(interaction) {
    if (interaction.type !== 2) return null;

    const sub = interaction.data?.options?.find(
      option => option.type === 1
    );

    const command = interaction.data?.name;

    const isStatus =
      command === 'ticket-status' ||
      (command === 'swift' && sub?.name === 'status');

    const isPNR =
      command === 'pnr' ||
      (command === 'swift' && sub?.name === 'pnr');

    const respond = (embed, ephemeral = false) => ({
      type: 4,
      data: {
        embeds: [embed],
        flags: ephemeral ? 64 : 0,
        allowed_mentions: { parse: [] }
      }
    });

    if (isStatus) {
      const open = isOpen();

      return respond({
        title: open
          ? '🟢 Swift Rail • BOOKING OPEN'
          : '🔴 Swift Rail • BOOKING CLOSED',
        color: open ? COLORS.Confirmed : COLORS.Rejected,
        description: open
          ? 'Booking requests are open. Staff approval and seat allocation are required.'
          : 'Bookings are closed. Please wait for an official announcement.',
        footer: { text: 'Swift Rail • Live Booking Status' }
      });
    }

    if (isPNR) {
      const options = command === 'pnr'
        ? interaction.data.options
        : sub?.options;

      const pnr = String(
        options?.find(o => o.name === 'number')?.value || ''
      ).trim().toUpperCase();

      const userId =
        interaction.member?.user?.id ||
        interaction.user?.id;

      const ticket = PNR_RE.test(pnr)
        ? getTicket(pnr)
        : null;

      if (ticket && ticket.userId === userId) {
        return respond(ticketEmbed(ticket), true);
      }

      return respond({
        title: '🔎 PNR Not Found',
        color: COLORS.Rejected,
        description:
          'No matching PNR belongs to your Discord account.'
      }, true);
    }

    return null;
  }

  function storeTicket(ticket) {
    db.prepare(`
      UPDATE bookings
      SET coach=?, seat=?, status=?, body=?
      WHERE pnr=?
    `).run(
      ticket.coach,
      ticket.seat,
      ticket.status,
      JSON.stringify(ticket),
      ticket.pnr
    );
  }

  function confirmSeat(ticket, coachNumber, seatNumber) {
    const train = trainBy(ticket.trainId);

    if (!train) {
      fail(409, 'This train no longer exists.');
    }

    const config = configuration(train, ticket.coach);
    const coach = Number(coachNumber);
    const seat = Number(seatNumber);

    if (
      !Number.isInteger(coach) ||
      coach < 1 ||
      coach > config.coaches ||
      !Number.isInteger(seat) ||
      seat < 1 ||
      seat > config.seats
    ) {
      fail(400, 'Choose a valid coach and seat.');
    }

    const used = occupied(
      ticket.trainId,
      ticket.date,
      ticket.coach
    );

    if (used.get(coach)?.has(seat)) {
      fail(
        409,
        'Seat already booked. Refresh the seat map.'
      );
    }

    ticket.coachNumber = coach;
    ticket.seat = seat;
    ticket.status = 'Confirmed';
    ticket.confirmedAt = new Date().toISOString();

    delete ticket.reason;

    storeTicket(ticket);
  }

  function firstAvailableSeat(ticket) {
    const train = trainBy(ticket.trainId);

    if (!train) return null;

    const config = configuration(train, ticket.coach);
    const used = occupied(
      ticket.trainId,
      ticket.date,
      ticket.coach
    );

    for (
      let coach = 1;
      coach <= config.coaches;
      coach++
    ) {
      for (
        let seat = 1;
        seat <= config.seats;
        seat++
      ) {
        if (!used.get(coach)?.has(seat)) {
          return { coach, seat };
        }
      }
    }

    return null;
  }

  async function createPDF(res, ticket) {
    const { default: PDFDocument } = await import('pdfkit');

    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `Swift Rail Ticket ${ticket.pnr}`,
        Author: 'Swift Rail'
      }
    });

    doc.on('error', error => {
      console.error('PDF generation error:', error.message);

      if (!res.destroyed) {
        res.destroy(error);
      }
    });

    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition':
        `attachment; filename="SwiftRail-${ticket.pnr}.pdf"`,
      'Cache-Control': 'no-store'
    });

    doc.pipe(res);

    const navy = '#102B55';
    const orange = '#F36A21';
    const ink = '#142E4F';
    const grey = '#5C708B';

    doc.rect(0, 0, 595, 205).fill(navy);
    doc.rect(0, 0, 595, 9).fill(orange);

    doc
      .fillColor('white')
      .font('Helvetica-Bold')
      .fontSize(32)
      .text('SWIFT RAIL', 42, 40);

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#BBD5FC')
      .text(
        'VIRTUAL RAILWAY | GAME RESERVATION',
        44,
        90
      );

    doc.roundedRect(42, 125, 511, 54, 10)
      .fill('#1B4074');

    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('white')
      .text(`PNR  ${ticket.pnr}`, 60, 140);

    doc
      .fontSize(12)
      .fillColor(
        ticket.status === 'Confirmed'
          ? '#82F2A9'
          : '#FFD28E'
      )
      .text(ticket.status.toUpperCase(), 390, 143, {
        width: 135,
        align: 'right'
      });

    doc.roundedRect(34, 223, 527, 400, 15)
      .fill('#F7FAFF');

    doc
      .fillColor(ink)
      .font('Helvetica-Bold')
      .fontSize(19)
      .text('JOURNEY DETAILS', 56, 245);

    doc
      .moveTo(56, 279)
      .lineTo(537, 279)
      .strokeColor('#C8D5E7')
      .stroke();

    doc
      .font('Helvetica-Bold')
      .fontSize(22)
      .fillColor(ink)
      .text(clean(ticket.from), 58, 296, {
        width: 205
      });

    doc
      .fillColor(orange)
      .fontSize(18)
      .text('>', 273, 299, {
        width: 38,
        align: 'center'
      });

    doc
      .fillColor(ink)
      .font('Helvetica-Bold')
      .fontSize(22)
      .text(clean(ticket.to), 335, 296, {
        width: 197,
        align: 'right'
      });

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor(grey)
      .text('DEPARTURE', 58, 336)
      .text('DESTINATION', 410, 336, {
        width: 120,
        align: 'right'
      });

    doc
      .moveTo(56, 363)
      .lineTo(537, 363)
      .strokeColor('#C8D5E7')
      .stroke();

    const rows = [
      ['Passenger', ticket.passenger],
      ['Train', `${ticket.trainId} | ${ticket.trainName}`],
      ['Journey Date', ticket.date],
      ['Departure', ticket.departure],
      ['Travel Class', ticket.coach],
      [
        'Coach / Seat',
        ticket.status === 'Confirmed'
          ? `Coach ${ticket.coachNumber || 1} / Seat ${ticket.seat}`
          : 'Pending staff allocation'
      ]
    ];

    let y = 383;

    for (const [label, value] of rows) {
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor(grey)
        .text(label.toUpperCase(), 58, y, {
          width: 155
        });

      doc
        .font('Helvetica')
        .fontSize(12)
        .fillColor(ink)
        .text(clean(value), 216, y - 2, {
          width: 315,
          height: 26,
          ellipsis: true
        });

      y += 36;
    }

    doc.roundedRect(42, 651, 511, 69, 10)
      .fill('#FFF1E6');

    doc
      .fillColor(ink)
      .font('Helvetica-Bold')
      .fontSize(12)
      .text(
        ticket.status === 'Confirmed'
          ? 'YOUR GAME TICKET IS CONFIRMED'
          : 'THIS IS A BOOKING REQUEST',
        58,
        667
      );

    doc
      .fillColor('#8B4E23')
      .font('Helvetica')
      .fontSize(9)
      .text(
        ticket.status === 'Confirmed'
          ? 'Show your PNR to authorized Swift Rail game staff.'
          : 'Wait for staff approval and seat allocation.',
        58,
        689
      );

    doc
      .fillColor(grey)
      .fontSize(9)
      .text(
        'Swift Rail Roblox roleplay ticket. Not valid on real railways. No real payment.',
        42,
        756,
        {
          width: 511,
          align: 'center'
        }
      );

    doc.end();
  }

  async function handle(req, res, p, url) {
    if (
      p === '/api/booking-status' &&
      req.method === 'GET'
    ) {
      return reply(res, 200, {
        open: isOpen(),
        message: isOpen()
          ? 'Booking requests are open. Staff approval is required.'
          : 'Bookings are currently closed. Please wait for an official announcement.'
      });
    }

    if (
      p === '/api/admin/booking-status' &&
      req.method === 'PUT'
    ) {
      const admin = await auth(req, true);
      csrf(req, admin);

      const data = await body(req);

      if (typeof data.open !== 'boolean') {
        fail(400, 'Expected an open boolean.');
      }

      db.prepare(`
        UPDATE swift_settings SET value=?
        WHERE key='booking_open'
      `).run(data.open ? '1' : '0');

      audit(admin, data.open
        ? 'Bookings opened'
        : 'Bookings closed'
      );

      return reply(res, 200, {
        open: isOpen()
      });
    }

    // Override availability to include all configured coaches.
    if (
      p === '/api/availability' &&
      req.method === 'GET'
    ) {
      const date = url.searchParams.get('date');

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
        fail(400, 'Invalid date.');
      }

      const trains = getCatalog()
        .trains
        .filter(t => t.active)
        .map(t => ({
          trainId: t.id,
          coaches: Object.fromEntries(
            t.classes.map(className => [
              className,
              availableSeats(t, date, className)
            ])
          )
        }));

      return reply(res, 200, {
        date,
        trains
      });
    }

    // New booking request — Pending instead of Confirmed.
    if (
      p === '/api/bookings' &&
      req.method === 'POST'
    ) {
      const session = await auth(req);
      csrf(req, session);

      if (!isOpen()) {
        fail(
          423,
          'Bookings are currently closed.'
        );
      }

      const input = await body(req);
      const train = validateBooking(input, getCatalog());

      if (
        input.discordUsername !== session.user.username
      ) {
        fail(
          400,
          'Use your signed-in Discord username.'
        );
      }

      if (input.quota === 'DP') {
        let permitted = false;

        if (
          env.DISCORD_STAFF_ROLE_ID &&
          env.DISCORD_GUILD_ID &&
          env.DISCORD_BOT_TOKEN
        ) {
          try {
            const response = await fetch(
              `${API}/guilds/${env.DISCORD_GUILD_ID}/members/${encodeURIComponent(session.user.id)}`,
              {
                headers: {
                  Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`
                },
                signal: AbortSignal.timeout(10000)
              }
            );

            if (response.ok) {
              const member = await response.json();

              permitted = member.roles?.includes(
                env.DISCORD_STAFF_ROLE_ID
              ) === true;
            }
          } catch (error) {
            console.warn(
              'Duty Pass staff check failed:',
              error.message
            );
          }
        }

        if (!permitted) {
          permitted = await auth(req, true)
            .then(() => true)
            .catch(() => false);
        }

        if (!permitted) {
          fail(
            403,
            'Duty Pass requires the staff role or Administrator permission.'
          );
        }
      }

      const pnr =
        'SR' +
        crypto.randomBytes(4)
          .toString('hex')
          .toUpperCase();

      const ticket = {
        pnr,
        userId: session.user.id,
        trainId: train.id,
        trainName: train.name,
        from: train.from,
        to: train.to,
        departure: train.departure,
        minutes: train.minutes,
        date: input.date,
        coach: input.coach,
        quota: input.quota,
        passenger: String(input.passenger).trim(),
        discordUsername: session.user.username,
        robloxUsername: input.robloxUsername,
        preference: input.preference,
        coachNumber: null,
        seat: 0,
        status: 'Pending',
        createdAt: new Date().toISOString()
      };

      db.prepare(`
        INSERT INTO bookings
        VALUES(?,?,?,?,?,?,?,?)
      `).run(
        pnr,
        session.user.id,
        train.id,
        ticket.date,
        ticket.coach,
        0,
        'Pending',
        JSON.stringify(ticket)
      );

      void notify(ticket, 'REQUESTED');

      return reply(res, 201, ticket);
    }

    // Pending request list.
    if (
      p === '/api/admin/pending' &&
      req.method === 'GET'
    ) {
      await auth(req, true);

      const requests = db.prepare(`
        SELECT body FROM bookings
        WHERE status='Pending'
        ORDER BY rowid ASC
      `).all().map(r => JSON.parse(r.body));

      return reply(res, 200, requests);
    }

    // Seat map for manual allocation.
    if (
      p === '/api/admin/seat-map' &&
      req.method === 'GET'
    ) {
      await auth(req, true);

      const pnr = url.searchParams.get('pnr');

      if (!PNR_RE.test(pnr || '')) {
        fail(400, 'Invalid PNR.');
      }

      const ticket = getTicket(pnr);

      if (!ticket) {
        fail(404, 'Ticket not found.');
      }

      const train = trainBy(ticket.trainId);

      if (!train) {
        fail(409, 'Train no longer exists.');
      }

      const config = configuration(train, ticket.coach);

      const used = occupied(
        ticket.trainId,
        ticket.date,
        ticket.coach
      );

      const coaches = Array.from(
        { length: config.coaches },
        (_, index) => ({
          number: index + 1,
          seats: Array.from(
            { length: config.seats },
            (_, seatIndex) => ({
              number: seatIndex + 1,
              taken: !!used.get(index + 1)?.has(
                seatIndex + 1
              )
            })
          )
        })
      );

      return reply(res, 200, {
        pnr,
        className: ticket.coach,
        config,
        coaches
      });
    }

    // Coach capacity configuration.
    if (
      p === '/api/admin/seat-config' &&
      req.method === 'GET'
    ) {
      await auth(req, true);

      const train = trainBy(
        url.searchParams.get('trainId')
      );

      if (!train) {
        fail(404, 'Train not found.');
      }

      return reply(res, 200, {
        trainId: train.id,
        classes: train.classes.map(className => ({
          name: className,
          ...configuration(train, className)
        }))
      });
    }

    if (
      p === '/api/admin/seat-config' &&
      req.method === 'PUT'
    ) {
      const admin = await auth(req, true);
      csrf(req, admin);

      const data = await body(req);
      const train = trainBy(data.trainId);

      if (
        !train ||
        !train.classes.includes(data.className)
      ) {
        fail(404, 'Train or class not found.');
      }

      const seats = Number(data.seats);
      const coaches = Number(data.coaches);

      if (
        !Number.isInteger(seats) ||
        seats < 1 ||
        seats > 150 ||
        !Number.isInteger(coaches) ||
        coaches < 1 ||
        coaches > 30
      ) {
        fail(
          400,
          'Seats must be 1–150 and coaches must be 1–30.'
        );
      }

      const booked = db.prepare(`
        SELECT body FROM bookings
        WHERE train_id=? AND coach=?
        AND status='Confirmed'
      `).all(train.id, data.className);

      if (booked.some(row => {
        const t = JSON.parse(row.body);
        return t.seat > seats ||
          (t.coachNumber || 1) > coaches;
      })) {
        fail(
          409,
          'New capacity conflicts with an existing seat.'
        );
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
        train.id,
        data.className,
        seats,
        coaches
      );

      audit(admin, `Coach capacity updated: ${train.id}`);

      return reply(res, 200, {
        ok: true,
        seats,
        coaches
      });
    }

    // Approve or reject a booking.
    const ticketAction = p.match(
      /^\/api\/admin\/tickets\/(SR[A-F0-9]{8})\/(confirm|reject)$/
    );

    if (ticketAction && req.method === 'POST') {
      const admin = await auth(req, true);
      csrf(req, admin);

      const data = await body(req);
      const ticket = getTicket(ticketAction[1]);

      if (!ticket) {
        fail(404, 'Ticket not found.');
      }

      if (ticket.status !== 'Pending') {
        fail(
          409,
          'Only Pending requests can be reviewed.'
        );
      }

      db.exec('BEGIN IMMEDIATE');

      try {
        if (ticketAction[2] === 'confirm') {
          confirmSeat(
            ticket,
            data.coachNumber,
            data.seat
          );
        } else {
          ticket.status = 'Rejected';
          ticket.seat = 0;
          ticket.reason = String(
            data.reason || 'Rejected by Swift Rail staff'
          ).slice(0, 180);

          storeTicket(ticket);
        }

        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }

      audit(
        admin,
        `${ticket.status}: ${ticket.pnr}`
      );

      void notify(
        ticket,
        ticket.status === 'Confirmed'
          ? 'CONFIRMED'
          : 'REJECTED'
      );

      return reply(res, 200, ticket);
    }

    // Emergency Auto Confirm.
    if (
      p === '/api/admin/auto-confirm' &&
      req.method === 'POST'
    ) {
      const admin = await auth(req, true);
      csrf(req, admin);

      const data = await body(req);

      if (data.confirm !== 'AUTO CONFIRM PENDING') {
        fail(
          400,
          'Type AUTO CONFIRM PENDING to continue.'
        );
      }

      const pending = db.prepare(`
        SELECT body FROM bookings
        WHERE status='Pending'
        ORDER BY rowid ASC
      `).all().map(r => JSON.parse(r.body));

      const confirmed = [];
      const skipped = [];

      db.exec('BEGIN IMMEDIATE');

      try {
        for (const ticket of pending) {
          const seat = firstAvailableSeat(ticket);

          if (!seat) {
            skipped.push(ticket.pnr);
            continue;
          }

          confirmSeat(
            ticket,
            seat.coach,
            seat.seat
          );

          confirmed.push(ticket);
        }

        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }

      audit(
        admin,
        `Auto confirmed ${confirmed.length} tickets`
      );

      for (const ticket of confirmed) {
        void notify(ticket, 'CONFIRMED');
      }

      return reply(res, 200, {
        confirmed: confirmed.length,
        skipped: skipped.length,
        skippedPnrs: skipped
      });
    }

    // Remove all records from a catalog section.
    const remove = p.match(
      /^\/api\/admin\/remove-all-(trains|stations|destinations|faqs)$/
    );

    if (remove && req.method === 'POST') {
      const admin = await auth(req, true);
      csrf(req, admin);

      const data = await body(req);
      const kind = remove[1];
      const expected =
        `REMOVE ALL ${kind.toUpperCase()}`;

      if (data.confirm !== expected) {
        fail(400, `Type ${expected} to confirm.`);
      }

      const catalog = getCatalog();

      if (!Array.isArray(catalog[kind])) {
        fail(400, 'Collection not found.');
      }

      if (
        kind === 'stations' &&
        catalog.trains?.length
      ) {
        fail(
          409,
          'Remove all trains before removing all stations.'
        );
      }

      catalog[kind] = [];

      const { revision, ...savedCatalog } = catalog;

      db.prepare(`
        UPDATE catalog SET
          body=?,
          revision=revision+1
        WHERE id=1
      `).run(JSON.stringify(savedCatalog));

      audit(admin, `Removed all ${kind}`);

      return reply(res, 200, {
        ok: true,
        kind
      });
    }

    // Real PDF download.
    const pdf = p.match(
      /^\/api\/bookings\/(SR[A-F0-9]{8})\/pdf$/
    );

    if (pdf && req.method === 'GET') {
      const session = await auth(req);
      const ticket = getTicket(pdf[1]);

      if (
        !ticket ||
        ticket.userId !== session.user.id
      ) {
        fail(404, 'Ticket not found.');
      }

      await createPDF(res, ticket);
      return true;
    }

    // Ticket updates without bypassing seat allocation.
    const update = p.match(
      /^\/api\/admin\/ticket-update\/(SR[A-F0-9]{8})$/
    );

    if (update && req.method === 'PATCH') {
      const admin = await auth(req, true);
      csrf(req, admin);

      const data = await body(req);
      const ticket = getTicket(update[1]);

      if (!ticket) {
        fail(404, 'Ticket not found.');
      }

      if (
        !['Rejected', 'Cancelled'].includes(data.status)
      ) {
        fail(
          400,
          'Use manual seat allocation to confirm a ticket.'
        );
      }

      ticket.status = data.status;
      ticket.seat = 0;
      ticket.reason = String(
        data.reason || 'Updated by staff'
      ).slice(0, 180);

      storeTicket(ticket);

      audit(admin, `Updated ${ticket.pnr}`);
      void notify(
        ticket,
        ticket.status === 'Rejected'
          ? 'REJECTED'
          : 'CANCELLED'
      );

      return reply(res, 200, ticket);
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
