// Swift Rail TTC E-Chart bridge — additive module for the existing Node HTTP server.
// Uses the website's existing SQLite bookings and selected TTC Discord role.
// Does not mutate existing catalog, booking status, ticket PDF, or FAQ logic.
import crypto from 'node:crypto';

const ROBLOX_ID = /^[1-9][0-9]{0,19}$/;
const TRAIN_ID = /^[0-9]{4,6}$/;
const PNR = /^SR[A-F0-9]{8}$/;
const CODE = /^[A-F0-9]{10}$/;
const DISCORD_ID = /^[0-9]{16,22}$/;
const STATUS = new Set(['CHECKED', 'REJECTED']);
const text = (value, max = 110) => String(value ?? '').replace(/[\x00-\x1f\x7f]/g, ' ').trim().slice(0, max);
function equal(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x = Buffer.from(a, 'utf8');
  const y = Buffer.from(b, 'utf8');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const nowISO = () => new Date().toISOString();

export function createSwiftTtc({ db, env, auth, csrf, body, json, fail, audit }) {
  // All new tables are namespaced. Existing booking and settings tables remain untouched.
  db.exec(`
    CREATE TABLE IF NOT EXISTS swift_ttc_links (
      roblox_user_id TEXT PRIMARY KEY,
      discord_user_id TEXT NOT NULL UNIQUE,
      roblox_username TEXT NOT NULL,
      linked_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS swift_ttc_link_codes (
      code_hash TEXT PRIMARY KEY,
      roblox_user_id TEXT NOT NULL UNIQUE,
      roblox_username TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS swift_ttc_inspections (
      pnr TEXT PRIMARY KEY,
      train_number TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('CHECKED','REJECTED')),
      inspector_roblox_user_id TEXT NOT NULL,
      inspector_discord_user_id TEXT NOT NULL,
      inspected_at TEXT NOT NULL,
      request_id TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_swift_ttc_train ON swift_ttc_inspections(train_number);
  `);

  const keyValid = key => {
    const secret = String(env.ROBLOX_BRIDGE_KEY ?? '').trim();
    return secret.length >= 32 && equal(key, secret);
  };
  const gameRequestAuthenticated = req => keyValid(req.headers['x-api-key']);
  const send = (res, status, value) => { json(res, status, value); return true; };
  const setting = name => String(db.prepare('SELECT value FROM swift_settings WHERE key=?').get(name)?.value || '').trim();
  const memberCache = new Map();

  async function hasTtcRole(discordUserId) {
    const role = setting('ttc_role_id');
    if (!DISCORD_ID.test(role) || !DISCORD_ID.test(discordUserId) ||
        !DISCORD_ID.test(String(env.DISCORD_GUILD_ID || '')) || !env.DISCORD_BOT_TOKEN) return false;
    const ck = discordUserId + ':' + role;
    const cached = memberCache.get(ck);
    if (cached && cached.expires > Date.now()) return cached.allowed;
    let allowed = false;
    try {
      const response = await fetch(`https://discord.com/api/v10/guilds/${env.DISCORD_GUILD_ID}/members/${discordUserId}`, {
        headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
        signal: AbortSignal.timeout(8000)
      });
      if (response.ok) {
        const member = await response.json();
        allowed = (!member.user?.id || member.user.id === discordUserId) &&
          Array.isArray(member.roles) && member.roles.includes(role);
      }
    } catch (e) {
      console.warn('Swift Rail TTC role check unavailable:', e.message);
    }
    // Fail closed. A removed role expires within 15 seconds; safe for queued requests.
    memberCache.set(ck, { allowed, expires: Date.now() + 15000 });
    if (memberCache.size > 1000) memberCache.clear();
    return allowed;
  }

  const linkForRoblox = id => db.prepare(
    'SELECT * FROM swift_ttc_links WHERE roblox_user_id=?').get(String(id));
  async function permitted(id) {
    const link = linkForRoblox(id);
    return link && await hasTtcRole(link.discord_user_id) ? link : null;
  }
  const confirmed = pnr => {
    const record = db.prepare("SELECT body, status, train_id FROM bookings WHERE pnr=?").get(pnr);
    if (!record || record.status !== 'Confirmed') return null;
    try { return JSON.parse(record.body); } catch { return null; }
  };
  const inspection = pnr => db.prepare(
    'SELECT * FROM swift_ttc_inspections WHERE pnr=?').get(pnr);
  const inspectionPublic = i => i ? {
    status: i.status,
    inspectorId: i.inspector_roblox_user_id,
    at: i.inspected_at,
    inspectedAt: i.inspected_at
  } : null;

  async function handle(req, res, p, url) {
    const gamePath = p.startsWith('/api/roblox/ttc/');
    const userPath = p.startsWith('/api/ttc/link/');
    if (!gamePath && !userPath) return false;
    if (gamePath && !gameRequestAuthenticated(req)) fail(401, 'Invalid Roblox bridge key.');

    if (p === '/api/roblox/ttc/access' && req.method === 'GET') {
      const id = url.searchParams.get('robloxUserId') || '';
      if (!ROBLOX_ID.test(id)) fail(400, 'Valid Roblox User ID required.');
      const linked = !!linkForRoblox(id);
      return send(res, 200, { ok: true, authorized: !!(await permitted(id)), linked });
    }
    if (p === '/api/roblox/ttc/link/start' && req.method === 'POST') {
      const input = await body(req);
      const id = String(input.robloxUserId ?? '');
      const username = text(input.robloxUsername, 20);
      if (!ROBLOX_ID.test(id) || !/^[A-Za-z0-9_]{3,20}$/.test(username))
        fail(400, 'A valid in-game Roblox account is required.');
      const code = crypto.randomBytes(5).toString('hex').toUpperCase();
      const expire = Date.now() + 7 * 60_000;
      db.prepare('DELETE FROM swift_ttc_link_codes WHERE roblox_user_id=?').run(id);
      db.prepare('DELETE FROM swift_ttc_link_codes WHERE expires_at<?').run(Date.now());
      db.prepare('INSERT INTO swift_ttc_link_codes VALUES(?,?,?,?)').run(hash(code), id, username, expire);
      return send(res, 200, {
        ok: true, code, expiresSeconds: 420,
        linkUrl: (String(env.BASE_URL || 'https://swiftrail-ticket-booking-bot.injectcloud.space').replace(/\/+$/, '')) + '/ttc-link'
      });
    }
    if (p === '/api/ttc/link/status' && req.method === 'GET') {
      const s = await auth(req);
      const row = db.prepare('SELECT * FROM swift_ttc_links WHERE discord_user_id=?').get(String(s.user.id));
      return send(res, 200, {
        ok: true, linked: !!row, robloxUserId: row?.roblox_user_id || null,
        robloxUsername: row?.roblox_username || null,
        roleConfigured: DISCORD_ID.test(setting('ttc_role_id')),
        eligible: await hasTtcRole(String(s.user.id))
      });
    }
    if (p === '/api/ttc/link/confirm' && req.method === 'POST') {
      const s = await auth(req); csrf(req, s);
      const input = await body(req);
      const code = String(input.code || '').trim().toUpperCase().replace(/[-\s]/g, '');
      if (!CODE.test(code)) fail(400, 'Enter the 10-character code shown in Roblox.');
      const row = db.prepare('SELECT * FROM swift_ttc_link_codes WHERE code_hash=?').get(hash(code));
      if (!row || row.expires_at <= Date.now()) fail(400, 'Link code expired or invalid. Generate a new code in Roblox.');
      // A valid Discord login alone is not enough to claim TTC privileges.
      if (!(await hasTtcRole(String(s.user.id)))) fail(403, 'Your Discord account does not have the selected TTC role.');
      // Node's built-in DatabaseSync uses explicit SQL transaction commands.
      db.exec('BEGIN IMMEDIATE');
      try {
        const fresh = db.prepare('SELECT expires_at FROM swift_ttc_link_codes WHERE code_hash=?').get(hash(code));
        if (!fresh || fresh.expires_at <= Date.now()) fail(409, 'Code already used or expired.');
        // One Discord staff account maps to at most one Roblox account.
        db.prepare('DELETE FROM swift_ttc_links WHERE discord_user_id=?').run(String(s.user.id));
        db.prepare(`INSERT INTO swift_ttc_links(roblox_user_id,discord_user_id,roblox_username,linked_at)
          VALUES(?,?,?,?) ON CONFLICT(roblox_user_id) DO UPDATE SET
          discord_user_id=excluded.discord_user_id,roblox_username=excluded.roblox_username,linked_at=excluded.linked_at`)
          .run(row.roblox_user_id, String(s.user.id), row.roblox_username, nowISO());
        db.prepare('DELETE FROM swift_ttc_link_codes WHERE code_hash=?').run(hash(code));
        db.exec('COMMIT');
      } catch (e) { db.exec('ROLLBACK'); throw e; }
      audit(s, `TTC Roblox link confirmed for user ${row.roblox_user_id}`);
      return send(res, 200, { ok: true, linked: true, robloxUserId: row.roblox_user_id, robloxUsername: row.roblox_username });
    }
    if (p === '/api/roblox/ttc/chart' && req.method === 'GET') {
      const trainNumber = url.searchParams.get('trainNumber') || '';
      const inspectorId = url.searchParams.get('inspectorRobloxUserId') || '';
      if (!TRAIN_ID.test(trainNumber) || !ROBLOX_ID.test(inspectorId)) fail(400, 'Valid train and inspector required.');
      // V5: the Roblox server already verified that a game administrator issued the tablet.
      // This bridge endpoint is authenticated by ROBLOX_BRIDGE_KEY at the start of handle().
      // No second Discord login is required inside the physical tablet.
      const requestedDate = String(url.searchParams.get('date') || '');
      if (requestedDate && !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) fail(400, 'Invalid journey date.');
      const scheduledDate = db.prepare('SELECT journey_date FROM swift_train_schedules WHERE train_id=?').get(trainNumber)?.journey_date || '';
      const day = requestedDate || scheduledDate;
      const items = db.prepare(`SELECT body FROM bookings WHERE train_id=? AND status='Confirmed'
        ${day ? 'AND date=?' : ''} ORDER BY coach,date,rowid LIMIT 500`).all(...(day ? [trainNumber, day] : [trainNumber]));
      const rows = [];
      for (const item of items) {
        let b;
        try { b = JSON.parse(item.body); } catch { continue; }
        const saved = inspection(String(b.pnr));
        rows.push({
          pnr: text(b.pnr, 20), passenger: text(b.passenger), username: text(b.robloxUsername, 20),
          robloxUsername: text(b.robloxUsername, 20), train: trainNumber,
          date: text(b.date, 12), from: text(b.from), to: text(b.to),
          coach: text([b.coachId || b.coach || '', b.seat || ''].filter(Boolean).join(' / '), 40),
          status: 'CONFIRMED', checked: saved?.status || 'PENDING',
          inspectorId: saved?.inspector_roblox_user_id || null, inspectedAt: saved?.inspected_at || null
        });
      }
      return send(res, 200, { ok: true, train: trainNumber, date: day || null, rows, total: rows.length });
    }
    if (p === '/api/roblox/ttc/inspection' && req.method === 'GET') {
      const pnr = String(url.searchParams.get('pnr') || '').toUpperCase();
      if (!PNR.test(pnr)) fail(400, 'Valid PNR required.');
      return send(res, 200, { ok: true, inspection: inspectionPublic(inspection(pnr)) });
    }
    if (p === '/api/roblox/ttc/inspect' && req.method === 'POST') {
      const input = await body(req);
      const pnr = String(input.pnr || '').toUpperCase();
      const train = String(input.trainNumber || '');
      const inspectorId = String(input.inspectorRobloxUserId || '');
      const decision = String(input.decision || '');
      const requestId = text(input.inspectionId, 100);
      if (!PNR.test(pnr) || !TRAIN_ID.test(train) || !ROBLOX_ID.test(inspectorId) || !STATUS.has(decision) || requestId.length < 8)
        fail(400, 'Invalid inspection request.');
      // V5 command-granted model: server-only ROBLOX_BRIDGE_KEY authenticates
      // the game server. Roblox server authorizes :give and confirms TTC possession.
      // Keep a non-empty audit identity without requiring Discord link.
      const staff = { discord_user_id: 'RO B LOX COMMAND'.replace(/ /g, '') };
      const ticket = confirmed(pnr);
      if (!ticket || String(ticket.trainId) !== train) fail(409, 'Ticket is not confirmed for this train.');
      // Only first approved inspection may change status. Concurrent retries return the saved decision.
      const inserted = db.prepare(`INSERT OR IGNORE INTO swift_ttc_inspections
        (pnr,train_number,status,inspector_roblox_user_id,inspector_discord_user_id,inspected_at,request_id)
        VALUES(?,?,?,?,?,?,?)`)
        .run(pnr, train, decision, inspectorId, staff.discord_user_id, nowISO(), requestId);
      const saved = inspection(pnr);
      return send(res, 200, { ok: true, alreadyChecked: inserted.changes === 0, inspection: inspectionPublic(saved) });
    }
    fail(405, 'Unsupported TTC API operation.');
  }
  return { handle, gameRequestAuthenticated };
}
