# Swift Rail · Ticket Booking Website v4

Peach, orange and navy booking website with light/dark mode, animated artwork, editable destinations, Indian railway coach and quota choices, Discord sign-in, PNRs, printable tickets and an Administrator-only content portal.

## Quick visual preview

Open `public/index.html`. Search and theme controls work without a server. Discord authentication, shared bookings and admin editing require the included backend. No fake admin account or password bypass is included.

## Run the full website

Install Node.js 24 LTS or newer. Copy `.env.example` to `.env`, configure Discord using `SETUP.md`, and run `npm start` in this folder. There are no npm dependencies to install. Visit http://localhost:3000.

Upload all files to GitHub, not only `public/`. To operate Discord/admin/booking features, deploy on a Node.js host with persistent disk and HTTPS. GitHub Pages serves only static previews and cannot run this backend.

## Included

- Swift Rail branding, peach/orange/navy light mode and matching dark mode.
- Directional trains and stations, date filters, per-train coach availability tiles, General/Tatkal/Duty Pass quotas.
- SL/3A: lower, middle, upper, side lower, side upper; 2A: lower, upper, side lower, side upper; 1A: lower, upper, cabin/coupe requests; CC/EC: window/aisle; 2S: window/middle/aisle. No preference is available for all. Preferences are requests, not guaranteed allocation.
- Required passenger display name, Roblox username and signed-in Discord username. Roblox usernames are collected, not verified.
- Server-issued PNRs, shared SQLite bookings, per-train/date/class capacity, sequential seats, cancellation that frees inventory, account-specific ticket history and PNR lookup, HTML ticket download/print.
- Discord OAuth sign-in, real server Administrator permission checks, optional staff-role restriction for Duty Pass.
- Admin CRUD for stations, trains, coach classes/capacity and destinations; server logo upload/URL, destination image upload/URL, hero image, website headings and announcement editing; backups/import; latest booking overview and content audit history.
- HTTPS-only external images or PNG/JPEG/WebP uploads under 750 KB. Image data is stored with content. Exported content backup includes images.
- Content revisions prevent accidental overwriting of another administrator's edits.

Schedules are fictional. Quotas are virtual categories; real railway Tatkal timing, pricing and eligibility are not simulated. No real payments. First AC and other preferences are recorded as requests; the site uses sequential virtual seat allocation, not a physical railway berth map. Changes affect new bookings; existing tickets retain their journey snapshots.

## Operations

`npm test` checks permissions, validation and unauthenticated HTTP access. Back up the complete data directory using a SQLite-aware backup process. For a clean file-copy backup, stop the server first. Content export is not a booking database backup. Sessions expire after at most eight hours and are cleared on server restart. Sign in again after a restart. One server instance is supported; horizontal scaling needs shared sessions and a central database. Use a persistent disk; ephemeral hosts erase data on redeploy.

Admin UI is only accessible after authentication. Server permission checks are authoritative; local browser settings cannot grant admin rights. No Discord messages are sent. The website does not connect to a Roblox game yet; server-side Roblox identity verification and game admission endpoints are future integration work.

Independent community project, not affiliated with IRCTC, Indian Railways or Roblox Corporation.

## V3 changes

Bigger Outfit/Sora typography with bold headings, a warm peach/orange daylight background, larger controls and labels, staggered scroll reveals and a scroll progress rail. Search no longer asks for coach class. Each train shows only admin-enabled coaches with per-date/class server availability and a coach-specific booking action. The static file preview labels inventory as DEMO. Full coaches are disabled. Premium Tatkal is removed from UI and rejected by the server. Admin coach selection uses checkboxes. Logo upload is in Admin portal → Settings → Server logo.


## V4 / Swift Rail Ticket Booking Bot

Yeh project sirf Swift Rail Ticket Booking Bot aur uski website ke liye hai. Naya animated CSS train panel, pause control, mouse hover/focus effects, aur editable Hinglish FAQ included hain. AMR/avatar block aur purana mountain illustration hata diya hai. FAQ admin portal mein edit ho sakta hai. Bot commands: /swift help, /swift book, /swift status, /swift pnr. Activation ke liye BOT-SETUP.md follow karo. Website brand Swift Rail hai; Discord application name Swift Rail Ticket Booking Bot hai. Actual login aur bot ke live tests owner configuration ke baad hi honge.

