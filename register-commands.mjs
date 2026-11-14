import {commandDefinition} from './bot.mjs';
const {DISCORD_CLIENT_ID:id,DISCORD_GUILD_ID:guild,DISCORD_BOT_TOKEN:token}=process.env;
if(!id||!guild||!token){console.error('Set DISCORD_CLIENT_ID, DISCORD_GUILD_ID and DISCORD_BOT_TOKEN in .env first.');process.exit(1)}
// Upserts only /swift; never bulk-overwrites unrelated commands.
const r=await fetch(`https://discord.com/api/v10/applications/${id}/guilds/${guild}/commands`,{method:'POST',headers:{Authorization:'Bot '+token,'Content-Type':'application/json'},body:JSON.stringify(commandDefinition),signal:AbortSignal.timeout(15000)});
if(!r.ok){console.error('Command registration failed (HTTP '+r.status+'). Check application, server and bot installation.');process.exit(1)}console.log('Registered /swift for the configured server.');
