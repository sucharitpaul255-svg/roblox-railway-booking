
import { createSwiftUpgrade } from './swift-upgrade.mjs';

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

import {
  validateCatalog,
  validateBooking,
  isAdmin
} from './domain.mjs';

import {
  verifyInteraction,
  interactionReply
} from './bot.mjs';

import {
  Client,
  GatewayIntentBits,
  ActivityType
} from 'discord.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const publicRoot = path.join(root, 'public');
const port = Number(process.env.PORT || 3000);
const base = (
  process.env.BASE_URL || `http://localhost:${port}`
).replace(/\/$/, '');

const env = process.env;

const configured = !!(
  env.DISCORD_CLIENT_ID &&
  env.DISCORD_CLIENT_SECRET &&
  env.DISCORD_BOT_TOKEN &&
  env.DISCORD_GUILD_ID
);

const dataDir = path.resolve(root, env.DATA_DIR || 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(
  path.join(dataDir, 'swift-rail.sqlite')
);

db.exec(`
  PRAGMA journal_mode=WAL;

  CREATE TABLE IF NOT EXISTS catalog (
    id INTEGER PRIMARY KEY CHECK(id=1),
    body TEXT NOT NULL,
    revision INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bookings (
    pnr TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    train_id TEXT NOT NULL,
    date TEXT NOT NULL,
    coach TEXT NOT NULL,
    seat INTEGER NOT NULL,
    status TEXT NOT NULL,
    body TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    at TEXT NOT NULL
  );
`);

if (!db.prepare('SELECT id FROM catalog WHERE id=1').get()) {
  const ctx = vm.createContext({});
  vm.runInContext(
    fs.readFileSync(
      path.join(publicRoot, 'catalog.js'),
      'utf8'
    ),
    ctx
  );
  db.prepare('INSERT INTO catalog VALUES(1,?,1)')
    .run(JSON.stringify(ctx.SWIFT_DEFAULT));
}

const getCatalog = () => {
  const row = db.prepare(
    'SELECT * FROM catalog WHERE id=1'
  ).get();

  return {
    ...JSON.parse(row.body),
    revision: row.revision
  };
};

const sessions = new Map();
const pending = new Map();
const limits = new Map();
const permissionCache = new Map();

const cookie = (name, value, age) =>
  `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}` +
  (base.startsWith('https:') ? '; Secure' : '');

const cookies = req =>
  Object.fromEntries(
    (req.headers.cookie || '')
      .split(';')
      .filter(v => v.includes('='))
      .map(v => v.trim().split('='))
  );

// Safe JSON response
function json(res, status, body) {
  if (
    res.headersSent ||
    res.writableEnded ||
    res.destroyed
  ) {
    return;
  }

  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store'
  });

  res.end(JSON.stringify(body));
}

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

async function discord(endpoint, token, bot = false) {
  const r = await fetch(
    'https://discord.com/api/v10' + endpoint,
    {
      headers: {
        Authorization: (bot ? 'Bot ' : 'Bearer ') + token
      },
      signal: AbortSignal.timeout(10000)
    }
  );

  if (!r.ok) {
    console.error('Discord API failed:', endpoint, r.status);

    fail(
      r.status === 404 ? 403 : 503,
      'Discord verification unavailable. Sign in again or try later.'
    );
  }

  return r.json();
}

async function sessionFor(req) {
  const id = cookies(req).sr_session;
  const s = sessions.get(id);

  if (!s || s.expires < Date.now()) {
    sessions.delete(id);
    return null;
  }

  return s;
}

// Discord permission cache
async function permissions(s) {
  const key = String(s.user.id);
  const cached = permissionCache.get(key);

  if (cached?.value && cached.expires > Date.now()) {
    return cached.value;
  }

  if (cached?.inflight) {
    return cached.inflight;
  }

  const inflight = (async () => {
    const [roles, guild] = await Promise.all([
      discord(
        `/guilds/${env.DISCORD_GUILD_ID}/roles`,
        env.DISCORD_BOT_TOKEN,
        true
      ),
      discord(
        `/guilds/${env.DISCORD_GUILD_ID}`,
        env.DISCORD_BOT_TOKEN,
        true
      )
    ]);

    let member;

    try {
      member = await discord(
        `/users/@me/guilds/${env.DISCORD_GUILD_ID}/member`,
        s.token
      );
    } catch (error) {
      console.warn(
        'OAuth member check failed; using bot membership lookup.'
      );

      member = await discord(
        `/guilds/${env.DISCORD_GUILD_ID}/members/${encodeURIComponent(key)}`,
        env.DISCORD_BOT_TOKEN,
        true
      );
    }

    member.guild_id = env.DISCORD_GUILD_ID;

    const admin = isAdmin(
      member,
      roles,
      guild.owner_id,
      key
    );

    return {
      admin,
      staff: admin || (
        !!env.DISCORD_STAFF_ROLE_ID &&
        Array.isArray(member.roles) &&
        member.roles.includes(env.DISCORD_STAFF_ROLE_ID)
      )
    };
  })();

  permissionCache.set(key, { inflight });

  try {
    const value = await inflight;

    permissionCache.set(key, {
      value,
      expires: Date.now() + 30000
    });

    return value;
  } catch (error) {
    permissionCache.delete(key);
    console.error(
      'Discord permission verification failed:',
      error.message
    );
    throw error;
  }
}

