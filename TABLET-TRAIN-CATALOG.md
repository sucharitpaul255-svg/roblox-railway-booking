# Swift Rail — dynamic train catalog

Website train edits are the source of truth. Existing bridge authentication is unchanged.

- GET `/api/roblox/live-ttc/trains?date=YYYY-MM-DD` returns the registered train directory with current `trainNumber`, `trainName`, `active`, `scheduled` and the catalog revision. Optional `q` matches name or number. An unscheduled train can be found by staff but has no passenger service for that date.
- GET `/api/roblox/live-ttc/services?date=YYYY-MM-DD` now returns all published active services for the date, with current names and routes. Existing requests with a comma-separated `numbers` list are still supported.
- These endpoints use the existing private `x-api-key` header, sent only by the Roblox server script. No new secret is required.
- A tablet that displays a hard-coded Lua train list must switch that list to the authenticated server response and refresh it on opening/searching or periodically. A web backend cannot replace data hard-coded in an already published Roblox client. The repository contains the website backend, not the installed Roblox tablet scripts.
- Passenger inspection of existing tickets for omitted services remains available. No automatic cancellation occurs.
- The passenger coach-position viewer uses the current saved formation, not actual telemetry. It is filtered to published services for the selected journey date. Order is configurable and EOG/HCPV have no bookable seats.

For the first deployment, the website can recover rosters from previous applied file imports in the persisted timetable history. If an old import cannot be identified (e.g. an unusual saved filename), re-import the complete timetable for that date.
