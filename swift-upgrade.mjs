import crypto from 'node:crypto';

const API = 'https://discord.com/api/v10';
const COLORS = { green: 0x16a34a, red: 0xdc2626, blue: 0x175aa5, gold: 0xd69e32 };
const clean = v => String(v ?? 'N/A').replace(/[@`]/g, '').slice(0, 150);

export function createSwiftUpgrade({ db, env, auth, csrf, body, json, fail, getCatalog, audit }) {
  db.exec(`CREATE TABLE IF NOT EXISTS swift_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    INSERT OR IGNORE INTO swift_settings(key,value) VALUES('booking_open','1');`);
  const isOpen = () => db.prepare("SELECT value FROM swift_settings WHERE key='booking_open'").get()?.value === '1';

  function bookingEmbed(ticket, action = 'BOOKED') {
    const cancelled = ticket.status === 'Cancelled';
    return {
      title: action === 'UPDATED' ? '🚆 Swift Rail • Ticket Updated' : cancelled ? '❌ Swift Rail • Ticket Cancelled' : '🎫 Swift Rail • Ticket Confirmed',
      color: cancelled ? COLORS.red : action === 'UPDATED' ? COLORS.gold : COLORS.green,
      description: 'Your virtual railway reservation details are listed below.',
      fields: [
        { name: '🔖 PNR', value: `\`${clean(ticket.pnr)}\``, inline: true },
        { name: '📌 Status', value: clean(ticket.status), inline: true },
        { name: '🚆 Train', value: clean(ticket.trainName), inline: false },
        { name: '🗺️ Journey', value: `${clean(ticket.from)} → ${clean(ticket.to)}`, inline: false },
        { name: '📅 Date', value: clean(ticket.date), inline: true },
        { name: '💺 Coach / Seat', value: `${clean(ticket.coach)} / ${clean(ticket.seat)}`, inline: true },
        { name: '👤 Passenger', value: clean(ticket.passenger), inline: true }
      ],
      footer: { text: 'Swift Rail • Roblox roleplay booking • No real-money ticket' },
      timestamp: new Date().toISOString()
    };
  }

  async function discordCall(route, data) {
    if (!env.DISCORD_BOT_TOKEN) throw new Error('DISCORD_BOT_TOKEN not configured');
    const response = await fetch(API + route, {
      method: 'POST',
      headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(data), signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`Discord API ${response.status}: ${(await response.text()).slice(0,200)}`);
    return response.json();
  }

  async function notify(ticket, action = 'BOOKED') {
    if (!ticket?.userId) return false;
    try {
      const dm = await discordCall('/users/@me/channels', { recipient_id: ticket.userId });
      await discordCall(`/channels/${dm.id}/messages`, {
        embeds: [bookingEmbed(ticket, action)], allowed_mentions: { parse: [] }
      });
      return true;
    } catch (error) {
      console.warn('Ticket DM could not be sent (DMs may be disabled):', error.message);
      return false;
    }
  }

  const slash = (embeds, ephemeral = false) => ({
    type: 4,
    data: { embeds: Array.isArray(embeds) ? embeds : [embeds], flags: ephemeral ? 64 : 0, allowed_mentions: { parse: [] } }
  });

  function interaction(interaction) {
    if (interaction.type !== 2) return null;
    const command = interaction.data?.name;
    const sub = interaction.data?.options?.find(o => o.type === 1);
    const status = command === 'ticket-status' || (command === 'swift' && sub?.name === 'status');
    const pnr = command === 'pnr' || (command === 'swift' && sub?.name === 'pnr');
    if (status) {
      const open = isOpen();
      return slash({
        title: open ? '🟢 Swift Rail • Ticket Booking OPEN' : '🔴 Swift Rail • Ticket Booking CLOSED',
        color: open ? COLORS.green : COLORS.red,
        description: open ? 'Bookings are currently open. Visit the Swift Rail website to reserve a virtual train ticket.' : 'Ticket bookings are temporarily closed. Please wait for an official announcement before booking resumes.',
        footer: { text: 'Live status • Swift Rail Ticket Booking' },
        timestamp: new Date().toISOString()
      });
    }
    if (pnr) {
      const opts = command === 'pnr' ? interaction.data.options : sub?.options;
      const code = String(opts?.find(o => o.name === 'number')?.value || '').trim().toUpperCase();
      const userId = interaction.member?.user?.id || interaction.user?.id;
      const row = /^SR[A-F0-9]{8}$/.test(code) ? db.prepare('SELECT body FROM bookings WHERE pnr=? AND user_id=?').get(code, userId) : null;
      return row ? slash(bookingEmbed(JSON.parse(row.body), 'UPDATED'), true) : slash({
        title: '🔎 Ticket Not Found', color: COLORS.red,
        description: 'No ticket matches that PNR under your Discord account. Check the number and try again.',
        footer: { text: 'For privacy, only the booking owner can view their PNR.' }
      }, true);
    }
    return null;
  }

  async function handle(req, res, p, url) {
    if (p === '/api/booking-status' && req.method === 'GET') {
      json(res, 200, { open: isOpen(), message: isOpen() ? 'Ticket booking is open.' : 'Ticket booking is currently closed. Please wait for an official announcement.' });
      return true;
    }
    if (p === '/api/admin/booking-status' && req.method === 'PUT') {
      const s = await auth(req, true); csrf(req, s);
      const payload = await body(req);
      if (typeof payload.open !== 'boolean') fail(400, 'Expected an open boolean.');
      db.prepare("UPDATE swift_settings SET value=? WHERE key='booking_open'").run(payload.open ? '1' : '0');
      audit(s, payload.open ? 'Booking opened' : 'Booking closed');
      json(res, 200, { open: isOpen() }); return true;
    }
    if (p === '/api/admin/remove-all-trains' && req.method === 'POST') {
      const s = await auth(req, true); csrf(req, s);
      const payload = await body(req);
      if (payload.confirm !== 'REMOVE ALL TRAINS') fail(400, 'Confirmation must be REMOVE ALL TRAINS');
      const row = db.prepare('SELECT body FROM catalog WHERE id=1').get();
      const catalog = JSON.parse(row.body); catalog.trains = [];
      db.prepare('UPDATE catalog SET body=?, revision=revision+1 WHERE id=1').run(JSON.stringify(catalog));
      audit(s, 'Removed all active trains (ticket history preserved)');
      json(res, 200, { ok: true, trains: 0 }); return true;
    }
    const match = p.match(/^\/api\/admin\/ticket-update\/(SR[A-F0-9]{8})$/);
    if (match && req.method === 'PATCH') {
      const s = await auth(req, true); csrf(req, s);
      const payload = await body(req);
      if (!['Confirmed', 'Cancelled'].includes(payload.status)) fail(400, 'Invalid ticket status.');
      const row = db.prepare('SELECT body FROM bookings WHERE pnr=?').get(match[1]);
      if (!row) fail(404, 'Ticket not found.');
      const ticket = JSON.parse(row.body); ticket.status = payload.status;
      db.prepare('UPDATE bookings SET status=?,body=? WHERE pnr=?').run(ticket.status, JSON.stringify(ticket), ticket.pnr);
      audit(s, `Ticket ${ticket.pnr} updated to ${ticket.status}`);
      void notify(ticket, 'UPDATED');
      json(res, 200, ticket); return true;
    }
    const pdf = p.match(/^\/api\/bookings\/(SR[A-F0-9]{8})\/pdf$/);
    if (pdf && req.method === 'GET') {
      const s = await auth(req);
      const row = db.prepare('SELECT body FROM bookings WHERE pnr=? AND user_id=?').get(pdf[1], s.user.id);
      if (!row) fail(404, 'Ticket not found.');
      const ticket = JSON.parse(row.body);
      const { default: PDFDocument } = await import('pdfkit');
      const doc = new PDFDocument({ size: 'A4', margin: 0, info: { Title: `Swift Rail Ticket ${ticket.pnr}`, Author: 'Swift Rail' } });
      res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="SwiftRail-${ticket.pnr}.pdf"`, 'Cache-Control':'no-store' });
      doc.pipe(res);
      const navy = '#10254B', orange = '#F06C26';
      doc.rect(0, 0, 595, 170).fill(navy);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(27).text('SWIFT RAIL', 45, 42);
      doc.font('Helvetica').fontSize(10).text('VIRTUAL RAILWAY E-TICKET', 45, 86);
      doc.fillColor('#FFB777').fontSize(12).text('ROBLOX ROLEPLAY • NO REAL PAYMENT', 45, 120);
      doc.roundedRect(35, 200, 525, 385, 12).fill('#F7F9FD');
      doc.fillColor(navy).font('Helvetica-Bold').fontSize(18).text('BOOKING CONFIRMATION', 58, 228);
      doc.fillColor(orange).fontSize(13).text(`PNR  ${clean(ticket.pnr)}`, 58, 267);
      doc.moveTo(58, 300).lineTo(538, 300).strokeColor('#DCE3EF').stroke();
      let y = 325;
      const line = (label, value) => { doc.fillColor('#54637D').font('Helvetica').fontSize(11).text(label, 58, y); doc.fillColor(navy).font('Helvetica-Bold').fontSize(12).text(clean(value), 235, y, { width: 294 }); y += 38; };
      line('Passenger', ticket.passenger);
      line('Train', ticket.trainName);
      line('From → To', `${ticket.from} → ${ticket.to}`);
      line('Journey Date', ticket.date);
      line('Coach / Seat', `${ticket.coach} / ${ticket.seat}`);
      line('Ticket Status', ticket.status);
      doc.fillColor('#54637D').font('Helvetica').fontSize(10).text('This ticket is valid only inside the Swift Rail Roblox experience.', 45, 625, { width: 500 });
      doc.fillColor(navy).font('Helvetica-Bold').fontSize(12).text('Thank you for choosing Swift Rail!', 45, 700);
      doc.end();
      return true;
    }
    return false;
  }

  return { isOpen, handle, interaction, notify };
}
