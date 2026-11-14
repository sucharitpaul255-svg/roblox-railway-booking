const { DISCORD_BOT_TOKEN: token, DISCORD_CLIENT_ID: appId, DISCORD_GUILD_ID: guildId } = process.env;
if (!token || !appId || !guildId) throw new Error('Configure DISCORD_BOT_TOKEN, DISCORD_CLIENT_ID and DISCORD_GUILD_ID.');
const commands = [
  { name: 'ticket-status', description: 'Check whether Swift Rail ticket booking is open or closed', type: 1 },
  { name: 'pnr', description: 'Privately check your live Swift Rail PNR status', type: 1,
    options: [{ type: 3, name: 'number', description: 'Your ticket PNR, e.g. SR1234ABCD', required: true, min_length: 10, max_length: 10 }] }
];
for (const command of commands) {
  const response = await fetch(`https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`, {
    method: 'POST',
    headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command)
  });
  if (!response.ok) throw new Error(`Failed to register /${command.name}: ${response.status} ${await response.text()}`);
  console.log(`Registered /${command.name}`);
}
