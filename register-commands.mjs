
const {
  DISCORD_BOT_TOKEN: token,
  DISCORD_CLIENT_ID: appId,
  DISCORD_GUILD_ID: guildId
} = process.env;

if (!token || !appId || !guildId) {
  throw new Error('Missing Discord application configuration.');
}

const api = 'https://discord.com/api/v10';

async function request(route, method = 'GET', data) {
  const response = await fetch(api + route, {
    method,
    headers: {
      Authorization: `Bot ${token}`,
      'Content-Type': 'application/json'
    },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error(
      `${method} ${route}: HTTP ${response.status}`
    );
  }

  return response.status === 204 ? null : response.json();
}

const swift = {
  name: 'swift',
  description: 'Swift Rail virtual railway service commands',
  type: 1,
  options: [
    {
      type: 1,
      name: 'status',
      description: 'Show the live ticket booking status'
    },
    {
      type: 1,
      name: 'pnr',
      description: 'Check your own PNR and live ticket status',
      options: [{
        type: 3,
        name: 'number',
        description: 'Your 10-character Swift Rail PNR',
        required: true,
        min_length: 10,
        max_length: 10
      }]
    }
  ]
};

const guildRoute =
  `/applications/${appId}/guilds/${guildId}/commands`;

const globalRoute =
  `/applications/${appId}/commands`;

await request(guildRoute, 'POST', swift);

const obsolete = new Set(['pnr', 'ticket-status']);

for (const cmd of await request(guildRoute)) {
  if (obsolete.has(cmd.name)) {
    await request(`${guildRoute}/${cmd.id}`, 'DELETE');
  }
}

for (const cmd of await request(globalRoute)) {
  if (cmd.name === 'swift' || obsolete.has(cmd.name)) {
    await request(`${globalRoute}/${cmd.id}`, 'DELETE');
  }
}

console.log(
  'Discord commands synced: /swift status and /swift pnr only.'
);