async function auth(req, admin = false) {
  const s = await sessionFor(req);

  if (!s) {
    fail(401, 'Sign in with Discord first.');
  }

  if (admin && !(await permissions(s)).admin) {
    fail(
      403,
      'Your Discord server Administrator permission is required.'
    );
  }

  return s;
}

function csrf(req, s) {
  if (req.headers['x-csrf-token'] !== s.csrf) {
    fail(403, 'Refresh the page and try again.');
  }
}

async function body(req) {
  let length = 0;
  const chunks = [];

  for await (const chunk of req) {
    length += chunk.length;

    if (length > 6 * 1024 * 1024) {
      fail(413, 'Content is too large (6 MB maximum).');
    }

    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    fail(400, 'Invalid JSON');
  }
}

function audit(s, action) {
  db.prepare(
    'INSERT INTO audit(actor,action,at) VALUES(?,?,?)'
  ).run(
    s.user.id,
    action,
    new Date().toISOString()
  );
}

// Keep upgraded booking features
const upgrade = createSwiftUpgrade({
  db,
  env,
  auth,
  csrf,
  body,
  json,
  fail,
  getCatalog,
  audit
});

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');

  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; " +
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src 'self' https://fonts.gstatic.com; " +
    "img-src 'self' https: data:; connect-src 'self'; " +
    "frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
  );

  try {
    const url = new URL(req.url, base);
    const p = url.pathname;

    // Discord interaction endpoint
    if (
      p === '/discord/interactions' &&
      req.method === 'POST'
    ) {
      const chunks = [];
      let bytes = 0;

      for await (const chunk of req) {
        bytes += chunk.length;

        if (bytes > 65536) {
          fail(413, 'Interaction too large');
        }

        chunks.push(chunk);
      }

      const raw = Buffer.concat(chunks);

      if (!verifyInteraction(
        raw,
        req.headers,
        env.DISCORD_PUBLIC_KEY
      )) {
        fail(401, 'Invalid interaction signature');
      }

      let interaction;

      try {
        interaction = JSON.parse(raw);
      } catch {
        fail(400, 'Invalid interaction');
      }

      const enhancedReply = upgrade.interaction(interaction);

      if (enhancedReply) {
        return json(res, 200, enhancedReply);
      }

      return json(
        res,
        200,
        interactionReply(interaction, {
          guildId: env.DISCORD_GUILD_ID,
          applicationId: env.DISCORD_CLIENT_ID,
          base,
          lookup: (pnr, userId) => {
            const row = db.prepare(
              'SELECT body FROM bookings WHERE pnr=? AND user_id=?'
            ).get(pnr, userId);

            return row ? JSON.parse(row.body) : null;
          }
        })
      );
    }

    // Rate limiting
    if (p.startsWith('/api') || p.startsWith('/auth')) {
      const key = req.socket.remoteAddress;
      const now = Date.now();

      const limit = limits.get(key) || {
        n: 0,
        expires: now + 60000
      };

      if (now > limit.expires) {
        limit.n = 0;
        limit.expires = now + 60000;
      }

      if (++limit.n > 180) {
        fail(
          429,
          'Too many requests. Try again in a minute.'
        );
      }

      limits.set(key, limit);
    }

    if (
      ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method) &&
      req.headers.origin !== base
    ) {
      fail(403, 'Invalid request origin.');
    }

    // Booking status, PDF and admin upgrades
    if (await upgrade.handle(req, res, p, url)) {
      return;
    }

    if (p === '/api/catalog' && req.method === 'GET') {
      return json(res, 200, getCatalog());
    }

    // Seat availability
    if (
      p === '/api/availability' &&
      req.method === 'GET'
    ) {
      const date = url.searchParams.get('date');

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
        fail(400, 'Choose a valid date.');
      }

      const counts = db.prepare(`
        SELECT train_id, coach, COUNT(*) AS used
        FROM bookings
        WHERE date=? AND status='Confirmed'
        GROUP BY train_id,coach
      `).all(date);

      const data = getCatalog()
        .trains
        .filter(t => t.active)
        .map(t => ({
          trainId: t.id,
          coaches: Object.fromEntries(
            t.classes.map(coach => [
              coach,
              Math.max(
                0,
                t.capacity -
                Number(
                  counts.find(
                    c =>
                      c.train_id === t.id &&
                      c.coach === coach
                  )?.used || 0
                )
              )
            ])
          )
        }));

      return json(res, 200, {
        date,
        trains: data
      });
    }

    // Current user
    if (p === '/api/me' && req.method === 'GET') {
      const s = await sessionFor(req);

      if (!s) {
        return json(res, 200, {
          user: null,
          configured
        });
      }

      let permission = {
        admin: false,
        staff: false
      };

      try {
        permission = await permissions(s);
      } catch (error) {
        console.warn(
          'Could not load Discord permissions:',
          error.message
        );
      }

      return json(res, 200, {
        user: {
          id: s.user.id,
          username: s.user.username,
          displayName: s.user.global_name || s.user.username
        },
        ...permission,
        csrf: s.csrf,
        configured
      });
    }

    // Discord login
    if (
      p === '/auth/discord' &&
      req.method === 'GET'
    ) {
      if (!configured) {
        fail(503, 'Discord is not configured. See SETUP.md.');
      }

      const state = crypto.randomBytes(24).toString('hex');
      pending.set(state, Date.now() + 600000);

      const target = new URL(
        'https://discord.com/oauth2/authorize'
      );

      target.search = new URLSearchParams({
        client_id: env.DISCORD_CLIENT_ID,
        response_type: 'code',
        redirect_uri: base + '/auth/discord/callback',
        scope: 'identify guilds.members.read',
        state
      }).toString();

      res.writeHead(302, {
        Location: target.href,
        'Set-Cookie': cookie('sr_oauth', state, 600)
      });

      return res.end();
    }

    // Discord OAuth callback
    if (
      p === '/auth/discord/callback' &&
      req.method === 'GET'
    ) {
      const state = url.searchParams.get('state');
      const expiry = pending.get(state);

      pending.delete(state);

      if (
        !state ||
        cookies(req).sr_oauth !== state ||
        !expiry ||
        expiry < Date.now()
      ) {
        fail(
          400,
          'Discord sign-in expired. Please start again.'
        );
      }

      if (url.searchParams.get('error')) {
        fail(400, 'Discord sign-in was cancelled.');
      }

      const code = url.searchParams.get('code');

      if (!code) {
        fail(400, 'Missing authorization code');
      }

      const tokenResponse = await fetch(
        'https://discord.com/api/v10/oauth2/token',
        {
          method: 'POST',
          headers: {
            'Content-Type':
              'application/x-www-form-urlencoded'
          },
          body: new URLSearchParams({
            client_id: env.DISCORD_CLIENT_ID,
            client_secret: env.DISCORD_CLIENT_SECRET,
            grant_type: 'authorization_code',
            code,
            redirect_uri: base + '/auth/discord/callback'
          }),
          signal: AbortSignal.timeout(10000)
        }
      );

      if (!tokenResponse.ok) {
        fail(401, 'Discord sign-in failed. Try again.');
      }

      const token = await tokenResponse.json();

      const user = await discord(
        '/users/@me',
        token.access_token
      );

      const id = crypto.randomBytes(32).toString('hex');

      sessions.set(id, {
        user,
        token: token.access_token,
        expires:
          Date.now() +
          Math.min(token.expires_in, 28800) * 1000,
        csrf: crypto.randomBytes(24).toString('hex')
      });

      res.writeHead(302, {
        Location: '/',
        'Set-Cookie': [
          cookie('sr_session', id, 28800),
          cookie('sr_oauth', '', 0)
        ]
      });

      return res.end();
    }

    // Logout
    if (
      p === '/auth/logout' &&
      req.method === 'POST'
    ) {
      const s = await auth(req);
      csrf(req, s);

      sessions.delete(cookies(req).sr_session);

      res.setHeader(
        'Set-Cookie',
        cookie('sr_session', '', 0)
      );

      return json(res, 200, { ok: true });
    }

    // Booking history
    if (
      p === '/api/bookings' &&
      req.method === 'GET'
    ) {
      const s = await auth(req);

      return json(
        res,
        200,
        db.prepare(
          'SELECT body FROM bookings WHERE user_id=? ORDER BY rowid DESC'
        )
          .all(s.user.id)
          .map(r => JSON.parse(r.body))
      );
    }

    // New booking
    if (
      p === '/api/bookings' &&
      req.method === 'POST'
    ) {
      const s = await auth(req);
      csrf(req, s);

      if (!upgrade.isOpen()) {
        fail(
          423,
          'Ticket booking is currently closed. Please wait for an official announcement.'
        );
      }

      const input = await body(req);
      const catalog = getCatalog();
      const train = validateBooking(input, catalog);

      if (input.discordUsername !== s.user.username) {
        fail(
          400,
          'Use your signed-in Discord username.'
        );
      }

      if (
        input.quota === 'DP' &&
        !(await permissions(s)).staff
      ) {
        fail(
          403,
          'Duty Pass requires the configured staff role or Administrator permission.'
        );
      }

      db.exec('BEGIN IMMEDIATE');

      try {
        const used = new Set(
          db.prepare(`
            SELECT seat FROM bookings
            WHERE train_id=? AND date=? AND coach=?
            AND status='Confirmed'
          `)
            .all(train.id, input.date, input.coach)
            .map(r => r.seat)
        );

        let seat = 1;

        while (used.has(seat)) {
          seat++;
        }

        if (seat > train.capacity) {
          fail(
            409,
            'This coach is full. Choose another class or service.'
          );
        }

        const pnr =
          'SR' +
          crypto.randomBytes(5)
            .toString('hex')
            .slice(0, 8)
            .toUpperCase();

        const b = {
          pnr,
          userId: s.user.id,
          trainId: train.id,
          trainName: train.name,
          from: train.from,
          to: train.to,
          departure: train.departure,
          minutes: train.minutes,
          date: input.date,
          coach: input.coach,
          quota: input.quota,
          passenger: input.passenger.trim(),
          discordUsername: s.user.username,
          robloxUsername: input.robloxUsername,
          preference: input.preference,
          seat,
          status: 'Confirmed',
          createdAt: new Date().toISOString()
        };

        db.prepare(`
          INSERT INTO bookings
          VALUES(?,?,?,?,?,?,?,?)
        `).run(
          pnr,
          s.user.id,
          train.id,
          b.date,
          b.coach,
          seat,
          b.status,
          JSON.stringify(b)
        );

        db.exec('COMMIT');

        void upgrade.notify(b, 'BOOKED');

        return json(res, 201, b);

      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    }

    // Ticket lookup / cancel
    if (
      /^\/api\/bookings\/SR[A-Z0-9]{8}(\/cancel)?$/.test(p)
    ) {
      const s = await auth(req);
      const pnr = p.split('/')[3];

      const row = db.prepare(`
        SELECT * FROM bookings
        WHERE pnr=? AND user_id=?
      `).get(pnr, s.user.id);

      if (!row) {
        fail(
          404,
          'No matching ticket for your Discord account.'
        );
      }

      const b = JSON.parse(row.body);

      if (
        req.method === 'GET' &&
        !p.endsWith('/cancel')
      ) {
        return json(res, 200, b);
      }

      if (
        req.method === 'POST' &&
        p.endsWith('/cancel')
      ) {
        csrf(req, s);
        b.status = 'Cancelled';

        db.prepare(`
          UPDATE bookings SET status=?,body=?
          WHERE pnr=?
        `).run(
          'Cancelled',
          JSON.stringify(b),
          pnr
        );

        void upgrade.notify(b, 'CANCELLED');

        return json(res, 200, b);
      }
    }

    // Admin endpoints
    if (p.startsWith('/api/admin/')) {
      const s = await auth(req, true);

      if (req.method !== 'GET') {
        csrf(req, s);
      }

      if (
        p === '/api/admin/catalog' &&
        req.method === 'PUT'
      ) {
        const c = validateCatalog(await body(req));
        const current = getCatalog();

        if (c.revision !== current.revision) {
          fail(
            409,
            'Another admin saved changes. Reload the portal before editing.'
          );
        }

        db.prepare(`
          UPDATE catalog
          SET body=?,revision=revision+1
          WHERE id=1
        `).run(JSON.stringify(c));

        audit(s, 'Catalog updated');

        return json(res, 200, getCatalog());
      }

      if (
        p === '/api/admin/bookings' &&
        req.method === 'GET'
      ) {
        return json(
          res,
          200,
          db.prepare(
            'SELECT body FROM bookings ORDER BY rowid DESC LIMIT 500'
          )
            .all()
            .map(r => JSON.parse(r.body))
        );
      }

      if (
        p === '/api/admin/audit' &&
        req.method === 'GET'
      ) {
        return json(
          res,
          200,
          db.prepare(
            'SELECT * FROM audit ORDER BY id DESC LIMIT 100'
          ).all()
        );
      }

      if (
        p === '/api/admin/catalog' &&
        req.method === 'GET'
      ) {
        return json(res, 200, getCatalog());
      }
    }

    if (
      p.startsWith('/api/') ||
      p.startsWith('/auth/')
    ) {
      fail(404, 'Not found');
    }

    if (
      req.method !== 'GET' &&
      req.method !== 'HEAD'
    ) {
      fail(405, 'Method not allowed');
    }

    // Website files
    const files = {
      '/': 'index.html',
      '/index.html': 'index.html',
      '/styles.css': 'styles.css',
      '/v3.css': 'v3.css',
      '/v4.css': 'v4.css',
      '/app.js': 'app.js',
      '/catalog.js': 'catalog.js',
      '/terms': 'terms.html',
      '/terms.html': 'terms.html',
      '/privacy': 'privacy.html',
      '/privacy.html': 'privacy.html',
      '/policies.css': 'policies.css',
      '/public-upgrade.js': 'public-upgrade.js'
    };

    if (!files[p]) {
      fail(404, 'Not found');
    }

    const file = files[p];

    const type = file.endsWith('.css')
      ? 'text/css'
      : file.endsWith('.js')
        ? 'text/javascript'
        : 'text/html';

    const filepath = path.join(publicRoot, file);

    if (!fs.existsSync(filepath)) {
      fail(404, 'File not found');
    }

    let content = fs.readFileSync(filepath);

    if (
      file === 'index.html' &&
      fs.existsSync(path.join(publicRoot, 'public-upgrade.js')) &&
      !content.toString().includes('src="/public-upgrade.js"')
    ) {
      content = Buffer.from(
        content.toString().replace(
          '</body>',
          '<script src="/public-upgrade.js" defer></script></body>'
        )
      );
    }

    res.writeHead(200, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-cache'
    });

    return res.end(
      req.method === 'HEAD'
        ? undefined
        : content
    );

  } catch (e) {
    console.error('Swift Rail request error:', e);

    if (res.headersSent) {
      if (!res.writableEnded && !res.destroyed) {
        res.destroy();
      }
      return;
    }

    json(res, e.status || 500, {
      error: e.status
        ? e.message
        : 'Something went wrong. Please try again.'
    });
  }
});

