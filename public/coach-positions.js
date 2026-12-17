(() => {
  'use strict';
  const launch=document.getElementById('coachPositionsButton');
  if(!launch)return;
  // Keep the viewer's markup and styling in one versioned asset.
  // The shadow root isolates it from both old cached v4.css and global button rules.
  const host=document.createElement('div');host.id='sr-coach-viewer-host';
  const root=typeof host.attachShadow==='function'?host.attachShadow({mode:'open'}):host;
  const stylesheet=document.createElement('style');stylesheet.id='sr-coach-viewer-style';
  stylesheet.textContent=`/* Passenger coach positions: authentic Indian Railways rolling-stock liveries. */
#sr-coach-positions {
  --cp-orange:#f07831;--accent:#d9531e;--surface:#f3f6fb;--surface2:#ffffff;--cp-surface:#e5ecf5;--cp-rail:#5d738c;
  --ink:#0c192c;--muted:#435773;--line:#c0cde0;color-scheme:light;
  font-size:14px;line-height:1.5;
  box-sizing:border-box;width:min(1180px,calc(100% - 24px));max-width:none;max-height:92dvh;
  overflow:auto;padding:clamp(16px,2.5vw,28px);margin:auto;border:1px solid var(--line);border-radius:20px;
  background:var(--surface);color:var(--ink);box-shadow:0 28px 100px #0008;text-align:left;
  font:14px/1.5 "Plus Jakarta Sans",system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
}
#sr-coach-positions[data-theme="dark"] {
  --accent:#ff964d;--cp-orange:#ff8542;--surface:#0e1729;--surface2:#152238;--cp-surface:#0a1120;--cp-rail:#8fa4bc;
  --ink:#f4f7fc;--muted:#9cb0cb;--line:#2a3c59;color-scheme:dark;
}
#sr-coach-positions:not([open]) { display:none; }
#sr-coach-positions::backdrop { background:#050b16cc;backdrop-filter:blur(6px); }
#sr-coach-positions *, #sr-coach-positions *::before, #sr-coach-positions *::after { box-sizing:border-box; }
#sr-coach-positions button,#sr-coach-positions input,#sr-coach-positions select { font-family:inherit; }
#sr-coach-positions button { -webkit-appearance:none;appearance:none; }
#sr-coach-positions button:focus-visible,#sr-coach-positions input:focus-visible,#sr-coach-positions select:focus-visible { outline:2px solid var(--cp-orange);outline-offset:2px; }
#sr-coach-positions h2 { margin:0;font-size:clamp(24px,3.6vw,32px);line-height:1.18;letter-spacing:-.7px;font-weight:800; }
#sr-coach-positions h3,#sr-coach-positions h4 { color:var(--ink);margin:0; }
#sr-coach-positions h4 { font-size:17px;font-weight:800; }
#sr-coach-positions .sr-cp-meta { margin:4px 0 0;font-size:12px;color:var(--muted);line-height:1.5; }
.sr-cp-head { display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:20px; }
.sr-cp-close,.sr-cp-arrow,.sr-cp-button { color:var(--accent);background:var(--surface2);border:1px solid var(--cp-orange);border-radius:11px;cursor:pointer;font-weight:750;transition:transform .16s ease,background-color .16s ease,border-color .16s ease; }
.sr-cp-button { color:#1c160f;background:#ff9a4c;border-color:#ff9a4c;box-shadow:0 4px 12px #c9672338; }
.sr-cp-button:not(:disabled):hover { color:#1c160f;background:#ffb36c;transform:translateY(-1px); }
.sr-cp-close { background:transparent; }
.sr-cp-arrow:not(:disabled):hover { background:#f0783125; }
.sr-cp-close,.sr-cp-arrow { min-width:40px;height:40px;display:inline-grid;place-items:center;font-size:21px;line-height:1;padding:0; }
.sr-cp-close:hover,.sr-cp-arrow:hover { border-color:var(--accent);color:var(--accent); }
.sr-cp-button { padding:12px 18px;font-size:13px;font-weight:750;min-height:44px;white-space:nowrap; }
.sr-cp-arrow:disabled,.sr-cp-button:disabled { opacity:.55;cursor:default;transform:none; }
.sr-cp-controls { display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:12px; }
.sr-cp-controls label { display:flex;flex-direction:column;gap:7px;color:var(--muted);font-size:12px;font-weight:700;min-width:0; }
.sr-cp-controls input,.sr-cp-controls select,.sr-cp-navigation select { box-sizing:border-box;min-width:0;width:100%;min-height:44px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--cp-surface);color:var(--ink);font:inherit;font-size:14px; }
#sr-coach-positions .sr-cp-warning { display:flex;gap:10px;align-items:flex-start;border:1px solid #b7803d;border-radius:11px;background:#e6a74714;color:var(--ink);padding:11px 13px;font-size:12px;line-height:1.58;margin:14px 0 8px; }
.sr-cp-warning::before { content:'!';display:inline-grid;place-items:center;border:1px solid #d6a34f;color:#d6a34f;font-weight:800;font-size:12px;min-width:20px;height:20px;border-radius:50%; }
#sr-coach-positions .sr-cp-status { color:var(--muted);font-size:11.5px;line-height:1.5;margin:8px 0 16px; }
.sr-cp-journey { display:grid;gap:6px;padding:16px 18px;background:var(--cp-surface);border:1px solid var(--line);border-radius:14px;margin:0 0 16px;border-left:4px solid var(--cp-orange); }
.sr-cp-summary { display:flex;align-items:center;gap:10px;flex-wrap:wrap; }
.sr-cp-summary h3 { font-size:clamp(19px,3vw,26px);line-height:1.22;font-weight:800; }
.sr-cp-train-number { color:#fff;background:#c63927;padding:5px 10px;border-radius:7px;font-weight:800;font-size:13px;font-variant-numeric:tabular-nums;letter-spacing:.03em; }
.sr-cp-route { display:flex;gap:10px;align-items:center;font-weight:750;font-size:14px;flex-wrap:wrap; }
.sr-cp-route-arrow { color:var(--accent); }
.sr-cp-legend { display:flex;flex-wrap:wrap;gap:7px;margin-top:6px; }
.sr-cp-swatch { display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:var(--muted);background:var(--surface2);border:1px solid var(--line);border-radius:99px;padding:4px 10px; }
.sr-cp-swatch i { display:inline-block;width:14px;height:9px;border-radius:3px;border:1px solid #0003; }
.sr-cp-formation { border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--surface2); }
.sr-cp-formation-tools { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 18px;flex-wrap:wrap; }
.sr-cp-navigation { display:flex;align-items:center;gap:6px;min-width:0; }
.sr-cp-navigation select { width:175px;min-height:40px;font-size:12.5px; }
.sr-cp-track { margin:0 14px 14px;border:1px solid var(--line);border-radius:13px;overflow:hidden;background:linear-gradient(180deg,var(--cp-surface) 0%,var(--surface) 100%); }
.sr-cp-direction { display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 14px;color:var(--muted);font-size:11px;font-weight:750;border-bottom:1px solid var(--line);letter-spacing:.03em; }
.sr-cp-rake { overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;scrollbar-color:var(--cp-orange) transparent;overscroll-behavior-inline:contain; }
.sr-cp-train-line { display:flex;align-items:stretch;gap:0;min-width:100%;width:max-content;padding:14px 14px 14px;position:relative; }
/* Realistic ballast + sleepers + twin steel rails */
.sr-cp-train-line::before { content:'';position:absolute;left:0;right:0;top:148px;height:12px;
  background:
    linear-gradient(var(--cp-rail),var(--cp-rail)) top/100% 3px no-repeat,
    linear-gradient(#535b66,#535b66) 0 4px/100% 2px no-repeat,
    repeating-linear-gradient(90deg,transparent 0 9px,#6d778299 9px 18px,transparent 18px 26px);
  opacity:.82;
}
#sr-coach-positions .sr-cp-vehicle {
  /* Default: Authentic LHB AC Fiery Red & Metallic Silver-Grey */
  --coach-roof-top:#dce2e8;--coach-roof-mid:#f0f4f7;--coach-roof-bot:#8d98a5;
  --coach-top:#b91f28;--coach-mid:#d92d36;--coach-band:#ecebe4;--coach-accent-line:#d92d36;
  --coach-lower:#cfd6de;--coach-lower-bot:#8c98a6;--coach-door-bg:#b91f28;
  --coach-mark:#ffffff;--coach-win-border:#d7dfe6;
  appearance:none;position:relative;flex:none;width:206px;display:flex;flex-direction:column;align-items:center;gap:0;isolation:isolate;
  border:0;border-radius:12px;padding:6px 4px 10px;margin:0;background:none;color:var(--ink);font:inherit;cursor:pointer;box-shadow:none;transform:none;
  transition:background-color .18s ease,box-shadow .18s ease,transform .18s ease;
}
#sr-coach-positions .sr-cp-vehicle:hover { background:#f0783118; }
#sr-coach-positions .sr-cp-vehicle[aria-pressed=true] { background:#f0783124;box-shadow:inset 0 0 0 1.8px var(--cp-orange); }
#sr-coach-positions .sr-cp-vehicle:focus-visible { outline:2px solid var(--cp-orange);outline-offset:-2px; }
.sr-cp-marker { display:inline-flex;align-items:center;justify-content:center;height:20px;color:var(--muted);font-size:9.5px;font-weight:800;letter-spacing:.065em; }
.sr-cp-vehicle[aria-pressed=true] .sr-cp-marker { color:var(--accent); }
.sr-cp-illustration { position:relative;display:block;width:196px;height:112px;flex:none;margin-top:4px;filter:drop-shadow(0 4px 7px rgba(0,0,0,.22)); }

/* Roof + AC pod / skylights */
.sr-cp-roof { position:absolute;top:11px;left:4px;right:4px;height:18px;border-radius:46% 46% 2px 2px / 65% 65% 2px 2px;
  background:linear-gradient(180deg,var(--coach-roof-top) 0%,var(--coach-roof-mid) 34%,var(--coach-roof-bot) 100%);
  box-shadow:inset 0 1px 0 #fffc,0 1px 2px #0006;z-index:2; }
.sr-cp-ac-pod { position:absolute;top:-3px;left:22%;right:22%;height:4px;border-radius:3px 3px 0 0;background:linear-gradient(180deg,#cfd6de,#7d8895);border:1px solid #59636e;border-bottom:0; }
.sr-cp-skylight { position:absolute;top:1px;left:18%;right:18%;height:7px;border-radius:4px 4px 1px 1px;
  background:repeating-linear-gradient(90deg,#1d4d6b 0 24px,#9ad6ea 24px 27px);border:1px solid #88a4b8; }

/* Main Coach Body Shell (LHB fluted lower skirt + authentic bands) */
.sr-cp-shell { position:absolute;top:24px;left:2px;right:2px;height:62px;border:1px solid #303744;border-radius:5px 5px 7px 7px;z-index:3;
  background:linear-gradient(180deg,
    var(--coach-top) 0%,
    var(--coach-mid) 14%,
    var(--coach-mid) 66%,
    var(--coach-lower) 67%,
    var(--coach-lower-bot) 100%);
  box-shadow:inset 0 2px 1px #ffffff40,inset 0 -3px 2px #0004;overflow:hidden; }
/* Crisp waist belt + optional accent stripe */
.sr-cp-belt { position:absolute;left:0;right:0;height:5px;top:37px;background:var(--coach-band);box-shadow:0 1px 0 #0004,0 -1px 0 #0002;z-index:1; }
.sr-cp-belt::after { content:'';position:absolute;left:0;right:0;top:1px;height:1.5px;background:var(--coach-accent-line);opacity:.85; }
/* Subtle metallic lower skirt ribs (LHB corrugated feel) */
.sr-cp-shell::after { content:'';position:absolute;left:0;right:0;bottom:0;height:19px;pointer-events:none;
  background:repeating-linear-gradient(180deg,transparent 0 4px,rgba(0,0,0,.07) 4px 5px); }

/* End vestibule doors */
.sr-cp-door { position:absolute;top:5px;bottom:5px;width:13px;background:linear-gradient(90deg,rgba(255,255,255,.16),var(--coach-door-bg));border:1px solid #2e343e;border-radius:2px;z-index:2; }
.sr-cp-door.left { left:4px; }.sr-cp-door.right { right:4px; }
.sr-cp-door::before { content:'';position:absolute;top:4px;left:2px;right:2px;height:12px;border:1px solid #8ea2b3;border-radius:2px;background:linear-gradient(145deg,#4f6d82,#182838); }
.sr-cp-door::after { content:'';position:absolute;top:24px;right:2px;height:9px;width:2px;background:#eef0eb;border-radius:1px; }

/* Passenger Windows (Tinted AC glass / Barred Non-AC / Panoramic Vistadome) */
.sr-cp-windows { position:absolute;top:8px;left:22px;right:22px;height:22px;display:flex;align-items:stretch;gap:3.5px;z-index:2; }
.sr-cp-windows i { flex:1;border:1px solid var(--coach-win-border);border-radius:3.5px;
  background:linear-gradient(145deg,#6f95ad 0 16%,#1a2c3e 24% 68%,#3b5a6e 72% 84%,#111e2d 92%);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 1px 2px #0006;position:relative; }
.sr-cp-windows i.barred {
  background:repeating-linear-gradient(0deg,#1a2f44 0 3.5px,#b2c0cc 3.5px 4.8px);
  border-color:#98a7b4;
}
.sr-cp-windows.panoramic { top:5px;height:28px;gap:4px; }
.sr-cp-windows.panoramic i { border-radius:4px;background:linear-gradient(150deg,#8fd3eb 0 18%,#123149 26% 72%,#4587a6 78% 90%,#0c2030 96%);border-color:#d4edf7; }
.sr-cp-body-mark { position:absolute;bottom:5px;left:20px;right:20px;color:var(--coach-mark);font-size:8px;line-height:1;text-align:center;font-weight:850;letter-spacing:.11em;text-shadow:0 1px 2px rgba(0,0,0,.55);z-index:2; }

/* Underframe, battery box & FIAT / ICF / Co-Co bogies */
.sr-cp-chassis { position:absolute;top:85px;left:3px;right:3px;height:8px;background:#323842;border-radius:1px 1px 3px 3px;z-index:2; }
.sr-cp-chassis::before { content:'';position:absolute;left:34%;right:34%;height:11px;top:1px;border-radius:2px;background:#232a34;box-shadow:0 1px 0 #0008,inset 0 1px 0 #ffffff18; }
.sr-cp-bogie { display:flex;position:absolute;top:5px;width:36px;height:14px;align-items:center;justify-content:space-between;background:#454c56;border:1px solid #1f252d;border-radius:3px;padding:0 2px; }
.sr-cp-bogie.left { left:20px; }.sr-cp-bogie.right { right:20px; }
.sr-cp-bogie i { display:block;width:13px;height:13px;background:radial-gradient(circle,#9ca5ae 0 2.5px,#454d56 3.5px,#1d242e 5.5px);border:1px solid #161b22;border-radius:50%;box-shadow:0 1px 0 #0009; }
/* Co-Co 3-axle bogies for Indian Railways electric locomotives */
.sr-cp-vehicle.loco .sr-cp-bogie { width:44px;padding:0 1px; }
.sr-cp-vehicle.loco .sr-cp-bogie.left { left:16px; }
.sr-cp-vehicle.loco .sr-cp-bogie.right { right:16px; }
.sr-cp-vehicle.loco .sr-cp-bogie i { width:12px;height:12px; }

.sr-cp-coupler { position:absolute;z-index:1;width:18px;height:6px;right:-11px;top:83px;background:#3a414c;border-radius:1px;border-top:1px solid #66707c; }
.sr-cp-vehicle:last-child .sr-cp-coupler { display:none; }

/* Coach Labels & Real-Life Livery Tag */
.sr-cp-vehicle-label { display:block;font-size:18px;line-height:1.1;font-weight:850;margin-top:12px;letter-spacing:.02em; }
.sr-cp-vehicle-sub { display:block;color:var(--muted);font-size:10.5px;line-height:1.35;margin-top:3px;min-height:14px;font-weight:600; }
.sr-cp-livery-pill { display:inline-block;margin-top:4px;padding:2px 7px;border-radius:99px;font-size:9px;font-weight:800;letter-spacing:.04em;background:var(--surface2);border:1px solid var(--line);color:var(--muted); }
.sr-cp-vehicle[aria-pressed=true] .sr-cp-vehicle-label { color:var(--accent); }
.sr-cp-vehicle[aria-pressed=true] .sr-cp-livery-pill { border-color:var(--cp-orange);color:var(--accent); }

/* ============================================================================
   AUTHENTIC REAL-LIFE INDIAN RAILWAYS COACH LIVERIES
   ============================================================================ */

/* 1. LHB 1A / 2A / 3A — Iconic Fiery Red & Brushed Metallic Silver-Grey */
#sr-coach-positions .sr-cp-vehicle.livery-lhb-ac {
  --coach-top:#b31d25;--coach-mid:#d62831;--coach-band:#ecebe5;--coach-accent-line:#b31d25;
  --coach-lower:#d3dae1;--coach-lower-bot:#8c98a6;--coach-door-bg:#b31d25;--coach-mark:#ffffff;
}
#sr-coach-positions .sr-cp-vehicle.livery-lhb-1a {
  --coach-top:#9e1822;--coach-mid:#c9242e;--coach-band:#f6d479;--coach-accent-line:#b8860b;
  --coach-lower:#d6dde4;--coach-lower-bot:#8e9aa8;--coach-door-bg:#9e1822;--coach-mark:#fff8dc;
}

/* 2. LHB 3E (AC 3 Tier Economy) — Crimson Red + Warm Cream Window Band */
#sr-coach-positions .sr-cp-vehicle.livery-lhb-3e {
  --coach-top:#a61f29;--coach-mid:#c92a35;--coach-band:#f4ecd6;--coach-accent-line:#1e4a84;
  --coach-lower:#d7dde3;--coach-lower-bot:#909ca8;--coach-door-bg:#a61f29;--coach-mark:#fff;
}
#sr-coach-positions .sr-cp-vehicle.livery-lhb-3e .sr-cp-shell {
  background:linear-gradient(180deg,#b8222c 0 14%,#f5eedc 15% 63%,#b8222c 64% 70%,#cfd7df 71%,#8f9ba8 100%);
}

/* 3. LHB Non-AC (Sleeper SL & 2S) — Deep Indian Railways Blue & Metallic Silver-Grey */
#sr-coach-positions .sr-cp-vehicle.livery-lhb-nonac {
  --coach-top:#163d73;--coach-mid:#1e549e;--coach-band:#e6ecf2;--coach-accent-line:#f2b632;
  --coach-lower:#cfd7e0;--coach-lower-bot:#8794a3;--coach-door-bg:#163d73;--coach-mark:#ffffff;
}

/* 4. LHB AC Chair Car (CC) — Shatabdi Electric Blue & Metallic Silver */
#sr-coach-positions .sr-cp-vehicle.livery-lhb-cc {
  --coach-top:#10559c;--coach-mid:#1a72c4;--coach-band:#e5edf5;--coach-accent-line:#10559c;
  --coach-lower:#d7dfe8;--coach-lower-bot:#8f9fae;--coach-door-bg:#10559c;--coach-mark:#ffffff;
}
#sr-coach-positions .sr-cp-vehicle.livery-lhb-cc .sr-cp-shell {
  background:linear-gradient(180deg,#125da8 0 18%,#dde5ee 19% 63%,#125da8 64% 75%,#cbd5e0 76%,#8c9aa8 100%);
}

/* 5. LHB Executive Chair Car (EC) — Royal Shatabdi Blue + Silver + Gold Executive Band */
#sr-coach-positions .sr-cp-vehicle.livery-lhb-ec {
  --coach-top:#0d3c73;--coach-mid:#14569e;--coach-band:#f5c542;--coach-accent-line:#b8860b;
  --coach-lower:#d9e0e8;--coach-lower-bot:#8d9ba8;--coach-door-bg:#0d3c73;--coach-mark:#fff;
}
#sr-coach-positions .sr-cp-vehicle.livery-lhb-ec .sr-cp-shell {
  background:linear-gradient(180deg,#0f4685 0 17%,#e1e7ef 18% 61%,#f4c23d 62% 69%,#0f4685 70% 77%,#cdd6e0 78%,#8d9aa8 100%);
}

/* 6. Anubhuti (EA) — Luxury Deep Navy + Silver + Radiant Saffron-Gold */
#sr-coach-positions .sr-cp-vehicle.livery-anubhuti {
  --coach-top:#10254d;--coach-mid:#1a3a73;--coach-band:#f59e0b;--coach-accent-line:#fde047;
  --coach-lower:#d5dde6;--coach-lower-bot:#8a97a6;--coach-door-bg:#10254d;--coach-mark:#fff;
}

/* 7. Vistadome (EV / VS) — Glass Skylight Roof + Teal/Blue Panoramic Body */
#sr-coach-positions .sr-cp-vehicle.livery-vistadome {
  --coach-top:#0d5b70;--coach-mid:#147e99;--coach-band:#e6f4f7;--coach-accent-line:#f59e0b;
  --coach-lower:#d4dfe6;--coach-lower-bot:#8297a6;--coach-door-bg:#0d5b70;--coach-mark:#fff;
}
#sr-coach-positions .sr-cp-vehicle.livery-vistadome-nonac {
  --coach-top:#1b4f78;--coach-mid:#f0e3c8;--coach-band:#1b4f78;--coach-accent-line:#d97706;
  --coach-lower:#cbd6e0;--coach-lower-bot:#8293a3;--coach-door-bg:#1b4f78;--coach-mark:#1b3654;
}

/* 8. CLASSIC ICF BLUE (ICF 3AC / 2AC / 1A / SL / 2S / CC) — Authentic Navy + Sky Blue Window Band + White Stripes */
#sr-coach-positions .sr-cp-vehicle.livery-icf-blue {
  --coach-roof-top:#60748a;--coach-roof-mid:#8296ab;--coach-roof-bot:#3c4f63;
  --coach-top:#12366b;--coach-mid:#3780c4;--coach-band:#f4f7fa;--coach-accent-line:#12366b;
  --coach-lower:#153f7d;--coach-lower-bot:#0d2a57;--coach-door-bg:#12366b;--coach-mark:#ffe066;
}
#sr-coach-positions .sr-cp-vehicle.livery-icf-blue .sr-cp-shell {
  background:linear-gradient(180deg,
    #12366b 0 13%,
    #f2f6fa 13% 16%,
    #357ec4 16% 62%,
    #f2f6fa 62% 65%,
    #153f7d 65% 92%,
    #0c264f 100%);
}
#sr-coach-positions .sr-cp-vehicle.livery-icf-blue .sr-cp-belt { display:none; }

/* 9. Utkrisht Maroon & Cream (Non-AC First Class FC) */
#sr-coach-positions .sr-cp-vehicle.livery-fc-utkrisht {
  --coach-top:#7c2029;--coach-mid:#f0e0bf;--coach-band:#a82a34;--coach-accent-line:#d4a024;
  --coach-lower:#7c2029;--coach-lower-bot:#56131a;--coach-door-bg:#7c2029;--coach-mark:#fff3d1;
}
#sr-coach-positions .sr-cp-vehicle.livery-fc-utkrisht .sr-cp-shell {
  background:linear-gradient(180deg,#7c2029 0 13%,#f2e3c4 14% 62%,#d9a834 63% 66%,#7c2029 67%,#54141b 100%);
}

/* 10. Named Train Liveries (Tejas / Duronto / Humsafar / Garib Rath) */
#sr-coach-positions .sr-cp-vehicle.livery-tejas {
  --coach-top:#df5d16;--coach-mid:#f58426;--coach-band:#ffd24d;--coach-accent-line:#8f2419;
  --coach-lower:#c94d18;--coach-lower-bot:#7c2714;--coach-door-bg:#c94d18;--coach-mark:#fff9e6;
}
#sr-coach-positions .sr-cp-vehicle.livery-tejas .sr-cp-shell {
  background:linear-gradient(168deg,#f57c20 0 28%,#fbc33c 29% 64%,#e05a16 65% 84%,#8f2516 100%);
}
#sr-coach-positions .sr-cp-vehicle.livery-duronto {
  --coach-top:#136646;--coach-mid:#ecc43a;--coach-band:#178059;--coach-accent-line:#ffffff;
  --coach-lower:#1e8a62;--coach-lower-bot:#11543a;--coach-door-bg:#136646;--coach-mark:#ffffff;
}
#sr-coach-positions .sr-cp-vehicle.livery-duronto .sr-cp-shell {
  background:linear-gradient(166deg,#15704d 0 22%,#f0c93e 23% 63%,#1c8a62 64% 85%,#105239 100%);
}
#sr-coach-positions .sr-cp-vehicle.livery-humsafar {
  --coach-top:#0d4675;--coach-mid:#1f7eb0;--coach-band:#7ce0d6;--coach-accent-line:#ffffff;
  --coach-lower:#135488;--coach-lower-bot:#0b3357;--coach-door-bg:#0d4675;--coach-mark:#ffffff;
}
#sr-coach-positions .sr-cp-vehicle.livery-humsafar .sr-cp-shell {
  background:linear-gradient(168deg,#0d4a7d 0 20%,#2489bd 21% 60%,#7ce0d6 61% 69%,#135385 70%,#0a3052 100%);
}
#sr-coach-positions .sr-cp-vehicle.livery-garib {
  --coach-top:#1a6e38;--coach-mid:#f2cf3d;--coach-band:#1f8243;--coach-accent-line:#ffffff;
  --coach-lower:#207d40;--coach-lower-bot:#124d26;--coach-door-bg:#1a6e38;--coach-mark:#ffffff;
}
#sr-coach-positions .sr-cp-vehicle.livery-garib .sr-cp-shell {
  background:linear-gradient(180deg,#1a6e38 0 16%,#f5d344 17% 63%,#1f8243 64% 84%,#134f28 100%);
}

/* 11. LHB EOG Power Car — Authentic Red & Metallic Silver + Radiator Louvers + High-Voltage Hazard Stripe */
#sr-coach-positions .sr-cp-vehicle.power {
  --coach-top:#a82026;--coach-mid:#c92d34;--coach-band:#f2c230;--coach-accent-line:#1a1d24;
  --coach-lower:#c4ccd4;--coach-lower-bot:#7d8894;--coach-door-bg:#9c1d23;--coach-mark:#ffffff;
}
.sr-cp-vehicle.power .sr-cp-belt {
  background:repeating-linear-gradient(135deg,#f4c430 0 6px,#1c2129 6px 12px);
  height:5px;
}
.sr-cp-vehicle.power .sr-cp-belt::after { display:none; }
.sr-cp-vents { position:absolute;top:7px;height:26px;left:24px;right:46px;border:2px solid #b5bec7;border-radius:3px;
  background:repeating-linear-gradient(90deg,#252d36 0 2.5px,#8c97a3 2.5px 5px);
  box-shadow:inset 0 0 0 2px #3e4752;z-index:2; }
.sr-cp-guard-win { position:absolute;top:9px;right:23px;width:16px;height:18px;border:1.5px solid #cfd7df;border-radius:3px;
  background:linear-gradient(145deg,#6f95ad 0 20%,#1b2e42 30% 80%,#111e2d 95%);z-index:2; }
.sr-cp-roof-vent { position:absolute;top:-3px;left:24%;right:36%;height:5px;border-radius:3px;background:#4b5561;border:1px solid #2b323b; }

/* 12. LHB HCPV Parcel Van — Authentic Oxide Terracotta Crimson & Mustard Band + Twin Corrugated Cargo Doors */
#sr-coach-positions .sr-cp-vehicle.parcel {
  --coach-top:#7f3023;--coach-mid:#9c3e2d;--coach-band:#ebb844;--coach-accent-line:#6e2418;
  --coach-lower:#8f4131;--coach-lower-bot:#5c2419;--coach-door-bg:#7f3023;--coach-mark:#fff4cc;
}
.sr-cp-loading-door { position:absolute;top:6px;bottom:6px;width:44px;border:1.5px solid #d9b87a;border-radius:3px;
  background:repeating-linear-gradient(0deg,#6b2a1e 0 3.5px,#b56846 3.5px 5px);
  box-shadow:inset 0 0 0 2px #592016;z-index:2; }
.sr-cp-loading-door.one { left:27px; }.sr-cp-loading-door.two { right:27px; }

/* 13. Authentic Indian Railways Electric Locomotive (WAP-7 White/Cream & Crimson + Tejas/Duronto/Humsafar variants) */
#sr-coach-positions .sr-cp-vehicle.loco { width:184px; }
.sr-cp-vehicle.loco .sr-cp-illustration { width:174px; }
.sr-cp-vehicle.loco .sr-cp-shell { top:21px;height:65px;
  background:linear-gradient(180deg,#eef1f4 0 34%,#c6282e 35% 53%,#f4f5f2 54% 76%,#4d5763 77% 100%);
  border-radius:12px 6px 7px 7px; }
.sr-cp-vehicle.loco.livery-tejas .sr-cp-shell {
  background:linear-gradient(180deg,#f58025 0 36%,#fbd047 37% 58%,#d44d15 59% 78%,#424b56 79% 100%); }
.sr-cp-vehicle.loco.livery-duronto .sr-cp-shell {
  background:linear-gradient(180deg,#15704d 0 36%,#f0c93e 37% 58%,#19825c 59% 78%,#424b56 79% 100%); }
.sr-cp-vehicle.loco.livery-humsafar .sr-cp-shell {
  background:linear-gradient(180deg,#0f4c81 0 36%,#5cc8d7 37% 58%,#17629c 59% 78%,#424b56 79% 100%); }
.sr-cp-vehicle.loco.livery-garib .sr-cp-shell {
  background:linear-gradient(180deg,#1b753c 0 36%,#f4d344 37% 58%,#1b753c 59% 78%,#424b56 79% 100%); }
.sr-cp-vehicle.loco .sr-cp-belt { display:none; }
.sr-cp-vehicle.loco .sr-cp-roof { top:10px;border-radius:10px 7px 1px 1px;height:14px; }
.sr-cp-vehicle.loco .sr-cp-body-mark { color:#9c1f24;text-shadow:none;bottom:16px;font-size:8px;letter-spacing:.12em;font-weight:900; }
.sr-cp-vehicle.loco.livery-tejas .sr-cp-body-mark,
.sr-cp-vehicle.loco.livery-duronto .sr-cp-body-mark,
.sr-cp-vehicle.loco.livery-humsafar .sr-cp-body-mark,
.sr-cp-vehicle.loco.livery-garib .sr-cp-body-mark { color:#ffffff;text-shadow:0 1px 2px rgba(0,0,0,.5); }
.sr-cp-vehicle.loco.rear .sr-cp-illustration { transform:scaleX(-1); }
.sr-cp-vehicle.loco.rear .sr-cp-body-mark { transform:scaleX(-1); }
.sr-cp-cab-glass { position:absolute;top:5px;left:8px;width:25px;height:16px;border:1.5px solid #475866;border-radius:6px 2px 2px 2px;background:linear-gradient(145deg,#8cb7cc 18%,#1b2d3c 28%,#0e1a26 95%);z-index:2; }
.sr-cp-loco-grille { position:absolute;top:6px;left:42px;right:14px;height:16px;border:1px solid #8a949e;border-radius:2px;background:repeating-linear-gradient(90deg,#49535e 0 2.5px,#cfd5db 2.5px 5px);z-index:2; }
.sr-cp-engine-headlight { position:absolute;top:29px;left:4px;width:7px;height:7px;background:#fff1a8;border-radius:50%;border:1px solid #fff;box-shadow:-4px 0 10px 2px rgba(255,235,140,.55);z-index:2; }
.sr-cp-panto { position:absolute;top:-10px;left:42%;width:24px;height:13px;border:2px solid #9aa4ad;transform:skew(-34deg);border-bottom:0;border-right:0;z-index:1; }
.sr-cp-panto::before { content:'';position:absolute;left:-9px;top:-3px;width:30px;height:2.5px;background:#b4bec7;border-radius:2px; }

/* Selected Vehicle Details Bar */
.sr-cp-info { display:flex;align-items:center;gap:14px;padding:14px 18px;border-top:1px solid var(--line);background:var(--surface);min-height:74px; }
.sr-cp-selected-id { display:flex;flex-direction:column;align-items:center;min-width:74px;border-left:3.5px solid var(--cp-orange);padding:6px 10px; }
.sr-cp-selected-id strong { font-size:21px;line-height:1.1; }.sr-cp-selected-id span { color:var(--muted);font-size:11px;font-weight:700; }
.sr-cp-selected-description { min-width:0; }.sr-cp-selected-description strong { font-size:15px; }
#sr-coach-positions .sr-cp-selected-description p { font-size:12.5px;line-height:1.52;color:var(--muted);margin:4px 0 0; }
@media(max-width:720px) {
  #sr-coach-positions { max-height:94dvh;padding:14px; }
  .sr-cp-controls { grid-template-columns:minmax(0,1fr) auto; }
  .sr-cp-formation-tools { padding:12px; }.sr-cp-navigation { width:100%; }.sr-cp-navigation select { flex:1;width:auto; }
  .sr-cp-track { margin:0 7px 10px; }.sr-cp-info { padding:10px;gap:8px; }
  .sr-cp-journey { padding:12px; }.sr-cp-head { margin-bottom:14px; }
}
@media(prefers-reduced-motion:reduce){#sr-coach-positions *{scroll-behavior:auto!important;transition:none!important;}}
`;
  root.append(stylesheet);
  document.body.append(host);
  const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
  const button=(text,cls)=>{const b=el('button',text,cls);b.type='button';return b;};
  const field=(label,control)=>{const n=el('label',label);n.append(control);return n;};
  const choice=el('select');choice.disabled=true;
  const refresh=button('Refresh','sr-cp-button');
  const close=button('×','sr-cp-close');close.setAttribute('aria-label','Close coach positions');
  const dialog=el('dialog');dialog.id='sr-coach-positions';dialog.setAttribute('aria-labelledby','sr-cp-title');
  const title=el('h2','Coach position');title.id='sr-cp-title';
  const head=el('header',undefined,'sr-cp-head');
  const headText=el('div');headText.append(title,el('p','Locate your coach before boarding.','sr-cp-meta'));head.append(headText,close);
  const controls=el('div',undefined,'sr-cp-controls');controls.append(field('Select train',choice),refresh);
  const warning=el('p','Coach positions reflect the latest configured rake. Actual positions may differ or be reversed. Please check the coach-position display at the station before boarding.','sr-cp-warning');warning.setAttribute('role','note');
  const status=el('p','','sr-cp-status');status.setAttribute('role','status');
  const content=el('div',undefined,'sr-cp-content');
  dialog.append(head,controls,warning,status,content);root.append(dialog);
  let trains=[],sequence=0,timer,selectedVehicle='',renderedTrain='',renderedFormation='';
  const rearId='locomotive-rear',frontId='locomotive-front';
  const normalizeCode=c=>c==='SCBP'?'HCPV':c;
  const normalizeId=id=>String(id).replace(/^SCBP(?=\d+$)/,'HCPV');
  const stock=(t)=>[
    {id:frontId,code:'LOCO',name:'Leading locomotive',label:'LOCO',engine:true},
    ...t.coaches.map((c,i)=>({...c,code:normalizeCode(c.code),id:normalizeId(c.id),label:normalizeId(c.id),position:i+1})),
    ...(t.pushPull?[{id:rearId,code:'LOCO',name:'Rear locomotive',label:'LOCO',engine:true,rear:true}]:[])
  ];
  const trainLivery=t=>/duronto/i.test(t.name)?'duronto':/tejas/i.test(t.name)?'tejas':/humsafar/i.test(t.name)?'humsafar':/garib\s*rath/i.test(t.name)?'garib':'standard';
  function coachLivery(v,train){
    const tLiv=trainLivery(train);
    if(v.engine){
      const map={tejas:['livery-tejas','WAP-5 / Tejas','#f58025'],duronto:['livery-duronto','WAP-7 / Duronto','#15704d'],humsafar:['livery-humsafar','WAP-7 / Humsafar','#0f4c81'],garib:['livery-garib','WAP-7 / Garib Rath','#1b753c']};
      return map[tLiv]||['livery-standard','WAP-7 Electric','#c6282e'];
    }
    if(v.code==='EOG')return ['livery-lhb-eog','LHB EOG Power Car','#b8252b'];
    if(v.code==='HCPV')return ['livery-hcpv','Parcel Van (HCPV)','#9c3e2d'];
    const isICF=v.rakeType==='ICF'||/\bICF\b|Older/i.test(String(v.design||''));
    if(v.code==='GR3A'||v.code==='GRCC')return ['livery-garib','Garib Rath Green','#1b753c'];
    if(isICF)return ['livery-icf-blue','ICF Classic Blue','#1e5ba6'];
    if(v.code==='EV')return ['livery-vistadome','LHB Vistadome AC','#147e99'];
    if(v.code==='VS')return ['livery-vistadome-nonac','Vistadome Tourist','#1b4f78'];
    if(v.code==='EA')return ['livery-anubhuti','LHB Anubhuti','#1a3a73'];
    if(v.code==='FC')return ['livery-fc-utkrisht','Utkrisht Maroon','#7c2029'];
    if(v.code==='3E')return ['livery-lhb-3e','LHB 3AC Economy','#c92a35'];
    if(v.code==='SL'||v.code==='2S')return ['livery-lhb-nonac','LHB Non-AC Blue','#1e549e'];
    if(tLiv!=='standard'){
      const named={tejas:['livery-tejas','Tejas LHB Orange','#f58426'],duronto:['livery-duronto','Duronto LHB Green','#15704d'],humsafar:['livery-humsafar','Humsafar LHB Blue','#1f7eb0'],garib:['livery-garib','Garib Rath Green','#1b753c']};
      return named[tLiv];
    }
    if(v.code==='CC')return ['livery-lhb-cc','LHB Shatabdi Blue','#1a72c4'];
    if(v.code==='EC')return ['livery-lhb-ec','LHB Executive Blue','#14569e'];
    if(v.code==='1A')return ['livery-lhb-1a','LHB 1AC Red & Gold','#b31d25'];
    return ['livery-lhb-ac','LHB AC Red & Silver','#d62831'];
  }
  function vehicle(v,train){
    const kind=v.engine?'loco':v.code==='EOG'?'power':v.code==='HCPV'?'parcel':'passenger';
    const [livClass,livName]=coachLivery(v,train);
    const isICF=v.rakeType==='ICF'||/\bICF\b|Older/i.test(String(v.design||''));
    const isNonAC=['SL','2S','FC','VS'].includes(v.code);
    const isVistadome=v.code==='EV'||v.code==='VS';
    const item=button('','sr-cp-vehicle '+kind+' '+livClass+(v.rear?' rear':''));
    item.dataset.vehicleId=v.id;item.setAttribute('aria-label',v.engine?v.name:'Position '+v.position+', '+v.label+', '+v.name);
    item.setAttribute('aria-pressed','false');
    const marker=el('span',v.engine?(v.rear?'REAR':'FRONT'):'POSITION '+String(v.position).padStart(2,'0'),'sr-cp-marker');
    const illustration=el('span',undefined,'sr-cp-illustration');illustration.setAttribute('aria-hidden','true');
    const roof=el('span',undefined,'sr-cp-roof');
    const shell=el('span',undefined,'sr-cp-shell');
    const belt=el('span',undefined,'sr-cp-belt');
    const number=el('span',v.engine?'SWIFT RAIL':v.label,'sr-cp-body-mark');
    shell.append(belt);
    if(v.engine){
      shell.append(el('span',undefined,'sr-cp-cab-glass'),el('span',undefined,'sr-cp-loco-grille'),el('span',undefined,'sr-cp-engine-headlight'),number);
      roof.append(el('span',undefined,'sr-cp-panto'));
    }else if(kind==='power'){
      shell.append(el('span',undefined,'sr-cp-door left'),el('span',undefined,'sr-cp-vents'),el('span',undefined,'sr-cp-guard-win'),el('span',undefined,'sr-cp-door right'),number);
      roof.append(el('span',undefined,'sr-cp-roof-vent'));
    }else if(kind==='parcel'){
      shell.append(el('span',undefined,'sr-cp-door left'),el('span',undefined,'sr-cp-loading-door one'),el('span',undefined,'sr-cp-loading-door two'),el('span',undefined,'sr-cp-door right'),number);
    }else{
      const windows=el('span',undefined,'sr-cp-windows'+(isVistadome?' panoramic':''));
      const count=isVistadome?4:v.code==='1A'||v.code==='FC'?5:v.code==='2A'||v.code==='EA'||v.code==='EC'?6:v.code==='3E'?9:8;
      for(let i=0;i<count;i++)windows.append(el('i',undefined,isNonAC?'barred':''));
      if(isVistadome)roof.append(el('span',undefined,'sr-cp-skylight'));
      else if(!isNonAC)roof.append(el('span',undefined,'sr-cp-ac-pod'));
      shell.append(el('span',undefined,'sr-cp-door left'),windows,el('span',undefined,'sr-cp-door right'),number);
    }
    const chassis=el('span',undefined,'sr-cp-chassis');
    for(let i=0;i<2;i++){
      const bogie=el('span',undefined,'sr-cp-bogie '+(i?'right':'left'));
      bogie.append(el('i'),el('i'));
      if(v.engine)bogie.append(el('i'));
      chassis.append(bogie);
    }
    illustration.append(roof,shell,chassis,el('span',undefined,'sr-cp-coupler'));
    const label=el('span',v.label,'sr-cp-vehicle-label');
    const subtitle=el('span',v.engine?v.name:v.code==='EOG'?'Power car':v.code==='HCPV'?'Parcel van':v.name,'sr-cp-vehicle-sub');
    const pillText=v.engine?'WAP-7':v.code==='EOG'?'LHB EOG':v.code==='HCPV'?'HCPV':(isICF?'ICF ':'LHB ')+v.code;
    const pill=el('span',pillText,'sr-cp-livery-pill');
    item.append(marker,illustration,label,subtitle,pill);
    item.dataset.liveryName=livName;
    return item;
  }
  function render({force=false}={}){
    const t=trains.find(x=>String(x.id)===choice.value);
    if(!t){content.replaceChildren();renderedTrain='';renderedFormation='';return;}
    const vehicles=stock(t),signature=JSON.stringify([t,vehicles]);
    if(!force&&renderedTrain===String(t.id)&&renderedFormation===signature)return;
    if(renderedTrain!==String(t.id))selectedVehicle='';
    renderedTrain=String(t.id);renderedFormation=signature;
    const previousScroll=content.querySelector('.sr-cp-rake')?.scrollLeft||0;
    if(!vehicles.some(v=>v.id===selectedVehicle))selectedVehicle='';
    const journey=el('section',undefined,'sr-cp-journey');
    const summary=el('div',undefined,'sr-cp-summary');
    summary.append(el('span',t.id,'sr-cp-train-number'),el('h3',t.name));
    const route=el('div',undefined,'sr-cp-route');
    route.append(el('span',t.from),el('span','→','sr-cp-route-arrow'),el('span',t.to));
    const details=el('p',t.departure+' IST · '+t.coaches.length+' coaches · '+(t.pushPull?'Push-pull':'Single locomotive'),'sr-cp-meta');
    const legend=el('div',undefined,'sr-cp-legend');
    const seenLegend=new Set();
    for(const v of vehicles){
      const [,livName,swatch]=coachLivery(v,t);
      if(seenLegend.has(livName))continue;
      seenLegend.add(livName);
      const chip=el('span',undefined,'sr-cp-swatch');
      const dot=el('i');dot.style.background=swatch;
      chip.append(dot,document.createTextNode(livName));
      legend.append(chip);
    }
    journey.append(summary,route,details,legend);
    const section=el('section',undefined,'sr-cp-formation');
    const tools=el('div',undefined,'sr-cp-formation-tools');
    const caption=el('div');caption.append(el('h4','Train formation'),el('p','Front to rear · Real-life Indian Railways coach liveries · Select a coach for details.','sr-cp-meta'));
    const nav=el('div',undefined,'sr-cp-navigation');
    const jump=el('select');jump.setAttribute('aria-label','Find coach');
    const placeholder=el('option','Find coach');placeholder.value='';jump.append(placeholder);
    for(const v of vehicles.filter(v=>!v.engine)){const option=el('option',v.label+' · Position '+v.position);option.value=v.id;jump.append(option);}
    const prev=button('←','sr-cp-arrow'),next=button('→','sr-cp-arrow');
    prev.setAttribute('aria-label','Scroll towards front');next.setAttribute('aria-label','Scroll towards rear');
    nav.append(jump,prev,next);tools.append(caption,nav);
    const track=el('div',undefined,'sr-cp-track');
    const direction=el('div',undefined,'sr-cp-direction');direction.append(el('span','← Leading end'),el('span','Rear end →'));
    const rake=el('div',undefined,'sr-cp-rake');rake.tabIndex=0;rake.setAttribute('aria-label','Coach formation, front to rear');
    const trainLine=el('div',undefined,'sr-cp-train-line');
    const info=el('div',undefined,'sr-cp-info');info.setAttribute('aria-live','polite');
    const elements=new Map();
    function select(id,scroll=false){
      const v=vehicles.find(x=>x.id===id);if(!v)return;
      selectedVehicle=id;
      for(const [key,b] of elements)b.setAttribute('aria-pressed',String(key===id));
      jump.value=v.engine?'':id;
      info.replaceChildren();
      const [,livName]=coachLivery(v,t);
      const ident=el('div',undefined,'sr-cp-selected-id');ident.append(el('strong',v.label),el('span',v.engine?'Locomotive':v.code));
      const description=el('div',undefined,'sr-cp-selected-description');
      const spec=v.design?' · '+v.design:'';
      description.append(
        el('strong',v.name+' · '+livName+spec),
        el('p',v.engine?(v.rear?'At the rear of the push-pull rake.':'At the leading end of the rake.'):'Coach '+v.position+' of '+t.coaches.length+' after the leading locomotive. '+(v.passenger?'Passenger coach.':'Not a passenger coach.'))
      );
      info.append(ident,description);
      if(scroll)elements.get(id)?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'});
    }
    for(const v of vehicles){
      const b=vehicle(v,t);elements.set(v.id,b);b.addEventListener('click',()=>select(v.id));trainLine.append(b);
    }
    rake.append(trainLine);track.append(direction,rake);
    section.append(tools,track,info);content.replaceChildren(journey,section);
    const maxScroll=()=>rake.scrollWidth-rake.clientWidth;
    const updateScroll=()=>{prev.disabled=rake.scrollLeft<=1;next.disabled=rake.scrollLeft>=maxScroll()-1;};
    rake.addEventListener('scroll',updateScroll,{passive:true});
    prev.addEventListener('click',()=>rake.scrollBy({left:-Math.max(180,rake.clientWidth*.75),behavior:'smooth'}));
    next.addEventListener('click',()=>rake.scrollBy({left:Math.max(180,rake.clientWidth*.75),behavior:'smooth'}));
    jump.addEventListener('change',()=>{if(jump.value)select(jump.value,true);});
    rake.scrollLeft=previousScroll;updateScroll();
    select(selectedVehicle||vehicles.find(v=>v.passenger)?.id||frontId);
  }
  async function load(){
    if(!dialog.open)return;
    const request=++sequence,selected=choice.value;
    refresh.disabled=true;
    if(!trains.length)status.textContent='Loading coach positions…';
    try{
      const response=await fetch('/api/public/coach-positions',{cache:'no-store'});
      if(!response.ok)throw Error('Coach positions are unavailable (HTTP '+response.status+'). Please refresh.');
      const data=await response.json();
      if(request!==sequence||!dialog.open)return;
      if(!Array.isArray(data.trains))throw Error('Unexpected coach positions response. Please refresh.');
      trains=data.trains;
      choice.replaceChildren();
      if(!trains.length){
        const empty=el('option','No trains configured');empty.value='';choice.append(empty);
      }else{
        for(const t of trains){const opt=el('option',t.id+' · '+t.name);opt.value=String(t.id);choice.append(opt);}
        choice.value=trains.some(t=>String(t.id)===selected)?selected:String(trains[0].id);
      }
      choice.disabled=!trains.length;
      status.textContent=trains.length?trains.length+' trains · Updated '+new Date(data.updatedAt||Date.now()).toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata'})+' IST':'No trains configured yet.';
      warning.textContent=data.notice||warning.textContent;
      render();
    }catch(error){
      if(request===sequence&&dialog.open){status.textContent=error.message||'Could not load coach positions.';if(!trains.length){choice.disabled=true;content.replaceChildren();}}
    }finally{if(request===sequence)refresh.disabled=false;}
  }
  function reset(){trains=[];selectedVehicle='';renderedTrain='';renderedFormation='';choice.replaceChildren();choice.disabled=true;content.replaceChildren();}
  launch.addEventListener('click',()=>{
    if(dialog.open)return;
    reset();dialog.dataset.theme=document.documentElement?.dataset?.theme==='dark'?'dark':'light';
    dialog.showModal();void load();clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)void load();},30000);
  });
  close.addEventListener('click',()=>dialog.close());
  choice.addEventListener('change',()=>{selectedVehicle='';render({force:true});content.querySelector('.sr-cp-rake')?.scrollTo({left:0});});
  refresh.addEventListener('click',load);
  dialog.addEventListener('close',()=>{clearInterval(timer);sequence++;});
})();
