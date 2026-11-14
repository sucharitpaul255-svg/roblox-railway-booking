# Discord and deployment setup

## 1. Configure the Discord application

Create your application at https://discord.com/developers/applications. Under OAuth2, add this exact redirect for local development:

    http://localhost:3000/auth/discord/callback

For production, add `https://YOUR-DOMAIN/auth/discord/callback`. The site uses the authorization-code flow with `identify` and `guilds.members.read` scopes. It does not ask for email, messages or channel history.

Copy the Application ID into DISCORD_CLIENT_ID, the OAuth client secret into DISCORD_CLIENT_SECRET, the bot token into DISCORD_BOT_TOKEN, and your Discord server ID into DISCORD_GUILD_ID in `.env`. Add the app's bot to that same server using the Developer Portal's bot installation flow. The bot reads server metadata and roles through the REST API; it does not need Administrator permission and does not send messages. Configure only the minimum bot permissions required for your server's install policy. Do not paste secrets into chat, browser code or GitHub.

## 2. Administrator access

Anyone signing in can use ordinary booking categories. To use the admin portal, they must belong to DISCORD_GUILD_ID and either own the server or have a role with the actual **Administrator** permission bit. A role merely named Administrator does not qualify. Each protected admin request rechecks current membership, role permissions and ownership through Discord. If Discord cannot verify access, the request fails closed. Removing a member's Administrator permission therefore blocks their next admin API request.

Duty Pass / Staff quota additionally requires DISCORD_STAFF_ROLE_ID or Administrator permission. If you leave the staff role ID blank, only administrators qualify. This is a Swift Rail game rule, not a real railway entitlement check.

## 3. Start

Copy `.env.example` to `.env` and fill values locally. Run:

    npm start

Visit http://localhost:3000, click Discord sign in, authorize, and return. Administrators can open Admin portal to manage content. Start by adding stations, then trains and destination cards. Departure and arrival are directional: add a separate train for a return service.

For deployment set BASE_URL to the exact HTTPS origin (no trailing slash), PORT to the host's assigned port, and DATA_DIR to a persistent folder. Configure the reverse proxy to forward requests to this single Node server. Both frontend and API must use the same origin. Secure cookies are enabled when BASE_URL uses HTTPS. Copy environment variables into the hosting provider's secret settings, and keep `.env` out of GitHub.

## 4. Images and content

Admin portal → Destinations → Edit lets you use an HTTPS image URL or upload a PNG/JPEG/WebP file up to 750 KB. Admin portal → Settings provides the server logo (shown beside the top-left brand), hero image, brand, headings, announcement and footer copy. External image URLs must remain publicly reachable; an upload is stored in the catalog. Removing a station that is still referenced by routes/cards is blocked. Update those references first, or add the replacement station before changing routes. Prefer deactivating an old train to deleting it.

Content backup/restore is under Overview. Export before large edits. Restoring replaces current content but does not remove tickets. Booking overview shows the latest 500 records; audit shows the latest 100 content updates. Ticket cancellation is performed by the ticket owner.

## 5. Publishing files

Upload the extracted contents of the Swift Rail folder into your GitHub repository. Keep `package.json`, `server.mjs`, `domain.mjs` and the `public/` folder in their provided positions. Deploy the repository to a host that runs Node.js 24 and provides persistent storage. Do not upload only the ZIP or flatten the public folder into the backend root.

## References

- Discord OAuth: https://docs.discord.com/developers/topics/oauth2
- Discord permissions: https://docs.discord.com/developers/topics/permissions
- IRCTC booking reference: https://contents.irctc.co.in/en/UserGuideIRCTC.pdf

The colour scheme is an independently implemented navy/orange/white railway palette. The current live IRCTC page could not be inspected during preparation (HTTP 403), so exact current colour matching is not claimed. No official logos or IRCTC identity are used.

