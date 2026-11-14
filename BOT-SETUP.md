# Swift Rail Ticket Booking Bot

Yeh application sirf Swift Rail ticket-booking website aur iske bot ke liye hai. Dusre bots/websites ko alag application, credentials, repository aur database dena.

## Discord application

1. Discord Developer Portal → New Application. Naam: **Swift Rail Ticket Booking Bot**. Terms ko account owner review aur accept kare.
2. General Information se Application ID aur Public Key copy karo. Dono public identifiers hain.
3. OAuth2 → Redirects mein `http://localhost:3000/auth/discord/callback` add karo. Production ke liye apne HTTPS domain ka same callback path add karna.
4. Client Secret aur Bot Token ko sirf local `.env` ya hosting secret settings mein rakho. Inhe chat/GitHub mein kabhi paste mat karna. Credential generation/reset account owner kare.
5. Server ID `.env` ke DISCORD_GUILD_ID mein dalo. Optional staff-role ID DISCORD_STAFF_ROLE_ID mein dalo.
6. Installation mein Guild Install ke liye `bot` aur `applications.commands` scopes use karo. Bot ko Administrator dene ki zaroorat nahi. Bot ko sahi server mein install karo; user ko installation permissions khud approve karni hongi.

## Local website

Node.js 24 install hona chahiye. `.env.example` ko `.env` copy karke values fill karo. `npm start` run karo aur `http://localhost:3000` kholo. Discord sign in karo. Configured server ka owner/Administrator admin portal dekh sakta hai. Admin portal har protected request par server permissions verify karta hai.

## Slash-command bot activate karna

Bot website ke same Node.js server par HTTP interactions use karta hai. Alag gateway process ya message-reading intents nahi chahiye. Public HTTPS host aur persistent disk chahiye.

1. Full project GitHub se deploy karo. Dockerfile included hai. `/data` par persistent volume mount karo. BASE_URL ko public HTTPS origin set karo; Discord environment values host ke secret settings mein dalo.
2. Developer Portal → General Information → Interactions Endpoint URL mein `https://YOUR-DOMAIN/discord/interactions` set karo. Public Key match hona chahiye. Discord signature aur PING checks included hain.
3. Local `.env` credentials ke saath `npm run bot:register` run karo. Yeh sirf `/swift` command upsert karta hai; dusre commands overwrite nahi karta. Bot pehle server mein install hona chahiye.
4. Discord server mein `/swift help`, `/swift book`, `/swift status`, `/swift pnr reference:SRXXXXXXXX` try karo.

Replies private/ephemeral hote hain. PNR sirf command chalane wale user ke Discord ID ka ticket dikhata hai. Yeh bot booking website kholta hai aur tickets ka status dikhata hai; Discord ke andar se booking issue/cancel nahi karta. Booking aur cancellation website par hote hain.

## GitHub mein kya upload karna hai

`public/`, `tests/`, server/bot/domain/register files, package.json, Dockerfile aur docs ko structure ke saath upload karo. `.env.example` safe hai; `.env`, `data/` aur SQLite files ko upload mat karo. Root `index.html` sirf preview redirect hai; production app `npm start` se serve hoti hai. GitHub Pages backend/Discord bot nahi chala sakta.

## Check

`npm test` validation, auth restrictions, coach availability, FAQ/logo UI, private PNR lookup aur signed Discord interactions check karta hai. Tests simulated Discord use karte hain; actual login/install/hosted interaction check live configuration ke baad karna hai.

Reference: https://docs.discord.com/developers/interactions/receiving-and-responding