// Clean old sessions
setInterval(() => {
  const now = Date.now();

  for (const [k, v] of sessions) {
    if (v.expires < now) sessions.delete(k);
  }

  for (const [k, v] of pending) {
    if (v < now) pending.delete(k);
  }

  for (const [k, v] of limits) {
    if (v.expires < now) limits.delete(k);
  }
}, 60000).unref();

// Start website server
server.listen(port, () => {
  console.log(
    `Swift Rail: ${base} | Discord ${
      configured ? 'configured' : 'not configured'
    }`
  );
});

// Discord Online presence
if (env.DISCORD_BOT_TOKEN) {
  const gateway = new Client({
    intents: [GatewayIntentBits.Guilds]
  });

  gateway.once('clientReady', () => {
    console.log(
      `Discord Gateway connected as ${gateway.user.tag}`
    );

    gateway.user.setPresence({
      activities: [{
        name: 'Swift Rail Ticket Booking',
        type: ActivityType.Watching
      }],
      status: 'online'
    });
  });

  gateway.on('error', error => {
    console.error('Discord Gateway error:', error.message);
  });

  gateway.login(env.DISCORD_BOT_TOKEN)
    .catch(error => {
      console.error(
        'Discord Gateway login failed:',
        error.message
      );
    });
} else {
  console.warn(
    'Discord Gateway disabled: DISCORD_BOT_TOKEN is missing'
  );
}

// Automatically register only the two Swift Rail commands.
if (
  env.DISCORD_BOT_TOKEN &&
  env.DISCORD_CLIENT_ID &&
  env.DISCORD_GUILD_ID
) {
  import('./register-commands.mjs')
    .then(() => {
      console.log(
        'Swift Rail slash commands synchronized.'
      );
    })
    .catch(error => {
      console.error(
        'Swift Rail command synchronization failed:',
        error.message
      );
    });
} else {
  console.warn(
    'Skipping command sync: Discord configuration is missing.'
  );
}
