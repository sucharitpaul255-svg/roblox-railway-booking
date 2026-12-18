// Swift Rail booking note + single PNR delete · verified full-file update · 2026-11-18
// Swift Rail — Integrated Admin Portal
// Complete replacement for public/public-upgrade.js
(() => {
  'use strict';
  if (window.__swiftIntegratedAdmin) return;
  window.__swiftIntegratedAdmin = true;
  window.SWIFT_RAIL_UI_VERSION = '25.7-legacy-ttc-cleanup';
  window.SWIFT_RAIL_TRAIN_FIX_VERSION = '13.7-one-click-remove';
  document.documentElement.dataset.swiftRailUiVersion = '19.0';

  const $ = id => document.getElementById(id);
  const el = (tag, text, cls = '') => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = String(text);
    if (cls) n.className = cls;
    return n;
  };
  const css = el('style');
  css.textContent = `
    #srv2-bar { display:none!important; }
    #sr-panel { color:var(--sr-ui-ink); font:14px var(--body,system-ui,sans-serif); }
    #sr-panel * { box-sizing:border-box; }
    #sr-panel .sr-layout { display:grid; grid-template-columns:218px minmax(0,1fr); gap:20px; align-items:start; }
    #sr-panel .sr-nav { display:flex; flex-direction:column; gap:6px; position:sticky; top:0; padding:10px; border-radius:16px; background:var(--sr-ui-card); border:1px solid var(--sr-ui-line); }
    #sr-panel button { cursor:pointer; border:1px solid var(--sr-ui-line); padding:9px 15px !important; min-height:40px !important; border-radius:10px !important; background:var(--sr-ui-control); color:var(--sr-ui-ink); font:700 13px/1.25 var(--display,var(--body,system-ui,sans-serif)) !important; letter-spacing:.01em; display:inline-flex; align-items:center; justify-content:center; gap:7px; box-shadow:0 2px 6px rgba(2,6,23,.10); transition:transform .16s ease,box-shadow .18s ease,background-color .18s ease,border-color .18s ease,filter .18s ease; }
    #sr-panel button:hover:not(:disabled) { transform:translateY(-1px); border-color:var(--sr-ui-focus); box-shadow:0 6px 16px rgba(2,6,23,.18); }
    #sr-panel button:active:not(:disabled) { transform:translateY(0); }
    #sr-panel button:disabled { cursor:not-allowed; opacity:.5; transform:none !important; box-shadow:none !important; }
    #sr-panel button.selected,#sr-panel button.primary { background:linear-gradient(135deg,var(--sr-ui-primary) 0%,var(--accent-strong,#c44412) 100%); border-color:var(--sr-ui-primary); color:var(--sr-ui-primary-text); box-shadow:0 6px 18px rgba(217,83,30,.28); }
    #sr-panel button.primary:hover:not(:disabled),#sr-panel button.selected:hover:not(:disabled) { filter:brightness(1.07); box-shadow:0 9px 22px rgba(217,83,30,.38); }
    #sr-panel button.danger { background:linear-gradient(135deg,#dc2626 0%,#a91c1c 100%); border-color:#ef4444; color:#fff; box-shadow:0 5px 15px rgba(185,28,28,.26); }
    #sr-panel button.danger:hover:not(:disabled) { filter:brightness(1.09); border-color:#f87171; box-shadow:0 8px 20px rgba(185,28,28,.38); }
    #sr-panel .sr-nav button { text-align:left; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:11px 13px; border-radius:11px; border-color:transparent; background:transparent; }
    #sr-panel .sr-nav button:hover:not(.selected) { background:var(--sr-ui-hover); border-color:var(--sr-ui-line); }
    #sr-panel .sr-nav button .sr-nav-badge { font-size:10px; font-weight:700; opacity:.75; padding:2px 6px; border-radius:99px; background:var(--sr-ui-hover); color:var(--sr-ui-ink); }
    #sr-panel .sr-nav button.selected .sr-nav-badge { background:rgba(0,0,0,.18); color:inherit; opacity:1; }
    #sr-panel .sr-subtabs { display:flex; flex-wrap:wrap; gap:6px; padding:6px; margin:0 0 16px; border-radius:13px; background:var(--sr-ui-card); border:1px solid var(--sr-ui-line); }
    #sr-panel .sr-subtabs button { flex:1 1 auto; text-align:center; padding:8px 13px; border-radius:9px; border:1px solid transparent; background:transparent; font-size:12.5px; font-weight:700; color:var(--sr-ui-muted); }
    #sr-panel .sr-subtabs button:hover:not(.selected) { color:var(--sr-ui-ink); background:var(--sr-ui-control); }
    #sr-panel .sr-subtabs button.selected { background:var(--sr-ui-primary); color:var(--sr-ui-primary-text); border-color:var(--sr-ui-primary); box-shadow:0 4px 12px rgba(217,83,30,.22); }
    #sr-panel .sr-card { margin:10px 0; border:1px solid var(--sr-ui-line); border-radius:14px; background:var(--sr-ui-card); padding:15px 16px; }
    #sr-panel .sr-actions { display:flex; gap:8px; flex-wrap:wrap; margin:12px 0; align-items:center; }
    #sr-panel .sr-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:12px; }
    #sr-panel .sr-field { display:flex; flex-direction:column; gap:5px; margin:8px 0; font-size:12px; font-weight:650; }
    #sr-panel .sr-field input,#sr-panel .sr-field select,#sr-panel .sr-field textarea { width:100%; min-width:0; padding:10px 12px; border-radius:10px; border:1px solid var(--sr-ui-line); background:var(--sr-ui-control); color:var(--sr-ui-ink); font:14px var(--body,system-ui,sans-serif); }
    #sr-panel .sr-field input[type=checkbox] { width:18px !important; height:18px !important; flex:0 0 18px; margin:0; accent-color:var(--sr-ui-primary); cursor:pointer; }
    #sr-panel [hidden], #sr-panel .sr-check-field[hidden] { display:none !important; }
    #sr-panel .sr-check-field { display:flex !important; flex-direction:row !important; align-items:center !important; justify-content:flex-start !important; gap:11px !important; padding:11px 14px; margin:8px 0; border-radius:11px; border:1px solid var(--sr-ui-line); background:var(--sr-ui-control); cursor:pointer; text-transform:none !important; letter-spacing:normal !important; font:600 13.5px/1.4 var(--body,system-ui,sans-serif) !important; color:var(--sr-ui-ink) !important; transition:border-color .18s ease,background-color .18s ease,box-shadow .18s ease; }
    #sr-panel .sr-check-field:hover { border-color:var(--sr-ui-focus); }
    #sr-panel .sr-check-field:has(input:checked) { border-color:var(--sr-ui-primary); box-shadow:0 0 0 2px rgba(255,133,66,.16); }
    #sr-panel .sr-check-field .sr-check-text { flex:1; min-width:0; }
    #sr-panel .sr-range-row { display:flex; align-items:center; gap:12px; flex-wrap:wrap; margin:8px 0 4px; }
    #sr-panel .sr-range-row input[type=range] { flex:1 1 180px; min-width:140px; height:6px; cursor:pointer; accent-color:var(--sr-ui-primary); }
    #sr-panel .sr-range-pill { font:700 12px/1 var(--mono,ui-monospace,monospace); padding:6px 10px; border-radius:8px; background:var(--sr-ui-primary); color:var(--sr-ui-primary-text); min-width:74px; text-align:center; }
    #sr-panel .sr-preset-row { display:flex; gap:6px; flex-wrap:wrap; margin:6px 0 2px; }
    #sr-panel .sr-preset-row button { min-height:30px !important; padding:5px 10px !important; font-size:11.5px !important; border-radius:8px !important; }
    #sr-panel .sr-match-badge { display:inline-flex; align-items:center; gap:5px; padding:4px 9px; border-radius:99px; font:700 11px/1.2 var(--mono,ui-monospace,monospace); }
    #sr-panel .sr-match-badge.good { background:var(--sr-ui-good-bg); color:var(--sr-ui-good); }
    #sr-panel .sr-match-badge.warn { background:var(--sr-ui-warn-bg); color:var(--sr-ui-warn); }
    #sr-panel .sr-match-badge.bad { background:var(--sr-ui-error-bg); color:var(--sr-ui-error); }
    #sr-panel .sr-match-badge.info { background:var(--sr-ui-info-bg); color:var(--sr-ui-info); }
    #sr-panel .sr-field textarea { min-height:80px; }
    #sr-panel .sr-note { color:var(--sr-ui-muted); font-size:12.5px; }
    #sr-panel .sr-error { color:var(--sr-ui-error); background:var(--sr-ui-error-bg); padding:11px 13px; border-radius:10px; margin:10px 0; border:1px solid rgba(180,35,44,.25); }
    #sr-panel .sr-good { color:var(--sr-ui-good); background:var(--sr-ui-good-bg); padding:11px 13px; border-radius:10px; margin:10px 0; border:1px solid rgba(13,122,82,.25); }
    #sr-panel .sr-seats { display:grid; grid-template-columns:repeat(8,minmax(30px,1fr)); gap:5px; margin:12px 0; }
    #sr-panel .sr-seats button { padding:10px 2px; background:#e1f4e9; }
    #sr-panel .sr-seats button[aria-pressed=true] { background:#1b66ac; color:white; }
    #sr-panel .sr-seats button:disabled { background:#f2cdcd; color:#8e3131; }
    #sr-panel .sr-content { min-width:0; }
    @media(max-width:700px) {
      #sr-panel .sr-layout { grid-template-columns:1fr; }
      #sr-panel .sr-nav { flex-direction:row; overflow-x:auto; }
      #sr-panel .sr-nav button { white-space:nowrap; }
      #sr-panel .sr-seats { grid-template-columns:repeat(6,minmax(28px,1fr)); }
    }
  `;
  css.textContent += `
    #sr-panel .sr-nav button { transition: transform .15s ease,background .15s ease,box-shadow .15s ease; }
    #sr-panel .sr-nav button:hover { transform:translateX(3px);box-shadow:0 3px 9px #17376522; }
    #sr-panel .sr-card { animation:srCardIn .22s ease both;transition:transform .15s ease,box-shadow .15s ease; }
    #sr-panel .sr-card:hover { transform:translateY(-2px);box-shadow:0 5px 16px #122d4d14; }
    #sr-panel .sr-content { animation:srPanelIn .22s ease both; }
    #sr-panel .sr-coach-card { min-width:0; }
    #sr-panel .sr-coach-preview {font:600 12px system-ui;color:#305b81;word-break:break-word;margin:7px 0}
    #sr-panel .sr-seats button {font-size:11px;display:grid;gap:1px;min-height:49px;align-content:center}
    #sr-panel .sr-seats button small {font-size:9px;opacity:.8}
    #sr-panel .sr-seat-key {font-size:12px;color:#536477;padding:6px 0}
    @keyframes srPanelIn {from{opacity:.55;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
    @keyframes srCardIn {from{opacity:.5;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
    @media(prefers-reduced-motion:reduce){#sr-panel .sr-card,#sr-panel .sr-content{animation:none}#sr-panel button{transition:none}}
    #sr-panel .sr-dest-preview {display:block;width:100%;height:132px;object-fit:cover;border-radius:10px;background:linear-gradient(120deg,#3a77a8,#f6ae59);margin:7px 0}
    #sr-panel .sr-image-status {font-size:12px;font-weight:600;color:#47617c}
  `;

  css.textContent += `
    /* The train visual is an unframed illustration, not a card or animation. */
    .hero-art.sr-image-hero {
      display:flex!important; position:relative; align-items:center;justify-content:center;
      min-height:340px!important; padding:0!important; margin:0!important;
      border:0!important; border-radius:0!important; box-shadow:none!important;
      background:radial-gradient(ellipse at 52% 52%,rgba(255,240,224,.64),transparent 72%)!important;
      overflow:visible!important; isolation:isolate;
    }
    .hero-art.sr-image-hero::before,.hero-art.sr-image-hero::after {content:none!important;display:none!important;}
    .hero-art.sr-image-hero .sr-train-illustration {
      display:block;width:min(100%,660px);height:410px;object-fit:cover;object-position:center;
      border:0!important;border-radius:0!important;box-shadow:none!important;
      -webkit-mask-image:radial-gradient(ellipse 76% 76% at 50% 50%,#000 58%,transparent 98%);
      mask-image:radial-gradient(ellipse 76% 76% at 50% 50%,#000 58%,transparent 98%);
      filter:saturate(1.04) contrast(1.02);
    }
    :root[data-theme="dark"] .hero-art.sr-image-hero {
      background:radial-gradient(ellipse at 53% 47%,rgba(39,72,106,.6),transparent 74%)!important;
    }
    :root[data-theme="dark"] .hero-art.sr-image-hero .sr-train-illustration {
      filter:saturate(.82) brightness(.79) contrast(1.12);
    }
    :root[data-theme="light"] .hero-art.sr-image-hero .sr-train-illustration {
      filter:saturate(1.06) brightness(1.025);
    }
    #pauseMotion {display:none!important;}
    :root[data-theme="dark"] #sr-panel>h2,
    :root[data-theme="dark"] #sr-content>h3 {color:#EAF3FF!important;}
    :root[data-theme="light"] #sr-panel>h2,
    :root[data-theme="light"] #sr-content>h3 {color:#15375C!important;}
    @media(max-width:650px){
      .hero-art.sr-image-hero{min-height:270px!important;}
      .hero-art.sr-image-hero .sr-train-illustration{height:300px;width:100%;}
    }
  `;

  css.textContent += `
    /* V9: unframed, text-free illustrated Indian train. Native page theme shows through alpha. */
    .hero-art.sr-image-hero {
      background:none!important;box-shadow:none!important;border:none!important;
      border-radius:0!important;min-height:unset!important;padding:0!important;
      overflow:visible!important;display:flex!important;align-items:flex-end!important;
      justify-content:center!important;
    }
    .hero-art.sr-image-hero .sr-train-illustration {
      width:min(100%,740px)!important;height:auto!important;max-height:440px!important;
      object-fit:contain!important;object-position:center bottom!important;
      mask:none!important;-webkit-mask-image:none!important;
      background:none!important;border:none!important;box-shadow:none!important;
      border-radius:0!important;filter:saturate(1.02) brightness(1.015)!important;
    }
    :root[data-theme="dark"] .hero-art.sr-image-hero,
    [data-theme="dark"] .hero-art.sr-image-hero {
      background:none!important;
    }
    :root[data-theme="dark"] .hero-art.sr-image-hero .sr-train-illustration,
    [data-theme="dark"] .hero-art.sr-image-hero .sr-train-illustration {
      filter:brightness(.78) contrast(1.14) saturate(.91)!important;
    }
    :root[data-theme="light"] .hero-art.sr-image-hero .sr-train-illustration {
      filter:brightness(1.02) saturate(1.05)!important;
    }
    /* V9: one visible focus outline per station field (avoid nested double boxes). */
    #searchForm .station-field input,
    #searchForm .station-field input:hover,
    #searchForm .station-field input:focus,
    #searchForm input#from,
    #searchForm input#to,
    #searchForm input#from:focus,
    #searchForm input#to:focus {
      outline:none!important;box-shadow:none!important;
      border:0!important;border-radius:0!important;background:transparent!important;
    }
    #searchForm .station-field:focus-within {
      outline:2px solid #D96922!important;outline-offset:1px;
      border-radius:12px;box-shadow:none!important;
    }
    #sr-panel .sr-archive-menu[hidden] { display:none!important; }
    #sr-panel .sr-archive-menu { margin:10px 0; padding:12px 14px;
      border:1px solid #ddb797;background:#fff2e7;border-radius:12px; }
    @media(max-width:650px){
      .hero-art.sr-image-hero { min-height:210px!important; }
      .hero-art.sr-image-hero .sr-train-illustration { max-height:300px!important; }
    }
  `;

  css.textContent += `
    /* V10: the hero is an admin-managed URL image, never a hardcoded scene. */
    .hero-art.sr-managed-hero {background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important;min-height:0!important;}
    .hero-art.sr-managed-hero.sr-hero-empty {display:none!important;}
    .hero-art.sr-managed-hero .sr-hero-custom-img {display:block;width:min(100%,750px);max-height:440px;height:auto;object-fit:contain;border:0;box-shadow:none;background:none;}
    :root[data-theme='dark'] .hero-art.sr-managed-hero .sr-hero-custom-img {filter:brightness(.84) saturate(.94);}
    :root[data-theme='light'] .hero-art.sr-managed-hero .sr-hero-custom-img {filter:none;}
    .hero:has(.hero-art.sr-hero-empty) {grid-template-columns:minmax(0,1fr)!important;}
    #sr-panel .sr-dest-preview[hidden] {display:none!important;}
    .destination-grid .destination.sr-v10-destination:not(.sr-photo-card) {background:#e7edee!important;}
    .destination-grid .destination.sr-v10-destination:not(.sr-photo-card) .destination-bottom {color:#16385e;}
    .sr-popular-panel {position:fixed;z-index:99999;background:#fff7ee;border:1px solid #e3ba94;box-shadow:0 20px 45px #132b4a40;border-radius:14px;padding:9px;max-height:350px;overflow:auto;color:#15375c;box-sizing:border-box;}
    .sr-popular-heading {font:800 11px system-ui;letter-spacing:.09em;color:#9a6041;margin:7px 9px 8px;}
    .sr-popular-choice {display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;border:0;background:transparent;color:#173653;padding:10px 12px;text-align:left;border-radius:8px;font:600 13px system-ui;cursor:pointer;}
    .sr-popular-choice:hover,.sr-popular-choice:focus-visible {background:#dce5f2;outline:none;}
    .sr-popular-choice small {font-size:11px;color:#8e6e59;white-space:nowrap;}
    .sr-popular-empty {padding:8px 10px;font:13px system-ui;color:#6b7a8d;}
    :root[data-theme='dark'] .sr-popular-panel {background:#182941;color:#ebf4ff;border-color:#355274;}
    :root[data-theme='dark'] .sr-popular-choice {color:#edf6ff;}
    :root[data-theme='dark'] .sr-popular-choice:hover {background:#254563;}
  `;
  css.textContent += `
    #sr-panel .sr-route-section { margin:19px 0 24px; padding:19px; border:2px solid #e7a76e; border-radius:15px; background:linear-gradient(120deg,#fff8ef,#fff1e0); box-shadow:0 5px 18px #a4571e13; }
    #sr-panel .sr-route-section h3 { margin:0 0 8px; font-size:20px; color:#153965; }
    #sr-panel .sr-route-summary { display:block; padding:10px 12px; border-radius:9px; color:#143c68; background:#e6f0ff; font-weight:700; font-size:13px; margin:12px 0; overflow-wrap:anywhere; }
    #sr-panel .sr-route-section .sr-stop-rows { display:grid; gap:10px; }
    #sr-panel .sr-route-section .sr-card { background:#fffaf4; }
    #sr-panel .sr-route-section .sr-add-stop { border-color:#153965; background:#153965; color:#fff; padding:12px 17px; font-size:14px; }
    #sr-panel .sr-route-version { color:#687991; font:600 11px system-ui; margin:3px 0 12px; }

  `;
  css.textContent += `
    /* Rich destination descriptions. Expand cards so text is never clipped. */
    .destination-grid .destination.sr-rich-card {
      display:flex!important; flex-direction:column!important; justify-content:flex-end!important;
      height:auto!important; min-height:320px!important; overflow:hidden;
      padding:58px 17px 17px!important; text-align:left;
    }
    .destination-grid .destination.sr-rich-card .destination-bottom {
      position:relative!important; bottom:auto!important; left:auto!important;
      right:auto!important; width:100%!important; min-width:0; margin-top:auto;
    }
    .destination-grid .destination.sr-rich-card .destination-bottom>strong {
      font:800 clamp(20px,1.85vw,28px)/1.2 Manrope,system-ui,sans-serif!important;
      overflow-wrap:anywhere; text-shadow:0 2px 10px #07152485;
    }
    .destination-grid .destination.sr-rich-card .sr-rich-description {
      display:block; opacity:1!important; white-space:normal;
      overflow:visible!important; overflow-wrap:anywhere; word-break:normal;
      font:500 13px/1.55 Manrope,system-ui,sans-serif; letter-spacing:normal;
      color:#fff; padding:10px 11px; margin-top:10px;
      background:linear-gradient(125deg,#0b2348db,#0c2942b3);
      border:1px solid #ffffff3b; border-radius:10px;
    }
    .destination-grid .destination.sr-rich-card .sr-rich-description p {margin:0 0 7px;line-height:1.55}
    .destination-grid .destination.sr-rich-card .sr-rich-description p:last-child {margin-bottom:0}
    .destination-grid .destination.sr-rich-card .sr-rich-description strong,
    .destination-grid .destination.sr-rich-card .sr-rich-description em {
      display:inline!important; font:inherit!important; color:inherit;
    }
    .destination-grid .destination.sr-rich-card .sr-rich-description strong {font-weight:850!important}
    .destination-grid .destination.sr-rich-card .sr-rich-description em {font-style:italic!important}
    .destination-grid .destination.sr-rich-card .destination-top {z-index:3}
    .destination-grid .destination.sr-rich-card:not(.sr-photo-card) .destination-bottom>strong {
      color:#153965!important;text-shadow:none;
    }
    @media(max-width:700px){
      .destination-grid .destination.sr-rich-card .destination-bottom>strong {font-size:23px!important}
    }
  `;

  // Explicit native form-control color schemes avoid white-on-white selected
  // rows in Firefox/Chromium on dark Windows themes. Cover admin, search,
  // booking wizard, seat map and all future standard select elements.
  // Keep light mode independently legible instead of relying on OS colors.
  css.textContent += `
    :root[data-theme="dark"] select {
      color-scheme:dark!important;
      background-color:#182d49!important;
      color:#f5f9ff!important;
      border-color:#6a89b3!important;
    }
    :root[data-theme="dark"] select option,
    :root[data-theme="dark"] select optgroup {
      background-color:#182b46!important;
      color:#f5f9ff!important;
      color-scheme:dark!important;
    }
    :root[data-theme="dark"] select option:checked,
    :root[data-theme="dark"] select option:focus,
    :root[data-theme="dark"] select option:hover {
      background-color:#3777b9!important;
      color:#ffffff!important;
      box-shadow:inset 0 0 0 100vmax #3777b9;
    }
    :root[data-theme="dark"] select:focus-visible {
      outline:2px solid #83c6fc!important;
      outline-offset:2px;
    }
    :root[data-theme="dark"] #sr-panel .sr-field input:not([type=checkbox]),
    :root[data-theme="dark"] #sr-panel .sr-field textarea,
    :root[data-theme="dark"] #sr-panel .sr-field select,
    :root[data-theme="dark"] #sr-booking-wizard .srw-field input,
    :root[data-theme="dark"] #sr-booking-wizard .srw-field select {
      background-color:#182d49!important;
      color:#f5f9ff!important;
      border-color:#6a89b3!important;
      caret-color:#f5f9ff;
    }
    :root[data-theme="dark"] #sr-panel .sr-field input::placeholder,
    :root[data-theme="dark"] #sr-panel .sr-field textarea::placeholder,
    :root[data-theme="dark"] #sr-booking-wizard .srw-field input::placeholder {
      color:#b3c8de!important;
      opacity:1;
    }
    :root[data-theme="dark"] input::selection,
    :root[data-theme="dark"] textarea::selection {
      background:#3d7fc0!important;
      color:#ffffff!important;
    }
    :root[data-theme="light"] select {color-scheme:light!important;}
    :root[data-theme="light"] select option,
    :root[data-theme="light"] select optgroup {
      background-color:#f2f5f9!important;
      color:#1b3154!important;
      color-scheme:light!important;
    }
    :root[data-theme="light"] select option:checked {
      background-color:#275c98!important;
      color:#ffffff!important;
    }
  `;

  css.textContent += `
  /* V24.5 — visual-only theme tokens. The site's selected theme, not OS
     preference, controls every component. Keep semantic status colours paired
     with their own background and preserve the fixed Discord/card artwork. */
  :root {
    --sr-ui-ink:#0c192c;--sr-ui-muted:#41536b;--sr-ui-card:#e8edf5;
    --sr-ui-control:#f4f7fb;--sr-ui-hover:#d8e1ee;--sr-ui-line:#bcc8da;
    --sr-ui-primary:#d9531e;--sr-ui-primary-text:#ffffff;--sr-ui-focus:#d9531e;
    --sr-ui-good:#0d7a52;--sr-ui-good-bg:#d3f2e5;
    --sr-ui-error:#b4232c;--sr-ui-error-bg:#fde4e6;
    --sr-ui-warn:#8a4b08;--sr-ui-warn-bg:#fcecd4;
    --sr-ui-info:#174276;--sr-ui-info-bg:#ddebfb;--sr-ui-info-line:#93b6df;
    --sr-ui-violet:#434da3;--sr-ui-violet-bg:#e6e9fb;
    --sr-ui-disabled:#64748b;--sr-ui-disabled-bg:#dde3ec;
  }
  :root[data-theme="dark"] {
    color-scheme:dark;
    --sr-ui-ink:#f1f5f9;--sr-ui-muted:#94a3b8;--sr-ui-card:#131d31;
    --sr-ui-control:#0c1322;--sr-ui-hover:#1e2d48;--sr-ui-line:#2d3f5e;
    --sr-ui-primary:#ff8542;--sr-ui-primary-text:#0b101b;--sr-ui-focus:#ff9b62;
    --sr-ui-good:#34d399;--sr-ui-good-bg:#0d2f27;
    --sr-ui-error:#fca5a5;--sr-ui-error-bg:#3f1b24;
    --sr-ui-warn:#fdba74;--sr-ui-warn-bg:#3b2615;
    --sr-ui-info:#93c5fd;--sr-ui-info-bg:#142847;--sr-ui-info-line:#3b5d8f;
    --sr-ui-violet:#c4b5fd;--sr-ui-violet-bg:#272447;
    --sr-ui-disabled:#64748b;--sr-ui-disabled-bg:#182235;
  }
  :root[data-theme="light"]{color-scheme:light}
  .sr-ui-button:not(.primary):not(.danger):not(.selected) {
    appearance:none; background:var(--sr-ui-control);color:var(--sr-ui-ink);
    border:1px solid var(--sr-ui-line);border-radius:9px;
    padding:10px 14px;min-height:40px;font:650 13px/1.4 var(--body,system-ui);
    cursor:pointer;
  }
  .sr-ui-button:not(.primary):not(.danger):not(.selected):hover:not(:disabled){background:var(--sr-ui-hover)}
  #modalContent .ticket-actions .sr-chart-refresh {
    display:inline-flex;align-items:center;justify-content:center;gap:8px;
    flex:0 1 auto;min-height:55px;padding:12px 16px;border-radius:10px;
    font:650 14px/1.4 var(--body,system-ui);text-align:center;white-space:normal;
    background:var(--sr-ui-control);color:var(--sr-ui-ink);border:1px solid var(--sr-ui-line);
  }
  #modalContent .ticket-actions .sr-chart-refresh:hover:not(:disabled){background:var(--sr-ui-hover);border-color:var(--sr-ui-focus)}
  #modalContent .ticket-box .sr-chart-refresh{display:inline-flex;align-items:center;justify-content:center;margin-top:12px;min-height:44px}
  :root[data-theme="light"] #modalContent .ticket-actions button:disabled{opacity:1;background:var(--sr-ui-disabled-bg);color:var(--sr-ui-disabled);border:1px solid var(--sr-ui-line);cursor:not-allowed}
  :root[data-theme="light"] #modalContent .ticket-actions .danger:not(:disabled){color:var(--sr-ui-error)}
  :root[data-theme="dark"] #editError{color:var(--sr-ui-error)!important}
  #modalContent .ticket-actions .sr-chart-refresh::before{content:'↻';font-size:20px;line-height:1;font-weight:700}
  #modalContent .ticket-actions{align-items:stretch}
  .sr-chart-refresh:disabled,.sr-ui-button:disabled{cursor:not-allowed;transform:none}
  @media(max-width:560px){#modalContent .ticket-actions .sr-chart-refresh{flex:1 1 100%;min-height:48px}}
  #sr-panel .sr-route-section{background:var(--sr-ui-card);border-color:var(--sr-ui-line)}
  #sr-panel .sr-route-section h3{color:var(--sr-ui-ink)}
  #sr-panel .sr-route-section .sr-card{background:var(--sr-ui-control);color:var(--sr-ui-ink)}
  #sr-panel .sr-route-summary{background:var(--sr-ui-info-bg);color:var(--sr-ui-info)}
  :root[data-theme="dark"] #sr-panel,
  :root[data-theme="dark"] #sr-booking-wizard{color:var(--sr-ui-ink)}
  :root[data-theme="dark"] #sr-panel .sr-card{background:var(--sr-ui-card);border-color:var(--sr-ui-line)}
  :root[data-theme="dark"] #sr-panel .sr-route-section .sr-card{background:var(--sr-ui-control)}
  :root[data-theme="dark"] #sr-panel .sr-note,
  :root[data-theme="dark"] #sr-panel .sr-seat-key,
  :root[data-theme="dark"] #sr-panel .sr-coach-preview,
  :root[data-theme="dark"] #sr-panel .sr-image-status,
  :root[data-theme="dark"] #sr-panel .sr-route-version{color:var(--sr-ui-muted)}
  :root[data-theme="dark"] #sr-panel .sr-error{background:var(--sr-ui-error-bg);color:var(--sr-ui-error)}
  :root[data-theme="dark"] #sr-panel .sr-good{background:var(--sr-ui-good-bg);color:var(--sr-ui-good)}
  :root[data-theme="dark"] #sr-panel button,
  :root[data-theme="dark"] #sr-booking-wizard button,
  :root[data-theme="dark"] .sr-crop-v2-window button{background:var(--sr-ui-control);color:var(--sr-ui-ink);border-color:var(--sr-ui-line)}
  :root[data-theme="dark"] #sr-panel button:not(:disabled):hover,
  :root[data-theme="dark"] #sr-booking-wizard button:not(:disabled):hover,
  :root[data-theme="dark"] .sr-crop-v2-window button:not(:disabled):hover{background:var(--sr-ui-hover)}
  :root[data-theme="dark"] #sr-panel button.primary,
  :root[data-theme="dark"] #sr-panel button.selected,
  :root[data-theme="dark"] #sr-panel .sr-route-section .sr-add-stop,
  :root[data-theme="dark"] #sr-booking-wizard button.primary,
  :root[data-theme="dark"] .sr-crop-v2-window button.primary{background:var(--sr-ui-primary);color:var(--sr-ui-primary-text);border-color:var(--sr-ui-primary)}
  :root[data-theme="dark"] #sr-panel button.danger{background:#8e3039;color:#fff3f3;border-color:#d87983}
  :root[data-theme="dark"] #sr-panel button.primary:hover:not(:disabled),
  :root[data-theme="dark"] #sr-panel button.selected:hover:not(:disabled),
  :root[data-theme="dark"] #sr-booking-wizard button.primary:hover:not(:disabled),
  :root[data-theme="dark"] .sr-crop-v2-window button.primary:hover:not(:disabled){background:#ffc18c;color:#24170f}
  :root[data-theme="dark"] #sr-panel button.danger:hover:not(:disabled){background:#a83b47}
  :root[data-theme="dark"] #sr-panel .sr-seats button{background:var(--sr-ui-good-bg);color:var(--sr-ui-good);border-color:#548a70}
  :root[data-theme="dark"] #sr-panel .sr-seats button:hover:not(:disabled):not([aria-pressed=true]){background:#214e41;color:var(--sr-ui-good)}
  :root[data-theme="dark"] #sr-panel .sr-seats button[aria-pressed=true]{background:#245a91;color:#fff;border-color:#9ccaff}
  :root[data-theme="dark"] #sr-panel .sr-seats button:disabled{background:var(--sr-ui-error-bg);color:var(--sr-ui-error);border-color:#b76a76;opacity:1}
  :root[data-theme="dark"] #sr-booking-wizard .srw-step{background:var(--sr-ui-card);color:var(--sr-ui-muted)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-step.active{background:var(--sr-ui-primary);color:var(--sr-ui-primary-text)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-step.done{background:var(--sr-ui-good-bg);color:var(--sr-ui-good)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-captcha{background:repeating-linear-gradient(110deg,#192e49 0 9px,#263c57 10px 12px);color:#f0f4fc;border-color:var(--sr-ui-line)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-notice{background:var(--sr-ui-warn-bg);color:var(--sr-ui-warn);border-color:#9b7444}
  :root[data-theme="dark"] #sr-booking-wizard .srw-error{background:var(--sr-ui-error-bg);color:var(--sr-ui-error)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-vikalp-box,
  :root[data-theme="dark"] #sr-booking-wizard .srw-boarding-help{background:var(--sr-ui-info-bg);color:var(--sr-ui-info);border-color:var(--sr-ui-info-line)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-vikalp-box small,
  :root[data-theme="dark"] #sr-booking-wizard .srw-readonly-grid label{color:var(--sr-ui-muted)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-payment label{background:var(--sr-ui-control);color:var(--sr-ui-ink);border-color:var(--sr-ui-line)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-payment label:has(input:checked){background:var(--sr-ui-info-bg);border-color:var(--sr-ui-focus);box-shadow:0 0 0 1px var(--sr-ui-focus)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-readonly-grid input{background:var(--sr-ui-control);color:var(--sr-ui-ink);border-color:var(--sr-ui-line)}
  :root[data-theme="dark"] #sr-booking-wizard .srw-track{background:var(--sr-ui-card)}
  :root[data-theme="dark"] .sr-crop-v2-window{background:var(--sr-ui-card);color:var(--sr-ui-ink);border-color:var(--sr-ui-line)}
  :root[data-theme="dark"] .sr-crop-v2-head strong{color:var(--sr-ui-ink)}
  :root[data-theme="dark"] .sr-crop-v2-help,:root[data-theme="dark"] .sr-crop-v2-message{color:var(--sr-ui-muted)}
  :root[data-theme="dark"] .coach-strip .sr-seat-map-side-by-side>.sr-map-launch,
  :root[data-theme="dark"] .sr-map-launch{background:var(--sr-ui-control)!important;color:#ffd0ab!important;border-color:#b97d51!important}
  :root[data-theme="dark"] .coach-strip .sr-seat-map-side-by-side>.sr-map-launch:hover,
  :root[data-theme="dark"] .coach-strip .sr-seat-map-side-by-side>.sr-map-launch:focus-visible,
  :root[data-theme="dark"] .sr-map-launch:hover{background:var(--sr-ui-hover)!important}
  :root[data-theme="dark"] .sr-seatmap-v2-dialog,:root[data-theme="dark"] .sr-map-dialog{background:var(--sr-ui-control);color:var(--sr-ui-ink)}
  :root[data-theme="dark"] :is(.sr-smv2-status,.sr-smv2-note,.sr-smv2-cabin-title,.sr-map-status,.sr-map-summary,.sr-map-cabin-name,.sr-map-note){color:var(--sr-ui-muted)}
  :root[data-theme="dark"] :is(.sr-smv2-summary,.sr-smv2-coach,.sr-smv2-cabin,.sr-smv2-doors,.sr-map-legend,.sr-map-cabin){background:var(--sr-ui-card);color:var(--sr-ui-ink);border-color:var(--sr-ui-line)}
  :root[data-theme="dark"] :is(.sr-smv2-tab,.sr-map-tab,.sr-map-coach){background:var(--sr-ui-control);color:var(--sr-ui-ink);border-color:var(--sr-ui-line)}
  :root[data-theme="dark"] :is(.sr-smv2-tab,.sr-map-tab,.sr-map-coach)[aria-pressed=true]{background:var(--sr-ui-primary);color:var(--sr-ui-primary-text);border-color:var(--sr-ui-primary)}
  :root[data-theme="dark"] :is(.sr-smv2-seat,.sr-map-seat){background:var(--sr-ui-good-bg);color:var(--sr-ui-good);border-color:#548a70}
  :root[data-theme="dark"] :is(.sr-smv2-seat,.sr-map-seat).booked{background:var(--sr-ui-error-bg);color:var(--sr-ui-error);border-color:#b76a76}
  :root[data-theme="dark"] .sr-map-aisle{background:repeating-linear-gradient(180deg,#344966,#344966 9px,#19273e 9px,#19273e 17px)}
  :root[data-theme="dark"] .coach-full .coach-seats{background:var(--sr-ui-error-bg);color:var(--sr-ui-error)}
  :root[data-theme="dark"] .coach-tile:disabled{opacity:1;cursor:not-allowed}
  :root[data-theme="dark"] .coach-tile.sr-departed .coach-seats{background:var(--sr-ui-error-bg);color:var(--sr-ui-error)}
  :root[data-theme="dark"] .coach-tile:disabled .coach-action{color:var(--sr-ui-muted)}
  :root[data-theme="dark"] :is(#sr-panel,#sr-booking-wizard,#modalContent) button:disabled:not(.coach-tile):not([aria-pressed]):not(.sr-smv2-seat):not(.sr-map-seat):not(.sr-seats button){
    opacity:1;background:var(--sr-ui-disabled-bg);color:var(--sr-ui-disabled);border-color:var(--sr-ui-line);cursor:not-allowed;box-shadow:none;
  }
  :root[data-theme="dark"] :is(#sr-panel,#sr-booking-wizard,#modalContent) :is(input,textarea):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]){
    background-color:var(--sr-ui-control);color:var(--sr-ui-ink);border-color:var(--sr-ui-line);caret-color:var(--sr-ui-ink);
  }
  :root[data-theme="dark"] input::file-selector-button{background:var(--sr-ui-card);color:var(--sr-ui-ink);border:1px solid var(--sr-ui-line);border-radius:6px;padding:6px 10px;cursor:pointer}
  :root[data-theme="dark"] :is(input,textarea)::placeholder{color:var(--sr-ui-muted);opacity:1}
  :root[data-theme="dark"] :is(input[type=checkbox],input[type=radio],input[type=range]){accent-color:#ffad69}
  :root[data-theme="dark"] :is(button,a,input,select,textarea,summary):focus-visible{outline:2px solid var(--sr-ui-focus);outline-offset:3px}
`;
  document.head.append(css);

  let session = null;
  let catalog = null;
  let limits = {};
  let coachTypes = {};
  let coachPlans = {};
  let trainStopPlans = {};
  let trainQueueLimits = {};
  let trainDates = {};
  let trainSignatures = {};
  let routeResultData = new Map();
  let displayedRouteQuery=null;
  // Display the same IST clock used for server-side admission. Use monotonic
  // elapsed time between synchronizations so local clock changes cannot
  // move an already-loaded departure cutoff.
  let clockSample=null;
  const clockNow=()=>clockSample?clockSample.epoch+(performance.now()-clockSample.sampledAt):Date.now();
  function sampleServerClock(epoch,roundTrip=0){
    if(Number.isFinite(epoch)&&epoch>0)clockSample={epoch:epoch+Math.max(0,roundTrip)/2,sampledAt:performance.now()};
  }
  const istClockFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const istDateFormat=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric'});
  const clockBox=el('div',undefined,'sr-live-ist-clock');
  const clockCaption=el('span','INDIAN STANDARD TIME','sr-live-ist-caption');
  const clockTime=el('span','--:--:--','sr-live-ist-time');
  const clockDate=el('span','','sr-live-ist-date');
  clockBox.setAttribute('aria-label','Indian Standard Time clock');
  clockBox.append(clockCaption,clockTime,clockDate);
  const clockStyle=el('style');
  clockStyle.textContent='.sr-live-ist-clock{display:flex;flex-direction:column;flex:0 0 auto;min-width:108px;gap:2px;align-items:center;padding:7px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);line-height:1.15;white-space:nowrap}.sr-live-ist-caption{font-size:8px;font-weight:700;letter-spacing:.05em;color:var(--muted)}.sr-live-ist-time{font-size:16px;font-weight:800;font-variant-numeric:tabular-nums;color:var(--ink)}.sr-live-ist-date{font-size:10px;color:var(--muted)}.coach-tile.sr-departed{cursor:not-allowed;opacity:.82}.coach-tile.sr-departed .coach-seats{background:transparent;color:var(--ink);font-size:11px;white-space:normal}@media(max-width:600px){.sr-live-ist-clock{min-width:90px;padding:5px 7px}.sr-live-ist-caption{font-size:7px}.sr-live-ist-time{font-size:13px}.sr-live-ist-date{font-size:9px}}';
  document.head.append(clockStyle);
  const headerActions=document.querySelector('.header-actions');
  if(headerActions)headerActions.prepend(clockBox);
  else document.querySelector('.header')?.append(clockBox);
  function hasDeparted(data,now=clockNow()){
    return data.stationStatus==='DEPARTED'||(!!clockSample&&Number.isFinite(data.departureAt)&&now>=data.departureAt);
  }
  function tickIST(){
    const now=clockNow();
    clockTime.textContent=istClockFormat.format(new Date(now))+' IST';
    clockDate.textContent=istDateFormat.format(new Date(now));
    clockBox.title=clockSample?'Server-synchronized Indian Standard Time (UTC+05:30)':'Device time converted to IST; waiting for server synchronization';
    let changed=false;
    for(const data of routeResultData.values()){
      if(data.stationStatus!=='DEPARTED'&&hasDeparted(data,now)){
        data.stationStatus='DEPARTED';changed=true;
      }
    }
    if(changed)decorateRouteCards();
  }
  async function syncIST(){
    try{
      const start=performance.now();
      const response=await fetch('/api/server-time',{cache:'no-store',credentials:'same-origin'});
      if(!response.ok)return;
      const data=await response.json();sampleServerClock(data.now,performance.now()-start);tickIST();
    }catch{}
  }
  tickIST();void syncIST();
  setInterval(tickIST,1000);
  setInterval(()=>{if(!document.hidden)void syncIST();},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){void syncIST();tickIST();}});

  let activeTab = 'overview';
  let version = 0;
  const bookingSearchState={trainId:'',date:'',q:'',page:1};

  function error(e) {
    console.error('Swift Rail Admin:', e);
    const target = $('sr-content');
    if (target) target.prepend(el('p', e?.message || String(e), 'sr-error'));
  }
  const btn = (label, task, cls = '') => {
    const b = el('button', label, cls);
    b.classList.add('sr-ui-button');
    b.type = 'button';
    b.addEventListener('click', () => Promise.resolve().then(task).catch(error));
    return b;
  };
  const row = (...items) => {
    const r = el('div', undefined, 'sr-actions');
    r.append(...items);
    return r;
  };
  const grid = (...items) => {
    const g = el('div', undefined, 'sr-grid');
    g.append(...items);
    return g;
  };
  const field = (label, value = '', kind = 'text') => {
    if (kind === 'checkbox') {
      const wrapper = el('label', undefined, 'sr-field sr-check-field');
      const input = el('input');
      input.type = 'checkbox';
      input.checked = !!value;
      wrapper.append(input, el('span', label, 'sr-check-text'));
      return { wrapper, input };
    }
    const wrapper = el('label', label, 'sr-field');
    const input = el(kind === 'textarea' ? 'textarea' : kind === 'select' ? 'select' : 'input');
    if (!['textarea', 'select'].includes(kind)) input.type = kind;
    if (kind !== 'select') input.value = value ?? '';
    wrapper.append(input);
    return { wrapper, input };
  };
  const selectField = (label, entries, chosen) => {
    const f = field(label, '', 'select');
    for (const item of entries) {
      const o = el('option', item.label ?? item.value);
      o.value = item.value;
      if (String(item.value) === String(chosen)) o.selected = true;
      f.input.append(o);
    }
    return f;
  };
  const showMessage = (target, message, good = false) =>
    target.prepend(el('p', message, good ? 'sr-good' : 'sr-error'));

  async function api(url, method = 'GET', data, timeoutMs = 0) {
    // Optional request timeout; existing booking requests retain their network behaviour.
    const controller = timeoutMs ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    let response;
    try {
      response = await fetch(url, {
        method, cache: 'no-store', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': session?.csrf || '' },
        body: data === undefined ? undefined : JSON.stringify(data),
        signal: controller?.signal
      });
    } catch (e) {
      if (controller?.signal.aborted) throw Error('Request timed out. Check website backend and InjectCloud logs, then retry.');
      throw e;
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
    let result;
    try { result = await response.json(); }
    catch { throw Error(`Server returned HTTP ${response.status} instead of JSON.`); }
    if (!response.ok) {
      if (response.status === 404 && url === '/api/admin/faq') {
        throw Error(`Backend API ${url} is missing (HTTP 404). Upload the matching full swift-upgrade.mjs backend file to the repository root and redeploy InjectCloud. Do NOT use the old catalog-wide FAQ save.`);
      }
      const error=Error(result.error || `Request failed (${response.status}).`);
      error.status=response.status;error.retryAfter=Number(response.headers.get('Retry-After'))||60;
      throw error;
    }
    return result;
  }
  async function refreshCatalog() {
    const [state, types] = await Promise.all([
      api('/api/admin/train-editor-state'),api('/api/coach-types')
    ]);
    catalog = state.catalog;
    limits = state.limits || {};
    trainSignatures = state.signatures || {};
    coachTypes = types.types || {};
    coachPlans = state.plans || {};
    trainStopPlans = state.stops || {};
    trainQueueLimits = {};
    trainDates = state.dates || {};
  }
  const stations = () => (catalog.stations || []).map(s => ({ value:s.name, label:`${s.fullName||s.name} (${s.code})` }));
  const coachNames = {
    SL:'Sleeper', '3A':'AC 3 Tier','3E':'AC 3 Tier Economy',
    '2A':'AC 2 Tier','1A':'AC First', CC:'AC Chair Car',
    EC:'Executive Chair Car','2S':'Second Sitting', EA:'Anubhuti',
    FC:'First Class', EV:'AC Vistadome', VS:'Non-AC Vistadome',
    GR3A:'Garib Rath AC 3 Tier', GRCC:'Garib Rath Chair Car'
  };
  const clock = (dep, minutes) => {
    const [h,m] = String(dep || '00:00').split(':').map(Number);
    const total = h * 60 + m + Number(minutes || 120);
    return `${String(Math.floor(total/60)%24).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
  };

  function shell() {
    const modal = $('modal');
    if (!modal || !$('modalContent')) throw Error('Original Admin Portal dialog was not found.');
    $('modalEyebrow').textContent = 'ADMIN PORTAL';
    modal.classList.add('admin-dialog');
    const root = el('div', undefined); root.id = 'sr-panel';
    root.append(el('h2', 'Swift Rail Control Centre'));
    const layout = el('div', undefined, 'sr-layout');
    const nav = el('aside', undefined, 'sr-nav'); nav.id = 'sr-nav';
    const content = el('section', undefined, 'sr-content sr-content'); content.id = 'sr-content';
    layout.append(nav, content); root.append(layout);
    $('modalContent').replaceChildren(root);
    if (!modal.open) modal.showModal();
  }
  const tabGroups = [
    { id: 'overview', label: 'Overview', items: [['overview', 'Overview']] },
    { id: 'fleet', label: 'Fleet & Network', items: [['trains', 'Trains'], ['stations', 'Stations']] },
    { id: 'bookings-hub', label: 'Bookings & Queue', items: [['bookings', 'All Bookings'], ['pending', 'Pending'], ['queue', 'RAC / WL'], ['auto-confirm', 'Auto Confirm']] },
    { id: 'controls', label: 'Controls & Charts', items: [['booking-status', 'OPEN / CLOSED'], ['regret-switchboard', 'REGRET'], ['automation', 'Chart Automation']] },
    { id: 'schedule', label: 'Timetable & Alerts', items: [['timetable', 'Timetable Import'], ['cycle-import', 'Cycle Import'], ['publish-schedule', 'Publish Schedule'], ['halt-time', 'Edit Halt Time'], ['train-booking-notice', 'Booking Notice'], ['whats-new', "What's New"]] },
    { id: 'site', label: 'Site & Content', items: [['destinations', 'Destinations'], ['faqs', 'FAQs'], ['meals', 'Meals'], ['settings', 'Settings']] },
    { id: 'audit', label: 'Audit Log', items: [['audit', 'Audit Log']] }
  ];
  const groupForTab = id => tabGroups.find(g => g.items.some(([itemId]) => itemId === id)) || tabGroups[0];
  function nav() {
    const target = $('sr-nav');
    if (!target) return;
    const currentGroup = groupForTab(activeTab);
    target.replaceChildren(...tabGroups.map(group => {
      const isSelected = group.id === currentGroup.id;
      const b = btn('', () => changeTab(group.items[0][0]), isSelected ? 'selected' : '');
      b.append(el('span', group.label));
      if (group.items.length > 1) b.append(el('span', String(group.items.length), 'sr-nav-badge'));
      return b;
    }));
  }
  function page(title) {
    const target = $('sr-content');
    if (!target) return null;
    const nodes = [];
    const currentGroup = groupForTab(activeTab);
    if (currentGroup && currentGroup.items.length > 1) {
      const bar = el('div', undefined, 'sr-subtabs');
      bar.setAttribute('role', 'tablist');
      for (const [id, label] of currentGroup.items) {
        bar.append(btn(label, () => changeTab(id), id === activeTab ? 'selected' : ''));
      }
      nodes.push(bar);
    }
    nodes.push(el('h3', title));
    target.replaceChildren(...nodes);
    return target;
  }
  async function launch() {
    shell();
    page('Verifying Discord administrator access…');
    try {
      session = await api('/api/me');
      if (!session.user) throw Error('Sign in with Discord first.');
      // The server independently verifies admin privileges on every admin endpoint.
      await refreshCatalog();
      await changeTab('overview');
    } catch (e) { error(e); }
  }
  async function changeTab(id) {
    activeTab = id;
    const request = ++version;
    nav();
    try {
      switch (id) {
        case 'overview': return overview();
        case 'stations': case 'trains': case 'destinations': case 'faqs': return collection(id);
        case 'settings': return settings();
        case 'meals': return meals();
        case 'bookings': return await bookings(false, request);
        case 'pending': return await bookings(true, request);
        case 'queue': return await reservationQueue(request);
        case 'regret-switchboard': return await regretSwitchboard(request);
        case 'booking-status': return await bookingStatus(request);
        case 'automation': return await chartAutomation(request);
        case 'timetable': return await timetableImport(request);
        case 'cycle-import': return await cycleImport(request);
        case 'publish-schedule': return await publishTrainSchedule(request);
        case 'train-booking-notice': return await trainBookingNotice(request);
        case 'whats-new': return await whatsNewUpdate(request);
        case 'halt-time': return await haltTimeEditor(request);
        case 'auto-confirm': return autoConfirm();
        case 'audit': return await audit(request);
      }
    } catch (e) { if (request === version) error(e); }
  }
  function overview() {
    const out = page('Overview');
    out.append(grid(...[['Stations',catalog.stations?.length||0],['Trains',catalog.trains?.length||0],['Destinations',catalog.destinations?.length||0]].map(([name,count]) => {
      const card = el('div', undefined, 'sr-card');
      card.append(el('h3', count), el('span', name)); return card;
    })));
    out.append(el('p','Manage automatic reservations, scheduled booking windows, final charts, timetable imports and emergency staff seat assignment in one Admin Portal.','sr-note'));
    out.append(row(
      btn('Pending Approvals', () => changeTab('pending'), 'primary'),
      btn('Manage Trains', () => changeTab('trains')),
      btn('Coach Positions', () => $('coachPositionsButton')?.click()),
      btn('All Bookings / Exports', () => changeTab('bookings')),
      btn('Booking Status', () => changeTab('booking-status')),
      btn('Chart Automation', () => changeTab('automation')),
      btn('Import Timetable', () => changeTab('timetable')),
      btn('Cycle Import', () => changeTab('cycle-import'), 'primary'),
      btn("✨ What's New Update", () => changeTab('whats-new'), 'primary')
    ));
    out.append(btn('Export Catalog Backup', () => {
      const u = URL.createObjectURL(new Blob([JSON.stringify(catalog,null,2)],{type:'application/json'}));
      const a = el('a'); a.href=u; a.download='SwiftRail-catalog.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(u),15000);
    }));
  }

  // REGRET Switchboard: independent manual new-booking block per train.
  // This UI never modifies existing PNRs, queues or seat allotments.
  async function regretSwitchboard(request) {
    page('REGRET Switchboard').append(el('p','Loading train controls…','sr-note'));
    const response=await api('/api/admin/manual-regret');
    if(request!==version)return;
    const out=page('REGRET Switchboard');
    out.append(el('p','Select a train and activate manual REGRET to stop all NEW passenger bookings on that train. Existing tickets, RAC / Waiting List, staff confirmation and coach seats remain unchanged.','sr-note'));
    const trains=Array.isArray(response.trains)?response.trains:[];
    if(!trains.length){
      out.append(el('p','No trains found. Add a service in Trains first.','sr-note'),
        row(btn('Manage Trains',()=>changeTab('trains'),'primary')));
      return;
    }
    const choice=selectField('SELECT TRAIN',trains.map(t=>({
      value:t.id,label:t.id+' • '+t.name+(t.journeyDate?' • '+t.journeyDate:'')
    })),trains[0].id);
    out.append(choice.wrapper);
    const card=el('div',undefined,'sr-card');
    card.style.cssText='padding:19px;margin:16px 0;border-radius:14px;border:1px solid #d5b18c;';
    const header=el('h3',''),details=el('p','','sr-note'),status=el('strong','');
    status.style.cssText='display:inline-block;margin:10px 0;padding:8px 14px;border-radius:20px;font-weight:800;';
    const note=el('p','','sr-note');
    card.append(header,details,status,note);
    const on=btn('⛔ Activate REGRET',()=>setRegret(true),'danger');
    const off=btn('✓ Remove REGRET',()=>setRegret(false),'primary');
    card.append(row(on,off));
    const summary=el('div',undefined,'sr-card');
    summary.style.cssText='padding:14px;margin-top:16px;';
    summary.append(el('h3','All Train REGRET Statuses'));
    const lines=el('div');
    summary.append(lines);
    out.append(card,summary);
    let saving=false;
    function render(){
      const selected=trains.find(t=>t.id===choice.input.value);
      if(!selected)return;
      header.textContent=selected.name+' ('+selected.id+')';
      details.textContent=selected.from+' → '+selected.to+
        ' • Date: '+(selected.journeyDate||'Not scheduled')+
        ' • Public limit: '+selected.bookingLimit;
      const locked=!!selected.manualRegret;
      status.textContent=locked?'⛔ MANUAL REGRET ACTIVE':'✓ NORMAL BOOKING RULES';
      status.style.background=locked?'var(--sr-ui-error-bg)':'var(--sr-ui-good-bg)';
      status.style.color=locked?'var(--sr-ui-error)':'var(--sr-ui-good)';
      note.textContent=locked
        ?'New passenger bookings, including new Duty Pass tickets, are blocked. Existing tickets and manual staff confirmation still work.'
        :'New bookings follow regular train capacity, 4 RAC, 6 Waiting List and automatic REGRET. Removing a manual override cannot bypass an automatically full queue.';
      on.disabled=saving||locked;
      off.disabled=saving||!locked;
      choice.input.disabled=saving;
      lines.replaceChildren();
      for(const t of trains){
        const entry=el('div',undefined,'sr-note');
        entry.style.cssText='display:flex;justify-content:space-between;gap:15px;padding:9px 0;border-bottom:1px solid var(--sr-ui-line);';
        const label=el('span',t.id+' • '+t.name);
        label.style.overflowWrap='anywhere';
        const condition=el('strong',t.manualRegret?'REGRET ON':'Normal');
        condition.style.color=t.manualRegret?'var(--sr-ui-error)':'var(--sr-ui-good)';
        entry.append(label,condition);lines.append(entry);
      }
    }
    async function setRegret(enabled){
      const selected=trains.find(t=>t.id===choice.input.value);
      if(!selected||saving||!!selected.manualRegret===enabled)return;
      const promptText=enabled
        ?'Activate manual REGRET for '+selected.name+' ('+selected.id+')?\n\nNO NEW tickets/PNRs can be booked. Existing tickets, RAC/WL and staff allotment remain intact.'
        :'Remove manual REGRET from '+selected.name+' ('+selected.id+')?\n\nAutomatic availability/RAC/WL/REGRET will resume. No existing tickets will be changed.';
      if(!confirm(promptText))return;
      saving=true;render();
      try{
        const result=await api('/api/admin/manual-regret','PUT',{trainId:selected.id,enabled});
        selected.manualRegret=!!result.enabled;
        showMessage(out,result.message||'REGRET setting saved.',true);
      }finally{saving=false;render();}
    }
    choice.input.addEventListener('change',render);
    render();
    out.append(el('p','This control changes NEW booking admissions only. It does not delete, cancel, reject, or overwrite any existing ticket or VIKALP/seat assignment.','sr-note'));
  }

  function bulkBookingLimitsPanel(){
    const panel=el('div',undefined,'sr-card');
    panel.hidden=true;
    panel.append(el('h3','Bulk Edit Booking Limits'),el('p','Set the same maximum initial bookings per journey date for every existing train. Physical seats, coach plans, tickets and timetables are unchanged. Manual REGRET, already sealed journeys and final charts stay protected.','sr-note'));
    const input=field('Maximum bookings per train','30','number');
    input.input.min='1';input.input.max='10000';input.input.step='1';
    const summary=el('p','','sr-note'),feedback=el('div');
    const trains=catalog.trains||[],revision=catalog.revision,request=version;
    const valid=()=>input.input.value.trim()!==''&&Number.isInteger(Number(input.input.value))&&Number(input.input.value)>=1&&Number(input.input.value)<=10000;
    const save=btn('Apply to all trains',async()=>{
      if(!valid())return;
      const cap=Number(input.input.value);
      if(!confirm('Set the maximum booking limit to '+cap+' for all '+trains.length+' trains? Existing tickets will not be changed.'))return;
      save.disabled=true;input.input.disabled=true;cancel.disabled=true;toggle.disabled=true;
      feedback.replaceChildren(el('p','Saving booking limits…','sr-note'));
      try{
        const result=await api('/api/admin/bulk-train-limits','PUT',{revision,maxBookings:cap});
        await refreshCatalog();
        if(request!==version||activeTab!=='trains')return;
        collection('trains');
        showMessage($('sr-content'),result.changed+' trains updated • '+result.unchanged+' already set • All '+result.total+' trains now have a configured limit of '+result.maxBookings+' bookings per date.',true);
      }catch(e){feedback.replaceChildren(el('p',e.message||'Bulk update failed.','sr-error'));}
      finally{input.input.disabled=false;cancel.disabled=false;toggle.disabled=false;render();}
    },'primary');
    const cancel=btn('Cancel',()=>{panel.hidden=true;feedback.replaceChildren();});
    const toggle=btn('Bulk Edit Booking Limits',()=>{panel.hidden=!panel.hidden;if(!panel.hidden){render();input.input.focus();}},'primary');
    function render(){
      const cap=Number(input.input.value);
      const changed=valid()?trains.filter(t=>Number(limits[t.id]??10)!==cap).length:0;
      summary.textContent=valid()?trains.length+' trains • '+changed+' limits will change • '+(trains.length-changed)+' already set to '+cap:'Enter a whole number from 1 to 10,000.';
      save.disabled=!valid()||!trains.length||!changed;
    }
    input.input.addEventListener('input',render);
    panel.append(input.wrapper,summary,row(save,cancel),feedback);
    render();
    return {panel,toggle};
  }
  function trainVisibilityPanel(){
    const panel=el('div',undefined,'sr-card');
    panel.hidden=true;
    const date=field('Passenger search date (IST)',new Date(Date.now()+19800000).toISOString().slice(0,10),'date');
    const resultsArea=el('div');let runId=0;
    const check=btn('Check passenger visibility',async()=>{
      if(!date.input.value)throw Error('Select the same date used in passenger search.');
      const chosen=date.input.value,run=++runId;
      check.disabled=true;resultsArea.replaceChildren(el('p','Checking published services…','sr-note'));
      try{
        const data=await api('/api/admin/train-visibility?'+new URLSearchParams({date:chosen}));
        if(run!==runId||!panel.isConnected)return;
        resultsArea.replaceChildren(el('p',data.trains.filter(t=>t.visible).length+' of '+data.trains.length+' trains visible for '+chosen,'sr-note'));
        for(const t of data.trains){
          const card=el('div',undefined,'sr-card');
          card.append(el('strong',t.id+' • '+t.name),el('p',t.from+' → '+t.to+' • '+t.departure+'–'+t.arrival+' • '+t.source,'sr-note'),el('p',t.reason,t.visible?'sr-good':'sr-error'));
          if(!t.scheduled&&t.active&&!data.importControlled){
            const publish=btn('Publish base timetable for this date',async()=>{
              if(date.input.value!==chosen)throw Error('Date changed. Check visibility again.');
              if(!confirm('Publish '+t.id+' for '+chosen+' with base departure '+t.departure+' and arrival '+t.arrival+'? Existing booked services will not be changed.'))return;
              publish.disabled=true;
              try{await api('/api/admin/train-visibility/publish','POST',{trainId:t.id,date:chosen,revision:data.revision});await refreshCatalog();check.click();}
              finally{publish.disabled=false;}
            },'primary');
            card.append(publish);
          }
          if(!t.active)card.append(el('p','Use Train Editor to enable this service only if intended.','sr-note'));
          resultsArea.append(card);
        }
      }catch(e){if(run===runId)resultsArea.replaceChildren(el('p',e.message||'Visibility check failed.','sr-error'));}
      finally{if(run===runId)check.disabled=false;}
    },'primary');
    date.input.addEventListener('change',()=>{runId++;check.disabled=false;resultsArea.replaceChildren();});
    const toggle=btn('Check Train Visibility',()=>{panel.hidden=!panel.hidden;if(!panel.hidden)date.input.focus();});
    panel.append(el('h3','Passenger search — date-specific visibility'),el('p','Manage Trains displays the base timetable. On imported dates, only the imported trains appear in passenger search; other dates can use a manually published base timetable.','sr-note'),date.wrapper,check,resultsArea);
    return {panel,toggle};
  }
  function collection(kind) {
    const out = page(`Manage ${kind}`);
    const items = catalog[kind] || [];
    out.append(row(
      btn('Add New', () => editItem(kind,-1), 'primary'),
      btn(`Remove ALL ${kind}`, async () => {
        const phrase=`REMOVE ALL ${kind.toUpperCase()}`;
        if (!confirm(`Remove every ${kind} entry from the catalog? Existing booking records will remain available until you choose Clear All Bookings.`)) return;
        await api(`/api/admin/remove-all-${kind}`,'POST',{confirm:phrase});
        await refreshCatalog();
        await repaintDestinations();
        collection(kind);
        showMessage($('sr-content'), `All ${kind} removed successfully.`, true);
      }, 'danger')
    ));
    if(kind==='trains'){
      const bulk=bulkBookingLimitsPanel(),visibility=trainVisibilityPanel();
      out.append(row(btn('Set all journey dates',()=>changeTab('automation'),'primary'),btn('Import Excel / PDF timetable',()=>changeTab('timetable')),bulk.toggle,visibility.toggle),bulk.panel,visibility.panel);
    }
    out.append(el('p',`${items.length} entries`,'sr-note'));
    items.forEach((item,index) => {
      const itemSignature=kind==='trains'?trainSignatures[item.id]:undefined;
      const card = el('div',undefined,'sr-card');
      card.append(el('strong',item.name||item.title||item.question||item.id||'Item'));
      if (kind === 'trains') card.append(el('p',`${item.id} • ${item.from} → ${item.to} • ${item.departure}–${clock(item.departure,item.minutes)} • Max ${limits[item.id] ?? 10} bookings per date • Base timetable: ${trainDates[item.id]||'Not scheduled'} • ${item.active?'Active':'Inactive'}`,'sr-note'));
      if (kind === 'stations') card.append(el('p',`${item.code} • ${item.fullName}`,'sr-note'));
      card.append(row(
        btn('Edit',()=>editItem(kind,index)),
        btn('Remove',async()=>{
          // Trains are removed with a single click. Other content types retain
          // their existing confirmation prompts. Admin authorization stays on the server.
          if(kind!=='trains' && !confirm(`Remove ${item.name||item.title||item.question||'this item'}?`)) return;
          if(kind==='stations'){
            await api('/api/admin/station','DELETE',{revision:catalog.revision,code:item.code});
          }else if(kind==='destinations'){
            await api('/api/admin/destination','DELETE',{revision:catalog.revision,index});
          }else if(kind==='trains'){
            const signature=itemSignature;
            if(!signature)throw Error('The train list is out of date. Reload Admin Portal before removing this train.');
            try {
              await api('/api/admin/train','DELETE',{id:item.id,revision:catalog.revision,expectedSignature:signature});
            } catch (failure) {
              // Never fall back to legacy /api/admin/catalog PUT: it validates
              // unrelated destination records and causes Invalid destination.
              if (/invalid destination|not found|404/i.test(String(failure.message || ''))) {
                throw Error('The server is running an older Train Remove API. Deploy the matching swift-upgrade.mjs backend file. No train was removed by this request.');
              }
              throw failure;
            }
          }else if(kind==='faqs'){
            await api('/api/admin/faq','DELETE',{revision:catalog.revision,index});
          }else{
            const next=await api('/api/admin/catalog');
            next[kind].splice(index,1);
            await api('/api/admin/catalog','PUT',next);
          }
          await refreshCatalog();await repaintDestinations();await updatePopularStations();collection(kind);
        },'danger')
      ));
      out.append(card);
    });
  }
  // V10 station fields: Full Name + Code only. The server derives `name` for
  // backwards compatibility and allows the first station to be added alone.
  function stationEditor(index) {
    const current = index >= 0 ? catalog.stations[index] : null;
    const out = page(current ? 'Edit Station' : 'Add Station');
    const form = el('form');
    const name = field('Full Name', current?.fullName || current?.name || '');
    const code = field('Station Code', current?.code || '');
    name.input.required=true;name.input.maxLength=100;
    name.input.placeholder='e.g. Waltan Terminus';
    code.input.required=true;code.input.maxLength=8;
    code.input.placeholder='e.g. WLTN';
    code.input.autocapitalize='characters';
    form.append(name.wrapper,code.wrapper);
    const save=el('button','Save Station','primary');save.type='submit';
    form.append(row(save,btn('Back',()=>changeTab('stations'))));
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(save.disabled)return;
      save.disabled=true;
      try {
        await api('/api/admin/station','PUT',{
          revision:catalog.revision,originalCode:current?.code || '',
          code:code.input.value.trim().toUpperCase(),fullName:name.input.value.trim()
        });
        await refreshCatalog();
        await updatePopularStations();
        collection('stations');
        showMessage($('sr-content'),'Station saved successfully.',true);
      }catch(e){error(e);}finally{save.disabled=false;}
    });
    out.append(form);
  }

  function destinationEditor(index) {
    const item=index>=0?catalog.destinations[index]:null;
    const out=page(item?'Edit Destination':'Add Destination');
    const form=el('form');
    const title=field('Title',item?.title||'');
    title.input.required=true;title.input.maxLength=80;
    const choices=(catalog.stations||[]).map(st=>({value:st.name,label:`${st.fullName||st.name} (${st.code})`}));
    const currentStation=item?.station || item?.to || item?.from || '';
    const station=selectField('Station',[{value:'',label:'Select a saved station'},...choices],currentStation);
    station.input.required=true;
    const description=field('Description',item?.description||item?.subtitle||'','textarea');
    description.input.maxLength=400;description.input.placeholder='Tell visitors what makes this destination special.';
    const image=field('Image URL (HTTPS, optional)',item?.image||'');
    image.input.placeholder='https://example.com/destination.jpg';
    const preview=el('img',undefined,'sr-dest-preview');
    preview.alt='Destination image preview';
    preview.hidden=!item?.image;
    if(item?.image)preview.src=item.image;
    let pendingImage=null;
    image.input.addEventListener('input',()=>{
      pendingImage=null;
      const address=image.input.value.trim();
      preview.hidden=!address;
      if(address && /^https:\/\//.test(address))preview.src=address;
    });
    const upload=field('Upload Image (PNG/JPEG/WebP, max 750 KB)','', 'file');
    upload.input.accept='image/png,image/jpeg,image/webp';
    upload.input.addEventListener('change',()=>{
      const file=upload.input.files?.[0];if(!file)return;
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>750000){
        error(Error('Choose a PNG, JPEG or WebP image below 750 KB.'));return;
      }
      const reader=new FileReader();
      reader.onload=()=>{
        pendingImage=String(reader.result||'');
        image.input.value='';
        preview.hidden=false;preview.src=pendingImage;
      };
      reader.readAsDataURL(file);
    });
    const crop=destinationCropTool(()=>pendingImage||image.input.value.trim(),value=>{
      pendingImage=value;image.input.value='';preview.hidden=false;preview.src=value;
    });
    form.append(title.wrapper,station.wrapper,description.wrapper,image.wrapper,upload.wrapper,preview,crop.element);
    const save=el('button','Save Destination','primary');save.type='submit';
    form.append(row(save,btn('Back',()=>changeTab('destinations'))));
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(save.disabled)return;
      save.disabled=true;
      try{
        await api('/api/admin/destination','PUT',{
          revision:catalog.revision,index,
          title:title.input.value.trim(),station:station.input.value,
          description:description.input.value.trim(),
          image:pendingImage ?? image.input.value.trim()
        });
        await refreshCatalog();await repaintDestinations();
        collection('destinations');
        showMessage($('sr-content'),'Destination saved successfully.',true);
      }catch(e){error(e);}finally{save.disabled=false;}
    });
    out.append(form);
  }

  function editItem(kind,index) {
    if(kind==='stations')return stationEditor(index);
    if(kind==='destinations')return destinationEditor(index);
    if (kind === 'trains') return trainEditor(index);
    const out = page(`${index<0?'Add':'Edit'} ${kind.slice(0,-1)}`);
    const defaults={
      stations:{name:'',code:'',fullName:''},
      destinations:{title:'',from:catalog.stations?.[0]?.name||'',to:catalog.stations?.[1]?.name||'',subtitle:'',tag:'',image:'',style:'coast'},
      faqs:{question:'',answer:''}
    };
    const original=structuredClone(index<0?defaults[kind]:catalog[kind][index]);
    const fields={}; const form=el('form');
    for (const [key,value] of Object.entries(original)) {
      let f;
      if (key==='from'||key==='to') f=selectField(key==='from'?'Departure Station':'Arrival Station',stations(),value);
      else if (key==='style') f=selectField('Card Style',['coast','desert','city','river'].map(v=>({value:v})),value);
      else f=field(key,value,key==='answer'?'textarea':typeof value==='number'?'number':'text');
      fields[key]=f.input; form.append(f.wrapper);
      if (key==='image') addImageUpload(form,f.input);
    }
    const save=el('button','Save Changes','primary'); save.type='submit';
    form.append(row(save,btn('Back',()=>changeTab(kind))));
    form.addEventListener('submit',async event=>{
      event.preventDefault(); if (save.disabled) return;
      save.disabled=true;
      try {
        const updated=structuredClone(original);
        for (const [key,input] of Object.entries(fields)) updated[key]=typeof original[key]==='number'?Number(input.value):input.value.trim();
        if(kind==='faqs'){
          // FAQ-only backend endpoint. Never fall back to catalog-wide PUT:
          // that route may reject unrelated old destinations.
          await api('/api/admin/faq','PUT',{
            revision:catalog.revision,index,question:updated.question,answer:updated.answer
          });
        }else{
          const next=await api('/api/admin/catalog');
          if (index<0) next[kind].push(updated); else next[kind][index]=updated;
          await api('/api/admin/catalog','PUT',next);
        }
        await refreshCatalog(); collection(kind);
      } catch(e) { error(e); }
      finally { save.disabled=false; }
    });
    out.append(form);
  }
  function addImageUpload(form,target) {
    const upload=field('Upload image (PNG/JPEG/WebP, max 750 KB)','', 'file');
    upload.input.accept='image/png,image/jpeg,image/webp';
    upload.input.addEventListener('change',()=>{
      const file=upload.input.files?.[0]; if (!file) return;
      if (!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>750000) return error(Error('Choose PNG/JPEG/WebP below 750 KB.'));
      const reader=new FileReader(); reader.onload=()=>{target.value=reader.result;}; reader.readAsDataURL(file);
    });
    form.append(upload.wrapper);
  }
  // Destination cover cropper: client-side only. Existing photo endpoints,
  // catalog fields and public card CSS remain unchanged. The crop is applied
  // to the pending photo, never to the saved destination until Save is clicked.
  // Compact in-dialog destination photo crop studio, used independently by
  // Destinations > Edit and Settings > Destination Cover Images. Neither
  // workflow changes the published image until its existing Save is clicked.
  function destinationCropTool(getSource,onApplied) {
    if(!document.getElementById('sr-crop-v2-styles')) {
      const sheet=el('style');sheet.id='sr-crop-v2-styles';
      sheet.textContent=`
        .sr-crop-v2-layer {position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;padding:12px;background:transparent;border:0;width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;overflow:auto;overscroll-behavior:contain;margin:auto} .sr-crop-v2-layer::backdrop{background:rgba(5,18,38,.83)}
        .sr-crop-v2-window {font:14px system-ui,sans-serif;width:min(760px,100%);max-height:min(720px,calc(100dvh - 24px));overflow:auto;background:#fff7ed;color:#193b62;border:1px solid #d8a97a;border-radius:18px;box-shadow:0 22px 90px #0009;padding:18px}
        .sr-crop-v2-head {display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}
        .sr-crop-v2-head strong {font-size:18px;color:#17365c}
        .sr-crop-v2-body {display:grid;grid-template-columns:minmax(0,1fr) 215px;gap:14px;align-items:start}
        .sr-crop-v2-stage {min-height:282px;display:flex;align-items:center;justify-content:center;padding:10px;background:radial-gradient(circle at 50% 35%,#263e5d,#101b2b);border:1px solid #304d6a;border-radius:13px;overflow:hidden}
        canvas.sr-crop-v2-canvas {display:block;width:auto;height:auto;max-width:100%;max-height:255px;border:2px solid #f28a3e;border-radius:8px;cursor:grab;touch-action:none;user-select:none;box-shadow:0 3px 24px #0005}
        .sr-crop-v2-window button{cursor:pointer;border:1px solid #d5ac88;padding:9px 12px;border-radius:9px;background:#fff1e3;color:#17365b;font:600 13px system-ui,sans-serif}.sr-crop-v2-window button.primary{background:#173965;border-color:#173965;color:#fff}.sr-crop-v2-window button:disabled{opacity:.55;cursor:not-allowed}.sr-crop-v2-options {display:grid;gap:11px}
        .sr-crop-v2-options label {display:grid;gap:5px;font-weight:700;font-size:12px}
        .sr-crop-v2-options input[type=range],.sr-crop-v2-options select {width:100%;box-sizing:border-box}
        .sr-crop-v2-options select {padding:9px;border:1px solid #c7a485;border-radius:9px;background:#fff;color:#15365b}
        .sr-crop-v2-foot {display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-top:14px}
        .sr-crop-v2-help {color:#59708a;font-size:12px;margin:7px 0 11px;line-height:1.5}
        .sr-crop-v2-message {font-size:12px;color:#265578;min-height:18px;margin:8px 0}
        @media(max-width:600px){.sr-crop-v2-window{padding:13px}.sr-crop-v2-body{grid-template-columns:1fr}.sr-crop-v2-stage{min-height:180px}canvas.sr-crop-v2-canvas{max-height:205px}}
      `;
      document.head.append(sheet);
    }
    const wrapper=el('div');
    wrapper.style.cssText='display:grid;gap:6px;margin:10px 0 14px;';
    const status=el('p','Fine-tune the destination photo before saving.','sr-note');
    status.setAttribute('aria-live','polite');
    const layer=el('dialog',undefined,'sr-crop-v2-layer');
    layer.hidden=true;
    const dialog=el('div',undefined,'sr-crop-v2-window');
    dialog.setAttribute('role','dialog');
    dialog.setAttribute('aria-modal','true');
    dialog.setAttribute('aria-label','Destination Photo Crop Studio');
    const header=el('div',undefined,'sr-crop-v2-head');
    header.append(el('strong','Destination Photo Crop Studio'));
    const close=btn('✕ Close',()=>closeStudio());
    header.append(close);
    const help=el('p','Drag the photo to move it. Zoom to choose the exact part that stays visible. Use the Card crop for destination tiles, or Wide crop for a horizontal image.','sr-crop-v2-help');
    const body=el('div',undefined,'sr-crop-v2-body');
    const stage=el('div',undefined,'sr-crop-v2-stage');
    const canvas=el('canvas',undefined,'sr-crop-v2-canvas');
    canvas.width=320;canvas.height=400;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label','Live crop preview — drag to move the photograph');
    stage.append(canvas);
    const controls=el('div',undefined,'sr-crop-v2-options');
    const modeLabel=el('label','CROP STYLE');
    const mode=el('select');
    for(const [value,name] of [
      ['card','Destination Card · 4:5'],
      ['wide','Wide Landscape · 16:9'],
      ['square','Square · 1:1']
    ]) {
      const option=el('option',name);option.value=value;mode.append(option);
    }
    mode.value='card';modeLabel.append(mode);
    const zoomLabel=el('label','ZOOM');
    const zoom=el('input');zoom.type='range';zoom.min='1';zoom.max='3';zoom.step='0.05';zoom.value='1';
    zoom.setAttribute('aria-label','Crop zoom');zoomLabel.append(zoom);
    const xLabel=el('label','HORIZONTAL POSITION');
    const x=el('input');x.type='range';x.min='0';x.max='100';x.step='1';x.value='50';
    x.setAttribute('aria-label','Horizontal photo position');xLabel.append(x);
    const yLabel=el('label','VERTICAL POSITION');
    const y=el('input');y.type='range';y.min='0';y.max='100';y.step='1';y.value='50';
    y.setAttribute('aria-label','Vertical photo position');yLabel.append(y);
    const reset=btn('↺ Reset View',()=>{
      mode.value='card';zoom.value='1';x.value='50';y.value='50';focusX=.5;focusY=.5;draw();
    });
    controls.append(modeLabel,zoomLabel,xLabel,yLabel,reset);
    body.append(stage,controls);
    const message=el('p','Choose the section to keep.','sr-crop-v2-message');
    message.setAttribute('aria-live','polite');
    const footer=el('div',undefined,'sr-crop-v2-foot');
    const cancel=btn('Cancel',()=>closeStudio());
    const apply=btn('✓ Apply Crop',async()=>{
      if(!image)return;
      apply.disabled=true;
      message.textContent='Preparing cropped image…';
      try{
        const dims={card:[640,800],wide:[960,540],square:[720,720]}[mode.value]||[640,800];
        const result=document.createElement('canvas');
        result.width=dims[0];result.height=dims[1];
        const context=result.getContext('2d');
        if(!context)throw Error('Canvas is not available in this browser.');
        const bounds=imageBounds(result.width,result.height);
        context.fillStyle='#15365a';context.fillRect(0,0,result.width,result.height);
        context.drawImage(image,bounds.left,bounds.top,bounds.width,bounds.height);
        let url='';
        for(const quality of [.88,.76,.64,.5,.37]) {
          const candidate=result.toDataURL('image/jpeg',quality);
          const size=Math.ceil((candidate.split(',')[1]||'').length*3/4);
          if(size<=740000){url=candidate;break;}
        }
        if(!url)throw Error('Cropped image exceeds 750 KB. Try a smaller input.');
        onApplied(url);
        status.textContent='Crop applied to the preview. Click the regular Save Destination / Save Destination Image button to publish it.';
        status.className='sr-good';
        closeStudio();
      }catch(err){
        message.textContent=/SecurityError|taint|cross.origin/i.test(String(err?.message||err))
          ? 'This photo host blocks cropping. Download the image, then Upload Image and crop the local file.'
          : String(err?.message||err);
      }finally{apply.disabled=!image;}
    },'primary');
    apply.disabled=true;
    footer.append(cancel,apply);
    dialog.append(header,help,body,message,footer);
    layer.append(dialog);
    layer.addEventListener('click',event=>{if(event.target===layer)closeStudio();});
    layer.addEventListener('cancel',event=>{event.preventDefault();closeStudio();});
    layer.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeStudio();}
    });
    const open=btn('✂ Crop Photo',async()=>{
      const src=String(getSource()||'').trim();
      if(!src){status.textContent='Choose an image first (upload a file or paste an HTTPS URL).';return;}
      document.body.append(layer);layer.hidden=false;layer.style.display='flex';
      if(!layer.open)layer.showModal();
      message.textContent='Loading image…';
      apply.disabled=true;image=null;
      try{
        const requested=++loadVersion;
        const photo=await new Promise((resolve,reject)=>{
          const pic=new Image();
          if(/^https?:\/\//.test(src))pic.crossOrigin='anonymous';
          pic.onload=()=>resolve(pic);
          pic.onerror=()=>reject(Error('Cannot load photo for cropping. Download the photo, use Upload Image, then try again.'));
          pic.src=src;
        });
        if(requested!==loadVersion||layer.hidden)return;
        image=photo;
        mode.value='card';zoom.value='1';x.value='50';y.value='50';focusX=.5;focusY=.5;
        draw();apply.disabled=false;
        message.textContent='Drag the image, choose crop style and zoom. Apply is only a preview until Save.';
      }catch(err){message.textContent=String(err?.message||err);}
    },'primary');
    wrapper.append(open,status);
    let image=null,focusX=.5,focusY=.5,drag=null,loadVersion=0;
    function closeStudio(){
      loadVersion++;drag=null;if(layer.open)layer.close();layer.hidden=true;layer.style.display='none';layer.remove();
    }
    function clamp(v){return Math.max(0,Math.min(1,v));}
    function shape(){return {card:4/5,wide:16/9,square:1}[mode.value]||4/5;}
    function imageBounds(width,height){
      if(!image)return {left:0,top:0,width,height};
      const nw=image.naturalWidth,nh=image.naturalHeight;
      if(!nw||!nh)throw Error('Invalid source photo dimensions.');
      const fit=Math.max(width/nw,height/nh)*Number(zoom.value);
      const scaledW=nw*fit,scaledH=nh*fit;
      return {left:-(scaledW-width)*focusX,top:-(scaledH-height)*focusY,width:scaledW,height:scaledH};
    }
    function draw(){
      if(!image)return;
      const ratio=shape();
      canvas.width=ratio>1?480:Math.round(360*ratio);
      canvas.height=Math.round(canvas.width/ratio);
      const ctx=canvas.getContext('2d');
      if(!ctx)return;
      const b=imageBounds(canvas.width,canvas.height);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,b.left,b.top,b.width,b.height);
      ctx.strokeStyle='rgba(255,255,255,.50)';ctx.lineWidth=1;
      for(const pct of [1/3,2/3]){
        ctx.beginPath();ctx.moveTo(canvas.width*pct,0);ctx.lineTo(canvas.width*pct,canvas.height);ctx.stroke();
        ctx.beginPath();ctx.moveTo(0,canvas.height*pct);ctx.lineTo(canvas.width,canvas.height*pct);ctx.stroke();
      }
    }
    function updateX(v){focusX=clamp(v);x.value=String(Math.round(focusX*100));}
    function updateY(v){focusY=clamp(v);y.value=String(Math.round(focusY*100));}
    for(const input of [zoom,mode])input.addEventListener('input',draw);
    x.addEventListener('input',()=>{updateX(Number(x.value)/100);draw();});
    y.addEventListener('input',()=>{updateY(Number(y.value)/100);draw();});
    canvas.addEventListener('pointerdown',event=>{
      if(!image)return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,fx:focusX,fy:focusY};
      canvas.setPointerCapture(event.pointerId);canvas.style.cursor='grabbing';
    });
    canvas.addEventListener('pointermove',event=>{
      if(!drag||drag.id!==event.pointerId||!image)return;
      const rect=canvas.getBoundingClientRect();
      const box=imageBounds(canvas.width,canvas.height);
      const dx=(event.clientX-drag.x)*canvas.width/Math.max(1,rect.width);
      const dy=(event.clientY-drag.y)*canvas.height/Math.max(1,rect.height);
      const excessX=Math.max(0,box.width-canvas.width),excessY=Math.max(0,box.height-canvas.height);
      updateX(excessX?drag.fx-dx/excessX:.5);
      updateY(excessY?drag.fy-dy/excessY:.5);
      draw();
    });
    const endDrag=()=>{drag=null;canvas.style.cursor='grab';};
    canvas.addEventListener('pointerup',endDrag);
    canvas.addEventListener('pointercancel',endDrag);
    return {element:wrapper,openCrop:()=>open.click()};
  }

  function trainEditor(index) {
    const existing = index < 0 ? null : catalog.trains[index];
    const isNew = !existing;
    // Lock token belongs to THIS editor session: background refreshes cannot
    // accidentally allow the editor to overwrite another admin's train edits.
    const editorSignature=existing?trainSignatures[existing.id]:'';
    const initial = existing || {
      id:'', name:'', from:catalog.stations?.[0]?.name||'',
      to:catalog.stations?.[1]?.name||'',departure:'09:00',minutes:120,
      capacity:72,classes:['SL'],active:true
    };
    const out=page(isNew?'Quick Add Train (UP + DOWN Pair)':'Edit Train');
    out.append(el('p',isNew
      ?'Enter one train number, pick UP/DOWN, route, stops & coaches. Departure/arrival times are handled automatically by Timetable / Cycle Import.'
      :'Edit train details, stops, coach composition and formation. Timings are preserved automatically unless changed in Timetable Import.', 'sr-route-version'));
    const form=el('form');

    // Helpers for station short names & automatic train name prefixing
    const shortStationName=full=>{
      const s=String(full||'').trim();
      if(!s)return '';
      const trimmed=s.replace(/\s+(terminus|terminal|junction|jn\.?|station|central|cantt\.?|city)$/i,'').trim();
      return trimmed.length>=2?trimmed:s;
    };
    const composeTrainName=(rawName,fromName,toName,autoPrefixOn)=>{
      const core=String(rawName||'').trim().replace(/\s+/g,' ');
      if(!core)return '';
      if(!autoPrefixOn)return core;
      const sf=shortStationName(fromName),st=shortStationName(toName);
      if(!sf||!st)return core;
      const prefix=sf+' '+st;
      if(core.toLowerCase().startsWith(prefix.toLowerCase()))return core;
      return (prefix+' '+core).slice(0,100);
    };
    const suggestReturnNumbers=rawId=>{
      const s=String(rawId||'').trim();
      const m=s.match(/^(.*?)(\d+)$/);
      if(!m)return [];
      const prefix=m[1],digits=m[2],width=digits.length,n=Number(digits);
      if(!Number.isSafeInteger(n))return [];
      const outNums=[];
      if(n>0)outNums.push({val:prefix+String(n-1).padStart(width,'0'),delta:'−1'});
      outNums.push({val:prefix+String(n+1).padStart(width,'0'),delta:'+1'});
      return outNums;
    };

    const id=field('Train Number (One Side)',initial.id);
    id.input.required=true;id.input.maxLength=20;id.input.placeholder='e.g. 22222 or 02111';
    const direction=selectField('Direction',[
      {value:'UP',label:'UP Side'},
      {value:'DOWN',label:'DOWN Side'}
    ],'UP');
    const name=field(isNew?'Core Train Name (station names added automatically)':'Train Name',initial.name);
    name.input.required=true;name.input.placeholder='e.g. Rajdhani Express or Steel City Express';
    const autoPrefix=field('Auto-add Departure & Arrival station names before Train Name',isNew,'checkbox');

    const from=selectField('Departure Station',stations(),initial.from);
    const to=selectField('Arrival Station',stations(),initial.to);
    const swapStations=btn('⇄ Swap Departure & Arrival',()=>{
      const a=from.input.value,b=to.input.value;
      from.input.value=b;to.input.value=a;
      repaintStopRows(stopValues().reverse());
      syncAutoPreview();
    });

    const journeyDay=field('Journey Date (optional)',trainDates[initial.id]||'','date');
    const max=field('Total Bookings Per Train (per journey date)',limits[initial.id]??30,'number');
    max.input.min='1';max.input.max='10000';max.input.required=true;
    const maxPresets=el('div',undefined,'sr-preset-row');
    for(const qv of [10,20,30,50,100]){
      maxPresets.append(btn(String(qv),()=>{max.input.value=String(qv);showCapPreview();}));
    }
    max.wrapper.append(maxPresets);

    const active=selectField('Service Active',[
      {value:'true',label:'Yes'},{value:'false',label:'No'}
    ],String(!!initial.active));
    const pushPull=field('Push-pull train (engine at both ends)',initial.pushPull===true,'checkbox');

    // Keep base times preserved silently (hidden for Add Train; optional collapsed details for Edit Train)
    const departure=field('Base Departure Time (optional)',initial.departure||'09:00','time');
    const arrival=field('Base Arrival Time (optional)',clock(initial.departure||'09:00',initial.minutes||120),'time');

    // Live Train Name Preview + Automatic Return Train Pair Selector (Add Train only)
    const namePreviewBox=el('div',undefined,'sr-card');
    namePreviewBox.style.cssText='grid-column:1/-1;margin:2px 0;border-left:4px solid var(--sr-ui-primary);';
    const primaryNameLine=el('p','','sr-note');
    const returnNameLine=el('p','','sr-note');

    let returnPairEnabled=null,returnNumberInput=null,returnOptionsRow=null,returnPairCard=null;
    let selectedReturnChoice='';
    const existingIds=new Set((catalog.trains||[]).map(t=>String(t.id)));

    if(isNew){
      returnPairCard=el('div',undefined,'sr-card');
      returnPairCard.style.cssText='grid-column:1/-1;margin:4px 0;border:1px solid var(--sr-ui-primary);';
      const rpTitle=el('h3','⚡ Auto-Add Return Train Pair (UP + DOWN Together)');
      returnPairEnabled=field('Also auto-create the return DOWN train with reversed route, reversed stops & same coaches',true,'checkbox');
      returnOptionsRow=el('div',undefined,'sr-actions');
      returnNumberInput=field('Return Train Number (pick −1 / +1 option above or edit)','');
      returnNumberInput.input.maxLength=20;returnNumberInput.input.placeholder='Auto-suggested from Train Number…';
      const rpHelp=el('p','Type your train number above (e.g. 22222) and pick either −1 (22221) or +1 (22223). Both UP and DOWN trains will be saved together in 1 click!','sr-note');
      returnPairCard.append(rpTitle,returnPairEnabled.wrapper,returnOptionsRow,returnNumberInput.wrapper,rpHelp);
    }

    function syncReturnNumberOptions(autoPick=false){
      if(!isNew)return;
      const otherDir=direction.input.value==='UP'?'DOWN':'UP';
      const txtNode=returnPairEnabled.wrapper.querySelector('.sr-check-text');
      if(txtNode)txtNode.textContent='Also auto-create the return '+otherDir+' train (reversed route, reversed stops & same coaches)';
      const on=returnPairEnabled.input.checked;
      returnOptionsRow.style.display=on?'flex':'none';
      returnNumberInput.wrapper.style.display=on?'flex':'none';
      if(!on){syncAutoPreview();return;}
      const opts=suggestReturnNumbers(id.input.value);
      returnOptionsRow.replaceChildren();
      if(!opts.length){
        returnOptionsRow.append(el('span','Type a train number above to see −1 / +1 return number options.','sr-note'));
        if(autoPick)returnNumberInput.input.value='';
        syncAutoPreview();return;
      }
      if(autoPick||!opts.some(o=>o.val===returnNumberInput.input.value.trim())){
        const freeOpt=opts.find(o=>!existingIds.has(o.val))||opts[0];
        selectedReturnChoice=freeOpt.val;
        returnNumberInput.input.value=freeOpt.val;
      }else{
        selectedReturnChoice=returnNumberInput.input.value.trim();
      }
      for(const opt of opts){
        const taken=existingIds.has(opt.val);
        const chosen=returnNumberInput.input.value.trim()===opt.val;
        const b=btn(opt.val+' ('+opt.delta+(taken?' · Already exists':' · '+otherDir)+')',()=>{
          selectedReturnChoice=opt.val;
          returnNumberInput.input.value=opt.val;
          syncReturnNumberOptions(false);
        },chosen?'primary':'');
        if(taken)b.style.opacity='0.65';
        returnOptionsRow.append(b);
      }
      syncAutoPreview();
    }

    function syncAutoPreview(){
      const pDir=direction.input.value,rDir=pDir==='UP'?'DOWN':'UP';
      const pNum=id.input.value.trim()||'—';
      const pName=composeTrainName(name.input.value,from.input.value,to.input.value,autoPrefix.input.checked)||'—';
      primaryNameLine.textContent=pDir+' ('+pNum+'): '+pName+'  ['+(from.input.value||'From')+' → '+(to.input.value||'To')+']';
      primaryNameLine.className='sr-good';
      if(isNew&&returnPairEnabled?.input.checked){
        const rNum=returnNumberInput.input.value.trim()||'—';
        const rName=composeTrainName(name.input.value,to.input.value,from.input.value,autoPrefix.input.checked)||'—';
        returnNameLine.textContent=rDir+' ('+rNum+'): '+rName+'  ['+(to.input.value||'To')+' → '+(from.input.value||'From')+']';
        returnNameLine.className='sr-good';
        returnNameLine.hidden=false;
      }else{
        returnNameLine.hidden=true;
      }
    }
    namePreviewBox.append(el('strong','Final Train Name Preview'),primaryNameLine,returnNameLine);

    if(isNew){
      id.input.addEventListener('input',()=>syncReturnNumberOptions(true));
      direction.input.addEventListener('change',()=>syncReturnNumberOptions(false));
      returnPairEnabled.input.addEventListener('change',()=>{syncReturnNumberOptions(false);repaintStopRows(stopValues());});
      returnNumberInput.input.addEventListener('input',()=>syncReturnNumberOptions(false));
    }
    for(const inp of [id.input,name.input,from.input,to.input,autoPrefix.input,direction.input]){
      inp.addEventListener('input',syncAutoPreview);
      inp.addEventListener('change',syncAutoPreview);
    }

    const capPreview=el('section',undefined,'sr-card sr-cap-preview');
    capPreview.style.cssText='grid-column:1/-1;margin:4px 0 14px;padding:16px;border:1px solid var(--sr-ui-info-line);background:var(--sr-ui-info-bg);color:var(--sr-ui-info);border-radius:13px;';
    const topGridItems=[id.wrapper,direction.wrapper,name.wrapper,autoPrefix.wrapper,from.wrapper,to.wrapper];
    form.append(grid(...topGridItems),row(swapStations),namePreviewBox);
    if(returnPairCard)form.append(returnPairCard);
    form.append(grid(journeyDay.wrapper,max.wrapper,active.wrapper,pushPull.wrapper),capPreview);

    if(!isNew){
      const advTimes=el('details');advTimes.style.margin='8px 0 12px';
      advTimes.append(el('summary','Optional: Base Departure / Arrival Time (usually updated via Timetable / Cycle Import)'),grid(departure.wrapper,arrival.wrapper));
      form.append(advTimes);
    }
    form.append(el('p','Timings come automatically from Timetable Import / Cycle Import. Leave Journey Date blank to register the train(s) for future imports.','sr-note'));

    // Fast Intermediate Stop Picker — NO stop timing inputs needed!
    const routeSection=el('section',undefined,'sr-route-section');
    routeSection.id='sr-route-section';
    routeSection.append(el('h3','Stop Stations • Train Route'));
    routeSection.append(el('p','Click any station chip below to add/remove intermediate stops in travel order. No stop timings needed — Timetable / Cycle Import fills real times automatically.','sr-note'));
    const quickStopBar=el('div',undefined,'sr-actions');
    const routeSummary=el('div',undefined,'sr-route-summary');
    routeSummary.setAttribute('aria-live','polite');
    routeSection.append(quickStopBar,routeSummary);
    const stopRows=el('div',undefined,'sr-stop-rows');
    routeSection.append(stopRows);
    form.append(routeSection);
    const existingStops=trainStopPlans[initial.id]||[];
    let currentStopCodes=existingStops.map(s=>s.code).filter(Boolean);
    const stopValues=()=>currentStopCodes.map(code=>({code}));
    const repaintStopRows=values=>{
      currentStopCodes=values.map(v=>v.code).filter(Boolean);
      const savedStations=catalog.stations||[];
      const allowed=savedStations.filter(st=>![from.input.value,to.input.value].includes(st.name));
      const allowedSet=new Set(allowed.map(st=>st.code));
      currentStopCodes=currentStopCodes.filter(c=>allowedSet.has(c));
      const readable=code=>savedStations.find(st=>st.code===code)?.name||code;
      const countLabel=currentStopCodes.length===0?'Direct (0 stops)':currentStopCodes.length===1?'1 stop':`${currentStopCodes.length} stops`;
      const mainRoute=`${direction.input.value}: ${from.input.value||'Departure'} → ${currentStopCodes.map(readable).join(' → ')}${currentStopCodes.length?' → ':''}${to.input.value||'Arrival'} • ${countLabel}`;
      if(isNew&&returnPairEnabled?.input.checked){
        const revDir=direction.input.value==='UP'?'DOWN':'UP';
        const revStops=[...currentStopCodes].reverse();
        routeSummary.textContent=mainRoute+'\n'+`${revDir}: ${to.input.value||'Arrival'} → ${revStops.map(readable).join(' → ')}${revStops.length?' → ':''}${from.input.value||'Departure'} • ${countLabel}`;
        routeSummary.style.whiteSpace='pre-line';
      }else{
        routeSummary.textContent='Route: '+mainRoute;
      }
      // 1-click toggle chips for every eligible intermediate station
      quickStopBar.replaceChildren();
      if(!allowed.length){
        quickStopBar.append(el('span','Add more stations in Stations tab to select intermediate stops.','sr-note'));
      }else{
        for(const st of allowed){
          const added=currentStopCodes.includes(st.code);
          quickStopBar.append(btn((added?'✓ ':'+ ')+(st.fullName||st.name)+' ('+st.code+')',()=>{
            if(added)repaintStopRows(currentStopCodes.filter(c=>c!==st.code).map(code=>({code})));
            else repaintStopRows([...currentStopCodes,st.code].map(code=>({code})));
          },added?'primary':''));
        }
        if(currentStopCodes.length){
          quickStopBar.append(btn('Clear Stops',()=>repaintStopRows([]),'danger'));
        }
      }
      // Ordered stop list with simple Up/Down/Remove
      stopRows.replaceChildren();
      currentStopCodes.forEach((code,i)=>{
        const item=el('div',undefined,'sr-card');item.dataset.stopRow=String(i);
        item.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;';
        item.append(
          el('strong',`Stop ${i+1}: ${readable(code)} (${code})`),
          row(
            btn('↑ Up',()=>{if(i>0){const arr=[...currentStopCodes];[arr[i-1],arr[i]]=[arr[i],arr[i-1]];repaintStopRows(arr.map(c=>({code:c})));}}),
            btn('↓ Down',()=>{if(i<currentStopCodes.length-1){const arr=[...currentStopCodes];[arr[i+1],arr[i]]=[arr[i],arr[i+1]];repaintStopRows(arr.map(c=>({code:c})));}}),
            btn('✕ Remove',()=>repaintStopRows(currentStopCodes.filter((_,idx)=>idx!==i).map(c=>({code:c}))),'danger')
          )
        );
        stopRows.append(item);
      });
    };
    from.input.addEventListener('change',()=>{repaintStopRows(stopValues());syncAutoPreview();});
    to.input.addEventListener('change',()=>{repaintStopRows(stopValues());syncAutoPreview();});
    repaintStopRows(existingStops);

    form.append(el('h3','Coach Composition • Quick Presets & Auto-Numbered'));
    form.append(el('p','Click a Quick Rake preset below or tap default coach numbers on any class card (you can also type any custom number).','sr-note'));

    // One-click full rake presets for super-fast train creation
    const rakePresetsBox=el('div',undefined,'sr-card');
    rakePresetsBox.append(el('strong','⚡ One-Click Full Rake Presets'));
    const rakePresetsRow=el('div',undefined,'sr-actions');
    const applyRakePreset=map=>{
      for(const [code,ctrl] of Object.entries(controls)){
        ctrl.count.value=String(map[code]??0);
      }
      previewCount();showCapPreview();renderFormation(true);syncCoachPresetHighlights();
    };
    for(const [lbl,cfg] of [
      ['20× 3A + 2 EOG',{'3A':20,'EOG':2}],
      ['24× 3A + 2 EOG',{'3A':24,'EOG':2}],
      ['12× 3A + 2 EOG',{'3A':12,'EOG':2}],
      ['10× 3A + 2 EOG',{'3A':10,'EOG':2}],
      ['12× SL + 6× 3A + 2 EOG',{'SL':12,'3A':6,'EOG':2}],
      ['Clear All (0)',{}]
    ]){
      rakePresetsRow.append(btn(lbl,()=>applyRakePreset(cfg)));
    }
    rakePresetsBox.append(rakePresetsRow);
    form.append(rakePresetsBox);

    const composition=el('div',undefined,'sr-grid sr-coach-composition');
    const saved=new Map((coachPlans[initial.id]||[]).map(x=>[x.code,x]));
    const controls={};
    let formationOrder=Array.isArray(initial.coachOrder)?initial.coachOrder.map(id=>String(id).replace(/^SCBP(?=\d+$)/,'HCPV')):[];
    const formation=el('section',undefined,'sr-card');
    formation.append(el('h3','Coach position order'),el('p','EOG power cars are placed end-to-end automatically (EOG1 at the front next to the leading engine, EOG2 at the rear end of the coaches). Use the controls below to fine-tune any coach position.','sr-note'));
    const positionPicker=selectField('Select a coach to move',[],'');
    const formationPreview=el('div',undefined,'sr-formation-preview');
    const selectedIds=()=>Object.entries(controls).flatMap(([code,c])=>Array.from({length:Math.min(30,Math.max(0,Math.floor(Number(c.count.value)||0)))},(_,i)=>coachTypes[code].prefix+(i+1)));
    const defaultFormation=ids=>{
      const eogs=ids.filter(id=>id.startsWith('EOG'));
      const passenger=ids.filter(id=>!id.startsWith('EOG')&&!id.startsWith('HCPV'));
      const hcpvs=ids.filter(id=>id.startsWith('HCPV'));
      return [...eogs.slice(0,1),...passenger,...hcpvs,...eogs.slice(1)];
    };
    function renderFormation(reset=false,chosen=positionPicker.input.value){
      const ids=selectedIds(),valid=new Set(ids);
      const order=reset?[]:formationOrder.filter(id=>valid.has(id));
      if(reset||!order.length){
        formationOrder=defaultFormation(ids);
      }else{
        const missing=ids.filter(id=>!order.includes(id));
        if(!missing.length){
          formationOrder=order;
        }else{
          const missEogs=missing.filter(id=>id.startsWith('EOG'));
          const missPass=missing.filter(id=>!id.startsWith('EOG')&&!id.startsWith('HCPV'));
          const missHcpv=missing.filter(id=>id.startsWith('HCPV'));
          const hasFrontEog=order[0]?.startsWith('EOG');
          const frontAdd=hasFrontEog?[]:missEogs.slice(0,1);
          const rearAdd=hasFrontEog?missEogs:missEogs.slice(1);
          // Insert newly added passenger/HCPV coaches before any trailing rear EOGs
          let splitAt=order.length;
          while(splitAt>(hasFrontEog?1:0)&&order[splitAt-1].startsWith('EOG'))splitAt--;
          formationOrder=[...frontAdd,...order.slice(0,splitAt),...missPass,...missHcpv,...order.slice(splitAt),...rearAdd];
        }
      }
      positionPicker.input.replaceChildren(...formationOrder.map((id,index)=>{
        const o=el('option',(index+1)+'. '+id);o.value=id;o.selected=id===chosen;return o;
      }));
      formationPreview.replaceChildren(el('span','ENGINE','sr-formation-engine'),...formationOrder.map((id,index)=>el('span',(index+1)+' · '+id,id.startsWith('EOG')||id.startsWith('HCPV')?'sr-formation-service':'sr-formation-passenger')),...(pushPull.input.checked?[el('span','ENGINE','sr-formation-engine')]:[]));
    }
    function moveCoach(delta){
      const id=positionPicker.input.value,index=formationOrder.indexOf(id),next=index+delta;
      if(index<0||next<0||next>=formationOrder.length)return;
      [formationOrder[index],formationOrder[next]]=[formationOrder[next],formationOrder[index]];
      renderFormation(false,id);
    }
    formation.append(positionPicker.wrapper,row(btn('Move towards engine',()=>moveCoach(-1)),btn('Move towards rear',()=>moveCoach(1)),btn('Reset order',()=>renderFormation(true))),formationPreview);
    pushPull.input.addEventListener('change',()=>renderFormation());

    const showCapPreview=()=>{
      capPreview.replaceChildren(el('strong','LIVE BOOKING BREAKDOWN • Confirmed → RAC → Waiting List → REGRET'));
      const cap=Number(max.input.value);
      if(!Number.isSafeInteger(cap)||cap<1||cap>10000){
        capPreview.append(el('p','Enter a whole number from 1 to 10,000.','sr-note'));return;
      }
      const selected=Object.entries(controls).map(([code,control])=>{
        const count=Number(control.count.value)||0;
        const variantNumber=Number(control.variant.value)||0;
        const seats=coachTypes[code].variants[variantNumber]?.[1]||0;
        return {code,count,seats};
      }).filter(item=>item.count>0&&item.seats>0);
      if(!selected.length){
        capPreview.append(el('p','Pick a Quick Rake preset or coach count below to calculate berth capacity.','sr-note'));return;
      }
      const physicalTotal=selected.reduce((sum,item)=>sum+item.count*item.seats,0);
      const confirmed=Math.min(cap,physicalTotal);
      const racEligible=selected.some(item=>['SL','3A','3E','2A','GR3A'].includes(item.code));
      const rac=racEligible?4:0,wl=6;
      const firstRac=confirmed+1,firstWl=confirmed+rac+1,regretAt=confirmed+rac+wl+1;
      const stat=(label,value,detail,color)=>{
        const box=el('div',undefined,'sr-card');
        box.style.cssText='margin:0;background:var(--sr-ui-control);border:1px solid var(--sr-ui-line);border-radius:12px;min-width:0;';
        const heading=el('strong',label);heading.style.color=color;
        const number=el('div',value);number.style.cssText='font-size:22px;font-weight:800;margin-top:7px;color:var(--sr-ui-ink);';
        box.append(heading,number,el('p',detail,'sr-note'));
        return box;
      };
      const cards=el('div',undefined,'sr-grid');
      cards.style.margin='12px 0';
      cards.append(
        stat('PUBLIC BOOKING LIMIT',String(confirmed),'Bookings 1–'+confirmed,'var(--sr-ui-good)'),
        stat('RAC',String(rac),rac?firstRac+'–'+(firstWl-1):'Not offered for these coach classes','var(--sr-ui-warn)'),
        stat('WAITING LIST',String(wl),firstWl+'–'+(regretAt-1),'var(--sr-ui-violet)'),
        stat('REGRET',String(regretAt)+'+', 'Booking '+regretAt+' onward','var(--sr-ui-error)')
      );
      capPreview.append(cards);
      if(cap>physicalTotal)capPreview.append(el('p','Physical coach capacity is only '+physicalTotal+', so confirmed capacity is lower than the entered cap. Add coaches or reduce the limit.','sr-error'));
    };
    const previewCount=()=>{
      for(const [code,control] of Object.entries(controls)){
        const count=Number(control.count.value)||0;
        const type=coachTypes[code],variant=type.variants[Number(control.variant.value)];
        const ids=Array.from({length:Math.min(count,30)},(_,i)=>`${type.prefix}${i+1}`);
        control.preview.textContent=count
          ? (type.nonPassenger?`${ids.join(' · ')} • Non-passenger`:`${ids.join(' · ')} | ${variant[1]} seats/coach • ${count*variant[1]} physical places`)
          : 'No coaches selected';
      }
    };
    const coachPresetsMap={
      '3A':[0,10,12,16,20,24],
      'EOG':[0,1,2],
      'HCPV':[0,1,2,3,5],
      'SL':[0,6,8,10,12,16],
      '3E':[0,4,8,12,16,20],
      '2A':[0,1,2,3,4,6],
      '1A':[0,1,2,4],
      'CC':[0,6,8,10,12,16],
      'EC':[0,1,2,4],
      '2S':[0,2,4,6,8,10],
      'GR3A':[0,8,12,16,20],
      'GRCC':[0,8,12,16]
    };
    const syncCoachPresetHighlights=()=>{
      for(const ctrl of Object.values(controls)){
        const val=Number(ctrl.count.value)||0;
        for(const {b,n} of ctrl.presetBtns){
          b.classList.toggle('primary',n===val&&n>0);
        }
      }
    };
    const featuredCoachCodes=['3A','EOG','HCPV'];
    const coachEntries=[...featuredCoachCodes.filter(code=>coachTypes[code]),...Object.keys(coachTypes).filter(code=>!featuredCoachCodes.includes(code))].map(code=>[code,coachTypes[code]]);
    for(const [code,type] of coachEntries){
      const prior=type.nonPassenger?{count:initial.serviceCoaches?.[code]??(code==='HCPV'?initial.serviceCoaches?.SCBP:undefined)??0,variant:0}:saved.get(code);
      const card=el('div',undefined,'sr-card sr-coach-card');
      card.append(el('strong',`${type.name} (${code}) — ${type.prefix}1…`));
      const count=field('Number of coaches',prior?.count||0,'number');
      count.input.min='0';count.input.max='30';count.input.step='1';
      const presetRow=el('div',undefined,'sr-preset-row');
      const presetNums=coachPresetsMap[code]||[0,1,2,4];
      const presetBtns=[];
      for(const n of presetNums){
        const pb=btn(String(n),()=>{
          count.input.value=String(n);
          previewCount();showCapPreview();renderFormation();syncCoachPresetHighlights();
        });
        presetBtns.push({b:pb,n});
        presetRow.append(pb);
      }
      const variation=selectField(type.nonPassenger?'Coach design':'Coach design / capacity',type.variants.map((v,i)=>({value:i,label:v[0]+(type.nonPassenger?'':` • ${v[1]} seats`)})),prior?.variant||0);
      const preview=el('p','','sr-coach-preview');
      controls[code]={count:count.input,variant:variation.input,preview,presetBtns};
      count.input.addEventListener('input',()=>{previewCount();showCapPreview();renderFormation();syncCoachPresetHighlights();});
      variation.input.addEventListener('change',()=>{previewCount();showCapPreview();renderFormation();});
      card.append(count.wrapper,presetRow,variation.wrapper,preview);
      composition.append(card);
    }
    form.append(composition,formation);
    previewCount();showCapPreview();renderFormation();syncCoachPresetHighlights();
    if(isNew)syncReturnNumberOptions(true);else syncAutoPreview();
    max.input.addEventListener('input',showCapPreview);
    const save=el('button',isNew?'Save Train(s), Stops & Coaches':'Save Train Changes','primary');save.type='submit';
    form.append(row(save,btn('Back',()=>changeTab('trains'))));
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(save.disabled)return;save.disabled=true;
      try{
        if(!from.input.value||!to.input.value||from.input.value===to.input.value)throw Error('Choose two different stations.');
        const quota=Number(max.input.value);
        if(!Number.isInteger(quota)||quota<1||quota>10000)throw Error('Total bookings must be 1–10,000.');
        const all=Object.entries(controls).map(([code,c])=>({code,count:Number(c.count.value),variant:Number(c.variant.value)}));
        if(all.some(x=>!Number.isInteger(x.count)||x.count<0||x.count>30))throw Error('Each coach count must be between 0 and 30.');
        const plan=all.filter(x=>x.count>0&&!coachTypes[x.code].nonPassenger);
        const serviceCoaches=Object.fromEntries(all.filter(x=>coachTypes[x.code].nonPassenger).map(x=>[x.code,x.count]));
        if(all.reduce((n,x)=>n+x.count,0)>100)throw Error('Maximum 100 coaches per train.');
        renderFormation();
        if(!plan.length)throw Error('Select at least one reserved coach (e.g. click 20 on 3A or use a Quick Rake preset).');
        const finalName=composeTrainName(name.input.value,from.input.value,to.input.value,autoPrefix.input.checked);
        if(!finalName)throw Error('Enter a train name.');
        let returnPair=null;
        if(isNew&&returnPairEnabled?.input.checked){
          const retId=returnNumberInput.input.value.trim();
          const retName=composeTrainName(name.input.value,to.input.value,from.input.value,autoPrefix.input.checked);
          if(!retId)throw Error('Select or enter the return train number (−1 or +1 option), or untick Auto-create return train.');
          returnPair={id:retId,name:retName};
        }
        const next={...initial,id:id.input.value.trim(),name:finalName,from:from.input.value,to:to.input.value,departure:isNew?'':departure.input.value,active:active.input.value==='true',pushPull:pushPull.input.checked};
        const result=await api('/api/admin/train-with-limit','PUT',{
          train:next,originalId:existing?.id||null,
          arrival:isNew?'':arrival.input.value,
          journeyDate:journeyDay.input.value,maxBookings:quota,
          revision:catalog.revision,expectedSignature:editorSignature,
          coachPlan:plan,serviceCoaches,coachOrder:formationOrder,
          stops:stopValues(),returnPair
        });
        await refreshCatalog();
        collection('trains');
        if(result.returnTrain){
          showMessage($('sr-content'),'Added train pair: '+result.train.id+' ('+result.train.name+') & '+result.returnTrain.id+' ('+result.returnTrain.name+')!',true);
        }else{
          showMessage($('sr-content'),'Saved train '+result.train.id+' ('+result.train.name+').',true);
        }
      }catch(e){error(e);}finally{save.disabled=false;}
    });
    out.append(form);
  }
  function meals() {
    const out=page('Meals');
    // Food options can be changed without touching booking catalogue or history.
    const mealsCard=el('section',undefined,'sr-card');
    mealsCard.append(el('h3','Food Preference Options'));
    mealsCard.append(el('p','Add, edit or remove meal names offered to passengers when they book. Only the meal name is required. Old tickets keep the meal name originally booked.','sr-note'));
    const mealRows=el('div');
    mealRows.style.cssText='display:grid;gap:9px;margin:12px 0;';
    const mealInfo=el('p','Loading meal options…','sr-note');
    mealInfo.setAttribute('aria-live','polite');
    const mealAdd=btn('+ Add Meal',()=>{
      if(mealEntries.length>=15){mealInfo.textContent='Maximum 15 meal choices.';return;}
      mealEntries.push({name:'',editing:true});
      redrawMeals();
      const fields=mealRows.querySelectorAll('input');
      fields[fields.length-1]?.focus();
    });
    const mealSave=btn('Save Food Options',async()=>{
      if(!mealRevision)throw Error('Meal options have not loaded. Press Reload Meals.');
      const values=mealEntries.map(x=>x.name.trim().replace(/\s+/g,' '));
      if(values.length<1||values.length>15)throw Error('Keep 1 to 15 food options.');
      if(values.some(v=>v.length<2||v.length>24||!/^[A-Za-z0-9][A-Za-z0-9 ,.&()/'-]*$/.test(v)))
        throw Error('Meal names must be 2–24 characters using English letters, numbers and simple punctuation.');
      if(new Set(values.map(v=>v.toLowerCase())).size!==values.length)
        throw Error('Duplicate meal names are not allowed.');
      mealSave.disabled=true;
      try{
        const saved=await api('/api/admin/food-options','PUT',{options:values,revision:mealRevision});
        mealRevision=saved.revision;
        mealEntries=saved.options.map(name=>({name,editing:false}));
        redrawMeals();
        mealInfo.textContent='Meal names saved. New bookings will use this list; existing tickets remain unchanged.';
        mealInfo.className='sr-good';
      }catch(err){
        mealInfo.textContent=err.message;
        mealInfo.className='sr-error';
      }finally{mealSave.disabled=false;}
    },'primary');
    const mealReload=btn('Reload Meals',()=>loadMealOptions());
    mealsCard.append(mealRows,row(mealAdd,mealSave,mealReload),mealInfo);
    out.append(mealsCard);
    let mealEntries=[];
    let mealRevision='';
    function redrawMeals(){
      mealRows.replaceChildren();
      mealEntries.forEach((entry,index)=>{
        const line=el('div');
        line.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;';
        const label=el('span',String(index+1)+'.','sr-note');
        label.style.cssText='min-width:20px;font-weight:700;';
        const input=el('input');
        input.type='text';
        input.value=entry.name;
        input.maxLength=24;
        input.placeholder='Meal name';
        input.setAttribute('aria-label','Meal option '+(index+1));
        input.readOnly=!entry.editing;
        input.style.cssText='flex:1 1 180px;min-width:140px;box-sizing:border-box;padding:9px 11px;border:1px solid var(--sr-ui-line);border-radius:9px;background:var(--sr-ui-control);color:var(--sr-ui-ink);';
        input.addEventListener('input',()=>{
          entry.name=input.value;
          mealInfo.textContent='Unsaved changes — click Save Food Options.';
          mealInfo.className='sr-note';
        });
        const edit=btn(entry.editing?'Done':'Edit',()=>{
          entry.editing=!entry.editing;
          redrawMeals();
          if(entry.editing)mealRows.querySelectorAll('input')[index]?.focus();
        });
        const remove=btn('− Remove',()=>{
          if(mealEntries.length===1){
            mealInfo.textContent='At least one food option must remain.';
            mealInfo.className='sr-error';
            return;
          }
          mealEntries.splice(index,1);
          redrawMeals();
          mealInfo.textContent='Unsaved changes — click Save Food Options.';
          mealInfo.className='sr-note';
        },'danger');
        line.append(label,input,edit,remove);
        mealRows.append(line);
      });
    }
    async function loadMealOptions(){
      mealReload.disabled=true;
      mealSave.disabled=true;
      mealInfo.textContent='Loading meal options…';
      mealInfo.className='sr-note';
      try{
        const payload=await api('/api/admin/food-options');
        if(!mealsCard.isConnected)return;
        if(!Array.isArray(payload.options)||!payload.options.length||!payload.revision)
          throw Error('Server returned an invalid meal configuration.');
        mealRevision=payload.revision;
        mealEntries=payload.options.map(name=>({name,editing:false}));
        redrawMeals();
        mealInfo.textContent='Ready. Click Edit to rename, − Remove to delete, or + Add Meal.';
      }catch(err){
        mealInfo.textContent='Could not load meal options: '+err.message;
        mealInfo.className='sr-error';
      }finally{
        mealReload.disabled=false;
        mealSave.disabled=!mealRevision;
      }
    }
    void loadMealOptions();

  }

  function settings() {
    const out=page('Website Settings');
    const form=el('form');
    const controls={};
    for(const [key,value] of Object.entries(catalog.settings||{})) {
      if(key==='heroImage')continue;
      const f=field(key,value,['description','footerText'].includes(key)?'textarea':'text');
      controls[key]=f.input;form.append(f.wrapper);
      if(key==='heroImage'||key==='logoImage')addImageUpload(form,f.input);
    }
    const save=el('button','Save Changes','primary');save.type='submit';
    form.append(row(save,btn('Back',()=>changeTab('overview'))));
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(save.disabled)return;save.disabled=true;
      try{
        const next=await api('/api/admin/catalog');
        for(const [key,input] of Object.entries(controls))next.settings[key]=input.value;
        await api('/api/admin/catalog','PUT',next);
        await refreshCatalog();
        const target=page('Settings Saved');
        target.append(el('p','Settings saved. Refresh the public website to see your changes.','sr-good'),
          btn('Back to Settings',()=>changeTab('settings')),btn('Overview',()=>changeTab('overview')));
      }catch(e){error(e);}finally{save.disabled=false;}
    });
    out.append(form);

    // Discord announcements are server announcements, NOT private DMs.
    const announceSection=el('section',undefined,'sr-card');
    announceSection.append(el('h3','Discord Booking Announcements'));
    announceSection.append(el('p','Choose the Discord server channel and role to notify whenever an administrator opens or closes bookings. The bot will publish an English embed with the Swift Rail booking link and moderation rules.','sr-note'));
    const channelPicker=selectField('Announcement Channel',[{value:'',label:'Loading channels…'}],'');
    const rolePicker=selectField('Role to Mention',[{value:'',label:'Loading roles…'}],'');
    announceSection.append(channelPicker.wrapper,rolePicker.wrapper);
    const announceInfo=el('p','','sr-note');
    announceInfo.setAttribute('aria-live','polite');
    announceSection.append(announceInfo);
    const announceSave=btn('Save Discord Announcement Settings',async()=>{
      announceSave.disabled=true;
      try{
        const result=await api('/api/admin/discord-announcements','PUT',{
          channelId:channelPicker.input.value,roleId:rolePicker.input.value
        });
        showMessage(announceSection,result.channelId?'Discord announcements configured.':'Discord announcements disabled.',true);
      }finally{announceSave.disabled=false;}
    },'primary');
    announceSection.append(row(announceSave));
    out.append(announceSection);
    api('/api/admin/discord-announcements').then(data=>{
      if(!channelPicker.input.isConnected)return;
      const channelChoices=[{value:'',label:'Disable announcements'},...(data.channels||[]).map(channel=>({value:channel.id,label:`#${channel.name}`}))];
      const roleChoices=[{value:'',label:'No role selected'},...(data.roles||[]).map(role=>({value:role.id,label:`@${role.name}${role.mentionable?'':' (mention permission required)'}`}))];
      const fill=(control,options,selected)=>{
        control.replaceChildren(...options.map(entry=>{
          const option=el('option',entry.label);option.value=entry.value;
          if(String(entry.value)===String(selected||''))option.selected=true;
          return option;
        }));
        if(selected&&!options.some(x=>x.value===selected)){
          const option=el('option','Previously selected — channel or role unavailable');
          option.value=selected;option.selected=true;control.prepend(option);
        }
      };
      fill(channelPicker.input,channelChoices,data.channelId);
      fill(rolePicker.input,roleChoices,data.roleId);
      if(data.error){announceInfo.textContent=`Discord list unavailable: ${data.error}`;announceSave.disabled=true;}
      else announceInfo.textContent='Bot needs View Channel, Send Messages, Embed Links and permission to mention the selected role. Never use @everyone for these announcements.';
    }).catch(error=>{if(announceInfo.isConnected){announceInfo.textContent=error.message;announceSave.disabled=true;}});

    // Image is intentionally blank until an HTTPS URL is configured.
    const heroSection=el('div',undefined,'sr-card');
    heroSection.append(el('h3','Homepage Train Image'));
    heroSection.append(el('p','Paste an HTTPS image URL to show it on the homepage. Leave the field blank to show no image.','sr-note'));
    const heroLink=field('Homepage Image URL (HTTPS)','');
    heroLink.input.placeholder='https://example.com/railway-image.png';
    heroSection.append(heroLink.wrapper);
    const heroPreview=el('img',undefined,'sr-dest-preview');
    heroPreview.alt='Homepage image preview';
    heroPreview.hidden=true;
    heroSection.append(heroPreview);
    heroLink.input.addEventListener('input',()=>{
      const u=heroLink.input.value.trim();
      heroPreview.hidden=!/^https:\/\//.test(u);
      if(!heroPreview.hidden)heroPreview.src=u;
    });
    const heroButton=btn('Save Homepage Image',async()=>{
      const u=heroLink.input.value.trim();
      heroButton.disabled=true;
      try{
        const result=await api('/api/admin/hero-image','PUT',{url:u});
        setHeroArtwork(result.url);
        showMessage(heroSection,result.url?'Homepage image saved.':'Homepage image cleared.',true);
      }finally{heroButton.disabled=false;}
    },'primary');
    const clearHero=btn('Clear Image',async()=>{
      heroLink.input.value='';
      heroButton.disabled=true;
      try{
        await api('/api/admin/hero-image','PUT',{url:''});
        setHeroArtwork('');heroPreview.hidden=true;
        showMessage(heroSection,'Homepage image cleared.',true);
      }finally{heroButton.disabled=false;}
    });
    heroSection.append(row(heroButton,clearHero));
    out.append(heroSection);
    api('/api/admin/hero-image').then(r=>{
      if(!heroLink.input.isConnected)return;
      heroLink.input.value=r.url||'';
      heroPreview.hidden=!r.url;
      if(r.url)heroPreview.src=r.url;
    }).catch(e=>{if(heroLink.input.isConnected)showMessage(heroSection,e.message);});

    // Destination cover images are managed INSIDE Settings, not just in Destinations.
    out.append(el('h3','Explore Our Destinations • Cover Images'));
    out.append(el('p','Replace the colored Goa, Jaipur, Chennai and other destination cards with your own photos. Upload PNG/JPEG/WebP (max 750 KB), or paste a public HTTPS image URL.','sr-note'));
    for(const [index,destination] of (catalog.destinations||[]).entries()) {
      const card=el('div',undefined,'sr-card');
      card.append(el('strong',destination.title||`Destination ${index+1}`));
      const cover=el('img',undefined,'sr-dest-preview');
      cover.alt=`Cover preview for ${destination.title||'destination'}`;
      const imageIsSafe=value=>typeof value==='string' && (
        /^https:\/\/[^\s<>"']{1,2000}$/.test(value) ||
        /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value)
      );
      const current=destination.image||'';
      if(imageIsSafe(current))cover.src=current;
      card.append(cover);
      const image=field('Cover image URL (HTTPS)',current);
      card.append(image.wrapper);
      image.input.addEventListener('input',()=>{
        pendingPhoto='';
        if(imageIsSafe(image.input.value.trim()))cover.src=image.input.value.trim();
      });
      let pendingPhoto='';
      const upload=field('Upload photo','', 'file');
      upload.input.accept='image/png,image/jpeg,image/webp';
      card.append(upload.wrapper);
      upload.input.addEventListener('change',()=>{
        const file=upload.input.files?.[0];if(!file)return;
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>750000){
          error(Error('Please choose a PNG, JPEG or WebP image under 750 KB.'));return;
        }
        const reader=new FileReader();
        reader.onload=()=>{
          pendingPhoto=String(reader.result||'');
          image.input.value=''; // Never put a huge base64 payload inside the URL input.
          cover.src=pendingPhoto;
        };
        reader.readAsDataURL(file);
      });
      const crop=destinationCropTool(()=>pendingPhoto||image.input.value.trim(),value=>{
        pendingPhoto=value;image.input.value='';cover.src=value;
      });
      card.append(crop.element);
      const saveImage=btn('Save Destination Image',async()=>{
        const value=pendingPhoto || image.input.value.trim();
        if(value && !imageIsSafe(value))throw Error('Use an HTTPS image URL or upload a PNG/JPEG/WebP file.');
        saveImage.disabled=true;
        try{
          await api('/api/admin/destination-image','PUT',{
            index, expectedTitle:destination.title, image:value
          });
          await refreshCatalog();
          await repaintDestinations();
          pendingPhoto='';
          image.input.value=catalog.destinations[index]?.image||'';
          const info=el('p','Destination image saved and applied to the website.','sr-good');
          card.append(info);
        }finally{saveImage.disabled=false;}
      },'primary');
      card.append(row(saveImage,btn('Remove Image',async()=>{
        if(!confirm('Remove this destination cover image and restore the default background?'))return;
        await api('/api/admin/destination-image','PUT',{
          index, expectedTitle:destination.title, image:''
        });
        await refreshCatalog();
        await repaintDestinations();
        settings();
      })));
      out.append(card);
    }
    // Explicit any-of role selection, validated against the configured guild.
    const roleCard=el('div',undefined,'sr-card');
    roleCard.append(el('h3','Duty Pass / Staff Role Security'),el('p','Select every Discord role that should be allowed to book Duty Pass tickets. Holding ANY one selected role is sufficient. Administrator access alone does not grant Duty Pass.','sr-note'));
    const roleSearch=field('Search Discord server roles','');
    roleSearch.input.placeholder='Search by role name…';
    const roleList=el('div'),roleCount=el('p','','sr-note'),roleFeedback=el('p','Loading Discord server roles…','sr-note'),roleTestResult=el('p','','sr-note');
    Object.assign(roleList.style,{maxHeight:'300px',overflowY:'auto',border:'1px solid var(--line,#dfc6ad)',borderRadius:'9px',padding:'8px'});
    let selected=new Set(),roles=[],revision=null,loaded=false,busy=false,loadSequence=0;
    function renderRoles(){
      const filter=roleSearch.input.value.trim().toLowerCase();
      roleList.replaceChildren();
      for(const role of roles){
        if(filter&&!role.name.toLowerCase().includes(filter))continue;
        const label=el('label');Object.assign(label.style,{display:'flex',alignItems:'center',gap:'10px',padding:'8px 6px',cursor:'pointer',textTransform:'none',letterSpacing:'normal'});
        const box=el('input');box.type='checkbox';box.checked=selected.has(role.id);box.disabled=busy;
        Object.assign(box.style,{width:'17px',height:'17px',margin:'0',flex:'0 0 auto',accentColor:'#153965'});
        box.addEventListener('change',()=>{if(box.checked)selected.add(role.id);else selected.delete(role.id);updateRoleCount();});
        label.append(box,el('span',role.name));roleList.append(label);
      }
      if(!roleList.childElementCount)roleList.append(el('p',loaded?'No matching roles.':'Role list not loaded.','sr-note'));
      updateRoleCount();
    }
    function updateRoleCount(){
      const missing=[...selected].filter(id=>!roles.some(role=>role.id===id));
      roleCount.textContent=selected.size+' role(s) selected'+(missing.length?' • '+missing.length+' previously saved role(s) no longer in this server list':'');
      roleSave.disabled=!loaded||busy||missing.length>0;
      removeMissing.hidden=!loaded||!missing.length;
    }
    const roleSave=btn('Save Duty Pass Roles',async()=>{
      if(!loaded||busy)return;
      if(!selected.size&&!confirm('Disable Duty Pass for all users? Existing tickets will remain unchanged.'))return;
      busy=true;renderRoles();
      try{
        const saved=await api('/api/admin/duty-pass-role','PUT',{roleIds:[...selected],revision});
        revision=saved.revision;selected=new Set(saved.roleIds||[]);
        roleFeedback.textContent=saved.configured?'Saved. Any selected role now grants Duty Pass eligibility.':'Duty Pass disabled. Existing tickets unchanged.';
        roleFeedback.className='sr-good';
        roleTestResult.textContent='';
      }catch(e){roleFeedback.textContent=e.message||'Could not save roles.';roleFeedback.className='sr-error';}
      finally{busy=false;renderRoles();}
    },'primary');
    const removeMissing=btn('Remove unavailable saved roles',()=>{
      selected=new Set([...selected].filter(id=>roles.some(role=>role.id===id)));renderRoles();
    });
    removeMissing.hidden=true;
    const roleRefresh=btn('Refresh server roles',async()=>{
      if(busy)return;
      if(loaded&&revision!==JSON.stringify([...selected].sort())&&!confirm('Discard unsaved role selection and reload?'))return;
      await loadRoles();
    });
    const roleTest=btn('Test my Duty Pass access',async()=>{
      roleTest.disabled=true;roleTestResult.className='sr-note';roleTestResult.textContent='Checking your signed-in Discord account against saved roles…';
      try{
        const d=await api('/api/admin/duty-pass-role/test');
        if(!roleCard.isConnected)return;
        const names=(d.matchedRoleIds||[]).map(id=>roles.find(role=>role.id===id)?.name||id);
        roleTestResult.className=d.eligible?'sr-good':'sr-error';
        roleTestResult.textContent=(d.eligible?'Eligible — ':'Not eligible — ')+d.message+' Account: '+d.account+(names.length?' • Matched: '+names.join(', '):'');
      }catch(e){roleTestResult.className='sr-error';roleTestResult.textContent=e.message||'Role verification failed.';}
      finally{roleTest.disabled=false;}
    });
    async function loadRoles(){
      const seq=++loadSequence;loaded=false;busy=true;roleRefresh.disabled=true;
      roleFeedback.className='sr-note';roleFeedback.textContent='Loading roles from Discord…';renderRoles();
      try{
        const data=await api('/api/admin/duty-pass-role');
        if(seq!==loadSequence||!roleCard.isConnected)return;
        selected=new Set(data.roleIds||[]);roles=Array.isArray(data.roles)?data.roles:[];revision=data.revision;
        if(data.error||typeof revision!=='string')throw Error(data.error||'Update the Swift Rail backend to enable multiple roles.');
        loaded=true;
        roleFeedback.className='sr-note';
        roleFeedback.textContent='Configured Discord server ID: '+data.guildId+' • '+roles.length+' selectable roles. '+(data.configured?'Existing role selection loaded.':'Duty Pass currently disabled.');
      }catch(e){if(seq===loadSequence){roleFeedback.className='sr-error';roleFeedback.textContent='Could not load server roles: '+e.message+'. Existing permissions are unchanged.';}}
      finally{if(seq===loadSequence){busy=false;roleRefresh.disabled=false;renderRoles();}}
    }
    roleSearch.input.addEventListener('input',renderRoles);
    roleCard.append(roleSearch.wrapper,roleList,roleCount,roleFeedback,row(roleSave,roleRefresh,removeMissing),row(roleTest),roleTestResult);
    out.append(roleCard);void loadRoles();
  }
  async function downloadBookingArchive(format,scope) {
    const url=`/api/admin/bookings/export.${format}?scope=${encodeURIComponent(scope)}`;
    const response=await fetch(url,{credentials:'same-origin',cache:'no-store'});
    if(!response.ok){
      let message='Could not generate the booking archive.';
      try{message=(await response.json()).error||message;}catch{}
      throw Error(message);
    }
    const type=response.headers.get('content-type')||'';
    if(format==='pdf'&&!type.includes('application/pdf'))throw Error('The server did not return a PDF file.');
    if(format==='xlsx'&&!type.includes('spreadsheetml.sheet'))throw Error('The server did not return an Excel workbook.');
    const name=`SwiftRail-${scope==='confirmed'?'Confirmed':'All'}-Bookings-${new Date().toISOString().slice(0,10)}.${format}`;
    const address=URL.createObjectURL(await response.blob());
    const link=el('a');link.href=address;link.download=name;document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(address),30000);
  }
  async function clearAdminData(kind,button) {
    const timetable=kind==='timetable';
    const endpoint='/api/admin/clear-all-'+kind;
    const phrase=timetable?'DELETE ALL TIMETABLE DATA':'DELETE ALL EFT';
    button.disabled=true;
    try{
      const stats=await api(endpoint);
      if(timetable&&(stats.activeBookings||stats.activeEfts)){
        throw Error('Timetable reset blocked: '+stats.activeBookings+' current/future bookings and '+stats.activeEfts+' current/future EFTs. Resolve them separately first. Nothing deleted.');
      }
      if(!stats.total){showMessage($('sr-content'),'There are no records to clear.',true);return;}
      const warning=timetable
        ? 'Remove all saved timetable dates, imports, previews and publication records, including upcoming chart locks. Trains, coach plans, base routes and bookings will remain. Previously posted Discord messages will remain.'
        : 'Permanently remove all issued EFT records, including fine-only tickets and berth allocations. These berths will be released; ordinary bookings remain. In-game copies restored from separate Roblox storage may require a game-side fix.';
      if(!confirm(warning+'\nRecords to remove: '+stats.total+'\nContinue?'))return;
      if(prompt('Type '+phrase+' to confirm:')!==phrase)return;
      const response=await api(endpoint,'POST',{confirm:phrase,expectedCount:stats.total,revision:stats.revision});
      await refreshCatalog();
      await changeTab(timetable?'timetable':'bookings');
      showMessage($('sr-content'),response.deleted+' records cleared. '+(timetable?'Import a fresh timetable or edit your trains.':'Website EFT records cleared; normal bookings preserved.'),true);
    }finally{button.disabled=false;}
  }
  async function clearAllBookings(total) {
    if(!Number.isSafeInteger(total)||total<0)throw Error('Booking count could not be verified. Refresh the page.');
    if(total===0){showMessage($('sr-content'),'There are no bookings to clear.',true);return;}
    const warning=`This will permanently delete all ${total} booking records, including confirmed tickets. Previous PNRs and PDF downloads will stop working. Export a backup first. Continue?`;
    if(!confirm(warning))return;
    if(prompt('Type DELETE ALL BOOKINGS to permanently delete every ticket:')!=='DELETE ALL BOOKINGS')return;
    const response=await api('/api/admin/clear-all-bookings','POST',{
      confirm:'DELETE ALL BOOKINGS',expectedCount:total
    });
    await changeTab('bookings');
    showMessage($('sr-content'),`${response.deleted} bookings permanently cleared.`,true);
  }

  async function deleteTrainBookings(trainId,date) {
    if(!trainId)throw Error('Select a particular train first.');
    const scope=date?'date':'all';
    const endpoint='/api/admin/bookings/delete-by-train';
    const params={trainId,date,scope};
    const stats=await api(endpoint+'?'+new URLSearchParams(params));
    if(!stats.total){showMessage($('sr-content'),'No tickets to delete for this train and date scope.',true);return;}
    const summary=Object.entries(stats.statuses).map(([status,n])=>status+': '+n).join(' • ');
    const reasonInput=prompt('Reason for deleting tickets for '+stats.trainId+' — '+stats.trainName+' (3–160 characters):','');
    if(reasonInput===null)return;
    const reason=reasonInput.replace(/[\x00-\x1F\x7F]/g,' ').trim();
    if(reason.length<3||reason.length>160)throw Error('Reason must be 3–160 characters. Nothing deleted.');
    if(!confirm('PERMANENTLY DELETE '+stats.total+' tickets?\n\nTrain: '+stats.trainId+' — '+stats.trainName+'\nJourney scope: '+(date||'ALL DATES ('+stats.dates.length+' dates)')+'\n'+summary+'\n\nAll matching tickets across every page will be deleted. PNRs and PDF downloads will stop working. Other trains, EFTs and timetable settings are unaffected. Existing chart, REGRET and capacity locks are not reset. Export a backup first.'))return;
    if(prompt('Type '+stats.phrase+' to confirm permanent deletion:')!==stats.phrase)return;
    const result=await api(endpoint,'POST',{...params,confirm:stats.phrase,expectedCount:stats.total,fingerprint:stats.fingerprint,reason});
    await changeTab('bookings');
    showMessage($('sr-content'),result.deleted+' tickets deleted for '+trainId+' ('+(date||'all dates')+'). Other trains untouched.',true);
  }

  async function deleteSingleBooking(booking) {
    const pnr=String(booking.pnr||'');
    if(!/^SR[A-F0-9]{8}$/.test(pnr))throw Error('Invalid PNR. Refresh All Bookings.');
    const answer=prompt('Enter reason for deleting '+pnr+' (3–160 characters):','');
    if(answer===null)return;
    const reason=answer.replace(/[\x00-\x1F\x7F]/g,' ').trim();
    if(reason.length<3||reason.length>160)throw Error('Reason must be 3–160 characters. Nothing was deleted.');
    if(!confirm('Delete ONLY booking '+pnr+' ('+booking.passenger+')?\n\nReason: '+reason+'\n\nOther bookings remain safe.'))return;
    const result=await api('/api/admin/tickets/'+encodeURIComponent(pnr)+'/delete','POST',{
      confirm:'DELETE '+pnr,expectedStatus:booking.status,reason
    });
    if(result.deleted!==1||result.pnr!==pnr)throw Error('Server did not confirm the deletion.');
    await changeTab('bookings');
    showMessage($('sr-content'),'Deleted '+pnr+' only. Reason recorded in Audit Log.',true);
  }

  const formatIST=date=>{
    if(!date)return 'Not recorded';
    const d=new Date(date);
    if(!Number.isFinite(d.getTime()))return String(date);
    return new Intl.DateTimeFormat('en-IN',{
      timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',
      hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true
    }).format(d)+' IST';
  };

  async function bookings(pending,request) {
    page(pending?'Pending Approvals':'All Bookings').append(el('p','Loading bookings…','sr-note'));
    const parameters=new URLSearchParams({
      trainId:bookingSearchState.trainId,date:bookingSearchState.date,q:bookingSearchState.q,page:String(bookingSearchState.page)
    });
    const [response,stats]=await Promise.all([
      api(pending?'/api/admin/pending':'/api/admin/bookings/search?'+parameters.toString()),
      api('/api/admin/booking-count')
    ]);
    if(request!==version)return;
    const list=pending?response:response.rows;
    if(!pending)bookingSearchState.page=response.page;
    const out=page(pending?'Pending Approvals':'All Bookings');
    out.append(el('p',stats.total+' total bookings • '+(stats.byStatus.Confirmed||0)+
      ' confirmed • '+(stats.byStatus.Pending||0)+' pending','sr-note'));
    const toolbar=row(btn('Refresh',()=>changeTab(pending?'pending':'bookings')));
    if(!pending){
      const archive=el('div',undefined,'sr-archive-menu');archive.hidden=true;
      archive.append(el('p','Choose a download format for all booking records.','sr-note'),
        row(btn('Export as Excel (.xlsx)',()=>downloadBookingArchive('xlsx','all'),'primary'),
          btn('Export as PDF (.pdf)',()=>downloadBookingArchive('pdf','all'),'primary')));
      const exportButton=btn('Export All Booking Data',()=>{
        archive.hidden=!archive.hidden;
        exportButton.setAttribute('aria-expanded',String(!archive.hidden));
      },'primary');
      exportButton.setAttribute('aria-expanded','false');
      toolbar.append(btn('Clear All Bookings',()=>clearAllBookings(stats.total),'danger'),exportButton);
      const clearEft=btn('Delete All EFT',()=>clearAdminData('eft',clearEft),'danger');
      const autoDelToggleBtn=btn('⏱ Auto-Delete Settings',()=>{
        autoDelBox.hidden=!autoDelBox.hidden;
        autoDelToggleBtn.setAttribute('aria-expanded',String(!autoDelBox.hidden));
      });
      autoDelToggleBtn.setAttribute('aria-expanded','true');
      toolbar.append(clearEft,autoDelToggleBtn);

      // Auto-Delete Bookings & EFT Card (tick/untick + adjustable hours slider bar)
      const autoDelBox=el('div',undefined,'sr-card');
      autoDelBox.style.borderLeft='4px solid var(--sr-ui-primary)';
      autoDelBox.append(
        el('h3','Automatic Old Data Cleanup (Auto-Delete)'),
        el('p','Tick to automatically delete old Bookings and/or EFT records after your chosen number of hours. Adjust the slider bar anytime (1 hour to 7 days).','sr-note')
      );
      const adStatus=el('p','Loading auto-delete settings…','sr-note');
      const adGrid=el('div',undefined,'sr-grid');

      const fmtHours=h=>h>=24&&h%24===0?(h+' hrs ('+(h/24)+'d)'):h+' hrs';
      function makeRetentionControl(title,checkboxLabel){
        const box=el('div',undefined,'sr-card');
        box.style.margin='0';
        const chk=field(checkboxLabel,false,'checkbox');
        const rangeRow=el('div',undefined,'sr-range-row');
        const slider=el('input');slider.type='range';slider.min='1';slider.max='168';slider.step='1';slider.value='24';
        const pill=el('span','24 hrs (1d)','sr-range-pill');
        rangeRow.append(slider,pill);
        const presets=el('div',undefined,'sr-preset-row');
        const dueNote=el('p','','sr-note');
        const sync=()=>{
          const h=Number(slider.value)||24;
          pill.textContent=fmtHours(h);
          slider.disabled=!chk.input.checked;
          box.style.borderColor=chk.input.checked?'var(--sr-ui-primary)':'var(--sr-ui-line)';
        };
        for(const hr of [6,12,24,48,72,168]){
          const pb=btn(hr===168?'7d':hr+'h',()=>{chk.input.checked=true;slider.value=String(hr);sync();});
          presets.append(pb);
        }
        chk.input.addEventListener('change',sync);
        slider.addEventListener('input',sync);
        box.append(el('strong',title),chk.wrapper,rangeRow,presets,dueNote);
        sync();
        return {box,chk,slider,dueNote,sync};
      }

      const adBookings=makeRetentionControl('Auto-Delete Bookings','Enable Auto-Delete for Old Bookings');
      const adEft=makeRetentionControl('Auto-Delete EFT','Enable Auto-Delete for Old EFTs');
      adGrid.append(adBookings.box,adEft.box);

      const adFeedback=el('p','','sr-note');
      const adSaveBtn=btn('Save Auto-Delete Settings',async()=>{
        adSaveBtn.disabled=true;adRunBtn.disabled=true;
        try{
          const r=await api('/api/admin/auto-delete-settings','PUT',{
            bookingsEnabled:adBookings.chk.input.checked,
            bookingsHours:Number(adBookings.slider.value),
            eftEnabled:adEft.chk.input.checked,
            eftHours:Number(adEft.slider.value)
          });
          applyAutoDeleteState(r);
          adFeedback.className='sr-good';
          adFeedback.textContent='Saved! Auto-Delete Bookings: '+(r.bookingsEnabled?'ON ('+fmtHours(r.bookingsHours)+')':'OFF')+' • Auto-Delete EFT: '+(r.eftEnabled?'ON ('+fmtHours(r.eftHours)+')':'OFF');
        }catch(e){adFeedback.className='sr-error';adFeedback.textContent=e.message||'Could not save settings.';}
        finally{adSaveBtn.disabled=false;adRunBtn.disabled=false;}
      },'primary');
      const adRunBtn=btn('Run Cleanup Now',async()=>{
        if(!adBookings.chk.input.checked&&!adEft.chk.input.checked)throw Error('Tick Auto-Delete Bookings and/or Auto-Delete EFT first.');
        if(!confirm('Save these hours and immediately delete all records older than the selected limit?'))return;
        adSaveBtn.disabled=true;adRunBtn.disabled=true;
        try{
          const r=await api('/api/admin/auto-delete-settings','PUT',{
            bookingsEnabled:adBookings.chk.input.checked,
            bookingsHours:Number(adBookings.slider.value),
            eftEnabled:adEft.chk.input.checked,
            eftHours:Number(adEft.slider.value),
            runNow:true
          });
          applyAutoDeleteState(r);
          const c=r.cleanup||{deletedBookings:0,deletedEft:0};
          await changeTab('bookings');
          showMessage($('sr-content'),'Cleanup complete: '+c.deletedBookings+' old bookings and '+c.deletedEft+' old EFTs deleted.',true);
        }catch(e){adFeedback.className='sr-error';adFeedback.textContent=e.message||'Cleanup failed.';}
        finally{adSaveBtn.disabled=false;adRunBtn.disabled=false;}
      });

      function applyAutoDeleteState(r){
        adBookings.chk.input.checked=!!r.bookingsEnabled;
        adBookings.slider.value=String(Math.min(168,Math.max(1,Number(r.bookingsHours)||24)));
        adBookings.sync();
        adBookings.dueNote.textContent=(r.bookingsEnabled?'ACTIVE':'OFF')+' • Deletes bookings created more than '+fmtHours(r.bookingsHours)+' ago ('+(r.dueBookings||0)+' currently older)';
        adEft.chk.input.checked=!!r.eftEnabled;
        adEft.slider.value=String(Math.min(168,Math.max(1,Number(r.eftHours)||24)));
        adEft.sync();
        adEft.dueNote.textContent=(r.eftEnabled?'ACTIVE':'OFF')+' • Deletes EFTs created more than '+fmtHours(r.eftHours)+' ago ('+(r.dueEft||0)+' currently older)';
        const activeCount=(r.bookingsEnabled?1:0)+(r.eftEnabled?1:0);
        autoDelToggleBtn.textContent=activeCount?'⏱ Auto-Delete: ON':'⏱ Auto-Delete: OFF';
        adStatus.textContent=r.lastRunAt
          ? 'Last auto-cleanup: '+formatIST(r.lastRunAt)+' ('+r.lastDeletedBookings+' bookings, '+r.lastDeletedEft+' EFTs removed)'
          : 'Auto-cleanup runs automatically in the background every minute when enabled.';
      }
      autoDelBox.append(adStatus,adGrid,row(adSaveBtn,adRunBtn),adFeedback);
      void api('/api/admin/auto-delete-settings').then(r=>{
        if(autoDelBox.isConnected)applyAutoDeleteState(r);
      }).catch(e=>{if(adStatus.isConnected)adStatus.textContent='Auto-delete settings unavailable: '+(e.message||e);});

      out.append(toolbar,archive,autoDelBox,el('p','Export a backup before clearing bookings. Deletion is permanent.','sr-note'));
      const panel=el('div',undefined,'sr-card');
      const filters=el('div');filters.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;align-items:end;';
      const trainField=selectField('Filter by Train',
        [{value:'',label:'All trains'},...(response.trains||[]).map(t=>({value:t.id,label:t.id+' — '+t.name}))],
        bookingSearchState.trainId);
      const dateField=field('Journey date (optional)',bookingSearchState.date,'date');
      const searchField=field('Search bookings',bookingSearchState.q);
      searchField.input.placeholder='PNR, name, Roblox, Discord, train, station…';
      const applyFilters=()=>{
        bookingSearchState.trainId=trainField.input.value;
        bookingSearchState.date=dateField.input.value;
        bookingSearchState.q=searchField.input.value.trim();
        bookingSearchState.page=1;
        void changeTab('bookings');
      };
      searchField.input.addEventListener('keydown',event=>{
        if(event.key==='Enter'){event.preventDefault();applyFilters();}
      });
      trainField.input.addEventListener('change',applyFilters);
      dateField.input.addEventListener('change',applyFilters);
      filters.append(trainField.wrapper,dateField.wrapper,searchField.wrapper,
        btn('Search',applyFilters,'primary'),
        btn('Clear Filters',()=>{
          bookingSearchState.trainId='';bookingSearchState.date='';bookingSearchState.q='';bookingSearchState.page=1;
          void changeTab('bookings');
        }));
      panel.append(filters);
      const scopedDelete=btn('Delete All Tickets for Selected Train',()=>deleteTrainBookings(bookingSearchState.trainId,bookingSearchState.date),'danger');
      const deleteNote=el('p','Choose a train and optionally a journey date. Clear text search before bulk deletion. Blank date means all dates for the selected train only.','sr-note');
      function updateDeleteState(){
        scopedDelete.disabled=!bookingSearchState.trainId||!!bookingSearchState.q||!!searchField.input.value.trim()||trainField.input.value!==bookingSearchState.trainId||dateField.input.value!==bookingSearchState.date;
      }
      searchField.input.addEventListener('input',updateDeleteState);updateDeleteState();
      panel.append(row(scopedDelete),deleteNote);
      out.append(panel,el('p',response.total+' matching bookings • Page '+response.page+
        ' of '+response.totalPages,'sr-note'));
    }else out.append(toolbar);

    if(!list.length){out.append(el('p','No matching bookings found.','sr-note'));return;}
    for(const b of list){
      const card=el('div',undefined,'sr-card');
      const displayStatus=b.status==='RAC'?'RAC '+(b.queueNumber||1):
        b.status==='Waitlisted'?'WL '+(b.queueNumber||1):b.status;
      card.append(el('strong',b.pnr+' • '+b.passenger+' • '+displayStatus),
        el('p',(b.trainName||'Train')+' ['+(b.trainId||'—')+'] • '+b.from+' → '+b.to+
          ' • '+b.date+' • '+b.coach,'sr-note'),
        el('p','Requested Seat / Berth Preference: '+(b.preference||'No preference'),'sr-note'),
        el('p','Food Preference: '+(b.foodPreference||'Not specified'),'sr-note'),
        el('p','Boarding At: '+(b.boardingAt||b.from||'—'),'sr-note'),
        el('p','Roblox: '+(b.robloxUsername||'—')+' • Discord: '+(b.discordUsername||'—')+
          ' • Quota: '+(({GN:'General',DP:'Duty Pass',TQ:'Tatkal (legacy)'})[b.quota]||b.quota||'General'),'sr-note'));
      if(['Pending','RAC','Waitlisted'].includes(b.status)){
        const actions=[btn(b.status==='Pending'?'Select Seat / Confirm':'Allot Seat / Confirm',()=>allocate(b.pnr),'primary')];
        if(b.status==='Pending')actions.push(btn('Reject',()=>rejectBooking(b.pnr),'danger'));
        card.append(row(...actions));
      }
      if(b.vikalpOpted && ['Pending','RAC','Waitlisted'].includes(b.status))
        card.append(row(btn('VIKALP • Alternative Trains',()=>vikalpPanel(b.pnr),'primary')));
      if(b.vikalpOpted)card.append(el('p','VIKALP opted in by passenger','sr-note'));
      if(b.status==='Confirmed')card.append(el('p','Coach '+(b.coachId||b.coachNumber||1)+
        ', Seat '+b.seat+(b.berthType?' • '+b.berthType:''),'sr-note'));
      if(String(b.boardingNote||'').trim()){
        const note=el('p','Passenger Boarding Note: '+String(b.boardingNote).trim(),'sr-note');
        note.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;border-left:3px solid #da7833;background:var(--sr-ui-control);padding:9px 11px;border-radius:7px;color:var(--sr-ui-ink)';
        card.append(note);
      }
      const details=el('details');details.style.marginTop='11px';
      details.append(el('summary','View all passenger / booking details'));
      const info=el('div');info.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:7px 16px;margin-top:10px;';
      for(const [label,value] of [
        ['Passenger name',b.passenger],['Roblox username',b.robloxUsername],
        ['Discord username',b.discordUsername],['Discord user ID',b.userId],
        ['Train number',b.trainId],['Train name',b.trainName],
        ['Boarding from',b.from],['Boarding At',b.boardingAt||b.from],['Destination',b.to],['Journey date',b.date],
        ['Departure',b.departure],['Class',b.coach],['Quota',b.quota],
        ['Seat preference',b.preference],['Food preference',b.foodPreference||'Not specified'],['Coach ID',b.coachId],
        ['Coach number',b.coachNumber],['Seat number',b.seat],['Berth type',b.berthType],
        ['Age (legacy)',b.age],['Gender (legacy)',b.gender],
        ['Citizenship (legacy)',b.citizenship],['Country (legacy)',b.countryName],
        ['Demo card style',b.demoCardBrand],
        ['Booking created',b.createdAt?formatIST(b.createdAt):''],
        ['Confirmed at',b.confirmedAt?formatIST(b.confirmedAt):''],
        ['Rejection / cancellation reason',b.reason]
      ]){
        if(value!==null&&value!==undefined&&value!=='')info.append(el('p',label+': '+value,'sr-note'));
      }
      details.append(info);card.append(details);
      if(!pending)card.append(row(btn('Delete This Booking',()=>deleteSingleBooking(b),'danger')));
      out.append(card);
    }
    if(!pending&&response.totalPages>1){
      const previous=btn('← Previous',()=>{
        bookingSearchState.page=Math.max(1,bookingSearchState.page-1);void changeTab('bookings');
      });
      previous.disabled=response.page<=1;
      const next=btn('Next →',()=>{
        bookingSearchState.page=Math.min(response.totalPages,bookingSearchState.page+1);void changeTab('bookings');
      });
      next.disabled=response.page>=response.totalPages;
      out.append(row(previous,el('span','Page '+response.page+' / '+response.totalPages),next));
    }
  }
  async function vikalpPanel(pnr) {
    const request=++version;
    page('VIKALP • Alternate Train').append(el('p','Finding available alternate trains…','sr-note'));
    const data=await api('/api/admin/vikalp/options?pnr='+encodeURIComponent(pnr));
    if(request!==version)return;
    const out=page('VIKALP • Alternate Train • '+data.pnr);
    out.append(el('p','Passenger opted in. Choose a suitable alternative; staff must approve the final transfer. Same date, route and class only. No extra real payment.','sr-note'));
    out.append(el('p',data.from+' → '+data.to+' • '+data.date+' • '+data.className+' • Current: '+data.status,'sr-note'));
    if(data.canStaffAllotOriginal)out.append(el('p','Staff may also allot any GREEN available berth on the original train, regardless of its public booking quota.','sr-good'));
    if(!data.alternatives?.length){
      const explanation=data.canStaffAllotOriginal
        ? 'No compatible alternate train is available right now. Staff can still choose a GREEN berth on the original train using Allot Seat / Confirm, even if the public booking limit is full.'
        : 'No free physical berth is available on the original train or a compatible VIKALP service. Keep the existing RAC/WL reservation and check again later.';
      out.append(el('p',explanation,'sr-note'),
        row(btn('Refresh VIKALP',()=>vikalpPanel(pnr)),btn('Back to Bookings',()=>changeTab('bookings'))));
      return;
    }
    for(const option of data.alternatives){
      const card=el('div',undefined,'sr-card');
      const recommended=option===data.alternatives[0];
      card.append(el('strong',(recommended?'BEST MATCH • ':'')+option.name+' ('+option.id+')'),
        el('p',option.departure+' → '+option.arrival+' • '+option.freeSeats+' available • '+option.stops+' intermediate stops','sr-note'),
        el('p','Seat suggestion: '+option.suggestedSeat.coachId+' / '+option.suggestedSeat.seat+
          ' • '+option.suggestedSeat.berthType+(option.preferenceMatched?' ✓ Seat preference match':' • Preference not guaranteed'),'sr-note'),
        el('p','Match score: '+option.estimatedMatchScore+' (heuristic, not a probability or guarantee)','sr-note'));
      card.append(row(btn('Transfer & Confirm on This Train',async()=>{
        if(!confirm('Transfer '+pnr+' to train '+option.id+' ('+option.name+')?\n\nThe original train reservation will be released and this PNR will become confirmed on the alternate train.'))return;
        const transferred=await api('/api/admin/tickets/'+encodeURIComponent(pnr)+'/vikalp-transfer','POST',{
          trainId:option.id,expectedTrainId:data.trainId,expectedStatus:data.status
        });
        await changeTab('bookings');
        showMessage($('sr-content'),'VIKALP transfer confirmed: '+pnr+' → '+
          transferred.booking.trainName+' • '+transferred.booking.coachId+' / '+transferred.booking.seat,true);
      },recommended?'primary':'')));
      out.append(card);
    }
    out.append(btn('Back to Bookings',()=>changeTab('bookings')));
  }

  async function reservationQueue(request) {
    page('RAC / Waiting List').append(el('p','Loading reservation queue…','sr-note'));
    const records=await api('/api/admin/reservation-queue');
    if(request!==version)return;
    const out=page('RAC / Waiting List');
    out.append(el('p','Swift Rail simulated RAC provides a shared sitting place, not a confirmed berth. Waitlisted passengers receive no seat until promoted. Final seat confirmation remains a staff action.','sr-note'));
    out.append(row(
      btn('Refresh Queue',()=>changeTab('queue')),
      btn('Process Queue / Promote',async()=>{
        const result=await api('/api/admin/process-queue','POST',{});
        await changeTab('queue');showMessage($('sr-content'),`${result.upgraded} requests promoted. Check Pending Approvals for seat allocation.`,true);
      },'primary'),
      btn('Pending Approvals',()=>changeTab('pending'))
    ));
    if(!records.length){out.append(el('p','No RAC or waitlisted requests.','sr-note'));return;}
    for(const b of records){
      const card=el('div',undefined,'sr-card');
      card.append(el('strong',`${b.displayStatus} • ${b.pnr} • ${b.passenger}`),
        el('p',`${b.trainName} • ${b.from} → ${b.to} • ${b.date} • ${b.coach}`,'sr-note'));
      const actions=[btn('Allot Seat / Confirm',()=>allocate(b.pnr,'queue'),'primary')];
      if(b.vikalpOpted)actions.push(btn('VIKALP • Find Alternate Train',()=>vikalpPanel(b.pnr),'primary'));
      card.append(row(...actions));
      card.append(el('p',b.vikalpOpted?'VIKALP selected at booking. Staff may use an eligible alternate train if no original seat is available.':'VIKALP not opted in by passenger.','sr-note'));
      out.append(card);
    }
  }
  async function allocate(pnr,backTab='bookings') {
    const request=++version;
    page(`Seat Allocation • ${pnr}`).append(el('p','Loading live coach/berth map…','sr-note'));
    const data=await api(`/api/admin/seat-map?pnr=${encodeURIComponent(pnr)}`);
    if(request!==version)return;
    const out=page(`Manual Seat Allocation • ${pnr}`);
    const buildNotice=el('p','SWIFT RAIL V19 • STAFF ALLOTMENT • Select any available GREEN berth and press Confirm Coach + Seat. Public REGRET never disables existing-ticket confirmations.','sr-note');
    buildNotice.style.cssText='font-weight:700;color:var(--sr-ui-good);background:var(--sr-ui-good-bg);padding:10px 12px;border-radius:9px;';
    out.append(buildNotice);
    if(!data.coaches.length){out.append(el('p','No coaches configured for this class. Edit the train composition first.','sr-error'),btn('Back',()=>changeTab(backTab)));return;}
    out.append(el('p',`Class: ${data.className}. Choose the exact coach code (B1, S5, M2, etc.) and an available berth. Occupied seats are disabled.`,'sr-note'));
    if(data.vikalpOpted && !data.canConfirmOriginal){
      out.append(el('p','Passenger opted for VIKALP. You may allot an available GREEN berth on this original train, or check compatible alternate trains. Public booking limits do not block staff allotment.','sr-note'),
        row(btn('Find Alternate Train (VIKALP)',()=>vikalpPanel(pnr),'primary')));
    }
    // Staff manual confirmation is never visually blocked by maxBookings
    // or the public reservation counter. Only red/taken individual berths are
    // non-selectable. Backend validates the berth again transactionally.
    const countFree=data.coaches.reduce((sum,coach)=>sum+coach.seats.filter(seat=>!seat.taken).length,0);
    out.append(el('p',countFree+
      ' green berth(s) available across this travel class. Select a coach and a green berth, then confirm.','sr-note'));
    out.append(el('p','LB Lower • MB Middle • UB Upper • SL Side Lower • SU Side Upper • SM Side Middle • W Window • A Aisle','sr-seat-key'));
    const chooser=selectField('Coach Number',data.coaches.map(c=>({value:c.id,label:`${c.id} — ${c.capacity} seats`})),data.coaches[0].id);
    out.append(chooser.wrapper);
    const seats=el('div',undefined,'sr-seats');
    const selection=el('p','Select an available seat.','sr-note');out.append(seats,selection);
    let picked=null;
    const draw=()=>{
      picked=null;seats.replaceChildren();
      const coach=data.coaches.find(c=>c.id===chooser.input.value);if(!coach)return;
      for(const seat of coach.seats){
        const b=btn(String(seat.number),()=>{
          picked=seat.number;
          seats.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
          selection.textContent=`${coach.id} • Berth ${seat.number} • ${seat.label} • Bay/row ${seat.bay}`;
        });
        b.append(el('small',seat.code));b.disabled=seat.taken;
        b.title=`${coach.id} / ${seat.number} — ${seat.label}`+(seat.taken?' (Occupied)':' (Available)');
        seats.append(b);
      }
    };
    chooser.input.addEventListener('change',draw);draw();
    const confirmSeat=btn('Confirm Coach + Seat',async()=>{
      const coach=data.coaches.find(c=>c.id===chooser.input.value);
      const selected=coach?.seats.find(seat=>seat.number===picked);
      if(!selected||selected.taken)
        throw Error('Select a GREEN, unoccupied berth before confirming. Red berths cannot be used.');
      // The server rechecks physical occupancy inside an immediate SQLite
      // transaction, so even two staff members cannot double-allot a berth.
      confirmSeat.disabled=true;
      confirmSeat.textContent='Confirming selected berth…';
      try {
        const result=await api(`/api/admin/tickets/${pnr}/confirm`,'POST',
          {coachId:chooser.input.value,seat:picked});
        await changeTab(backTab);
        showMessage($('sr-content'),
          'Confirmed '+pnr+' • '+chooser.input.value+' / '+picked+
          '. Passenger ticket status and RAC/WL queue updated.',true);
      } catch(err) {
        confirmSeat.disabled=false;
        confirmSeat.textContent='Confirm Coach + Seat';
        if(/already occupied|just booked/i.test(err.message||'')){
          showMessage(out,'The berth was booked by another staff member. Reopen the seat map and select another green berth.');
          return;
        }
        showMessage(out,err.message||'Unable to confirm berth. Check the deployed backend version.',false);
      }
    },'primary');
    // Keep the action enabled at all times; use validated green seats on click.
    // Public maxBookings and count cannot lock this staff-only action.
    confirmSeat.disabled=false;
    const actions=[confirmSeat];
    if(data.status==='Pending')actions.push(btn('Reject',()=>rejectBooking(pnr),'danger'));
    actions.push(btn('Back',()=>changeTab(backTab)));
    out.append(row(...actions));
  }
  function rejectBooking(pnr) {
    const out=page(`Reject Booking • ${pnr}`);
    const reason=field('Reason','Rejected by Swift Rail staff','textarea');
    out.append(reason.wrapper,row(
      btn('Confirm Rejection',async()=>{
        if(!confirm(`Reject booking ${pnr}?`))return;
        await api(`/api/admin/tickets/${pnr}/reject`,'POST',{reason:reason.input.value.trim()});
        await changeTab('pending');
      },'danger'),btn('Back',()=>changeTab('pending'))
    ));
  }
  async function bookingStatus(request) {
    page('Booking OPEN/CLOSED').append(el('p','Loading…','sr-note'));
    const state=await api('/api/admin/automation');if(request!==version)return;
    const out=page('Booking OPEN/CLOSED');
    out.append(el('p',state.open?'🟢 Booking OPEN':'🔴 Booking CLOSED — General quota',state.open?'sr-good':'sr-error'));
    out.append(el('p','Duty Pass: authorized staff can book even when General bookings are closed. Train capacity, manual REGRET and station departure cutoff still apply.','sr-note'));
    out.append(el('p',state.scheduleMode==='scheduled'?'Scheduled mode • All dates and times are Indian Standard Time (IST).':'Manual mode • No scheduled window active.','sr-note'));

    const addIsoDays=(iso,days)=>{
      const ms=Date.parse(iso+'T00:00:00Z');
      return Number.isFinite(ms)?new Date(ms+days*86400000).toISOString().slice(0,10):'';
    };
    const todayIST=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
    function journeyRangePicker(initStart='',initEnd='',onChange=()=>{}){
      const box=el('div');
      const mode=selectField('Journey Date Selection',[
        {value:'single',label:'Single Day'},
        {value:'range',label:'Date Range (From – To)'}
      ],initEnd&&initEnd!==initStart?'range':'single');
      const start=field('Select date of journey',initStart||'','date');
      const end=field('To journey date',initEnd&&initEnd!==initStart?initEnd:'','date');
      const presets=el('div',undefined,'sr-preset-row');
      const quickAdd=(days,label)=>btn(label,()=>{
        const base=start.input.value||todayIST();
        start.input.value=base;
        mode.input.value='range';
        end.input.min=base;
        end.input.value=addIsoDays(base,days-1);
        sync();onChange();
      });
      presets.append(quickAdd(3,'3 Days'),quickAdd(7,'7 Days (1 Week)'),quickAdd(14,'14 Days'));
      const sync=()=>{
        const isRange=mode.input.value==='range';
        const firstLbl=start.wrapper.firstChild;
        if(firstLbl&&firstLbl.nodeType===3)firstLbl.textContent=isRange?'From journey date':'Select date of journey';
        end.wrapper.style.display=isRange?'':'none';
        presets.style.display=isRange?'flex':'none';
        if(start.input.value){
          end.input.min=start.input.value;
          if(isRange&&(!end.input.value||end.input.value<start.input.value))end.input.value=start.input.value;
        }
      };
      mode.input.addEventListener('change',()=>{sync();onChange();});
      start.input.addEventListener('input',()=>{sync();onChange();});
      end.input.addEventListener('input',()=>{sync();onChange();});
      box.append(grid(mode.wrapper,start.wrapper,end.wrapper),presets);
      sync();
      return {
        wrapper:box,
        getValues:()=>{
          const journeyDate=start.input.value;
          const journeyEndDate=mode.input.value==='range'&&end.input.value&&end.input.value!==journeyDate?end.input.value:'';
          return {journeyDate,journeyEndDate};
        },
        setValues:(s='',e='')=>{
          start.input.value=s||'';
          const isRange=!!(e&&s&&e!==s);
          mode.input.value=isRange?'range':'single';
          end.input.value=isRange?e:'';
          sync();
        },
        validate:(required=false)=>{
          const {journeyDate,journeyEndDate}=({
            journeyDate:start.input.value,
            journeyEndDate:mode.input.value==='range'?end.input.value:''
          });
          if(required&&!journeyDate)throw Error('Select a journey date.');
          if(mode.input.value==='range'){
            if(journeyEndDate&&!journeyDate)throw Error('Select the starting journey date first.');
            if(required&&!journeyEndDate)throw Error('Select both From and To journey dates for a date range.');
            if(journeyDate&&journeyEndDate&&journeyEndDate<journeyDate)throw Error('To journey date must be on or after From journey date.');
          }
          return {journeyDate,journeyEndDate:journeyEndDate&&journeyEndDate!==journeyDate?journeyEndDate:''};
        }
      };
    }

    const manualJourney=journeyRangePicker(state.schedule?.journeyDate||'',state.schedule?.journeyEndDate||'',()=>{
      previewMode.input.value='manual';schedulePreview();
    });
    const panel=el('div',undefined,'sr-card');
    panel.append(el('h3','Manual booking controls'),el('p','Using either manual button cancels all upcoming and active scheduled windows; history is retained. Manual REGRET and full-capacity seals remain enforced even when global bookings are open. After chart preparation, only available confirmed berths may be booked until departure at the selected station. Verified Duty Pass staff may book during both manual and scheduled global closures, subject to the existing train capacity, REGRET and departure restrictions.','sr-note'));
    const manual=async open=>{
      const {journeyDate,journeyEndDate}=manualJourney.validate(false);
      if(state.scheduleMode==='scheduled'&&!confirm('Switch to manual mode and cancel all upcoming and active booking schedules?'))return;
      const result=await api('/api/admin/booking-status','PUT',{open,journeyDate,journeyEndDate});
      await changeTab('booking-status');
      showMessage($('sr-content'),result.message||(result.announcement==='sent'?'Booking status saved and Discord announcement sent.':'Manual booking mode saved.'),true);
    };
    panel.append(manualJourney.wrapper,row(btn('Open bookings now',()=>manual(true),'primary'),btn('Close bookings now',()=>manual(false),'danger')));
    out.append(panel);
    const scheduled=el('div',undefined,'sr-card');
    const opens=field('Opening date & time (IST)','','datetime-local');
    const closes=field('Closing date & time (IST)','','datetime-local');
    const journey=journeyRangePicker('','',()=>{
      previewMode.input.value='scheduled';schedulePreview();
    });
    let editingId=null;
    const formTitle=el('h3','Create booking schedule');
    const saveButton=btn('Save new booking schedule',async()=>{
      if(!opens.input.value||!closes.input.value||opens.input.value>=closes.input.value)throw Error('Enter valid opening and closing date/times.');
      const {journeyDate,journeyEndDate}=journey.validate(true);
      await api('/api/admin/booking-schedule','PUT',{id:editingId,opens:opens.input.value,closes:closes.input.value,journeyDate,journeyEndDate});
      await changeTab('booking-status');showMessage($('sr-content'),'Schedule saved. Use Edit sent embeds to update existing Discord messages.',true);
    },'primary');
    const resetForm=()=>{
      editingId=null;opens.input.value='';closes.input.value='';journey.setValues('','');
      formTitle.textContent='Create booking schedule';saveButton.textContent='Save new booking schedule';
      previewMode.input.value='scheduled';schedulePreview();
    };
    scheduled.append(formTitle,el('p','Create multiple non-overlapping IST booking windows. Booking automatically opens and closes even after a restart. Choose a single journey date or a date range (e.g. 1 week) for Discord announcements.','sr-note'),grid(opens.wrapper,closes.wrapper),journey.wrapper,row(saveButton,btn('New / clear form',resetForm)));
    if(state.schedule)scheduled.append(el('p','Current / next window: '+state.schedule.opens.replace('T',' ')+' → '+state.schedule.closes.replace('T',' ')+' IST','sr-note'));
    out.append(scheduled);
    const history=el('div',undefined,'sr-card');
    history.append(el('h3','Saved booking schedules'),el('p','Edit a schedule or cancel/delete a single window. Edit sent embeds changes the original Discord messages without posting again.','sr-note'));
    const rows=(state.schedules||[]).slice().sort((a,b)=>b.openAt-a.openAt);
    if(!rows.length)history.append(el('p','No saved booking schedules.','sr-note'));
    for(const item of rows){
      const entry=el('div',undefined,'sr-card');
      const journeyLabel=item.journeyDate?(item.journeyEndDate&&item.journeyEndDate!==item.journeyDate?item.journeyDate+' → '+item.journeyEndDate:item.journeyDate):'Journey date not set';
      entry.append(el('strong',item.status+' • '+journeyLabel),el('p',item.opens.replace('T',' ')+' → '+item.closes.replace('T',' ')+' IST','sr-note'));
      for(const kind of ['open','close']){
        const message=item[kind+'Message'],error=item[kind+'Error'];
        entry.append(el('p',(kind==='open'?'Opening':'Closing')+' embed: '+(message?'Saved message ID '+message.messageId:error?'Failed: '+error:item[kind+'Attempted']?'No stored message ID (use legacy link below).':'Not sent yet'),'sr-note'));
      }
      const actions=row(btn('Edit schedule',()=>{
        editingId=item.id;opens.input.value=item.opens;closes.input.value=item.closes;journey.setValues(item.journeyDate||'',item.journeyEndDate||'');
        formTitle.textContent='Edit '+item.status.toLowerCase()+' schedule';saveButton.textContent='Save changes';
        previewMode.input.value='scheduled';schedulePreview();scheduled.scrollIntoView({block:'start',behavior:'smooth'});
      }));
      if(!item.cancelledAt&&(item.openMessage||item.closeMessage))actions.append(btn('Edit sent embeds',async()=>{
        if(!confirm('Update the original Discord embed(s) using the saved schedule and journey date(s)? No new message will be sent.'))return;
        const result=await api('/api/admin/booking-schedule-message','POST',{id:item.id});
        showMessage(out,result.ok?'Updated '+result.edited+' existing Discord embed(s).':'Updated '+result.edited+' embed(s). '+(result.errors||[]).join('; '),!!result.ok);
      },'primary'));
      if(['Active','Upcoming'].includes(item.status))actions.append(btn('Cancel schedule',async()=>{
        if(!confirm('Cancel this booking window? Existing tickets and Discord messages will not be deleted.'))return;
        await api('/api/admin/booking-schedule','DELETE',{id:item.id,action:'cancel'});
        await changeTab('booking-status');showMessage($('sr-content'),'Schedule cancelled. Existing tickets unchanged.',true);
      },'danger'));
      if(item.status!=='Active')actions.append(btn('Delete schedule',async()=>{
        if(!confirm('Permanently remove this saved schedule? Existing tickets and Discord messages will not be deleted.'))return;
        await api('/api/admin/booking-schedule','DELETE',{id:item.id,action:'delete'});
        await changeTab('booking-status');showMessage($('sr-content'),'Schedule deleted.',true);
      },'danger'));
      entry.append(actions);history.append(entry);
    }
    out.append(history);
    const legacy=el('div',undefined,'sr-card');
    const oldLink=field('Discord message link','','url'),oldDate=journeyRangePicker('','');
    legacy.append(el('h3','Edit an older Discord announcement'),el('p','For messages sent before this upgrade, copy the original Discord message link. Its original booking times are preserved; the new template and journey date(s) are applied in place. No new message or role ping is sent.','sr-note'),oldLink.wrapper,oldDate.wrapper,btn('Update original embed',async()=>{
      if(!oldLink.input.value)throw Error('Enter the original Discord message link.');
      const {journeyDate,journeyEndDate}=oldDate.validate(true);
      if(!confirm('Edit this original Discord booking announcement without sending a new message?'))return;
      await api('/api/admin/booking-schedule-message','POST',{legacy:true,link:oldLink.input.value,journeyDate,journeyEndDate});
      showMessage(out,'Original Discord announcement updated in place.',true);
    },'primary'));
    out.append(legacy);
    const preview=el('div',undefined,'sr-card');
    preview.append(el('h3','Discord announcement preview'),el('p','Preview the exact opening and closing message templates. No Discord messages are sent from this panel. Scheduled previews update as you change the dates.','sr-note'));
    const previewMode=selectField('Preview mode',[{value:'scheduled',label:'Automatic booking window'},{value:'manual',label:'Manual opening / closing'}],'scheduled');
    const previewArea=el('div');
    let previewRequest=0,previewTimer,previewBusy=false,previewPending=false,previewCache=null,previewRetryAt=0;
    function embedCard(label,embed){
      const box=el('div');
      Object.assign(box.style,{background:'#24272e',color:'#f3f4f6',borderLeft:'4px solid #'+embed.color.toString(16).padStart(6,'0'),borderRadius:'8px',padding:'16px',marginTop:'12px',overflowWrap:'anywhere'});
      const heading=el('strong',embed.title);heading.style.fontSize='15px';
      box.append(el('p',label),heading);
      const content=el('div');
      content.style.whiteSpace='pre-wrap';content.style.lineHeight='1.55';content.style.margin='12px 0';
      // Render only known Markdown emphasis; no raw HTML is injected.
      for(const part of embed.description.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)){
        if(part.startsWith('**')&&part.endsWith('**'))content.append(el('strong',part.slice(2,-2)));
        else if(part.startsWith('*')&&part.endsWith('*'))content.append(el('em',part.slice(1,-1)));
        else content.append(document.createTextNode(part));
      }
      const footer=el('small',embed.footer.text);footer.style.color='#c5c9d2';
      box.append(content,footer);return box;
    }
    function renderPreview(data){
      previewArea.replaceChildren(el('p',data.roleId&&data.channelId?'Configured Discord announcement role: '+data.roleId+' • Channel: '+data.channelId:'Discord announcement channel or role is not configured. Set both in Settings to send messages.','sr-note'),embedCard('Opening message',data.opening),embedCard('Closing message',data.closing));
    }
    async function refreshPreview(){
      if(request!==version||!preview.isConnected)return;
      const id=++previewRequest,mode=previewMode.input.value;
      const range=mode==='manual'?manualJourney.getValues():journey.getValues();
      const payload={mode,opens:opens.input.value,closes:closes.input.value,journeyDate:range.journeyDate,journeyEndDate:range.journeyEndDate};
      if(mode==='scheduled'&&(!payload.opens||!payload.closes||payload.opens>=payload.closes)){
        previewPending=false;
        previewArea.replaceChildren(el('p','Choose a valid opening and closing date/time to preview the scheduled messages.','sr-note'));return;
      }
      const key=JSON.stringify(payload);
      if(previewBusy){previewPending=true;return;}
      if(Date.now()<previewRetryAt){
        if(previewCache?.key===key)renderPreview(previewCache.data);
        else previewArea.replaceChildren();
        previewArea.append(el('p','Preview rate limited. Retry in '+Math.ceil((previewRetryAt-Date.now())/1000)+' seconds. Saved schedule unchanged.','sr-error'));return;
      }
      if(previewCache?.key===key&&Date.now()-previewCache.at<15000){renderPreview(previewCache.data);return;}
      previewBusy=true;previewPending=false;refreshButton.disabled=true;
      previewArea.replaceChildren(el('p','Loading announcement preview…','sr-note'));
      try{
        const data=await api('/api/admin/booking-announcement-preview','POST',payload);
        previewCache={key,data,at:Date.now()};
        if(id===previewRequest&&request===version&&preview.isConnected)renderPreview(data);
      }catch(e){
        if(e.status===429)previewRetryAt=Date.now()+Math.max(1,e.retryAfter||60)*1000;
        if(id===previewRequest&&request===version&&preview.isConnected){
          const message=e.status===404?'Announcement preview API is missing. Deploy the matching backend.':e.status===429?'Preview rate limited. Retry in '+Math.ceil((previewRetryAt-Date.now())/1000)+' seconds. Saved schedule unchanged.':e.message||'Could not load preview.';
          previewArea.replaceChildren(el('p',message,'sr-error'));
        }
      }finally{
        previewBusy=false;refreshButton.disabled=false;
        if(previewPending&&request===version&&preview.isConnected){previewPending=false;clearTimeout(previewTimer);previewTimer=setTimeout(()=>void refreshPreview(),800);}
      }
    }
    function schedulePreview(){
      ++previewRequest;clearTimeout(previewTimer);
      previewArea.replaceChildren(el('p','Updating preview…','sr-note'));
      previewTimer=setTimeout(()=>{if(request===version)void refreshPreview();},800);
    }
    for(const input of [opens.input,closes.input])input.addEventListener('input',()=>{previewMode.input.value='scheduled';schedulePreview();});
    previewMode.input.addEventListener('change',schedulePreview);
    const refreshButton=btn('Refresh preview',()=>{clearTimeout(previewTimer);return refreshPreview();});
    preview.append(previewMode.wrapper,refreshButton,previewArea);
    out.append(preview);void refreshPreview();
  }
  async function chartAutomation(request){
    page('Reservation & Chart Automation').append(el('p','Loading…','sr-note'));
    const data=await api('/api/admin/automation');if(request!==version)return;
    const out=page('Reservation & Chart Automation');
    out.append(el('p','Available tickets are automatically confirmed. RAC and waiting list are processed one hour before the train’s originating departure. Full-capacity and manual REGRET restrictions remain enforced. After chart preparation, only confirmed vacant berths can be booked until the selected departure station’s scheduled departure. Physical berth availability is always checked.','sr-note'));
    const bulk=el('div',undefined,'sr-card');
    const date=field('Journey date for all trains (IST)','','date');
    const skip=field('Skip trains with conflicting existing tickets',false,'checkbox');
    bulk.append(el('h3','Bulk journey date'),el('p','Sets one date for every train. Existing reservations are never moved or deleted. By default, any conflict blocks the entire update. Individual Train Editor dates remain available.','sr-note'),date.wrapper,skip.wrapper,btn('Apply date to all trains',async()=>{
      if(!date.input.value)throw Error('Select a journey date.');
      if(!confirm('Set '+date.input.value+' as the journey date for all trains'+(skip.input.checked?', except trains with conflicting tickets':'')+'?'))return;
      const r=await api('/api/admin/bulk-journey-date','PUT',{date:date.input.value,revision:data.revision,skipConflicts:skip.input.checked});
      await refreshCatalog();await changeTab('automation');
      showMessage($('sr-content'),r.changed+' journey dates updated. '+r.conflicts.length+' protected trains skipped.'+(r.conflicts.length?' '+r.conflicts.map(x=>x.id).join(', '):''),true);
    },'primary'));
    out.append(bulk,row(btn('Refresh chart status',()=>changeTab('automation')),btn('Upload timetable',()=>changeTab('timetable'),'primary')));
    for(const t of data.trains){
      const card=el('div',undefined,'sr-card');
      const c=t.counts||{},admitted=['Pending','Confirmed','RAC','Waitlisted'].reduce((n,k)=>n+Number(c[k]||0),0);
      const state=t.departed?'ORIGIN DEPARTED':t.chartAt?'FINAL CHART PREPARED':t.locked?'REGRET • SEALED':t.manualRegret?'MANUAL REGRET':t.active?'ADMISSION AVAILABLE':'INACTIVE';
      card.append(el('strong',t.id+' • '+t.name),el('p',state+(t.date?' • '+t.date+' • '+t.departure+' IST':''),t.locked||t.departed?'sr-note':'sr-good'),
        el('p','Confirmed '+(c.Confirmed||0)+' / '+t.confirmedLimit+' initial quota • RAC '+(c.RAC||0)+' / 4 • WL '+(c.Waitlisted||0)+' / 6 • Legacy pending '+(c.Pending||0),'sr-note'),
        el('p','Admitted '+admitted+' / '+t.totalLimit+' • Chart due '+(t.chartDue?formatIST(t.chartDue):'not scheduled'),'sr-note'));
      if(t.chartAt)card.append(el('p','Prepared '+formatIST(t.chartAt)+' • '+(t.result?.confirmed||0)+' newly confirmed • '+(t.result?.remaining||0)+' unconfirmed at chart','sr-note'));
      out.append(card);
    }
  }
  function makeHaltEditor(title,task){
    const box=el('div',undefined,'sr-card');
    box.append(el('h3',title),el('p','Select any station in the live catalog. Only actual intermediate passenger halts change; passing trains, origin and destination stay unchanged. Later arrivals and departures move by the difference.','sr-note'));
    const options=[{value:'',label:'Choose station'},...(catalog.stations||[]).map(s=>({value:s.code,label:(s.fullName||s.name)+' ('+s.code+')'}))];
    const station=selectField('Station',options,'');
    const duration=field('New halt duration (minutes)','5','number');
    duration.input.min='0';duration.input.max='120';duration.input.step='1';
    const feedback=el('div');
    const edit=btn('Recalculate & preview',async()=>{
      const raw=duration.input.value,minutes=Number(raw);
      if(!station.input.value||raw.trim()===''||!Number.isInteger(minutes)||minutes<0||minutes>120){feedback.replaceChildren(el('p','Select a station and enter 0–120 whole minutes.','sr-error'));return;}
      edit.disabled=true;station.input.disabled=true;duration.input.disabled=true;
      feedback.replaceChildren(el('p','Recalculating station and downstream timings…','sr-note'));
      try{await task(station.input.value,minutes);if(feedback.isConnected)feedback.replaceChildren();}
      catch(e){feedback.replaceChildren(el('p',e.message||'Halt adjustment failed.','sr-error'));}
      finally{edit.disabled=false;station.input.disabled=false;duration.input.disabled=false;}
    },'primary');
    edit.dataset.haltEdit='1';station.input.dataset.haltEdit='1';duration.input.dataset.haltEdit='1';
    box.append(grid(station.wrapper,duration.wrapper),edit,feedback);
    return box;
  }
  function renderTimetablePreview(resultArea,preview,request,allowEdits=false,priorChoices=new Map(),scanButton=null){
        resultArea.replaceChildren(el('h3','Detected timetable — review before applying'),el('p',preview.candidates.length+' distinct journeys detected • '+preview.warningCount+' import notes • preview expires after 15 minutes.','sr-note'));
        if(preview.detectedRows!=null)resultArea.append(el('p',preview.detectedRows+' source rows scanned • '+preview.candidates.length+' valid distinct journeys • '+(preview.rejected||[]).length+' rejected rows','sr-note'));
        if(preview.mode==='calendar')resultArea.append(el('p','Run dates (IST): '+preview.baseDate+' → '+preview.endDate+' inclusive. Only trains included in this import will be visible to passengers on the covered dates. Old bookings and EFTs are preserved.','sr-note'));
        if(preview.preserveBookings)resultArea.append(el('p','TIME CORRECTION MODE — reservations and EFTs will be updated in place; no new PNRs, seat assignments or payments.','sr-good'));
        if(preview.replaceDateTimetable){
          const omitted=preview.omitted||[],removed=omitted.filter(x=>!x.keep),kept=omitted.filter(x=>x.keep);
          const details=el('details');details.open=true;
          details.append(el('summary','Date replacement: '+removed.length+' old services to remove • '+kept.length+' protected services to retain'));
          for(const x of omitted)details.append(el('p',x.date+' • '+x.trainId+' '+x.trainName+' • '+x.departure+' → '+x.arrival+' • '+(x.keep?'RETAINED: '+x.bookings+' bookings / '+x.efts+' EFTs. Include this train to reschedule it.':'REMOVE old schedule only'),x.keep?'sr-error':'sr-note'));
          resultArea.append(details);
        }
        if(preview.ocr)resultArea.append(el('p','Image recognition used. Compare every detected time with the original file before publishing.','sr-note'));

        if(preview.rejected?.length){
          const rejected=el('details');rejected.open=true;
          rejected.append(el('summary','Rows needing correction ('+preview.rejected.length+')'));
          for(const item of preview.rejected)rejected.append(el('p',item.trainId+' • '+item.source+' • '+item.reason,'sr-error'));
          resultArea.append(rejected);
        }
        if(preview.warnings.length){
          const warnings=el('details');warnings.append(el('summary','Review '+preview.warningCount+' original import notes / skipped rows'));
          for(const w of preview.warnings)warnings.append(el('p',w,'sr-note'));
          resultArea.append(warnings);
        }
        if(preview.changed)resultArea.append(el('p',preview.station+' • '+preview.minutes+' min halt • '+preview.changed+' journeys adjusted. All later timings recalculated.','sr-good'));
        if(preview.coverage){const c=preview.coverage;resultArea.append(el('p',c.total+' departures • '+(c.uniqueTrainCount??c.total)+' unique train numbers'+(c.terminals.length===2?' • '+c.up+' UP • '+c.down+' DOWN • '+c.other+' other routes':''),'sr-note'));}
        const groups=new Map(),selectors=[];
        for(const c of preview.candidates){if(!groups.has(c.trainId))groups.set(c.trainId,[]);groups.get(c.trainId).push(c);}
        const multiRunImport=!!preview.fullImport&&[...groups.values()].some(rows=>rows.length>1);
        if(multiRunImport){
          const notice=el('div',undefined,'sr-card');
          notice.append(el('h3','All departures detected — multiple runs'),el('p','This file contains multiple departures for the same train number. The current booking engine stores one journey per train number per date. Publishing is disabled to prevent losing or overwriting a departure.','sr-error'));
          for(const [id,rows] of groups)if(rows.length>1)notice.append(el('p',id+' • '+rows.map(c=>c.departure).sort().join(' / '),'sr-note'));
          resultArea.append(notice);
        }
        for(const [id,choices] of groups){
          const card=el('div',undefined,'sr-card');card.append(el('strong',id+' • '+choices[0].trainName));
          const safe=choices.filter(c=>!c.blocked);
          const options=[{value:'',label:preview.fullImport?'Resolve this journey':'Do not update this train'},...safe.map(c=>({value:c.candidateId,label:(c.trip?c.trip+' • ':'')+c.departure+' → '+c.arrival+' • '+c.date}))];
          const pick=selectField(choices.length>1?'Choose one run explicitly':'Detected journey',options,priorChoices.has(id)?(safe.some(c=>c.candidateId===priorChoices.get(id))?priorChoices.get(id):''):(choices.length===1&&safe.length===1?safe[0].candidateId:''));
          selectors.push({id,input:pick.input});
          if(!multiRunImport&&(!preview.fullImport||choices.length!==1||safe.length!==1))card.append(pick.wrapper);
          for(const c of choices){
            if(c.serviceType||c.cycle)card.append(el('p',[c.serviceType,c.cycle].filter(Boolean).join(' • '),'sr-note'));
            card.append(el('p',(c.trip&&!c.cycle?c.trip+' • ':'')+c.from+' '+c.departure+' → '+c.to+' '+c.arrival+' • '+(c.date||'date required')+' • '+c.minutes+' min',c.blocked?'sr-error':'sr-note'));
            card.append(el('p',c.stops.length?c.stops.map(stop=>stop.station+' '+stop.arrival+'–'+stop.departure).join(' | '):'Non-stop passenger service','sr-note'));
            if(c.previous&&!c.previous.same)card.append(el('p','Currently live: '+c.previous.departure+' → '+c.previous.arrival+' ('+c.previous.source+') • New: '+c.departure+' → '+c.arrival,'sr-note'));
            if(c.correction){
              const x=c.correction;
              card.append(el('p',x.bookings+' active tickets • '+x.efts+' EFTs will receive corrected timings'+(x.sealed?' • '+x.sealed+' sealed/charted services remain protected':'')+(x.pastOriginal?' • '+x.pastOriginal+' original departures already passed: verify this was a timing error':''),'sr-note'));
            }
            if(c.pass.length)card.append(el('p','Pass only: '+c.pass.map(x=>x.station+' '+x.at).join(' | '),'sr-note'));
            if(c.blocked)card.append(el('p','Cannot publish: '+c.blocked,'sr-error'));
          }
          resultArea.append(card);
        }
        const selectionStatus=el('p','','sr-note');
        if(preview.fullImport&&!multiRunImport)resultArea.append(selectionStatus);
        const apply=btn(preview.preserveBookings?'Update train times & existing tickets':preview.fullImport?'Publish complete timetable':'Apply selected timetable',async()=>{
          const ids=selectors.map(x=>x.input.value).filter(Boolean);
          if(!ids.length)throw Error('Select at least one valid journey.');
          if(preview.fullImport&&(ids.length!==(preview.sourceTrainNumbers?.length||groups.size)||(preview.rejectedCount??preview.rejected?.length??0)))throw Error('Resolve the listed timetable rows before publishing.');
          if(preview.preserveBookings){
            const selected=preview.candidates.filter(c=>ids.includes(c.candidateId));
            const bookings=selected.reduce((n,c)=>n+(c.correction?.bookings||0),0),efts=selected.reduce((n,c)=>n+(c.correction?.efts||0),0);
            if(!confirm('Correct '+ids.length+' train schedules and update '+bookings+' active bookings and '+efts+' EFTs in place? Existing PNRs, berths, queue statuses, final charts and capacity seals are preserved. Confirm that no affected train has actually departed.'))return;
          }else if(!confirm('Publish '+ids.length+' train schedules?'+(preview.fullImport?' All imported trains will be activated; other trains will be hidden from passenger search on the covered dates.':'')+' Existing bookings and coach configurations will remain safe.'))return;
          if(preview.replaceDateTimetable){
            const old=preview.omitted||[],removed=old.filter(x=>!x.keep).length,kept=old.filter(x=>x.keep).length;
            if(!confirm('Replace selected dates? '+removed+' omitted unbooked services will be unscheduled; '+kept+' omitted services with tickets/EFTs will retain their previous times. No tickets will be deleted.'))return;
          }
          apply.disabled=true;
          if(scanButton)scanButton.disabled=true;
          const editControls=[...resultArea.querySelectorAll('[data-halt-edit]')];editControls.forEach(x=>x.disabled=true);
          try{
            const r=await api('/api/admin/timetable/apply','POST',{token:preview.token,candidateIds:ids,...(preview.preserveBookings?{confirmCorrection:'UPDATE BOOKED TRAIN TIMES'}:{}),...(preview.replaceDateTimetable?{confirmReplacement:'REPLACE DATE TIMETABLE'}:{})});
            await refreshCatalog();
            if(request!==version)return;
            const historyTarget=$('sr-timetable-history');if(historyTarget)void renderTimetableHistory(historyTarget,request).catch(e=>{if(request===version)showMessage(historyTarget,e.message||'History refresh failed.');});
            resultArea.replaceChildren(el('p',r.mode==='library'?r.updated+' train schedules saved to history.':r.mode==='calendar'?r.updated+' trains • '+r.services+' dated services saved.':r.updated+' train timetables successfully updated.','sr-good'),row(btn('View timetable history',()=>changeTab('timetable')),btn('Manage trains',()=>changeTab('trains'))));
            if(preview.preserveBookings&&r.correctionTotals)resultArea.append(el('p',r.correctionTotals.bookings+' active tickets and '+r.correctionTotals.efts+' EFTs updated. Original reservation identities and allocations retained.','sr-good'));
            if(r.omitted?.length){
              const removed=r.omitted.filter(x=>!x.keep),kept=r.omitted.filter(x=>x.keep);
              resultArea.append(el('p',removed.length+' old services removed; '+kept.length+' protected omitted service records retained (not visible in passenger search).',kept.length?'sr-error':'sr-good'));
              for(const x of kept)resultArea.append(el('p',x.trainId+' • '+x.date+' • '+x.departure+' — retained because of '+x.bookings+' bookings / '+x.efts+' EFTs. Include it in the corrected timetable to change this time.','sr-error'));
            }
            if(r.changes?.length||r.omitted?.some(x=>!x.keep)){
              const notice=el('div',undefined,'sr-card');
              notice.append(btn('Preview & send reschedule notice',()=>rescheduleNotice(notice,r.historyId,request),'primary'));
              resultArea.append(notice);
            }
            for(const day of r.verified||[]){
              resultArea.append(el('p',day.date+' — '+day.total+' train schedules verified against passenger search storage.','sr-good'));
              if(day.departures?.length){
                const details=el('details');details.open=true;details.append(el('summary','Verified live timings • '+day.date));
                for(const t of day.departures)details.append(el('p',t.trainId+' • '+t.from+' '+t.departure+' → '+t.to+' '+t.arrival,'sr-note'));
                resultArea.append(details);
              }
            }
          }finally{if(preview.fullImport)updateCoverage();else apply.disabled=false;if(scanButton)scanButton.disabled=false;editControls.forEach(x=>x.disabled=false);}
        },'primary');
        function updateCoverage(){const n=selectors.filter(s=>s.input.value).length,total=preview.sourceTrainNumbers?.length||groups.size,rejected=preview.rejectedCount??preview.rejected?.length??0;selectionStatus.textContent=n+' of '+total+' source train numbers ready • '+rejected+' unresolved rows';apply.disabled=!n||(preview.fullImport&&(n!==total||!!rejected));}
        if(preview.fullImport){for(const s of selectors)s.input.addEventListener('change',updateCoverage);updateCoverage();}
        if(groups.size&&!multiRunImport)resultArea.append(apply);
        if(allowEdits&&groups.size&&!multiRunImport){
          const editor=makeHaltEditor('Edit halt time in this preview',async(code,minutes)=>{
            apply.disabled=true;scanButton.disabled=true;
            try{
              const currentChoices=new Map(selectors.map(x=>[x.id,x.input.value]));
              const updated=await api('/api/admin/timetable/halts','POST',{token:preview.token,stationCode:code,minutes});
              if(request!==version)return;
              updated.warnings=preview.warnings;updated.warningCount=preview.warningCount;updated.rejected=preview.rejected;updated.rejectedCount=preview.rejectedCount;updated.sourceTrainNumbers=preview.sourceTrainNumbers;updated.detectedRows=preview.detectedRows;
              renderTimetablePreview(resultArea,updated,request,true,currentChoices,scanButton);
            }finally{if(apply.isConnected)apply.disabled=false;scanButton.disabled=false;}
          });
          resultArea.insertBefore(editor,resultArea.children[1]||null);
        }
  }

  async function whatsNewUpdate(request){
    page("What's New Update").append(el('p','Loading live passenger features and Discord channels…','sr-note'));
    const data=await api('/api/admin/whats-new/options');
    if(request!==version)return;
    const out=page("What's New Update");
    out.append(el('p',"Automatically drafts clear, passenger-friendly Discord release notes showing what changed on the website and exact steps on where to find each feature. You can also edit any already-sent What's New message (fix a wrong role ping, title, color, or text) right here.",'sr-note'));

    const features=Array.isArray(data.features)?data.features:[];
    const unannounced=features.filter(f=>!f.announced);
    const channelNameById=new Map((data.channels||[]).map(c=>[c.id,c.name]));
    const roleNameById=new Map((data.roles||[]).map(r=>[r.id,r.name]));
    const selectedIds=new Set(unannounced.slice(0,3).map(f=>f.id));
    if(!selectedIds.size&&features.length)selectedIds.add(features[0].id);
    const customItems=[];
    let manualDescription='';
    let editingTarget=null;

    // --- Editing Banner (visible only when editing an existing sent Discord message) ---
    const editBanner=el('div',undefined,'sr-card');
    editBanner.hidden=true;
    editBanner.style.cssText='border:2px solid var(--sr-ui-primary);background:var(--sr-ui-warn-bg);color:var(--sr-ui-warn);';
    const editBannerTitle=el('strong','');
    const editBannerSub=el('p','','sr-note');
    editBannerSub.style.color='inherit';
    const cancelEditBtn=btn('✕ Cancel Edit (Create New Instead)',()=>exitEditMode());
    editBanner.append(editBannerTitle,editBannerSub,row(cancelEditBtn));

    // --- Step 1: Auto-Detected Passenger Updates ---
    const featCard=el('div',undefined,'sr-card');
    featCard.append(el('h3','1. Passenger Updates (Auto-Detected from Website)'));
    const featStats=el('p','','sr-note');
    const featGrid=el('div');
    featGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:10px;margin:10px 0;';

    function renderFeatureList(){
      featStats.textContent=selectedIds.size+' selected • '+unannounced.length+' unannounced (NEW) passenger features available';
      featGrid.replaceChildren();
      for(const f of features){
        const checked=selectedIds.has(f.id);
        const card=el('label');
        card.style.cssText='display:flex;align-items:flex-start;gap:10px;padding:12px;border-radius:12px;border:1px solid '+(checked?'var(--sr-ui-primary)':'var(--sr-ui-line)')+';background:'+(checked?'var(--sr-ui-info-bg)':'var(--sr-ui-control)')+';cursor:pointer;text-transform:none;letter-spacing:normal;';
        const cb=el('input');cb.type='checkbox';cb.checked=checked;
        cb.style.cssText='width:18px;height:18px;flex:0 0 18px;margin:2px 0 0;accent-color:var(--sr-ui-primary);cursor:pointer;';
        cb.addEventListener('change',()=>{
          if(cb.checked)selectedIds.add(f.id);else selectedIds.delete(f.id);
          manualDescription='';
          renderFeatureList();schedulePreview();
        });
        const body=el('div');body.style.cssText='flex:1;min-width:0;display:grid;gap:5px;';
        const topLine=el('div');topLine.style.cssText='display:flex;align-items:center;gap:7px;flex-wrap:wrap;';
        const titleEl=el('strong',f.icon+' '+f.title);titleEl.style.fontSize='13.5px';
        const badge=el('span',f.announced?'✓ Announced':'✨ NEW','sr-match-badge '+(f.announced?'info':'good'));
        topLine.append(titleEl,badge);
        const desc=el('p',f.summary,'sr-note');desc.style.cssText='margin:0;line-height:1.45;';
        const where=el('p','📍 Where: '+f.whereToFind.replace(/\*\*/g,''),'sr-note');
        where.style.cssText='margin:0;font-weight:650;color:var(--sr-ui-ink);font-size:12px;';
        body.append(topLine,desc,where);
        card.append(cb,body);
        featGrid.append(card);
      }
    }
    featCard.append(
      featStats,
      row(
        btn('✨ Select New (Unannounced)',()=>{
          selectedIds.clear();
          for(const f of unannounced)selectedIds.add(f.id);
          manualDescription='';renderFeatureList();schedulePreview();
        },'primary'),
        btn('Select All',()=>{
          for(const f of features)selectedIds.add(f.id);
          manualDescription='';renderFeatureList();schedulePreview();
        }),
        btn('Clear Selection',()=>{
          selectedIds.clear();manualDescription='';renderFeatureList();schedulePreview();
        })
      ),
      featGrid
    );

    // --- Step 2: Add Custom Passenger Update (Auto-Formatted) ---
    const customCard=el('div',undefined,'sr-card');
    customCard.append(
      el('h3','2. Add Custom Website Update (Optional)'),
      el('p','Want to announce a brand-new change not listed above? Just enter the feature name, where passengers can find it, and a short line — it will be formatted automatically into the Discord embed.','sr-note')
    );
    const customList=el('div');customList.style.cssText='display:grid;gap:10px;margin:10px 0;';
    function renderCustomItems(){
      customList.replaceChildren();
      customItems.forEach((item,idx)=>{
        const box=el('div',undefined,'sr-card');
        box.style.margin='0';
        const tField=field('Feature Name',item.title);
        tField.input.placeholder='e.g. Live Train Platform Display';
        tField.input.maxLength=100;
        const wField=field('Where to find it on website',item.whereToFind);
        wField.input.placeholder='e.g. Home Page → Search Bar → Platform Display';
        wField.input.maxLength=220;
        const dField=field('What it does (passenger-friendly note)',item.details,'textarea');
        dField.input.placeholder='e.g. Passengers can now see platform numbers before boarding.';
        dField.input.maxLength=420;
        const syncCustom=()=>{
          item.title=tField.input.value;item.whereToFind=wField.input.value;item.details=dField.input.value;
          manualDescription='';schedulePreview();
        };
        for(const inp of [tField.input,wField.input,dField.input])inp.addEventListener('input',syncCustom);
        box.append(
          grid(tField.wrapper,wField.wrapper),
          dField.wrapper,
          row(btn('✕ Remove',()=>{customItems.splice(idx,1);manualDescription='';renderCustomItems();schedulePreview();},'danger'))
        );
        customList.append(box);
      });
    }
    customCard.append(
      customList,
      row(btn('+ Add Custom Update',()=>{
        if(customItems.length>=12)throw Error('Maximum 12 custom updates per announcement.');
        customItems.push({title:'',whereToFind:'',details:''});
        renderCustomItems();
      }))
    );

    // --- Step 3: Discord Channel, Ping & Style ---
    const configCard=el('div',undefined,'sr-card');
    configCard.append(el('h3','3. Discord Channel, Ping & Style'));
    const titleField=field('Announcement Title',"✨ SWIFT RAIL | WHAT'S NEW UPDATE");
    titleField.input.maxLength=220;
    const colorField=selectField('Embed Accent Color',[
      {value:'orange',label:'Swift Rail Orange'},
      {value:'blue',label:'Royal Blue'},
      {value:'green',label:'Emerald Green'},
      {value:'purple',label:'Royal Purple'}
    ],'orange');
    const channel=selectField('Send update to Discord channel',[
      {value:'',label:'Choose Discord channel'},
      ...(data.channels||[]).map(c=>({value:c.id,label:'# '+c.name}))
    ],data.channelId||'');
    const savedRoleSet=new Set(data.roleIds||[]);
    const ping=selectField('Mention / Ping Preference',[
      {value:'none',label:'No ping (quiet announcement)'},
      {value:'roles',label:'Ping selected roles'}
    ],savedRoleSet.size?'roles':'none');
    const roleSearch=field('Search Discord roles','','text');
    roleSearch.input.placeholder='Search role name…';
    const roleBox=el('div',undefined,'sr-card');
    const roleList=el('div');
    roleList.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:8px;max-height:220px;overflow:auto;padding:2px;';
    const roleInputs=[],pingText=el('p','','sr-note'),roleNoMatch=el('p','','sr-note');
    roleNoMatch.hidden=true;
    const getSelectedRoleIds=()=>ping.input.value==='roles'?roleInputs.filter(r=>r.input.checked).map(r=>r.id):[];
    function setSelectedRoles(ids){
      const set=new Set(Array.isArray(ids)?ids.map(String):[]);
      ping.input.value=set.size?'roles':'none';
      for(const x of roleInputs)x.input.checked=set.has(x.id);
      refreshRoles();
    }
    function refreshRoles(){
      roleBox.hidden=ping.input.value!=='roles';
      const q=roleSearch.input.value.trim().replace(/^@+/,'').toLowerCase();
      let visibleCount=0;
      for(const x of roleInputs){
        const match=!q||x.name.toLowerCase().includes(q);
        x.wrapper.hidden=!match;
        x.wrapper.style.display=match?'':'none';
        if(match)visibleCount++;
      }
      roleNoMatch.hidden=visibleCount>0||!roleInputs.length;
      if(!roleNoMatch.hidden)roleNoMatch.textContent='No Discord roles matching "'+roleSearch.input.value.trim()+'"';
      const chosen=roleInputs.filter(x=>x.input.checked);
      pingText.textContent=ping.input.value==='roles'&&chosen.length
        ? 'Role ping: '+chosen.map(x=>'@'+x.name).join(', ')
        : 'No role ping';
      updatePreviewPingLine();
    }
    for(const role of data.roles||[]){
      const x=field(role.name,savedRoleSet.has(role.id),'checkbox');
      roleInputs.push({id:role.id,name:role.name,input:x.input,wrapper:x.wrapper});
      x.input.addEventListener('change',()=>{
        if(roleInputs.filter(r=>r.input.checked).length>10)x.input.checked=false;
        refreshRoles();
      });
      roleList.append(x.wrapper);
    }
    roleSearch.input.addEventListener('input',refreshRoles);
    roleBox.append(roleSearch.wrapper,roleNoMatch,roleList,row(btn('Clear selected roles',()=>{
      for(const x of roleInputs)x.input.checked=false;refreshRoles();
    })));
    ping.input.addEventListener('change',refreshRoles);
    if(data.error)configCard.append(el('p','Discord list unavailable: '+data.error,'sr-error'));
    configCard.append(grid(titleField.wrapper,colorField.wrapper),grid(channel.wrapper,ping.wrapper),roleBox,pingText);

    // --- Step 4: Live Auto-Written Discord Preview & Send / Update ---
    const previewCard=el('div',undefined,'sr-card');
    previewCard.style.borderColor='var(--sr-ui-primary)';
    previewCard.append(el('h3','4. Live Discord Preview (Auto-Written)'));
    const charMeta=el('p','','sr-note');
    const previewPingLine=el('p','','sr-note');
    previewPingLine.style.fontWeight='700';
    const previewArea=el('div');
    const editDetails=el('details');editDetails.style.margin='12px 0';
    editDetails.append(el('summary','✏️ Optional: Fine-tune message text directly'));
    const customDescField=field('Message Body (leave untouched for automatic writing)','','textarea');
    customDescField.input.style.minHeight='170px';
    const resetAutoBtn=btn('↺ Reset to Auto-Written',()=>{
      manualDescription='';customDescField.input.value='';schedulePreview(true);
    });
    customDescField.input.addEventListener('input',()=>{
      manualDescription=customDescField.input.value;
      schedulePreview();
    });
    editDetails.append(customDescField.wrapper,row(resetAutoBtn));
    const sendStatus=el('p','','sr-note');
    const cancelEditBottomBtn=btn('✕ Cancel Edit',()=>exitEditMode());
    cancelEditBottomBtn.hidden=true;
    const sendBtn=btn("🚀 Send What's New Update to Discord",async()=>{
      const roleIds=getSelectedRoleIds();
      if(ping.input.value==='roles'&&!roleIds.length)throw Error('Select at least one role to ping, or switch to No ping.');
      if(editingTarget){
        const chName=editingTarget.channelName||channelNameById.get(editingTarget.channelId)||editingTarget.channelId;
        const confirmMsg='Update existing Discord message in #'+chName+' (ID: '+editingTarget.messageId+')?\n'+
          (roleIds.length?'Updated role mention text: '+roleIds.map(id=>'@'+(roleNameById.get(id)||id)).join(', '):'Role mentions will be cleared (No ping).')+
          '\nNote: Discord edits the message in place without sending a duplicate message or second push ping.';
        if(!confirm(confirmMsg))return;
        sendBtn.disabled=true;
        sendStatus.className='sr-note';
        sendStatus.textContent='Updating existing Discord message…';
        try{
          const res=await api('/api/admin/whats-new/edit','PUT',{
            id:editingTarget.id,
            channelId:editingTarget.channelId,
            messageId:editingTarget.messageId,
            title:titleField.input.value,
            color:colorField.input.value,
            featureIds:[...selectedIds],
            customItems,
            customDescription:manualDescription,
            roleIds
          });
          await changeTab('whats-new');
          showMessage($('sr-content'),"Existing What's New message updated in #"+res.channelName+'! (Message ID: '+res.messageId+')',true);
        }catch(e){
          sendStatus.className='sr-error';
          sendStatus.textContent=e.message||'Failed to update message.';
        }finally{if(sendBtn.isConnected)sendBtn.disabled=false;}
        return;
      }
      if(!channel.input.value)throw Error('Choose a Discord channel first.');
      const chName=channelNameById.get(channel.input.value)||channel.input.value;
      const confirmMsg="Post this What's New update to #"+chName+'?'+(roleIds.length?'\nWill ping '+roleIds.length+' role(s).':'\nNo role ping.');
      if(!confirm(confirmMsg))return;
      sendBtn.disabled=true;
      sendStatus.className='sr-note';
      sendStatus.textContent="Sending What's New update to Discord…";
      try{
        const res=await api('/api/admin/whats-new/send','POST',{
          title:titleField.input.value,
          color:colorField.input.value,
          featureIds:[...selectedIds],
          customItems,
          customDescription:manualDescription,
          channelId:channel.input.value,
          roleIds
        });
        await changeTab('whats-new');
        showMessage($('sr-content'),"What's New update sent to #"+res.channelName+'! (Message ID: '+res.messageId+')',true);
      }catch(e){
        sendStatus.className='sr-error';
        sendStatus.textContent=e.message||'Failed to send update.';
      }finally{if(sendBtn.isConnected)sendBtn.disabled=false;}
    },'primary');
    previewCard.append(charMeta,previewPingLine,previewArea,editDetails,row(sendBtn,cancelEditBottomBtn,btn('Refresh Preview',()=>refreshPreview())),sendStatus);

    function updatePreviewPingLine(){
      const ids=getSelectedRoleIds();
      previewPingLine.textContent=ids.length
        ? '🔔 Ping line: '+ids.map(id=>'@'+(roleNameById.get(id)||id)).join(' ')
        : '🔕 Ping line: No role ping';
    }
    function enterEditMode(item){
      editingTarget={
        id:item.id||null,
        channelId:item.channelId,
        messageId:item.messageId,
        channelName:item.channelName||channelNameById.get(item.channelId)||item.channelId
      };
      selectedIds.clear();
      for(const fid of (item.featureIds||[]))if(features.some(f=>f.id===fid))selectedIds.add(fid);
      customItems.length=0;renderCustomItems();
      titleField.input.value=item.title||"✨ SWIFT RAIL | WHAT'S NEW UPDATE";
      colorField.input.value=['orange','blue','green','purple'].includes(item.color)?item.color:'orange';
      if(channel.input.querySelector('option[value="'+item.channelId+'"]'))channel.input.value=item.channelId;
      channel.input.disabled=true;
      setSelectedRoles(item.roleIds||[]);
      manualDescription=item.description||'';
      customDescField.input.value=manualDescription;
      editDetails.open=true;
      editBanner.hidden=false;
      editBannerTitle.textContent='✏️ Editing Existing Message in #'+editingTarget.channelName+' (ID: '+editingTarget.messageId+')';
      editBannerSub.textContent='Fix any typo, add/remove updates, or fix wrong role mentions below, then click Update Existing Discord Message. Note: Discord edits mention text silently without sending a second push ping — if you need a fresh ping, use Delete from Discord in History and send again.';
      sendBtn.textContent='💾 Update Existing Discord Message';
      cancelEditBottomBtn.hidden=false;
      renderFeatureList();
      schedulePreview(true);
      editBanner.scrollIntoView({block:'start',behavior:'smooth'});
    }
    function exitEditMode(){
      editingTarget=null;
      channel.input.disabled=false;
      channel.input.value=data.channelId||'';
      titleField.input.value="✨ SWIFT RAIL | WHAT'S NEW UPDATE";
      colorField.input.value='orange';
      selectedIds.clear();
      for(const f of unannounced.slice(0,3))selectedIds.add(f.id);
      if(!selectedIds.size&&features.length)selectedIds.add(features[0].id);
      customItems.length=0;renderCustomItems();
      setSelectedRoles(data.roleIds||[]);
      manualDescription='';customDescField.input.value='';
      editDetails.open=false;
      editBanner.hidden=true;
      sendBtn.textContent="🚀 Send What's New Update to Discord";
      cancelEditBottomBtn.hidden=true;
      sendStatus.textContent='';
      renderFeatureList();
      schedulePreview(true);
    }

    // --- Step 5: Edit Any Sent Message by Discord Message Link ---
    const linkCard=el('div',undefined,'sr-card');
    linkCard.append(
      el('h3','Edit Any Sent Message via Discord Link'),
      el('p',"Right-click any What's New message sent by this bot in Discord → Copy Message Link → paste it here to load its current text, embed, and role pings into the editor above.",'sr-note')
    );
    const linkField=field('Discord Message Link','','url');
    linkField.input.placeholder='https://discord.com/channels/.../.../...';
    const linkMsg=el('p','','sr-note');
    const loadLinkBtn=btn('🔍 Load Message to Edit',async()=>{
      const link=linkField.input.value.trim();
      if(!link)throw Error('Paste a Discord message link first.');
      loadLinkBtn.disabled=true;
      linkMsg.className='sr-note';linkMsg.textContent='Loading message from Discord…';
      try{
        const loaded=await api('/api/admin/whats-new/fetch','POST',{link});
        linkMsg.className='sr-good';
        linkMsg.textContent='Loaded message from #'+loaded.channelName+'. Make your changes above and click Update Existing Discord Message.';
        enterEditMode(loaded);
      }catch(e){
        linkMsg.className='sr-error';linkMsg.textContent=e.message||'Could not load message.';
      }finally{loadLinkBtn.disabled=false;}
    });
    linkCard.append(linkField.wrapper,row(loadLinkBtn),linkMsg);

    // --- History Card (Edit Sent Message / Delete from Discord) ---
    const histCard=el('div',undefined,'sr-card');
    histCard.append(el('h3',"Recent What's New Announcements"));
    if(!(data.history||[]).length){
      histCard.append(el('p',"No What's New updates sent yet.",'sr-note'));
    }else{
      for(const h of data.history){
        const entry=el('div',undefined,'sr-card');
        const chLabel=channelNameById.get(h.channelId)?'#'+channelNameById.get(h.channelId):h.channelId;
        const roleLabel=h.roleIds?.length?h.roleIds.map(id=>'@'+(roleNameById.get(id)||id)).join(', '):'No ping';
        const metaParts=[
          formatIST(h.createdAt),
          chLabel,
          'Ping: '+roleLabel,
          h.status==='deleted'?'DELETED':(h.updatedAt?'Edited '+formatIST(h.updatedAt):'Sent')
        ];
        if(h.messageId)metaParts.push('Msg '+h.messageId);
        entry.append(el('strong',h.title),el('p',metaParts.join(' • '),'sr-note'));
        if(h.status!=='deleted'&&h.messageId){
          const editBtn=btn('✏️ Edit Message / Ping',()=>enterEditMode(h),'primary');
          const delBtn=btn('🗑️ Delete from Discord',async()=>{
            if(!confirm('Delete this Discord message in '+chLabel+' (ID: '+h.messageId+')?\nUse this if you sent to the wrong channel or pinged the wrong role and want to repost cleanly.'))return;
            delBtn.disabled=true;
            try{
              const res=await api('/api/admin/whats-new/message','DELETE',{id:h.id,channelId:h.channelId,messageId:h.messageId});
              await changeTab('whats-new');
              showMessage($('sr-content'),'Deleted Discord message in #'+res.channelName+'. You can now send a fresh update.',true);
            }catch(e){delBtn.disabled=false;throw e;}
          },'danger');
          entry.append(row(editBtn,delBtn));
        }
        histCard.append(entry);
      }
    }

    out.append(editBanner,featCard,customCard,configCard,previewCard,linkCard,histCard);

    let previewSeq=0,previewTimer=null;
    function renderEmbedBox(embed){
      const box=el('div');
      Object.assign(box.style,{background:'#24272e',color:'#f3f4f6',borderLeft:'4px solid #'+Number(embed.color||0xe85d04).toString(16).padStart(6,'0'),borderRadius:'10px',padding:'16px',marginTop:'10px',overflowWrap:'anywhere'});
      const heading=el('strong',embed.title);heading.style.fontSize='15.5px';
      box.append(heading);
      const content=el('div');
      content.style.whiteSpace='pre-wrap';content.style.lineHeight='1.55';content.style.margin='12px 0';
      for(const part of String(embed.description||'').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)){
        if(part.startsWith('**')&&part.endsWith('**'))content.append(el('strong',part.slice(2,-2)));
        else if(part.startsWith('*')&&part.endsWith('*'))content.append(el('em',part.slice(1,-1)));
        else content.append(document.createTextNode(part));
      }
      const footer=el('small',embed.footer?.text||'');footer.style.color='#c5c9d2';
      box.append(content,footer);
      return box;
    }
    async function refreshPreview(){
      if(request!==version||!previewCard.isConnected)return;
      const seq=++previewSeq;
      updatePreviewPingLine();
      if(!selectedIds.size&&!customItems.some(c=>c.title.trim()&&c.details.trim())&&!manualDescription.trim()){
        charMeta.textContent='Select at least one passenger update above to auto-generate the Discord announcement.';
        previewArea.replaceChildren();
        sendBtn.disabled=true;
        return;
      }
      sendBtn.disabled=false;
      previewArea.replaceChildren(el('p','Auto-writing Discord preview…','sr-note'));
      try{
        const res=await api('/api/admin/whats-new/preview','POST',{
          title:titleField.input.value,
          color:colorField.input.value,
          featureIds:[...selectedIds],
          customItems,
          customDescription:manualDescription
        });
        if(seq!==previewSeq||request!==version||!previewCard.isConnected)return;
        charMeta.textContent=res.characterCount+' / 4096 characters • '+res.itemCount+' update(s) included';
        if(!manualDescription)customDescField.input.value=res.autoDescription;
        previewArea.replaceChildren(renderEmbedBox(res.embed));
      }catch(e){
        if(seq===previewSeq&&request===version&&previewCard.isConnected){
          previewArea.replaceChildren(el('p',e.message||'Preview failed.','sr-error'));
        }
      }
    }
    function schedulePreview(immediate=false){
      clearTimeout(previewTimer);
      previewTimer=setTimeout(()=>void refreshPreview(),immediate?10:350);
    }
    titleField.input.addEventListener('input',()=>schedulePreview());
    colorField.input.addEventListener('change',()=>schedulePreview(true));
    refreshRoles();
    renderFeatureList();
    renderCustomItems();
    void refreshPreview();
  }

  async function trainBookingNotice(request){
    const out=page('Train Booking Notice');
    out.append(el('p','Send a date-specific announcement asking passengers not to book selected trains. This only sends a Discord notice; it does not close bookings, activate REGRET or cancel existing tickets.','sr-note'));
    const panel=el('div',undefined,'sr-card'),selection=el('div'),previewArea=el('div');
    const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
    const date=field('Date of journey (IST)',today,'date');date.input.min=today;
    panel.append(date.wrapper,selection);out.append(panel,previewArea);
    let sequence=0;
    async function load(){
      const seq=++sequence,chosenDate=date.input.value;
      selection.replaceChildren(el('p','Loading trains and Discord channels…','sr-note'));previewArea.replaceChildren();
      try{
        const data=await api('/api/admin/train-booking-notice/options?'+new URLSearchParams({date:chosenDate}));
        if(seq!==sequence||request!==version)return;
        selection.replaceChildren(el('h3','Select trains'));
        const trainSearch=field('Search by train number or name','','text');
        const trainList=el('div'),trainCount=el('p','','sr-note'),trainInputs=[];
        trainList.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:8px;max-height:340px;overflow:auto';
        let previewSequence=0;
        const invalidate=()=>{previewSequence++;previewArea.replaceChildren();};
        function refreshTrains(){
          const q=trainSearch.input.value.trim().toLowerCase();
          for(const x of trainInputs){const m=!q||x.label.toLowerCase().includes(q);x.wrapper.hidden=!m;x.wrapper.style.display=m?'':'none';}
          trainCount.textContent=trainInputs.filter(x=>x.input.checked).length+' trains selected';
        }
        for(const t of data.trains||[]){
          const label=t.id+' | '+t.name+' — '+(t.scheduled?t.departure+' IST':'not scheduled')+(t.activeBookings?' • '+t.activeBookings+' active tickets':'');
          const x=field(label,false,'checkbox');
          trainInputs.push({id:t.id,label,input:x.input,wrapper:x.wrapper});
          x.input.addEventListener('change',()=>{refreshTrains();invalidate();});
          trainList.append(x.wrapper);
        }
        trainSearch.input.addEventListener('input',refreshTrains);refreshTrains();
        selection.append(trainSearch.wrapper,trainCount,trainList,btn('Clear train selection',()=>{for(const x of trainInputs)x.input.checked=false;refreshTrains();invalidate();}));
        const channel=selectField('Send notice to',[{value:'',label:'Choose Discord channel'},...(data.channels||[]).map(x=>({value:x.id,label:'# '+x.name}))],data.channelId||'');
        const ping=selectField('Mention preferences',[{value:'none',label:'No ping'},{value:'roles',label:'Ping selected roles'}],'none');
        const roleSearch=field('Search Discord roles','','text'),roleList=el('div'),roleBox=el('div'),roleInputs=[],pingText=el('p','No role ping','sr-note');
        roleList.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:8px;max-height:240px;overflow:auto';
        function refreshRoles(){
          roleBox.hidden=ping.input.value!=='roles';
          const q=roleSearch.input.value.trim().replace(/^@+/,'').toLowerCase();
          for(const x of roleInputs){const m=!q||x.name.toLowerCase().includes(q);x.wrapper.hidden=!m;x.wrapper.style.display=m?'':'none';}
          const selected=roleInputs.filter(x=>x.input.checked);
          pingText.textContent=ping.input.value==='roles'&&selected.length?'Ping: '+selected.map(x=>'@'+x.name).join(', '):'No role ping';
        }
        for(const role of data.roles||[]){
          const x=field(role.name,false,'checkbox');roleInputs.push({id:role.id,name:role.name,input:x.input,wrapper:x.wrapper});
          x.input.addEventListener('change',()=>{if(roleInputs.filter(x=>x.input.checked).length>10)x.input.checked=false;refreshRoles();invalidate();});
          roleList.append(x.wrapper);
        }
        roleSearch.input.addEventListener('input',refreshRoles);
        roleBox.append(roleSearch.wrapper,roleList);
        ping.input.addEventListener('change',()=>{refreshRoles();invalidate();});
        channel.input.addEventListener('change',invalidate);refreshRoles();
        const preview=btn('Preview booking notice',async()=>{
          const trainIds=trainInputs.filter(x=>x.input.checked).map(x=>x.id);
          const roleIds=ping.input.value==='roles'?roleInputs.filter(x=>x.input.checked).map(x=>x.id):[];
          if(!trainIds.length||!channel.input.value)throw Error('Choose at least one train and a Discord channel.');
          if(ping.input.value==='roles'&&!roleIds.length)throw Error('Select roles or choose No ping.');
          const pseq=++previewSequence;preview.disabled=true;previewArea.replaceChildren(el('p','Preparing notice…','sr-note'));
          try{
            const result=await api('/api/admin/train-booking-notice/preview','POST',{date:chosenDate,trainIds,channelId:channel.input.value,roleIds});
            if(seq!==sequence||pseq!==previewSequence||request!==version)return;
            const card=el('div',undefined,'sr-card'),message=el('p',result.embed.description);
            message.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere';
            card.style.borderLeft='4px solid #dc2626';
            card.append(el('h3','Discord message preview'),el('p','# '+result.channelName+' • '+(result.roleNames.length?result.roleNames.map(x=>'@'+x).join(', '):'No ping'),'sr-note'),el('strong',result.embed.title),message,el('p',result.embed.footer.text,'sr-note'));
            const status=el('p','','sr-note');
            const send=btn('Send booking notice',async()=>{
              if(!confirm('Send this reviewed notice to #'+result.channelName+'?'))return;
              send.disabled=true;
              try{
                const delivered=await api('/api/admin/train-booking-notice/send','POST',{token:result.token,reviewed:true});
                status.textContent='Delivery: '+delivered.status+(delivered.messageId?' • Message ID '+delivered.messageId:'');
                status.className=delivered.status==='sent'?'sr-good':'sr-error';
              }catch(e){status.textContent=e.message;status.className='sr-error';}
            },'primary');
            previewArea.replaceChildren(card,send,status);
          }catch(e){if(seq===sequence&&pseq===previewSequence&&request===version)previewArea.replaceChildren(el('p',e.message,'sr-error'));}
          finally{preview.disabled=false;}
        },'primary');
        selection.append(channel.wrapper,ping.wrapper,roleBox,pingText,preview);
      }catch(e){if(seq===sequence&&request===version)selection.replaceChildren(el('p',e.message,'sr-error'),btn('Retry',load));}
    }
    date.input.addEventListener('change',load);await load();
  }

  async function rescheduleNotice(target,historyId,request){
    target.replaceChildren(el('p','Loading reschedule notice and Discord channels…','sr-note'));
    try{
      const [notice,data]=await Promise.all([api('/api/admin/timetable/reschedule-preview','POST',{historyId}),api('/api/admin/timetable/discord-config')]);
      if(request!==version)return;
      target.replaceChildren(el('h3','Reschedule announcement — Discord preview'));
      const preview=el('div',undefined,'sr-card');
      const body=el('p',notice.embed.description);body.style.whiteSpace='pre-wrap';body.style.overflowWrap='anywhere';
      preview.append(el('strong',notice.embed.title),body,el('p',notice.embed.footer.text,'sr-note'));
      target.append(preview);
      if(notice.status){target.append(el('p','Delivery: '+notice.status+(notice.messageId?' • Message ID '+notice.messageId:''),notice.status==='sent'?'sr-good':'sr-error'));return;}
      if(data.error){target.append(el('p',data.error,'sr-error'),btn('Retry preview',()=>rescheduleNotice(target,historyId,request)));return;}
      const channel=selectField('Discord channel',[{value:'',label:'Choose channel'},...(data.channels||[]).map(x=>({value:x.id,label:'# '+x.name}))],data.channelId||'');
      const roles=el('div',undefined,'sr-card'),roleInputs=[],pingPreview=el('p','No role ping','sr-note');
      roles.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;max-height:260px;overflow:auto';
      const ping=selectField('Ping',[{value:'none',label:'No ping'},{value:'roles',label:'Ping selected roles'}],'none');
      function updatePing(){
        roles.style.display=ping.input.value==='roles'?'grid':'none';
        const selected=roleInputs.filter(x=>x.input.checked);
        pingPreview.textContent=ping.input.value==='roles'&&selected.length?'Ping: '+selected.map(x=>'@'+x.name).join(', '):'No role ping';
      }
      for(const role of data.roles||[]){
        const choice=field(role.name,false,'checkbox');roleInputs.push({id:role.id,name:role.name,input:choice.input});
        choice.input.addEventListener('change',()=>{if(roleInputs.filter(x=>x.input.checked).length>10)choice.input.checked=false;updatePing();});
        roles.append(choice.wrapper);
      }
      ping.input.addEventListener('change',updatePing);updatePing();
      const status=el('p','','sr-note');
      const send=btn('Send reviewed reschedule notice',async()=>{
        if(!channel.input.value)throw Error('Choose a Discord channel.');
        const roleIds=ping.input.value==='roles'?roleInputs.filter(x=>x.input.checked).map(x=>x.id):[];
        if(ping.input.value==='roles'&&!roleIds.length)throw Error('Select roles or choose No ping.');
        if(!confirm('Send this preview to the selected channel? '+(roleIds.length?roleIds.length+' roles will be pinged.':'No role ping.')))return;
        send.disabled=true;
        try{
          const result=await api('/api/admin/timetable/reschedule-send','POST',{historyId,channelId:channel.input.value,roleIds,reviewed:true,revision:notice.revision});
          status.textContent='Delivery: '+result.status+(result.messageId?' • Message ID '+result.messageId:'');
          if(result.status!=='sent')status.className='sr-error';else status.className='sr-good';
        }catch(e){status.textContent=e.message;status.className='sr-error';send.disabled=false;}
      },'primary');
      target.append(channel.wrapper,ping.wrapper,roles,pingPreview,send,status);
    }catch(e){if(request===version)target.replaceChildren(el('p',e.message,'sr-error'),btn('Retry',()=>rescheduleNotice(target,historyId,request)));}
  }

  async function timetableDiscordSettings(target,request){
    target.replaceChildren(el('h3','Discord delivery settings'),el('p','Loading channels and roles…','sr-note'));
    const data=await api('/api/admin/timetable/discord-config');if(request!==version)return;
    target.replaceChildren(el('h3','Discord delivery settings'),el('p','These settings apply only to train schedule announcements. Existing booking notifications are unchanged.','sr-note'));
    if(data.error){target.append(el('p',data.error,'sr-error'),btn('Retry',()=>timetableDiscordSettings(target,request)));return;}
    const channels=[{value:'',label:'Choose a schedule channel'},...(data.channels||[]).map(x=>({value:x.id,label:'# '+x.name}))];
    const channel=selectField('Send schedule to',channels,data.channelId||'');
    const ping=selectField('Mention preferences',[{value:'none',label:'No ping — just send the message'},{value:'roles',label:'Ping selected roles'}],data.roleIds?.length?'roles':'none');
    const roleBox=el('div',undefined,'sr-card');
    const roleSearch=field('Search Discord roles','','text');
    roleSearch.input.placeholder='Search by role name…';
    const count=el('p','','sr-note'),roleList=el('div');
    roleList.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px;max-height:280px;overflow:auto;padding:3px';
    const roles=[];
    function refreshRoles(){
      count.textContent=roles.filter(r=>r.input.checked).length+' / 10 roles selected';
      const query=roleSearch.input.value.trim().toLowerCase();
      for(const r of roles){
        r.wrapper.style.display=r.name.toLowerCase().includes(query)?'flex':'none';
        r.wrapper.style.borderColor=r.input.checked?'#ed9750':'var(--sr-ui-line,#596b83)';
        r.wrapper.style.background=r.input.checked?'var(--sr-ui-control,#26374b)':'transparent';
        r.wrapper.setAttribute('data-selected',String(r.input.checked));
      }
    }
    for(const role of data.roles||[]){
      const wrapper=el('label'),input=el('input'),name=el('span',role.name);
      input.type='checkbox';input.checked=(data.roleIds||[]).includes(role.id);
      input.style.cssText='appearance:auto;width:18px;height:18px;flex:0 0 18px;margin:0;accent-color:#ed9750;cursor:pointer';
      name.style.cssText='min-width:0;flex:1;overflow-wrap:anywhere;line-height:1.35;font-size:13px';
      wrapper.style.cssText='display:flex;align-items:center;gap:10px;border:1px solid var(--sr-ui-line,#596b83);border-radius:10px;padding:10px;min-height:44px;box-sizing:border-box;cursor:pointer';
      wrapper.append(input,name);roleList.append(wrapper);roles.push({id:role.id,name:role.name,input,wrapper});
      input.addEventListener('change',()=>{if(roles.filter(r=>r.input.checked).length>10){input.checked=false;}refreshRoles();});
    }
    roleSearch.input.addEventListener('input',refreshRoles);
    roleBox.append(roleSearch.wrapper,count,roleList,btn('Clear selected roles',()=>{for(const r of roles)r.input.checked=false;refreshRoles();}));
    refreshRoles();
    function toggle(){roleBox.style.display=ping.input.value==='roles'?'':'none';}
    ping.input.addEventListener('change',toggle);toggle();
    const status=el('p','','sr-note');
    const save=btn('Save channel & ping settings',async()=>{
      if(!channel.input.value)throw Error('Choose the Discord channel.');
      const roleIds=ping.input.value==='roles'?roles.filter(r=>r.input.checked).map(r=>r.id):[];
      if(ping.input.value==='roles'&&!roleIds.length)throw Error('Choose one or more roles, or select No ping.');
      if(roleIds.length>10)throw Error('Select up to ten roles.');
      save.disabled=true;
      try{await api('/api/admin/timetable/discord-config','PUT',{channelId:channel.input.value,roleIds});status.textContent='Settings saved. '+(roleIds.length?'Selected roles will be pinged once.':'No role ping will be sent.');}
      finally{save.disabled=false;}
    },'primary');
    target.append(channel.wrapper,ping.wrapper,roleBox,save,status);
  }
  async function timetableDiscordPreview(target,item,request){
    target.replaceChildren(el('p','Generating the actual Discord message and PNG timetable images…','sr-note'));
    try{
      let data,warning='';
      try{data=await api('/api/admin/timetable/discord-preview','POST',{historyId:item.id,images:true});}
      catch(error){warning=error.message||'Image request failed';data=await api('/api/admin/timetable/discord-preview','POST',{historyId:item.id,images:false});}
      warning=data.imageWarning||warning;
      if(request!==version||!target.isConnected)return;
      const wrap=el('div');
      if(warning)wrap.append(el('p',warning+' • Showing complete text preview. PNGs will be generated again when publishing.','sr-note'));
      const backtick=String.fromCharCode(96);
      const inlinePattern=new RegExp('(\\*\\*[^*]+\\*\\*|'+backtick+'[^'+backtick+']+'+backtick+')','g');
      const unescapeMd=value=>value.replace(/\\([\\*_~\x60>|])/g,'$1');
      function embedCard(embed){
        const card=el('div',undefined,'sr-card');
        card.style.cssText='border-left:4px solid #e85d04;overflow-wrap:anywhere;max-width:100%';
        card.append(el('h3',embed.title));
        for(const block of embed.description.split('\n\n')){
          const p=el('p');p.style.cssText='white-space:pre-wrap;line-height:1.55;margin:9px 0';
          for(const part of block.split(inlinePattern)){
            if(part.startsWith('**')&&part.endsWith('**'))p.append(el('strong',unescapeMd(part.slice(2,-2))));
            else if(part.startsWith(backtick)&&part.endsWith(backtick)){
              const code=el('code',part.slice(1,-1));code.style.cssText='font-family:ui-monospace,monospace;white-space:nowrap';p.append(code);
            }else p.append(document.createTextNode(unescapeMd(part)));
          }
          card.append(p);
        }
        card.append(el('p',embed.footer.text,'sr-note'));
        return card;
      }
      const entries=data.textPages||[];
      for(const [index,entry] of entries.entries()){
        const message=el('div',undefined,'sr-card');
        message.append(el('strong','Discord message '+(index+1)+' of '+entries.length));
        if(index===0){
          message.append(el('p',data.config.roleIds?.length?'Role ping: '+data.config.roleIds.join(', '):'No role ping','sr-note'),embedCard(data.embed));
        }else message.append(el('p','No repeated role ping','sr-note'));
        const timetable=embedCard(entry.embed);
        const image=entry.imageIndex===null?null:data.images?.[entry.imageIndex];
        if(image){
          const img=el('img');img.alt=image.route+' passenger timetable';img.style.cssText='display:block;width:100%;height:auto;border-radius:6px;margin-top:8px';img.src='data:image/png;base64,'+image.data;
          const download=el('a','Download PNG');download.href=img.src;download.download=image.name;download.style.display='block';
          timetable.append(img,download);
        }
        message.append(timetable);wrap.append(message);
      }
      target.replaceChildren(wrap);return data;
    }catch(e){if(request===version&&target.isConnected)target.replaceChildren(el('p',e.message||'Discord preview unavailable.','sr-error'));}
  }


  async function publishTrainSchedule(request){
    const out=page('Publish Train Schedule');
    out.append(el('p','Publish the complete train-by-train timetable as readable Discord text and direction-wise images. This section never edits the live booking timetable, existing tickets or train timings.','sr-note'));
    const source=el('div',undefined,'sr-card'),settingsPanel=el('div',undefined,'sr-card'),reviewPanel=el('div',undefined,'sr-card'),historyPanel=el('div',undefined,'sr-card');
    const publishPanel=el('div',undefined,'sr-card');
    publishPanel.style.cssText='border:1px solid #ed9750;position:relative';
    function resetPublish(message='Detect a timetable and review its preview below to enable publishing.'){
      publishPanel.replaceChildren(el('h3','Publish Train Schedule'),el('p',message,'sr-note'));
      const disabled=btn('Publish Train Schedule to Discord',()=>{},'primary');disabled.disabled=true;publishPanel.append(disabled);
    }
    resetPublish();
    out.append(publishPanel,source,settingsPanel,reviewPanel,historyPanel);
    void timetableDiscordSettings(settingsPanel,request).catch(e=>{if(request===version)settingsPanel.replaceChildren(el('p',e.message||'Discord settings unavailable.','sr-error'),btn('Retry',()=>timetableDiscordSettings(settingsPanel,request)));});
    source.append(el('h3','Choose timetable source'));
    const mode=selectField('Source',[{value:'latest',label:'Import from latest timetable'},{value:'upload',label:'Upload image / PDF / Excel'},{value:'paste',label:'Paste image from clipboard'}],'latest');
    const file=field('Upload timetable','','file');file.input.accept='.png,.jpg,.jpeg,.webp,.pdf,.xlsx,image/png,image/jpeg,image/webp,application/pdf';file.input.multiple=true;
    const journey=field('Date of journey (IST)',new Date(Date.now()+19800000).toISOString().slice(0,10),'date');
    const paste=el('div',undefined,'sr-card');paste.tabIndex=0;paste.setAttribute('role','region');paste.setAttribute('aria-label','Paste timetable screenshot here');
    paste.style.cssText='border:2px dashed #e85d04;padding:20px;text-align:center;cursor:text';
    let pasted=[],pasteSequence=0;
    function refreshPaste(){
      paste.replaceChildren(el('strong','Click here, then Ctrl+V / paste image'),el('p','Add UP and DOWN timetable screenshots one after another. Large images are resized automatically before detection.','sr-note'));
      if(!pasted.length)return;
      paste.append(el('strong',pasted.length+' image(s) added'));
      for(const image of pasted){
        paste.append(row(el('span',image.name),btn('Remove',()=>{pasted=pasted.filter(x=>x!==image);refreshPaste();paste.focus();})));
      }
      paste.append(btn('Clear all images',()=>{pasted=[];refreshPaste();paste.focus();}));
    }
    refreshPaste();
    paste.addEventListener('click',event=>{if(!event.target.closest('button'))paste.focus();});
    paste.addEventListener('paste',event=>{
      const clipboard=event.clipboardData;
      let blobs=[...(clipboard?.items||[])].filter(x=>['image/png','image/jpeg','image/webp'].includes(x.type)).map(x=>x.getAsFile()).filter(Boolean);
      if(!blobs.length)blobs=[...(clipboard?.files||[])].filter(x=>['image/png','image/jpeg','image/webp'].includes(x.type));
      if(!blobs.length)return;
      event.preventDefault();
      for(const blob of blobs){
        const ext=blob.type==='image/jpeg'?'jpg':blob.type==='image/webp'?'webp':'png';
        pasted.push(new File([blob],'pasted-timetable-'+(++pasteSequence)+'.'+ext,{type:blob.type}));
      }
      refreshPaste();paste.focus();
    });
    async function preparePublicationFile(original){
      if(!/^image\/(?:png|jpeg|webp)$/.test(original.type)&&!/\.(png|jpe?g|webp)$/i.test(original.name))return original;
      const url=URL.createObjectURL(original),image=new Image();
      try{
        await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('Cannot decode '+original.name));image.src=url;});
        const w=image.naturalWidth,h=image.naturalHeight;
        if(!w||!h)throw Error('Invalid image dimensions.');
        if(original.size<=2*1024*1024&&w<=5000&&h<=5000&&w*h<=12000000)return original;
        const scale=Math.min(1,4200/Math.max(w,h),Math.sqrt(11000000/(w*h)));
        const canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
        const ctx=canvas.getContext('2d',{alpha:false});
        if(!ctx)throw Error('Image resizing is unavailable in this browser.');
        ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
        let blob;
        for(const quality of [0.94,0.87,0.78,0.67]){
          blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
          if(blob&&blob.size<=3*1024*1024)break;
        }
        canvas.width=1;canvas.height=1;
        if(!blob||blob.size>12*1024*1024)throw Error('Could not safely resize '+original.name+'.');
        return new File([blob],original.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'});
      }finally{URL.revokeObjectURL(url);}
    }
    const latestInfo=el('p','Loading latest timetable…','sr-note');
    const note=el('p','');
    const form=el('div');form.append(latestInfo,file.wrapper,paste,journey.wrapper,note);
    const syncMode=()=>{const m=mode.input.value;latestInfo.style.display=m==='latest'?'':'none';file.wrapper.style.display=m==='upload'?'':'none';paste.style.display=m==='paste'?'':'none';journey.wrapper.style.display=m==='latest'?'none':'';note.textContent=m==='latest'?'Uses the most recent applied timetable snapshot.':'Recognition requires a clear table with train numbers and station ARR/DEP columns. Review every train before sending.';};
    mode.input.addEventListener('change',()=>{syncMode();resetPublish();});syncMode();
    let items=[],latestId=null,selected=null,busy=false;
    async function loadSources(){
      const data=await api('/api/admin/timetable/publish-sources');if(request!==version)return;
      items=data.items||[];latestId=data.latestId||null;
      const latest=items.find(x=>x.id===latestId);
      latestInfo.textContent=latest?latest.name+' • '+(latest.start_date||'Stored journey dates'):'No applied timetable found. Import a timetable first or use an upload.';
      historyPanel.replaceChildren(el('h3','Publication sources & delivery history'),btn('Refresh status',loadSources));
      if(!items.length)historyPanel.append(el('p','No publication sources available.','sr-note'));
      for(const item of items){
        const entry=el('div',undefined,'sr-card'),job=item.discord;
        entry.append(el('strong',item.name),el('p',(item.source==='latest'?'Latest applied timetable':'Publication-only upload')+' • '+(item.start_date||'Stored dates')+(item.trainCount?' • '+item.trainCount+' trains':''),'sr-note'));
        if(job)entry.append(el('p','Discord: '+job.status+(job.detail?' • '+job.detail:''),job.status==='sent'?'sr-good':job.status==='failed'||job.status==='uncertain'?'sr-error':'sr-note'));
        if(job?.messageId)entry.append(el('p','Discord message ID: '+job.messageId,'sr-note'));
        entry.append(btn('Select & preview',()=>selectSource(item.id)));
        historyPanel.append(entry);
      }
    }
    async function selectSource(id,detected=null){
      if(busy)return;
      busy=true;mode.input.disabled=true;selected=id;resetPublish('Loading timetable preview…');
      const item=items.find(x=>x.id===id)||{id};
      reviewPanel.replaceChildren(el('h3','Review & publish'),el('p',detected?detected.trainCount+' train timings detected'+(detected.ocr?' using image recognition.':' from the file.'):'Loading the selected timetable.','sr-note'));
      if(detected?.warnings?.length)reviewPanel.append(el('p',detected.warnings.join('\n'),'sr-note'));
      const preview=el('div');reviewPanel.append(preview);
      try{
        const result=await timetableDiscordPreview(preview,item,request);
        if(!result||request!==version||selected!==id){resetPublish('Preview unavailable. Detect again before publishing.');return;}
        const current=items.find(x=>x.id===id)?.discord;
        const summary='Review all '+result.trainCount+' train timings in the preview below.';
        reviewPanel.prepend(el('p',summary,'sr-note'));
        publishPanel.replaceChildren(el('h3','Publish Train Schedule'),el('p',summary,'sr-note'));
        if(current&&!['failed','sent'].includes(current.status)){
          resetPublish('Publication status: '+current.status+'. Refresh history before attempting another send.');return;
        }
        const repeat=current?.status==='sent';
        const requestId=repeat?crypto.randomUUID():undefined;
        if(repeat)publishPanel.append(el('p','Already published. You may explicitly publish a new copy. Previous Discord messages will remain unchanged.','sr-note'));
        const reviewed=el('input');reviewed.type='checkbox';reviewed.style.cssText='appearance:auto;width:18px;height:18px;flex:0 0 18px;margin:0;accent-color:#ed9750';
        const check=el('label');check.style.cssText='display:flex;align-items:center;gap:10px;padding:8px 0;cursor:pointer';
        check.append(reviewed,el('span','I have checked all train numbers, routes, dates and times.'));
        const send=btn(repeat?'Publish Again to Discord':'Publish Train Schedule to Discord',async()=>{
          if(!reviewed.checked)throw Error('Confirm the timing review before publishing.');
          if(!confirm(repeat?'Publish a NEW copy to the saved Discord channel? Previous messages remain unchanged and selected roles will be pinged again.':'Send this timetable to the saved Discord channel with the saved ping preferences?'))return;
          send.disabled=true;
          try{
            const result=await api('/api/admin/timetable/discord-publish','POST',{historyId:id,reviewed:true,republish:repeat,expectedMessageId:repeat?current.messageId:undefined,requestId});
            resetPublish('Publication '+result.status+'. Refresh delivery history to check the result.');
            await loadSources();
          }catch(e){send.disabled=!reviewed.checked;throw e;}
        },'primary');
        send.disabled=true;reviewed.addEventListener('change',()=>{send.disabled=!reviewed.checked;});
        publishPanel.append(check,send,btn('View timetable preview',()=>reviewPanel.scrollIntoView({behavior:'smooth',block:'start'})));
      }finally{busy=false;mode.input.disabled=false;}
    }
    const detect=btn('Detect timetable & preview',async()=>{
      if(busy)return;
      if(mode.input.value==='latest'){
        if(!latestId)throw Error('No latest applied timetable found.');
        return selectSource(latestId);
      }
      const selectedFiles=mode.input.value==='paste'?pasted:[...(file.input.files||[])];
      if(!selectedFiles.length)throw Error('Choose a file or paste an image.');
      if(selectedFiles.length>40)throw Error('Select up to 40 files per publication.');
      if(!journey.input.value)throw Error('Select the journey date.');
      busy=true;detect.disabled=true;mode.input.disabled=true;resetPublish('Detecting timetable…');
      reviewPanel.replaceChildren(el('h3','Detecting timetable'),el('p','Reading train numbers, stations and timings…','sr-note'));
      let result;
      try{
        const date=journey.input.value,stageIds=[];
        for(const [index,original] of [...selectedFiles].entries()){
          reviewPanel.replaceChildren(el('h3','Detecting timetable'),el('p','Reading file '+(index+1)+' of '+selectedFiles.length+': '+original.name,'sr-note'));
          const selectedFile=await preparePublicationFile(original);
          if(selectedFile.size>12*1024*1024)throw Error(original.name+' exceeds the 12 MB document processing limit. Split the PDF or workbook.');
          const bytes=new Uint8Array(await selectedFile.arrayBuffer());let binary='';
          for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
          const part=await api('/api/admin/timetable/publish-detect','POST',{files:[{name:selectedFile.name,data:btoa(binary)}],date,staged:true});
          if(!part.stageId)throw Error('Detection server is outdated. Redeploy the matching backend.');
          stageIds.push(part.stageId);
        }
        result=await api('/api/admin/timetable/publish-detect','POST',{stageIds,date});
        await loadSources();
      }catch(e){reviewPanel.replaceChildren(el('h3','Detection failed'),el('p',e.message||'Could not read the timetable.','sr-error'));return;}
      finally{busy=false;detect.disabled=false;mode.input.disabled=false;}
      if(request===version)await selectSource(result.historyId,result);
    },'primary');
    source.append(mode.wrapper,form,detect);
    reviewPanel.append(el('h3','Review & publish'),el('p','Choose a source above to generate the full message and images.','sr-note'));
    await loadSources();
  }

  async function cycleImport(request){
    const out=page('Cycle Timetable Import');
    out.append(el('p','Upload your UP (WLTN → MLD) and DOWN (MLD → WLTN) cycle timetable PDFs once. They stay saved permanently. Pick any single date or date range, choose a cycle number, optionally exclude any trains from that cycle, and publish in one click.','sr-note'));

    // --- Section 1: Saved UP & DOWN Cycle PDFs ---
    const libraryCard=el('div',undefined,'sr-card');
    libraryCard.append(el('h3','1. Saved Cycle PDFs (Upload Once, Reuse Anytime)'));
    const statusGrid=el('div',undefined,'sr-grid');
    const uploadControls=el('div',undefined,'sr-card');
    const slotPicker=selectField('Direction Slot',[
      {value:'AUTO',label:'Auto-detect UP (WLTN → MLD) or DOWN (MLD → WLTN)'},
      {value:'UP',label:'Force save as UP (WLTN → MLD)'},
      {value:'DOWN',label:'Force save as DOWN (MLD → WLTN)'}
    ],'AUTO');
    const pdfInput=field('Select UP and/or DOWN Cycle PDF (you can pick both together)','','file');
    pdfInput.input.accept='.pdf,application/pdf';
    pdfInput.input.multiple=true;
    const uploadMsg=el('p','','sr-note');
    const uploadBtn=btn('Upload & Save Cycle PDF(s)',async()=>{
      const files=[...(pdfInput.input.files||[])];
      if(!files.length)throw Error('Choose at least one cycle PDF (e.g. WALTAN-MLD.pdf or MLD-WALTAN.pdf).');
      uploadBtn.disabled=true;
      uploadMsg.className='sr-note';
      uploadMsg.textContent='Reading and saving '+files.length+' PDF file(s)…';
      try{
        const savedLabels=[];
        for(const f of files){
          if(f.size>3*1024*1024)throw Error(f.name+' exceeds the 3 MB limit.');
          const bytes=new Uint8Array(await f.arrayBuffer());
          let bin='';
          for(let i=0;i<bytes.length;i+=16384)bin+=String.fromCharCode(...bytes.subarray(i,i+16384));
          const res=await api('/api/admin/cycle-timetable/upload','POST',{
            direction:files.length>1?'AUTO':slotPicker.input.value,
            name:f.name,data:btoa(bin)
          });
          savedLabels.push(res.direction+' ('+res.fromCode+'→'+res.toCode+': '+res.cycles+' cycles, '+res.totalRows+' runs)');
        }
        pdfInput.input.value='';
        uploadMsg.className='sr-good';
        uploadMsg.textContent='Saved permanently: '+savedLabels.join(' • ');
        await loadState();
      }catch(e){
        uploadMsg.className='sr-error';
        uploadMsg.textContent=e.message||'Could not read cycle PDF.';
      }finally{uploadBtn.disabled=false;}
    },'primary');
    uploadControls.append(grid(slotPicker.wrapper,pdfInput.wrapper),row(uploadBtn),uploadMsg);
    libraryCard.append(statusGrid,uploadControls);

    // --- Section 2: Cycle Run Controls (Single Day / Range + Direction + Cycle) ---
    const runCard=el('div',undefined,'sr-card');
    runCard.append(el('h3','2. Select Date(s), Direction & Cycle Number'));
    const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
    const dateMode=selectField('Date Mode',[
      {value:'single',label:'Single Day'},
      {value:'range',label:'Date to Date (Range)'}
    ],'single');
    const startDate=field('Journey Date / Start Date (IST)',today(),'date');
    const endDate=field('End Date (IST)',today(),'date');
    startDate.input.min=today();endDate.input.min=today();
    const dirMode=selectField('Directions to Publish',[
      {value:'BOTH',label:'Both UP & DOWN'},
      {value:'UP',label:'UP Only (WLTN → MLD)'},
      {value:'DOWN',label:'DOWN Only (MLD → WLTN)'}
    ],'BOTH');
    const cycleSelect=selectField('Cycle Number',[{value:'1',label:'Upload a cycle PDF first'}],'1');
    const splitCycle=field('Use a different cycle number for DOWN side',false,'checkbox');
    const downCycleSelect=selectField('DOWN Side Cycle Number',[{value:'1',label:'Cycle 1'}],'1');
    const preserveBookings=field('Update existing train times — keep all booked tickets',false,'checkbox');
    const keepOther=field('Keep other direction’s trains already published on these dates',false,'checkbox');

    const previewArea=el('div');
    let stateData=null,currentPreview=null;
    const excludedKeys=new Set();
    const manualOverrides={};
    let excludeOpen=false;

    function syncControlVisibility(){
      endDate.wrapper.style.display=dateMode.input.value==='range'?'':'none';
      const isBoth=dirMode.input.value==='BOTH';
      splitCycle.wrapper.style.display=isBoth?'':'none';
      downCycleSelect.wrapper.style.display=(isBoth&&splitCycle.input.checked)?'':'none';
      keepOther.wrapper.style.display=isBoth?'none':'';
      if(!isBoth)keepOther.input.checked=true;
      else keepOther.input.checked=false;
    }
    dateMode.input.addEventListener('change',syncControlVisibility);
    dirMode.input.addEventListener('change',()=>{syncControlVisibility();fillCycleOptions();});
    splitCycle.input.addEventListener('change',syncControlVisibility);
    startDate.input.addEventListener('change',()=>{
      endDate.input.min=startDate.input.value;
      if(endDate.input.value<startDate.input.value)endDate.input.value=startDate.input.value;
    });

    function selectedDirs(){
      return dirMode.input.value==='BOTH'?['UP','DOWN']:[dirMode.input.value];
    }
    function fillCycleOptions(){
      if(!stateData)return;
      const up=stateData.sources.UP,dn=stateData.sources.DOWN;
      const dirs=selectedDirs();
      let nums=[];
      if(dirs.length===2&&up&&dn)nums=up.cycleNumbers.filter(n=>dn.cycleNumbers.includes(n));
      else if(dirs.includes('UP')&&up)nums=up.cycleNumbers;
      else if(dirs.includes('DOWN')&&dn)nums=dn.cycleNumbers;
      else nums=up?.cycleNumbers||dn?.cycleNumbers||[];
      const prevVal=cycleSelect.input.value;
      cycleSelect.input.replaceChildren();
      if(!nums.length){
        const opt=el('option','Upload required cycle PDF(s) above');opt.value='';cycleSelect.input.append(opt);
      }else{
        for(const n of nums){
          const uMeta=up?.cycleMeta?.find(x=>x.cycle===n);
          const dMeta=dn?.cycleMeta?.find(x=>x.cycle===n);
          const parts=[];
          if(dirs.includes('UP')&&uMeta)parts.push('UP '+uMeta.firstDeparture+' ('+uMeta.trains+' trains)');
          if(dirs.includes('DOWN')&&dMeta)parts.push('DOWN '+dMeta.firstDeparture+' ('+dMeta.trains+' trains)');
          const opt=el('option','Cycle '+n+(parts.length?' · '+parts.join(' | '):''));
          opt.value=String(n);
          cycleSelect.input.append(opt);
        }
        cycleSelect.input.value=nums.map(String).includes(prevVal)?prevVal:String(nums[0]);
      }
      downCycleSelect.input.replaceChildren();
      const dNums=dn?.cycleNumbers||nums;
      for(const n of dNums){
        const dMeta=dn?.cycleMeta?.find(x=>x.cycle===n);
        const opt=el('option','Cycle '+n+(dMeta?' · DOWN '+dMeta.firstDeparture:''));
        opt.value=String(n);downCycleSelect.input.append(opt);
      }
      if(dNums.length)downCycleSelect.input.value=String(dNums[0]);
    }

    const loadPreviewBtn=btn('Detect Cycle Trains & Preview',()=>runPreview(true),'primary');
    runCard.append(
      grid(dateMode.wrapper,startDate.wrapper,endDate.wrapper),
      grid(dirMode.wrapper,cycleSelect.wrapper,downCycleSelect.wrapper),
      splitCycle.wrapper,
      preserveBookings.wrapper,
      keepOther.wrapper,
      row(loadPreviewBtn)
    );
    out.append(libraryCard,runCard,previewArea);

    function renderPreview(){
      if(!currentPreview){previewArea.replaceChildren();return;}
      const data=currentPreview,allItems=data.items||[];
      const included=allItems.filter(x=>!excludedKeys.has(x.key));
      const excludedCount=allItems.length-included.length;
      const blockedIncluded=included.filter(x=>x.blocked);
      const wrap=el('div',undefined,'sr-card');
      wrap.append(el('h3','3. Review Cycle Trains & Exclude Trains'));
      const summaryLine=el('p',
        'Dates: '+data.startDate+(data.endDate!==data.startDate?' → '+data.endDate+' ('+data.daysCount+' days)':' (1 day)')+
        ' • '+included.length+' of '+allItems.length+' trains will be published'+
        (excludedCount?' • '+excludedCount+' excluded from cycle':''),
        blockedIncluded.length?'sr-error':'sr-good'
      );
      wrap.append(summaryLine);

      // Dedicated "Exclude Trains from Cycle" panel & quick actions
      const excludeBtn=btn((excludeOpen?'Hide':'Exclude Trains from Cycle')+' ('+excludedCount+' excluded)',()=>{
        excludeOpen=!excludeOpen;renderPreview();
      },excludedCount?'danger':'');
      const quickRow=row(
        excludeBtn,
        btn('Include All Trains',()=>{excludedKeys.clear();renderPreview();}),
        btn('Exclude First 2 (UP)',()=>{
          const upRows=allItems.filter(x=>x.direction==='UP').slice(0,2);
          for(const r of upRows)excludedKeys.add(r.key);
          excludeOpen=true;renderPreview();
        }),
        btn('Exclude First 2 (DOWN)',()=>{
          const dnRows=allItems.filter(x=>x.direction==='DOWN').slice(0,2);
          for(const r of dnRows)excludedKeys.add(r.key);
          excludeOpen=true;renderPreview();
        })
      );
      wrap.append(quickRow);

      if(excludeOpen){
        const exPanel=el('div',undefined,'sr-card');
        exPanel.style.cssText='border:1px dashed var(--sr-ui-focus);padding:13px;';
        exPanel.append(
          el('strong','Exclude Trains from Cycle'),
          el('p','Check any train below that you DO NOT want to run or show for booking on the selected date(s). Excluded trains will be skipped when publishing.','sr-note')
        );
        const exGrid=el('div');
        exGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:8px;margin-top:10px;';
        for(const item of allItems){
          const isEx=excludedKeys.has(item.key);
          const lbl=el('label');
          lbl.style.cssText='display:flex;align-items:center;gap:9px;padding:9px 11px;border-radius:10px;border:1px solid '+(isEx?'#c62828':'var(--sr-ui-line)')+';background:'+(isEx?'var(--sr-ui-error-bg)':'var(--sr-ui-control)')+';cursor:pointer;';
          const cb=el('input');cb.type='checkbox';cb.checked=isEx;
          cb.style.cssText='width:17px;height:17px;flex:0 0 17px;margin:0;accent-color:#c62828;';
          cb.addEventListener('change',()=>{
            if(cb.checked)excludedKeys.add(item.key);else excludedKeys.delete(item.key);
            renderPreview();
          });
          const txt=el('span',item.direction+' #'+item.orderIndex+' · '+item.departure+' · '+(item.trainId?item.trainId+' ':'')+item.pdfTrainName+(isEx?' (EXCLUDED)':''));
          txt.style.cssText='font-size:12.5px;font-weight:650;line-height:1.35;';
          lbl.append(cb,txt);exGrid.append(lbl);
        }
        exPanel.append(exGrid);wrap.append(exPanel);
      }

      // Detailed per-direction train cards with inline catalog mapping override & include/exclude toggle
      const catalogTrains=stateData?.trains||[];
      for(const dir of data.directions){
        const rows=allItems.filter(x=>x.direction===dir);
        if(!rows.length)continue;
        wrap.append(el('h3',dir+' Side · Cycle '+(dir==='UP'?data.upCycle:data.downCycle)+' ('+rows.filter(x=>!excludedKeys.has(x.key)).length+'/'+rows.length+' included)'));
        for(const item of rows){
          const isEx=excludedKeys.has(item.key);
          const card=el('div',undefined,'sr-card');
          card.style.opacity=isEx?'0.55':'1';
          if(isEx)card.style.borderColor='#c62828';
          const top=el('div');
          top.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;';
          const headWrap=el('div');
          headWrap.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;';
          const head=el('strong','#'+item.orderIndex+' · '+item.pdfTrainName+(item.runType?' ('+item.runType+')':'')+(isEx?' — EXCLUDED':''));
          const badgeInfo=!item.trainId?['bad','✕ Unmatched — Pick Exact Train']
            :item.directionMatch===false?['bad','⚠ Wrong Direction Train!']
            :item.matchedBy==='saved'?['good','✓ Locked Mapping']
            :item.matchedBy==='exact'?['good','✓ Exact Match']
            :item.matchedBy==='manual'?['info','✓ Selected (Will Lock)']
            :['warn','⚠ Fuzzy Match — Verify'];
          const badge=el('span',badgeInfo[1],'sr-match-badge '+badgeInfo[0]);
          headWrap.append(head,badge);
          const toggle=btn(isEx?'+ Re-include':'✕ Exclude from Cycle',()=>{
            if(isEx)excludedKeys.delete(item.key);else excludedKeys.add(item.key);
            renderPreview();
          },isEx?'':'danger');
          top.append(headWrap,toggle);
          const stopSummary=item.stops?.length
            ? item.stops.map(s=>s.station+' '+s.arrival+'–'+s.departure+' ('+s.haltMinutes+'m)').join(' | ')
            : 'Non-stop (Skip intermediate stations)';
          card.append(
            top,
            el('p',item.from+' '+item.departure+' → '+item.to+' '+item.arrival+' ('+item.minutes+' min)'+(item.originDay?' · +1 day':'')+' • Stops: '+stopSummary,'sr-note')
          );
          // Direction-grouped catalog train selector so UP/DOWN trains never get mixed up!
          const mapWrap=el('label','Matched Catalog Train ('+item.from+' → '+item.to+')','sr-field');
          const mapSelect=el('select');
          const blankOpt=el('option','— Select exact catalog train —');blankOpt.value='';mapSelect.append(blankOpt);
          const sameDirTrains=catalogTrains.filter(t=>String(t.from||'').toLowerCase()===String(item.from||'').toLowerCase()&&String(t.to||'').toLowerCase()===String(item.to||'').toLowerCase());
          const otherDirTrains=catalogTrains.filter(t=>!sameDirTrains.includes(t));
          if(sameDirTrains.length){
            const og1=el('optgroup');og1.label='✓ Matching Direction ('+item.from+' → '+item.to+')';
            for(const t of sameDirTrains){
              const o=el('option',t.id+' · '+t.name);o.value=t.id;if(String(t.id)===String(item.trainId))o.selected=true;og1.append(o);
            }
            mapSelect.append(og1);
          }
          if(otherDirTrains.length){
            const og2=el('optgroup');og2.label='⚠ Other Route / Direction (Verify carefully)';
            for(const t of otherDirTrains){
              const o=el('option',t.id+' · '+t.name+' ('+t.from+' → '+t.to+')');o.value=t.id;if(String(t.id)===String(item.trainId))o.selected=true;og2.append(o);
            }
            mapSelect.append(og2);
          }
          mapSelect.disabled=isEx;
          mapSelect.addEventListener('change',async()=>{
            const chosenId=mapSelect.value;
            manualOverrides[item.key]=chosenId;
            if(chosenId){
              try{await api('/api/admin/cycle-timetable/save-mapping','POST',{direction:item.direction,pdfTrainName:item.pdfTrainName,trainId:chosenId});}
              catch(err){console.warn('Cycle mapping lock:',err.message);}
            }
            void runPreview(false);
          });
          mapWrap.append(mapSelect);
          card.append(mapWrap);
          if(!isEx&&item.trainId&&item.directionMatch===false){
            card.append(el('p','Warning: This catalog train’s base route does not match '+item.from+' → '+item.to+'. Please pick the correct direction train number from the top group.','sr-error'));
          }
          if(!isEx&&item.blocked)card.append(el('p','Action needed: '+item.blocked,'sr-error'));
          if(!isEx&&item.correction&&(item.correction.bookings||item.correction.efts)){
            card.append(el('p',item.correction.bookings+' active bookings & '+item.correction.efts+' EFTs will receive updated timings.','sr-note'));
          }
          wrap.append(card);
        }
      }

      const publishBtn=btn('Publish Cycle Timetable ('+included.length+' trains)',async()=>{
        if(!included.length)throw Error('All trains are excluded. Include at least one train.');
        if(blockedIncluded.length)throw Error('Resolve '+blockedIncluded.length+' blocked/unmatched train(s) or exclude them before publishing.');
        const rangeText=data.startDate+(data.endDate!==data.startDate?' to '+data.endDate:'');
        const msg='Publish '+included.length+' trains ('+excludedCount+' excluded) for '+rangeText+'?\n\nPassengers on these date(s) will see ONLY the included cycle trains with these exact timings. Existing bookings and coach layouts stay safe.';
        if(!confirm(msg))return;
        publishBtn.disabled=true;
        try{
          const r=await api('/api/admin/cycle-timetable/apply','POST',{
            directions:data.directions,
            upCycle:data.upCycle,
            downCycle:data.downCycle,
            mode:dateMode.input.value,
            startDate:data.startDate,
            endDate:data.endDate,
            excludedKeys:[...excludedKeys],
            overrides:manualOverrides,
            preserveBookings:preserveBookings.input.checked,
            keepOtherDirection:keepOther.input.checked,
            ...(preserveBookings.input.checked?{confirmCorrection:'UPDATE BOOKED TRAIN TIMES'}:{})
          });
          await refreshCatalog();
          if(request!==version)return;
          previewArea.replaceChildren(
            el('p','Published '+r.label+' for '+r.startDate+(r.endDate!==r.startDate?' → '+r.endDate:'')+' • '+r.publishedTrains+' trains active ('+r.excludedTrains+' excluded) • '+r.services+' dated services saved!','sr-good'),
            row(
              btn('Publish Another Cycle',()=>{currentPreview=null;excludedKeys.clear();previewArea.replaceChildren();},'primary'),
              btn('Publish Schedule to Discord',()=>changeTab('publish-schedule')),
              btn('Check Train Visibility',()=>changeTab('trains'))
            )
          );
        }catch(e){showMessage(wrap,e.message||'Failed to publish cycle timetable.');}
        finally{if(publishBtn.isConnected)publishBtn.disabled=false;}
      },'primary');
      publishBtn.disabled=!included.length||blockedIncluded.length>0;
      wrap.append(row(publishBtn));
      previewArea.replaceChildren(wrap);
    }

    async function runPreview(resetExclusions=false){
      const dirs=selectedDirs();
      const upCyc=Number(cycleSelect.input.value);
      const dnCyc=(dirMode.input.value==='BOTH'&&splitCycle.input.checked)?Number(downCycleSelect.input.value):upCyc;
      if(!upCyc)throw Error('Upload the cycle PDF(s) first and select a cycle number.');
      if(dateMode.input.value==='range'&&endDate.input.value<startDate.input.value)throw Error('End date must be on or after start date.');
      if(resetExclusions)excludedKeys.clear();
      loadPreviewBtn.disabled=true;
      previewArea.replaceChildren(el('p','Matching cycle trains and checking dates…','sr-note'));
      try{
        currentPreview=await api('/api/admin/cycle-timetable/preview','POST',{
          directions:dirs,
          upCycle:upCyc,
          downCycle:dnCyc,
          mode:dateMode.input.value,
          startDate:startDate.input.value,
          endDate:dateMode.input.value==='range'?endDate.input.value:startDate.input.value,
          preserveBookings:preserveBookings.input.checked,
          overrides:manualOverrides
        });
        if(request!==version)return;
        renderPreview();
      }catch(e){
        previewArea.replaceChildren(el('p',e.message||'Could not preview cycle.','sr-error'));
      }finally{loadPreviewBtn.disabled=false;}
    }

    async function loadState(){
      statusGrid.replaceChildren(el('p','Loading saved cycle PDFs…','sr-note'));
      const data=await api('/api/admin/cycle-timetable/state');
      if(request!==version)return;
      stateData=data;
      statusGrid.replaceChildren();
      for(const [dir,title] of [['UP','UP Side (WLTN → MLD)'],['DOWN','DOWN Side (MLD → WLTN)']]){
        const src=data.sources[dir];
        const card=el('div',undefined,'sr-card');
        card.append(el('strong',title));
        if(src){
          card.append(
            el('p',src.name+' • '+src.fromCode+' → '+src.toCode,'sr-good'),
            el('p',src.cycleNumbers.length+' cycles ('+src.cycleNumbers[0]+'–'+src.cycleNumbers.at(-1)+') • '+src.totalRows+' runs • Saved '+formatIST(src.uploadedAt),'sr-note'),
            row(btn('Remove '+dir+' PDF',async()=>{
              if(!confirm('Remove saved '+dir+' cycle PDF ('+src.name+')? Already published schedules will remain intact.'))return;
              await api('/api/admin/cycle-timetable/source','DELETE',{direction:dir});
              currentPreview=null;previewArea.replaceChildren();
              await loadState();
            },'danger'))
          );
        }else{
          card.append(el('p','Not uploaded yet. Upload the '+dir+' cycle PDF below.','sr-note'));
        }
        statusGrid.append(card);
      }
      if(!data.sources.UP&&data.sources.DOWN)dirMode.input.value='DOWN';
      else if(data.sources.UP&&!data.sources.DOWN)dirMode.input.value='UP';
      else if(data.sources.UP&&data.sources.DOWN)dirMode.input.value='BOTH';
      syncControlVisibility();
      fillCycleOptions();
    }

    syncControlVisibility();
    await loadState();
  }

  async function timetableImport(request){
    const out=page('Smart Timetable Import');
    const clearTimetable=btn('Delete All Timetable Data',()=>clearAdminData('timetable',clearTimetable),'danger');
    out.append(row(clearTimetable),el('p','Reset saved timetable data without deleting trains or ordinary bookings. Current/future tickets must be resolved first.','sr-note'));
    out.append(el('p','Upload Excel, PDF or a clear PNG/JPEG/WebP timetable (maximum 2 MB). Structured data is read directly; scanned timetables use local OCR. Review detected train numbers, ARR/DEP times and dates before publishing. No paid AI API is needed.','sr-note'));
    out.append(el('p','Combined UP/DOWN tables, separate sheets, side-by-side tables and chronological dispatch tables are supported. One journey per train number per date is supported. Unresolved or ambiguous train rows must be corrected before publishing; existing tickets remain protected.','sr-note'));
    const panel=el('div',undefined,'sr-card');
    const file=field('Upload Excel / PDF / timetable image','','file');
    file.input.accept='.xlsx,.pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const mode=selectField('Schedule mode',[{value:'today',label:'One Day — Today (IST)'},{value:'range',label:'Date Range — Start to End'}],'today');
    const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
    const eventDate=field('Start date (IST)',today(),'date'),endDate=field('End date (IST)',today(),'date');
    const dateFields=grid(eventDate.wrapper,endDate.wrapper),dateNote=el('p','','sr-note');
    function modeChanged(){
      dateFields.style.display=mode.input.value==='range'?'':'none';
      dateNote.textContent=mode.input.value==='today'?'Run this timetable today: '+today()+' (IST).':'The same timetable runs every day from start to end, inclusive (maximum 366 days).';
    }
    mode.input.addEventListener('change',modeChanged);modeChanged();
    eventDate.input.addEventListener('change',()=>{endDate.input.min=eventDate.input.value;if(endDate.input.value<eventDate.input.value)endDate.input.value=eventDate.input.value;});
    eventDate.input.min=today();endDate.input.min=today();
    const preserveBookings=field('Update existing train times — keep all booked tickets',false,'checkbox');
    const replaceDateTimetable=field('Replace timetable for selected dates — remove omitted unbooked services',false,'checkbox');
    panel.append(file.wrapper,mode.wrapper,dateFields,dateNote,preserveBookings.wrapper,replaceDateTimetable.wrapper,el('p','Passenger visibility always follows this import. Omitted trains are hidden automatically, even when old tickets exist. This optional checkbox additionally removes omitted unbooked schedule records; existing PNRs and EFTs remain intact.','sr-note'),
      el('p','Enable this only to correct wrong timings. Existing PNRs, confirmed berths, RAC/WL and EFTs stay intact. Same train number, date and station order are required for booked services. Existing final charts and capacity seals remain in effect. The corrected departure must be in the future.','sr-note'));
    const terminals=el('div',undefined,'sr-card'),terminalCodes=[];
    terminals.append(el('h3','Choose terminal stations'),el('p','Select two stations in UP direction order: UP origin first, UP destination second. DOWN reverses them. A terminal needs arrival only at the destination and departure only at the origin. Leave both unselected for automatic detection.','sr-note'));
    const terminalStatus=el('p','Automatic terminal detection','sr-note');
    const boxes=[];
    for(const st of catalog.stations||[]){
      const choice=field(st.name+' ('+st.code+')',false,'checkbox');
      boxes.push(choice.input);
      choice.input.addEventListener('change',()=>{
        if(choice.input.checked){
          if(terminalCodes.length===2){choice.input.checked=false;return;}
          terminalCodes.push(st.code);
        }else{const index=terminalCodes.indexOf(st.code);if(index>=0)terminalCodes.splice(index,1);}
        terminalStatus.textContent=terminalCodes.length?terminalCodes.map(code=>catalog.stations.find(s=>s.code===code)?.name||code).join(' → ')+' (UP order)':'Automatic terminal detection';
      });
      terminals.append(choice.wrapper);
    }
    terminals.append(terminalStatus,btn('OK — confirm terminals',()=>{
      if(terminalCodes.length===1)throw Error('Select two terminal stations or clear the selection.');
      terminalStatus.textContent=terminalCodes.length===2?'Confirmed UP: '+terminalCodes.map(code=>catalog.stations.find(s=>s.code===code)?.name||code).join(' → ')+'; DOWN reversed.':'Automatic terminal detection confirmed.';
    }));
    panel.append(terminals,el('p','All matched train numbers will be selected automatically, including previously inactive trains. Publishing activates those trains. Booking and coach limits remain unchanged.','sr-note'));
    const resultArea=el('div');
    const scan=btn('Detect trains & preview timetable',async()=>{
      const selected=file.input.files?.[0];if(!selected)throw Error('Choose a timetable file.');
      if(selected.size>2*1024*1024)throw Error('Maximum file size is 2 MB.');
      scan.disabled=true;resultArea.replaceChildren(el('p','Reading timetable and validating train numbers…','sr-note'));
      try{
        const b=new Uint8Array(await selected.arrayBuffer());let binary='';
        for(let i=0;i<b.length;i+=16384)binary+=String.fromCharCode(...b.subarray(i,i+16384));
        if(mode.input.value==='range'&&(!eventDate.input.value||!endDate.input.value||endDate.input.value<eventDate.input.value))throw Error('Choose a valid start and end date.');
        if(terminalCodes.length===1)throw Error('Choose two terminals or clear the selection.');
        const preview=await api('/api/admin/timetable/preview','POST',{name:selected.name,data:btoa(binary),terminalCodes:[...terminalCodes],mode:mode.input.value,eventDate:eventDate.input.value,endDate:endDate.input.value,preserveBookings:preserveBookings.input.checked,replaceDateTimetable:replaceDateTimetable.input.checked});
        if(request!==version)return;
        renderTimetablePreview(resultArea,preview,request,true,new Map(),scan);
      }catch(e){resultArea.replaceChildren(el('p',e.message||'Import failed.','sr-error'));}
      finally{scan.disabled=false;}
    },'primary');
    panel.append(scan);out.append(panel,resultArea);
    const history=el('div');history.id='sr-timetable-history';out.append(history);
    try{await renderTimetableHistory(history,request);}catch(e){if(request===version)history.replaceChildren(el('p',e.message||'History unavailable.','sr-error'));}
  }
  async function renderTimetableHistory(target,request){
    target.replaceChildren(el('h3','Saved timetables & import history'),el('p','Loading saved schedules…','sr-note'));
    const data=await api('/api/admin/timetable/history');if(request!==version)return;
    const history=data.history||[];
    target.replaceChildren(el('h3','Saved timetables & import history'),el('p','Saved schedule snapshots, date ranges and import timestamps persist across restarts.','sr-note'));
    target.append(btn('Refresh history',()=>renderTimetableHistory(target,request)));
    if(!history.length)target.append(el('p','No timetables saved yet. Import a schedule above.','sr-note'));
    for(const item of history){
      const card=el('div',undefined,'sr-card');
      const kind=item.kind==='rotation'?'Archived legacy schedule':item.kind==='calendar'?'Dated schedule':item.kind==='saved'?'Saved profile':'Train Editor import / adjustment';
      card.append(el('strong',item.name),el('p',kind+' • Saved '+formatIST(item.createdAt),'sr-note'),el('p',(item.startDate?item.startDate+' → '+(item.endDate||item.startDate):'No fixed dates')+' • '+item.trainCount+' profile trains • '+item.services+' services written • '+item.activeDays+' upcoming service dates','sr-note'));
      if(item.kind==='calendar'){
        const notice=el('div');
        notice.append(btn('Preview reschedule notice',()=>rescheduleNotice(notice,item.id,request)));
        card.append(notice);
      }
      target.append(card);
    }
  }
  async function haltTimeEditor(request){
    const out=page('Edit Halt Time');
    out.append(el('p','Adjust a station across saved upcoming schedules without changing the Excel file. Review and apply the affected trains. Existing active bookings and final charts are protected.','sr-note'));
    const resultArea=el('div');
    const serviceDate=field('Journey date (optional — choose for a dated calendar schedule)','','date');
    const editor=makeHaltEditor('Station-wide halt adjustment',async(code,minutes)=>{
      // Discard old UI before a new preview token invalidates it.
      resultArea.replaceChildren();
      const preview=await api('/api/admin/timetable/halts','POST',{stationCode:code,minutes,date:serviceDate.input.value});
      if(request!==version)return;
      renderTimetablePreview(resultArea,preview,request,false,new Map(),editor.querySelector('button'));
    });
    out.append(serviceDate.wrapper,editor,resultArea);
  }
  function autoConfirm() {
    const out=page('Emergency Auto Confirm');
    out.append(el('p','This confirms all pending bookings that still have physical seats, while respecting each train’s maximum booking quota.','sr-note'));
    out.append(btn('Auto Confirm All Pending',async()=>{
      if(prompt('Type AUTO CONFIRM PENDING')!=='AUTO CONFIRM PENDING')return;
      const r=await api('/api/admin/auto-confirm','POST',{confirm:'AUTO CONFIRM PENDING'});
      const target=page('Auto Confirm Results');
      target.append(el('p',`${r.confirmed} confirmed • ${r.skipped} skipped`,'sr-good'),btn('View Pending',()=>changeTab('pending')));
    },'danger'));
  }
  async function audit(request) {
    page('Audit Log').append(el('p','Loading…','sr-note'));
    const rows=await api('/api/admin/audit'); if(request!==version)return;
    const out=page('Audit Log');
    for(const r of rows) {
      const card=el('div',undefined,'sr-card');
      card.append(el('strong',r.action),el('p',formatIST(r.at)+' • Actor '+String(r.actor||'Unknown'),'sr-note')); out.append(card);
    }
  }

  // --- Customer-facing fixes, independent of which app.js version is cached. ---
  const wizardCSS = el('style');
  wizardCSS.textContent = `
    .destination.sr-photo-card {
      background-image:linear-gradient(180deg,rgba(12,27,48,.06),rgba(12,27,48,.74)),var(--sr-cover) !important;
      background-size:cover !important;background-position:center !important;
      color:#fff !important;
    }
    .destination.sr-photo-card::before,.destination.sr-photo-card::after {opacity:0!important;pointer-events:none}
    #sr-booking-wizard {color:#18345b;font:14px system-ui,sans-serif}
    #sr-booking-wizard *{box-sizing:border-box}
    #sr-booking-wizard .srw-steps{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0 18px}
    #sr-booking-wizard .srw-step{font-size:12px;font-weight:700;color:#556d85;background:#ecf0f7;padding:9px 12px;border-radius:99px}
    #sr-booking-wizard .srw-step.active{background:#153965;color:#fff}
    #sr-booking-wizard .srw-step.done{background:#d7f6e4;color:#126842}
    #sr-booking-wizard .srw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
    #sr-booking-wizard label.srw-field{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:700;margin:10px 0}
    #sr-booking-wizard .srw-field input,#sr-booking-wizard .srw-field select{padding:12px;border:1px solid #d9b796;border-radius:9px;background:#fff8f1;color:#18345b;width:100%;font-size:15px}
    #sr-booking-wizard .srw-actions{display:flex;gap:10px;flex-wrap:wrap;margin:15px 0}
    #sr-booking-wizard button{padding:11px 17px;border-radius:9px;border:1px solid #d9b796;background:#fff3e4;color:#17365e;font-weight:750;cursor:pointer}
    #sr-booking-wizard button.primary{background:#e36216;color:white;border-color:#e36216}
    #sr-booking-wizard button:disabled{opacity:.55;cursor:not-allowed}
    #sr-booking-wizard .srw-captcha{font:900 30px ui-monospace,monospace;letter-spacing:8px;text-align:center;color:#173b65;padding:23px 6px;margin:15px 0;border:2px dashed #c2ac98;border-radius:14px;background:repeating-linear-gradient(110deg,#fff5e7 0 9px,#fbe7ce 10px 12px);user-select:none}
    #sr-booking-wizard .srw-notice{padding:12px;background:#fff0dc;border:1px solid #e9c7a6;border-radius:10px;margin:12px 0;color:#663d18}
    #sr-booking-wizard .srw-vikalp-box{display:flex;gap:12px;align-items:flex-start;margin:12px 0;padding:14px;border-radius:12px;border:1px solid #b9d1e7;background:#eaf4fe;color:#163b60;cursor:pointer}
    #sr-booking-wizard .srw-vikalp-box input{width:19px;height:19px;flex:0 0 19px;margin:2px 0 0;accent-color:#17633d}
    #sr-booking-wizard .srw-vikalp-box strong{display:block;font-size:13px}
    #sr-booking-wizard .srw-vikalp-box small{display:block;margin-top:6px;line-height:1.5;font-size:12px;font-weight:500;color:#405f80}
    #sr-booking-wizard .srw-error{padding:12px;background:#ffe3e3;color:#962b26;border-radius:9px;margin:10px 0}
    #sr-booking-wizard .srw-payment{display:grid;gap:10px;margin:16px 0}
    #sr-booking-wizard .srw-payment label{display:flex;gap:12px;align-items:center;border:1px solid #e6c7a8;border-radius:12px;padding:14px;background:#fff7ed;cursor:pointer}
    #sr-booking-wizard .srw-payment input{accent-color:#d85b17}
    #sr-booking-wizard .srw-payment label:has(input:checked){background:#e5effd;border-color:#285A91;box-shadow:0 0 0 1px #285A91}
    #sr-booking-wizard .srw-fake-card{position:relative;overflow:hidden;background:linear-gradient(123deg,#102B4D,#245F8C 64%,#153A67);border-radius:19px;color:#fff;padding:24px;min-height:208px;box-shadow:0 18px 30px #0d2e5640;animation:srw-card-enter .35s ease;max-width:485px}
    #sr-booking-wizard .srw-fake-card::before{content:'';position:absolute;right:-45px;top:-75px;width:250px;height:250px;border:2px solid #ffffff27;border-radius:50%;pointer-events:none}
    #sr-booking-wizard .srw-card-top{display:flex;justify-content:space-between;gap:10px;align-items:center;font-weight:800;letter-spacing:1px}
    #sr-booking-wizard .srw-fake-chip{width:35px;height:26px;border-radius:6px;background:linear-gradient(140deg,#EBD5A6,#B99552);box-shadow:inset 0 0 0 2px #fff4}
    #sr-booking-wizard .srw-card-id{font:bold 22px ui-monospace,monospace;letter-spacing:1px;margin:26px 0 16px;overflow-wrap:anywhere}
    #sr-booking-wizard .srw-card-bottom{display:grid;grid-template-columns:1fr 100px 72px;gap:8px}
    #sr-booking-wizard .srw-card-bottom small{display:block;color:#D4E3F3;font-size:9px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px}
    #sr-booking-wizard .srw-card-bottom strong{font-size:12px;overflow-wrap:anywhere}
    #sr-booking-wizard .srw-demo-stamp{display:inline-block;background:#F8BE7940;border:1px solid #ffffff75;border-radius:6px;padding:4px 7px;font-size:10px}
    #sr-booking-wizard .srw-readonly-grid{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;margin:14px 0;max-width:485px}
    #sr-booking-wizard .srw-readonly-grid label{display:block;font-size:10px;color:#5a6780;font-weight:700}
    #sr-booking-wizard .srw-readonly-grid input{display:block;width:100%;box-sizing:border-box;padding:8px 6px;border-radius:7px;border:1px solid #c6d4e3;background:#f1f6fb;color:#203a5d;font:bold 12px ui-monospace,monospace;margin-top:5px}
    @keyframes srw-card-enter{from{transform:translateY(8px) scale(.98);opacity:.5}to{transform:translateY(0) scale(1);opacity:1}}
    @media(max-width:430px){#sr-booking-wizard .srw-card-id{font-size:17px}#sr-booking-wizard .srw-readonly-grid{grid-template-columns:1fr 1fr}#sr-booking-wizard .srw-card-bottom{grid-template-columns:1fr 1fr}}
    #sr-booking-wizard .srw-track{height:8px;border-radius:99px;background:#f6dfcc;margin:12px 0;overflow:hidden}
    #sr-booking-wizard .srw-track span{display:block;background:linear-gradient(90deg,#16345d,#fa7d2d);width:0;height:100%;animation:srw-fill 1.3s ease forwards}
    @keyframes srw-fill{to{width:100%}}
    @media(prefers-reduced-motion:reduce){#sr-booking-wizard .srw-track span{animation:none;width:100%}}
    #sr-booking-wizard .srw-type-cursor {display:inline-block;color:#F5C987;animation:srwBlink .65s step-end infinite;vertical-align:baseline}
    @keyframes srwBlink{50%{opacity:0}}
    #sr-booking-wizard .srw-fake-card{transition:background .3s ease,box-shadow .3s ease}
    #sr-booking-wizard .srw-fake-card:has(+ .srw-readonly-grid){will-change:transform}
    #sr-booking-wizard .srw-payment label{transition:transform .15s ease,box-shadow .15s ease}
    #sr-booking-wizard .srw-payment label:hover{transform:translateY(-1px)}
  `;
  document.head.append(wizardCSS);


  // Uses the active route-search snapshot and the existing confirmed booking
  // ledger. No passenger names / Roblox IDs are returned by the map endpoint.
  const seatMapStyle=el('style');
  seatMapStyle.textContent="\n  #sr-booking-wizard .srw-boarding-help{grid-column:1/-1;background:#f2f8ff;border-left:3px solid #2874b7;\n    padding:11px 13px;border-radius:8px;font-size:12px;color:#284b6e;margin:1px 0 3px;line-height:1.55}\n  .coach-strip .sr-map-choice{display:flex;flex-direction:column;gap:8px;min-width:185px;flex:0 0 190px;scroll-snap-align:start}\n  .coach-strip .sr-map-choice .coach-tile{flex:1 1 auto;min-width:0;width:100%;box-sizing:border-box}\n  .sr-map-launch{border:1px solid #dc9460;color:#9d441b;background:#fff3e4;border-radius:10px;padding:9px 12px;\n    font:800 12px system-ui;cursor:pointer;transition:transform .15s ease,background .15s}\n  .sr-map-launch:hover{background:#ffe5ca;transform:translateY(-2px)}\n  .sr-map-dialog{position:fixed;inset:0;margin:auto;border:0;padding:0;color:#163557;max-width:min(1000px,96vw);\n    width:min(950px,96vw);max-height:90vh;background:#f9f3e9;border-radius:20px;box-shadow:0 30px 85px #081b33a8;overflow:hidden}\n  .sr-map-dialog::backdrop{background:#0b1c34bd;backdrop-filter:blur(5px)}\n  .sr-map-shell{display:flex;flex-direction:column;max-height:90vh}\n  .sr-map-head{padding:18px 23px;background:linear-gradient(115deg,#12395f,#195581);\n    color:white;display:flex;gap:14px;justify-content:space-between;align-items:start}\n  .sr-map-head h2{font:800 clamp(20px,2.8vw,28px) system-ui;margin:0 0 5px}\n  .sr-map-head p{font:500 12px system-ui;margin:0;color:#d1e8fa}\n  .sr-map-close{border:1px solid #ffffff8a;border-radius:11px;background:#ffffff25;color:#fff;\n    font:800 14px system-ui;padding:8px 13px;cursor:pointer}\n  .sr-map-body{overflow-y:auto;padding:18px 22px 24px}\n  .sr-map-status{font:600 12px system-ui;margin:4px 0 12px;color:#496582}\n  .sr-map-tabs,.sr-map-coaches{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}\n  .sr-map-tab,.sr-map-coach{border:1px solid #cbd7e5;background:#fff;border-radius:10px;\n    padding:9px 12px;color:#214463;font:750 12px system-ui;cursor:pointer}\n  .sr-map-tab[aria-pressed=true],.sr-map-coach[aria-pressed=true]{background:#17446e;border-color:#17446e;color:#fff}\n  .sr-map-legend{display:flex;gap:15px;flex-wrap:wrap;align-items:center;background:#fff;\n    padding:11px 13px;border:1px solid #e6d5bd;border-radius:12px;font:650 12px system-ui}\n  .sr-map-dot{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:middle}\n  .sr-map-dot.free{background:#2b9a68}.sr-map-dot.booked{background:#b43b48}\n  .sr-map-summary{margin:14px 0;font:750 13px system-ui;color:#244c70}\n  .sr-map-cabins{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:13px;align-items:start}\n  .sr-map-cabin{background:#fff;border:1px solid #dce5ed;border-radius:13px;padding:13px;box-shadow:0 4px 14px #1a345914}\n  .sr-map-cabin-name{font:800 11px system-ui;color:#65758a;margin:0 0 11px;letter-spacing:.3px}\n  .sr-map-columns{display:grid;grid-template-columns:minmax(0,3fr) 12px minmax(0,1.4fr);gap:7px}\n  .sr-map-main,.sr-map-side{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;align-content:start}\n  .sr-map-side{grid-template-columns:repeat(1,minmax(0,1fr))}\n  .sr-map-cabin.chair .sr-map-columns{grid-template-columns:minmax(0,3fr) 12px minmax(0,2fr)}\n  .sr-map-cabin.chair .sr-map-side{grid-template-columns:repeat(2,minmax(0,1fr))}\n  .sr-map-aisle{height:100%;min-height:46px;border-radius:12px;\n    background:repeating-linear-gradient(180deg,#e2e9f0,#e2e9f0 9px,#fff 9px,#fff 17px)}\n  .sr-map-seat{border:1px solid #9bd7b8;background:#dcf7e7;color:#13583d;border-radius:7px;\n    min-height:43px;display:flex;flex-direction:column;align-items:center;justify-content:center;\n    font:800 11px system-ui;cursor:pointer;padding:4px 2px}\n  .sr-map-seat.booked{background:#f9d9dc;color:#962d3a;border-color:#e3a2aa}\n  .sr-map-seat small{font:700 9px system-ui;opacity:.82;margin-top:1px}\n  .sr-map-seat:hover{outline:2px solid #ed8c37;outline-offset:1px}\n  .sr-map-note{font:500 11px/1.5 system-ui;color:#526b85;margin:13px 0 0}\n  @media(max-width:575px){.sr-map-body{padding:12px}.sr-map-head{padding:15px}\n    .sr-map-cabins{grid-template-columns:1fr}.coach-strip .sr-map-choice{min-width:175px;flex-basis:175px}}\n  @media(prefers-reduced-motion:reduce){.sr-map-launch{transition:none}}";
  document.head.append(seatMapStyle);

  function showLiveSeatMap(trainId,date,from,to,initialClass){
    const dialog=el('dialog');dialog.className='sr-map-dialog';
    const shell=el('div',undefined,'sr-map-shell');
    const header=el('div',undefined,'sr-map-head');
    const heading=el('div');
    heading.append(el('h2','Live Train Seat Map'),el('p',trainId+' • '+from+' → '+to+' • '+date));
    const closeBtn=el('button','✕ Close','sr-map-close');closeBtn.type='button';
    header.append(heading,closeBtn);
    const body=el('div',undefined,'sr-map-body');
    const status=el('p','Loading coach composition…','sr-map-status');
    const typeTabs=el('div',undefined,'sr-map-tabs');
    const coachTabs=el('div',undefined,'sr-map-coaches');
    const legend=el('div',undefined,'sr-map-legend');
    const seatSurface=el('div');
    const notice=el('p','Seat map displays confirmed booked seats only.','sr-map-note');
    body.append(status,typeTabs,coachTabs,legend,seatSurface,notice);
    shell.append(header,body);dialog.append(shell);document.body.append(dialog);
    let disposed=false,fetchId=0,selectedClass=initialClass||'',selectedCoachId='',interval=null;
    const clickable=(text,cls,callback)=>{
      const b=el('button',text,cls);b.type='button';b.addEventListener('click',callback);return b;
    };
    const destroy=()=>{
      if(disposed)return;disposed=true;fetchId++;
      if(interval!==null)clearInterval(interval);
      dialog.remove();
    };
    const close=()=>{if(dialog.open)dialog.close();else destroy();};
    closeBtn.addEventListener('click',close);
    dialog.addEventListener('close',destroy,{once:true});
    dialog.addEventListener('click',event=>{if(event.target===dialog)close();});
    if(typeof dialog.showModal==='function')dialog.showModal();
    else{dialog.setAttribute('open','');dialog.style.display='block';}

    function render(snapshot){
      const groups=Array.isArray(snapshot.coachTypes)?snapshot.coachTypes:[];
      typeTabs.replaceChildren();coachTabs.replaceChildren();seatSurface.replaceChildren();
      legend.replaceChildren();
      if(!groups.length){seatSurface.textContent='No reserved coaches configured for this service.';return;}
      if(!groups.some(g=>g.code===selectedClass))selectedClass=groups[0].code;
      groups.forEach(group=>{
        const tab=clickable(group.name+' ('+group.code+')','sr-map-tab',()=>{
          selectedClass=group.code;selectedCoachId='';render(snapshot);
        });
        tab.setAttribute('aria-pressed',String(group.code===selectedClass));
        typeTabs.append(tab);
      });
      const group=groups.find(g=>g.code===selectedClass);
      if(!group||!group.coaches.length){seatSurface.textContent='No coaches available in this class.';return;}
      if(!group.coaches.some(c=>c.id===selectedCoachId))selectedCoachId=group.coaches[0].id;
      group.coaches.forEach(coach=>{
        const option=clickable(coach.id,'sr-map-coach',()=>{selectedCoachId=coach.id;render(snapshot);});
        option.setAttribute('aria-pressed',String(coach.id===selectedCoachId));
        coachTabs.append(option);
      });
      const coach=group.coaches.find(c=>c.id===selectedCoachId);
      for(const [name,type] of [['Available','free'],['Booked','booked']]){
        const part=el('span');
        part.append(el('span',undefined,'sr-map-dot '+type),document.createTextNode(name));
        legend.append(part);
      }
      seatSurface.append(el('p',group.name+' • '+group.design+' • '+coach.id+' • '+
        coach.booked+' booked of '+coach.capacity+' seats','sr-map-summary'));
      const grid=el('div',undefined,'sr-map-cabins');
      const chair=String(group.layout||'').startsWith('chair');
      const grouped=new Map();
      for(const place of coach.seats){
        const bay=Number(place.bay)||1;
        if(!grouped.has(bay))grouped.set(bay,[]);
        grouped.get(bay).push(place);
      }
      for(const [bay,places] of grouped){
        const cabin=el('section',undefined,'sr-map-cabin'+(chair?' chair':''));
        cabin.append(el('p',(chair?'ROW ':'CABIN ')+bay+' • '+places[0].number+'–'+
          places[places.length-1].number,'sr-map-cabin-name'));
        const cols=el('div',undefined,'sr-map-columns');
        const mainSeats=el('div',undefined,'sr-map-main'),sideSeats=el('div',undefined,'sr-map-side');
        const aisle=el('div',undefined,'sr-map-aisle');
        const chairSideSize=String(group.layout)==='chair6'?3:2;
        for(const place of places){
          const b=clickable(String(place.number),'sr-map-seat'+(place.booked?' booked':''),()=>{
            notice.textContent=coach.id+' / '+place.number+' • '+place.label+' • '+
              (place.booked?'BOOKED':'AVAILABLE')+' • '+from+' → '+to;
          });
          b.append(el('small',place.code||''));
          b.title=coach.id+' • Seat '+place.number+' • '+place.label+' • '+
            (place.booked?'BOOKED':'AVAILABLE');
          const isSide=chair?places.indexOf(place)>=Math.max(0,places.length-chairSideSize):
            ['SL','SM','SU'].includes(place.code);
          (isSide?sideSeats:mainSeats).append(b);
        }
        cols.append(mainSeats,aisle,sideSeats);
        cabin.append(cols);grid.append(cabin);
      }
      seatSurface.append(grid);
      notice.textContent='CONFIRMED seats are Booked. Pending/RAC/WL have no allocated seat. '+
        'Live status refreshed '+new Date().toLocaleTimeString('en-IN')+'.';
    }
    const refresh=async()=>{
      const id=++fetchId;
      try{
        const query=new URLSearchParams({trainId,date,from,to});
        const response=await fetch('/api/public/seat-map?'+query.toString(),
          {credentials:'same-origin',cache:'no-store'});
        let result;
        try{result=await response.json();}catch{throw Error('Invalid server response (HTTP '+response.status+').');}
        if(!response.ok)throw Error(result.error||'Unable to load seat map.');
        if(disposed||id!==fetchId)return;
        status.textContent='Live occupancy • '+result.trainName+' • '+result.coachTypes.length+
          ' coach types • Automatic refresh every 30 seconds';
        render(result);
      }catch(err){
        if(disposed||id!==fetchId)return;
        status.textContent='Seat map is temporarily unavailable: '+err.message;
        seatSurface.replaceChildren();
      }
    };
    void refresh();
    interval=setInterval(()=>{if(!disposed&&dialog.open)void refresh();},30000);
  }

  const safeText = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safePhoto = value => typeof value === 'string' && (
    /^https:\/\/[^\s<>"']{1,2000}$/.test(value) ||
    (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 1100000)
  );

  function destinationRichDescription(value) {
    const block=el('span',undefined,'sr-rich-description');
    const text=String(value||'').replace(/\r\n?/g,'\n');
    for(const rawLine of text.split('\n')){
      const line=rawLine.trim();
      if(!line)continue;
      const paragraph=el('p');
      const input=line.replace(/^[-•]\s+/, '• ');
      // Supports simple **bold** and *italic* text pasted from Word/ChatGPT.
      const fragments=input.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g);
      for(const part of fragments){
        if(part.startsWith('**')&&part.endsWith('**')&&part.length>4)
          paragraph.append(el('strong',part.slice(2,-2)));
        else if(part.startsWith('*')&&part.endsWith('*')&&part.length>2)
          paragraph.append(el('em',part.slice(1,-1)));
        else paragraph.append(document.createTextNode(part));
      }
      block.append(paragraph);
    }
    return block;
  }
  let latestCoverCatalog = [];
  async function repaintDestinations(source) {
    const publicData=source||await fetch('/api/catalog',{cache:'no-store',credentials:'same-origin'})
      .then(async r=>{if(!r.ok)throw Error('Public destinations could not be loaded.');return r.json();});
    const holder=document.querySelector('.destination-grid');
    if(!holder)return;
    latestCoverCatalog=publicData.destinations||[];
    holder.replaceChildren();
    latestCoverCatalog.forEach((destination,index)=>{
      const card=el('button');card.type='button';
      card.className='destination sr-v10-destination';
      card.dataset.routeIndex=String(index);
      const heading=el('span',undefined,'destination-top');
      heading.append(el('span',(destination.station||destination.to||destination.from||'').toUpperCase()),el('b','↗'));
      const content=el('span',undefined,'destination-bottom');
      content.append(el('small','DESTINATION'),el('strong',destination.title||''),
        destinationRichDescription(destination.description||destination.subtitle||''));
      card.classList.add('sr-rich-card');
      card.append(heading,content);
      if(safePhoto(destination.image)){
        card.style.setProperty('--sr-cover',`url("${destination.image}")`);
        card.classList.add('sr-photo-card','has-image');
      }
      holder.append(card);
    });
  }
  // Use a capturing handler so legacy app.js cannot trigger a search with
  // the old two-station destination data. Only Going To is selected.
  const destinationContainer=document.querySelector('.destination-grid');
  if(destinationContainer){
    destinationContainer.addEventListener('click',event=>{
      const card=event.target.closest?.('.destination[data-route-index]');
      if(!card)return;
      const item=latestCoverCatalog[Number(card.dataset.routeIndex)];
      if(!item)return;
      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
      const station=item.station||item.to||item.from;
      const destination=$('to'),origin=$('from');
      if(origin){origin.value='';origin.dispatchEvent(new Event('input',{bubbles:true}));}
      if(destination){destination.value=station;destination.dispatchEvent(new Event('input',{bubbles:true}));}
      if(origin)origin.focus();
      document.querySelector('#searchForm')?.scrollIntoView({behavior:'smooth',block:'center'});
    },true);
    // Repaint after old app.js overwrites cards on catalog refresh. Only
    // observe child changes, not our own image styling.
    let scheduled=false;
    new MutationObserver(()=>{
      if(scheduled)return;
      const first=destinationContainer.querySelector('.destination');
      if(!first||first.classList.contains('sr-v10-destination'))return;
      scheduled=true;
      queueMicrotask(()=>{scheduled=false;void repaintDestinations().catch(e=>console.warn('Destination refresh:',e.message));});
    }).observe(destinationContainer,{childList:true});
  }
  void repaintDestinations().catch(e=>console.warn('Swift Rail destination cards:',e.message));

  const wField = (label,id,value='',type='text',extra='') =>
    `<label class="srw-field" for="${id}">${label}<input id="${id}" type="${type}" value="${safeText(value)}" ${extra}></label>`;
  const wSelect = (label,id,items,current='') =>
    `<label class="srw-field" for="${id}">${label}<select id="${id}" required>${items.map(o=>`<option value="${safeText(o)}" ${current===o?'selected':''}>${safeText(o)}</option>`).join('')}</select></label>`;

  // This wizard supersedes the old app.js passenger form, even when the old
  // frontend is still cached. A real server-side captcha + demo token is used.
  // Non-blocking guidance for successful reservations; never changes booking.
  function appendDMNotice(ticket){
    const container=$('modalContent');
    if(!container||container.querySelector('[data-swift-dm-notice]'))return;
    const panel=document.createElement('section');
    panel.dataset.swiftDmNotice='1';
    panel.style.cssText='margin-top:16px;padding:16px;border:1px solid #7395b8;border-radius:12px;background:var(--sr-ui-info-bg);color:var(--sr-ui-info);line-height:1.55;';
    const heading=document.createElement('h3');
    heading.textContent='🔔 Stay connected with Swift Rail';
    heading.style.cssText='color:inherit;margin:0 0 8px;font-size:16px;';
    const text=document.createElement('p');
    text.textContent='Keep Direct Messages enabled in the Swift Rail Discord server to receive live ticket status updates, PDF tickets and reminders 2 hours, 1 hour and 30 minutes before boarding. Your reservation is valid even if DMs are disabled.';
    text.style.cssText='margin:0 0 10px;color:inherit;font-size:13px;';
    const instructions=document.createElement('p');
    instructions.textContent='In Discord: right-click the Swift Rail server → Privacy Settings → enable Direct Messages. Then test your connection below.';
    instructions.style.cssText='margin:0 0 10px;color:inherit;font-size:13px;';
    const actions=document.createElement('div');
    actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;';
    const discord=document.createElement('a');
    discord.href='https://discord.com/channels/@me';discord.target='_blank';discord.rel='noopener noreferrer';
    discord.className='secondary';discord.textContent='↗ Open Discord';
    const test=document.createElement('button');test.type='button';test.className='primary';
    test.textContent='✉ Verify DM Connectivity';
    const result=document.createElement('p');result.setAttribute('role','status');result.setAttribute('aria-live','polite');
    result.style.cssText='margin:10px 0 0;color:inherit;font-size:13px;font-weight:650;';
    const backup=document.createElement('p');
    backup.textContent='💬 No DM? Use /myticket in the Swift Rail Discord server or bot DM, or open My Tickets on this website for your latest status.';
    backup.style.cssText='margin:10px 0 0;color:inherit;font-size:12px;';
    test.addEventListener('click',async()=>{
      test.disabled=true;result.textContent='Sending a private test message…';
      try{
        session=await api('/api/me');
        if(!session.user||!session.csrf)throw Error('Sign in with Discord again to verify notifications.');
        const response=await api('/api/me/dm-test','POST',{});
        result.textContent=(response.ok?'✅ ':'⚠️ ')+response.message;
      }catch(err){result.textContent='⚠️ '+(err.message||'Test unavailable. Try again later.');}
      finally{test.disabled=false;}
    });
    actions.append(discord,test);panel.append(heading,text,instructions,actions,result,backup);
    container.append(panel);
  }

  async function bookingWizard(train) {
    const user = await fetch('/api/me',{credentials:'same-origin',cache:'no-store'}).then(r=>r.json());
    if(!user.user){ window.location.href='/auth/discord'; return; }
    if(train.quota==='DP'){
      const r=await fetch('/api/duty-pass-eligibility',{credentials:'same-origin',cache:'no-store'});
      const permission=await r.json();
      if(!r.ok || !permission.eligible)throw Error(permission.message||permission.error||'Duty Pass requires at least one selected Discord staff role. Ask an administrator to check Settings.');
    }
    if(train.quota==='TQ'){
      throw Error('Tatkal is no longer available. Please select General quota.');
    }
    const details = {
      trainId:train.id,date:train.date,coach:train.coach,from:train.from,to:train.to,
      quota:train.quota||'GN',discordUsername:user.user.username
    };
    const labels = {
      SL:'Sleeper', '3A':'AC 3 Tier', '3E':'AC 3 Tier Economy',
      '2A':'AC 2 Tier','1A':'AC First Class',CC:'AC Chair Car',
      EC:'Executive Chair Car','2S':'Second Sitting',EA:'Anubhuti',
      FC:'First Class',EV:'AC Vistadome',VS:'Vistadome',
      GR3A:'Garib Rath AC 3 Tier',GRCC:'Garib Rath Chair Car'
    };
    const sleeping=['SL','3A','3E','GR3A'].includes(train.coach);
    const preferences = sleeping
      ? ['No preference','Lower','Middle','Upper','Side Lower','Side Upper']
      : ['No preference','Window','Aisle'];
    let foodPreferences = ['No meal required','Vegetarian','Non-Vegetarian','Jain','Eggetarian','Vegan'];
    let boardingStations=[train.from];
    let captcha = null;
    let captchaAnswer = '';
    let busy = false;
    let bookingQueueState = 'AVAILABLE';

    const writePage = (step, html, heading) => {
      const modal=$('modal');
      $('modalEyebrow').textContent='SWIFT RAIL • BOOK NOW • V23';
      modal.classList.remove('admin-dialog');
      const root=el('div');root.id='sr-booking-wizard';
      root.innerHTML=`<h2>${safeText(heading)}</h2>
        <p>${safeText(train.name)} • ${safeText(train.from)} → ${safeText(train.to)} • ${safeText(train.date)} • ${safeText(labels[train.coach]||train.coach)}</p>
        <div class="srw-steps">${['Passenger Details','Captcha','Demo Payment'].map((name,i)=>
          `<span class="srw-step ${i+1===step?'active':i+1<step?'done':''}">${i+1}. ${name}</span>`).join('')}</div>${html}`;
      $('modalContent').replaceChildren(root);
      if(!modal.open) modal.showModal();
      return root;
    };
    const message = (error) => {
      const root=$('sr-booking-wizard');
      if(root)root.prepend(el('p',error?.message||String(error),'srw-error'));
    };
    const safeAction = fn => event => {
      Promise.resolve().then(()=>fn(event)).catch(message);
    };
    const request = async (route,method='GET',data) => {
      const res=await fetch(route,{
        method,credentials:'same-origin',cache:'no-store',
        headers:{'Content-Type':'application/json','X-CSRF-Token':user.csrf||''},
        body:data===undefined?undefined:JSON.stringify(data)
      });
      let payload;
      try{payload=await res.json();}catch{throw Error(`Server returned HTTP ${res.status}; update swift-upgrade.mjs.`);}
      if(!res.ok)throw Error(payload.error||`HTTP ${res.status}`);
      return payload;
    };
    const queuedStatus=status=>status==='RAC'||status==='WAITLIST'; // VIKALP checkbox is NEVER added for AVAILABLE
    async function refreshQueueStatus(){
      // Recheck the live route/class, not a stale tile or initial search.
      const query=new URLSearchParams({from:String(train.from),to:String(train.to),date:String(train.date)});
      const result=await request('/api/route-search?'+query.toString());
      if(!clockSample)sampleServerClock(result.serverNow);
      const item=(result.trains||[]).find(service=>service.id===train.id);
      const state=item?.classes?.[train.coach]?.queue;
      if(item&&hasDeparted(item)||state==='DEPARTED')throw Error('TRAIN DEPARTED — this train has left the selected departure station. Choose a future station or another service.');
      if(state==='CHART_PROCESSING')throw Error('Final chart preparation is in progress. Please refresh shortly.');
      if(state==='REGRET'||state==='FULL')
        throw Error('REGRET — No new ticket booking is available for this train. Please choose another service.');
      if(!['AVAILABLE','RAC','WAITLIST'].includes(state))
        throw Error('This train/class is no longer bookable. Refresh the train search.');
      return state;
    }
    function vikalpOptionMarkup(){
      if(!queuedStatus(bookingQueueState)||train.quota==='DP')return '';
      return `<label class="srw-vikalp-box" for="srw-vikalp">
          <input type="checkbox" id="srw-vikalp" ${details.vikalpOpted?'checked':''}>
          <span><strong>VIKALP • Alternate Train Option (Optional)</strong>
          <small>Your booking is currently ${bookingQueueState==='RAC'?'RAC':'Waiting List'}. If your original service cannot provide a confirmed berth, Swift Rail staff may transfer you to a compatible alternate train on the same date, route and class. Subject to seat availability and approval; not guaranteed.</small></span>
        </label>`;
    }

    function detailsStep() {
      writePage(1,`<form id="srw-details-form">
        ${wField('PASSENGER DISPLAY NAME','srw-name',details.passenger||'','text','minlength="2" maxlength="40" required')}
        <div class="srw-grid">
          ${wField('ROBLOX USERNAME','srw-roblox',details.robloxUsername||'','text','maxlength="20" required autocapitalize="none" spellcheck="false"')}
          ${wField('DISCORD USERNAME','srw-discord',user.user.username,'text','readonly')}
        </div>
        <div class="srw-grid">
          ${wSelect('SEAT / BERTH PREFERENCE','srw-preference',preferences,details.preference)}
          ${wSelect('FOOD PREFERENCE','srw-food',foodPreferences,details.foodPreference||'No meal required')}
          ${wSelect('BOARDING AT / BOARDING STATION','srw-boarding',boardingStations,details.boardingAt||train.from)}
          <p class="srw-boarding-help">Booked From: <strong>${safeText(train.from)}</strong> · To: <strong>${safeText(train.to)}</strong>. You may board at the booked-from station or a later scheduled stop before your destination. Your ticket remains reserved from the booked-from station; this does not change your journey fare.</p>
          ${wField('BOARDING NOTE (OPTIONAL)','srw-note',details.boardingNote||'','text','maxlength="50" placeholder="Window side, near friends, etc."')}
        </div>
        ${vikalpOptionMarkup()}
        <p class="srw-notice"><strong>LIVE BOOKING STATUS: ${safeText(bookingQueueState==='WAITLIST'?'WAITING LIST':bookingQueueState)}</strong> • ${train.quota==='DP'?'Verified Duty Pass staff bookings are automatically confirmed if a free physical seat exists.':queuedStatus(bookingQueueState)?'RAC or Waiting List booking: your reservation will be processed at final chart preparation one hour before origin departure. You may opt for VIKALP. A confirmed berth is not guaranteed.':'AVAILABLE — complete your normal booking for instant automatic seat allotment.'} Swift Rail uses only the details needed for this virtual journey. No identity documents or real payment information are required.</p>
        <div class="srw-actions"><button class="primary" type="submit">Next → Captcha</button></div>
        </form>`,'Passenger Details');
      $('srw-details-form').onsubmit=safeAction(async event=>{
        event.preventDefault();
        details.passenger=$('srw-name').value.trim();
        const robloxInput=$('srw-roblox');
        const cleanRobloxUsername=robloxInput.value.replace(/[\u200B-\u200D\uFEFF]/g,'').trim();
        if(!/^[A-Za-z0-9_]{3,20}$/.test(cleanRobloxUsername)){
          robloxInput.focus();
          message(new Error('Enter a Roblox username with 3–20 letters, numbers or underscores; no spaces.'));
          return;
        }
        robloxInput.value=cleanRobloxUsername;
        details.robloxUsername=cleanRobloxUsername;
        details.preference=$('srw-preference').value;
        details.foodPreference=$('srw-food').value;
        details.boardingAt=$('srw-boarding').value;
        details.vikalpOpted=queuedStatus(bookingQueueState)&&!!$('srw-vikalp')?.checked;
        details.boardingNote=$('srw-note').value.trim();
        const updated=await refreshQueueStatus();
        if(updated!==bookingQueueState){
          bookingQueueState=updated;details.vikalpOpted=false;detailsStep();
          message(Error('Seat availability changed during booking. Review the updated booking status and VIKALP choice before continuing.'));
          return;
        }
        await captchaStep(true);
      });
    }

    async function captchaStep(fresh=true) {
      if(fresh || !captcha)captcha=await request('/api/booking-captcha');
      writePage(2,`<div class="srw-notice">Type the six characters shown below to continue.</div>
        <div class="srw-captcha" aria-label="Verification characters">${safeText(captcha.captchaText)}</div>
        <form id="srw-captcha-form">
          ${wField('ENTER CAPTCHA','srw-answer','','text','required minlength="6" maxlength="6" autocomplete="off" style="text-transform:uppercase"')}
          <div class="srw-actions">
            <button type="button" id="srw-regenerate">↻ New Captcha</button>
            <button type="button" id="srw-back-details">← Back</button>
            <button class="primary" type="submit">Next → Demo Payment</button>
          </div>
        </form>`,'Captcha Verification');
      $('srw-regenerate').onclick=safeAction(()=>captchaStep(true));
      $('srw-back-details').onclick=detailsStep;
      $('srw-captcha-form').onsubmit=safeAction(event=>{
        event.preventDefault();
        captchaAnswer=$('srw-answer').value.trim().toUpperCase();
        paymentStep();
      });
    }

    function paymentStep() {
      writePage(3,`<div class="srw-notice"><strong>DEMO CHECKOUT • INR 0.00</strong>
        <p>Enjoy the virtual card experience. This is fictional, no money is charged, and no real card or bank information is required.</p></div>
        <form id="srw-pay-form">
          <h3>Choose your virtual card</h3>
          <div class="srw-payment">
            <label><input name="srw-network" type="radio" value="Velo" checked> ◈ <strong>Velo</strong> — fictional express card</label>
            <label><input name="srw-network" type="radio" value="RupeRail"> ◆ <strong>RupeRail</strong> — fictional domestic card</label>
            <label><input name="srw-network" type="radio" value="MasterTrack"> ◉ <strong>MasterTrack</strong> — fictional premium card</label>
          </div>
          <div class="srw-fake-card" aria-label="Fictional Swift Rail payment card, not a usable financial card">
            <div class="srw-card-top"><span>SWIFT RAIL • <span id="srw-card-network">Velo</span></span><span class="srw-fake-chip" aria-hidden="true"></span></div>
            <div class="srw-demo-stamp">DEMO ONLY • NOT A REAL CARD</div>
            <div class="srw-card-id" id="srw-card-preview-number"></div>
            <div class="srw-card-bottom"><div><small>Cardholder</small><strong id="srw-card-preview-name"></strong></div>
              <div><small>Valid thru</small><strong id="srw-card-preview-exp"></strong></div>
              <div><small>Sim code</small><strong id="srw-card-preview-cvv"></strong></div></div>
          </div>
          <div class="srw-readonly-grid">
            <label>Fictional Card ID<input id="srw-card-number" readonly tabindex="-1"></label>
            <label>Demo Expiry<input id="srw-card-exp" readonly tabindex="-1"></label>
            <label>Demo CVV<input id="srw-card-cvv" readonly tabindex="-1"></label>
          </div>
          <p class="srw-notice">Everything above is generated automatically. Card ID starts with letters, cannot be used for real payments, and the demo verification code never leaves this page.</p>
          <div id="srw-progress" aria-live="polite"></div>
          <div class="srw-actions">
            <button type="button" id="srw-back-captcha">← Back</button>
            <button class="primary" type="submit" id="srw-submit">Complete Demo & Book Now</button>
          </div>
        </form>`,'Demo Payment');
      const rnd = (max) => {
        const a=new Uint32Array(1);
        crypto.getRandomValues(a);
        return a[0] % max;
      };
      let demoGeneration=0;
      // A rapid, smooth typing reveal after changing the fictional card.
      // The generated SR-prefixed card identifier cannot be a real card number.
      const createDemoCard=()=>{
        const generation=++demoGeneration;
        const net=new FormData($('srw-pay-form')).get('srw-network')||'Velo';
        const groups=Array.from({length:3},()=>String(rnd(10000)).padStart(4,'0'));
        const fictitiousId='SR'+String(rnd(100)).padStart(2,'0')+' '+groups.join(' ');
        const exp=String(1+rnd(12)).padStart(2,'0')+'/'+String(28+rnd(9));
        const cvv=String(rnd(1000)).padStart(3,'0');
        const cardholder=String(details.passenger||'PASSENGER').toUpperCase();
        const preview=[
          ['srw-card-preview-number','srw-card-number',fictitiousId],
          ['srw-card-preview-name',null,cardholder],
          ['srw-card-preview-exp','srw-card-exp',exp],
          ['srw-card-preview-cvv','srw-card-cvv',cvv]
        ];
        $('srw-card-network').textContent=net;
        for(const [display,input] of preview){
          $(display).textContent='';
          if(input)$(input).value='';
        }
        const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const reveal=async()=>{
          for(const [display,input,str] of preview){
            for(let i=1;i<=str.length;i++){
              if(generation!==demoGeneration || !$(display))return;
              $(display).textContent=str.slice(0,i)+(i<str.length && !reduced?' ▍':'');
              if(input)$(input).value=str.slice(0,i);
              if(!reduced)await new Promise(resolve=>setTimeout(resolve,17));
            }
          }
        };
        void reveal();
      };
      $('srw-pay-form').querySelectorAll('[name="srw-network"]').forEach(r=>r.onchange=createDemoCard);
      createDemoCard();
      $('srw-back-captcha').onclick=safeAction(()=>captchaStep(false));
      $('srw-pay-form').onsubmit=safeAction(async event=>{
        event.preventDefault();
        if(busy)return;
        busy=true;
        $('srw-submit').disabled=true;
        try{
          // REGRET cannot proceed to the fictional payment or issue a PNR.
          const updated=await refreshQueueStatus();
          if(updated!==bookingQueueState){
            bookingQueueState=updated;details.vikalpOpted=false;detailsStep();
            message(Error('Booking status changed. Review the revised availability and VIKALP option before submitting again.'));
            return;
          }
          $('srw-progress').innerHTML='<p>Processing your fictional checkout…</p><div class="srw-track"><span></span></div>';
          const demoCardBrand=new FormData($('srw-pay-form')).get('srw-network');
          const demo=await request('/api/mock-payment','POST',{
            captchaId:captcha.captchaId,captchaAnswer,
            method:'DEMO_CARD'
          });
          await new Promise(resolve=>setTimeout(resolve,1300));
          const ticket=await request('/api/bookings','POST',{
            ...details,demoCardBrand,paymentToken:demo.paymentToken
          });
          if(typeof window.loadTickets==='function'){
            try{await window.loadTickets();}catch(err){console.warn('Ticket refresh:',err.message);}
          }
          if(typeof window.refreshAvailability==='function'){
            try{await window.refreshAvailability();}catch(err){console.warn('Availability refresh:',err.message);}
          }
          if(typeof window.showTicket==='function'){
            window.showTicket(ticket,true);
          }else{
            writePage(3,`<p class="srw-notice">Booking request received. PNR: <strong>${safeText(ticket.pnr)}</strong>. Reservation status: <strong>${safeText(ticket.status==='RAC'?`RAC ${ticket.queueNumber||1}`:ticket.status==='Waitlisted'?`WL ${ticket.queueNumber||1}`:ticket.status)}</strong>. Available bookings are confirmed instantly. RAC and waiting list are processed during final chart preparation one hour before origin departure. PDF is available after confirmation.</p>`,'Request Submitted');
          }
          try{appendDMNotice(ticket);}catch(err){console.warn('Optional DM guidance:',err.message);}
        }catch(err){
          if(/captcha/i.test(err.message)){await captchaStep(true);message(err);}
          else message(err);
        }finally{
          busy=false;
          if($('srw-submit'))$('srw-submit').disabled=false;
        }
      });
    }
    try{
      const configured=await request('/api/food-options');
      if(!Array.isArray(configured.options)||!configured.options.length)
        throw Error('No meal choices configured.');
      foodPreferences=configured.options;
    }catch(err){
      // Old API versions temporarily fall back to the currently supported list.
      // The server still validates the submitted name, so mismatched versions
      // cannot create an invalid ticket.
      console.warn('Swift Rail meal options unavailable:',err.message);
    }
    try{
      const routeParams=new URLSearchParams({trainId:String(train.id),from:String(train.from),to:String(train.to),date:String(details.date||'')});
      const validStops=await request('/api/public/boarding-stations?'+routeParams.toString());
      if(!Array.isArray(validStops.stops)||!validStops.stops.length)throw Error('No valid boarding stations.');
      boardingStations=validStops.stops.map(stop=>String(stop.name));
    }catch(err){
      console.warn('Swift Rail boarding stations:',err.message);
      boardingStations=[train.from]; // compatibility fallback for older backend
    }
    bookingQueueState=await refreshQueueStatus();
    detailsStep();
  }

  // Tatkal is removed from Swift Rail now.
  const quotaChoice=$('quota');
  if(quotaChoice){
    quotaChoice.querySelectorAll('option').forEach(option=>{
      if(String(option.value||'').toUpperCase()==='TQ') option.remove();
    });
    if(quotaChoice.value==='TQ') quotaChoice.value='GN';
  }

  // V10: Managed homepage image. Empty URL => no artwork at all.
  let currentHeroURL='';
  function setHeroArtwork(url){
    currentHeroURL=typeof url==='string' ? url.trim() : '';
    const art=document.querySelector('.hero-art');
    if(!art)return;
    art.dataset.swiftHeroVersion='10';
    art.classList.remove('sr-static-hero','motion-paused','custom-image');
    art.classList.add('sr-managed-hero');
    art.classList.toggle('sr-hero-empty',!currentHeroURL);
    art.style.removeProperty('background-image');
    const img=art.querySelector('.sr-hero-custom-img');
    if(!currentHeroURL){
      art.replaceChildren();
    }else if(!img||img.getAttribute('src')!==currentHeroURL){
      const picture=el('img');
      picture.className='sr-hero-custom-img';
      picture.alt='Indian railway homepage artwork';
      picture.src=currentHeroURL;picture.loading='eager';picture.decoding='async';
      art.replaceChildren(picture);
    }
    const pause=document.getElementById('pauseMotion');
    if(pause)pause.hidden=true;
  }
  async function loadHeroArtwork(){
    try{
      const r=await fetch('/api/hero-image',{cache:'no-store',credentials:'same-origin'});
      if(!r.ok)throw Error(`Hero image API returned HTTP ${r.status}`);
      const data=await r.json();
      setHeroArtwork(data.url||'');
    }catch(e){
      console.warn('Homepage artwork:',e.message);
      // Do not show the legacy AI-style board if the setting is unavailable.
      setHeroArtwork('');
    }
  }
  setHeroArtwork('');
  void loadHeroArtwork();
  window.addEventListener('load',()=>{setHeroArtwork(currentHeroURL);});

  // Empty departure/arrival on every fresh page load, with simple single-field focus styling.
  function initializeEmptyStations(){
    const form=$('searchForm');
    if(!form)return;
    for(const id of ['from','to']){
      const input=$(id);
      if(!input)continue;
      input.value='';input.defaultValue='';input.removeAttribute('value');
      input.removeAttribute('list');
      input.setAttribute('autocomplete','off');
      input.setAttribute('placeholder','Select a station');
      const helper=$(id+'Code');
      if(helper)helper.textContent='Select a station';
    }
  }
  initializeEmptyStations();
  window.addEventListener('pageshow',event=>{
    // BFCache pages can otherwise restore old station selections.
    if(event.persisted)initializeEmptyStations();
  });

  // Popular Stations: click/focus any route field for quick selection. This
  // uses only saved stations and deliberately disables native datalist popups.
  let popularStationCache=[];
  let popularPanel=null;
  let activeStationInput=null;
  async function updatePopularStations(){
    const response=await fetch('/api/catalog',{cache:'no-store',credentials:'same-origin'});
    if(!response.ok)throw Error('Could not load station suggestions.');
    const data=await response.json();
    popularStationCache=Array.isArray(data.stations)?data.stations:[];
    return popularStationCache;
  }
  function closePopularStations(){
    if(popularPanel){popularPanel.remove();popularPanel=null;}
    activeStationInput=null;
  }
  function showPopularStations(input){
    if(!input)return;
    activeStationInput=input;
    if(!popularPanel){
      popularPanel=el('div',undefined,'sr-popular-panel');
      popularPanel.setAttribute('role','listbox');
      document.body.append(popularPanel);
    }
    const rect=input.getBoundingClientRect();
    popularPanel.style.left=`${Math.max(10,rect.left)}px`;
    popularPanel.style.top=`${Math.min(window.innerHeight-80,rect.bottom+8)}px`;
    popularPanel.style.width=`${Math.max(230,Math.min(420,rect.width+95))}px`;
    popularPanel.replaceChildren();
    popularPanel.append(el('div','POPULAR STATIONS','sr-popular-heading'));
    const query=input.value.trim().toLowerCase();
    const choices=popularStationCache.filter(st=>
      !query||String(st.name||'').toLowerCase().includes(query)||
      String(st.fullName||'').toLowerCase().includes(query)||
      String(st.code||'').toLowerCase().includes(query)
    ).slice(0,8);
    if(!choices.length){popularPanel.append(el('p','No matching stations.','sr-popular-empty'));return;}
    for(const station of choices){
      const item=el('button',undefined,'sr-popular-choice');item.type='button';
      item.setAttribute('role','option');
      item.append(el('strong',station.fullName||station.name),el('small',station.code||''));
      item.addEventListener('pointerdown',event=>event.preventDefault());
      item.addEventListener('click',()=>{
        input.value=station.name || station.fullName || station.code || '';
        input.dispatchEvent(new Event('input',{bubbles:true}));
        const helper=$(input.id+'Code');
        if(helper)helper.textContent=[station.code,station.fullName||station.name].filter(Boolean).join(' · ');
        closePopularStations();
        if(input.id==='from')$('to')?.focus();else input.blur();
      });
      popularPanel.append(item);
    }
  }
  for(const id of ['from','to']){
    const input=$(id);
    if(!input)continue;
    input.removeAttribute('list');
    input.addEventListener('focus',async()=>{
      try{await updatePopularStations();if(document.activeElement===input)showPopularStations(input);}
      catch(e){console.warn('Popular stations:',e.message);}
    });
    input.addEventListener('click',()=>{
      if(popularStationCache.length)showPopularStations(input);
    });
    input.addEventListener('input',()=>{
      if(popularPanel&&activeStationInput===input)showPopularStations(input);
    });
    input.addEventListener('keydown',event=>{
      if(event.key==='Escape')closePopularStations();
    });
  }
  document.addEventListener('pointerdown',event=>{
    if(popularPanel && !popularPanel.contains(event.target) &&
      event.target!==activeStationInput)closePopularStations();
  },true);
  window.addEventListener('scroll',closePopularStations,true);
  window.addEventListener('resize',closePopularStations);

  // Route search repair: the legacy app.js keeps its own station catalog from
  // the time the page loaded. V10 station creation updates the live server, but
  // does not refresh that old snapshot. The old validation consequently reports
  // "Choose two different stations" for two new valid stations.
  //
  // Read the CURRENT catalog for each search and handle the request before the
  // older submit handler. Keep the existing results renderer and booking flow.
  function decorateRouteCards(){
    const list=$('trainList');if(!list)return;
    for(const card of list.querySelectorAll('.train-card')){
      const trainId=card.querySelector('.train-number')?.textContent?.trim();
      const data=routeResultData.get(trainId);if(!data)continue;
      const duration=card.querySelector('.duration');
      if(duration){
        const minutes=data.minutes||0;
        const time=`${Math.floor(minutes/60)}h ${minutes%60}m`;
        duration.textContent=`${time} · ${data.stops===0?'Direct':data.stops===1?'1 stop':data.stops+' stops'}`;
      }
      for(const tile of card.querySelectorAll('.coach-tile')){
        const entry=data.classes?.[tile.dataset.coach];
        if(!entry)continue;
        if(!tile.parentElement?.classList.contains('sr-map-choice')){
          // Keep Book Now intact. The independent seat-map control is always
          // available, including when the class has reached REGRET.
          const wrapper=el('div',undefined,'sr-map-choice');
          tile.parentNode.insertBefore(wrapper,tile);wrapper.append(tile);
          const button=el('button','◉ View Seat Map','sr-map-launch');
          button.type='button';
          button.addEventListener('click',event=>{
            event.preventDefault();event.stopPropagation();
            showLiveSeatMap(trainId,String(data.journeyDate||$('date')?.value||''),data.from,data.to,tile.dataset.coach);
          });
          wrapper.append(button);
        }

        const seats=tile.querySelector('.coach-seats');
        const label=tile.querySelector('.coach-action');
        const state=hasDeparted(data)?'DEPARTED':entry.queue;
        tile.disabled=!['AVAILABLE','RAC','WAITLIST'].includes(state);
        tile.classList.toggle('sr-departed',state==='DEPARTED');
        tile.classList.toggle('coach-full',tile.disabled);
        tile.title='';
        if(state==='DEPARTED'){
          if(seats)seats.textContent='TRAIN DEPARTED';
          if(label)label.textContent='Booking closed at this station';
          tile.title='TRAIN DEPARTED — this train has left the selected departure station.';
        }else if(state==='CHART_PROCESSING'){
          if(seats)seats.textContent='CHART PROCESSING';
          if(label)label.textContent='Refresh shortly';
        }else if(state==='AVAILABLE'){
          if(seats)seats.textContent='AVAILABLE '+(Number(entry.seats)||0);
          if(label)label.textContent='Book Now ↗';
        }else if(state==='RAC'){
          if(seats)seats.textContent=`RAC ${entry.nextRac||1} · Next position`;
          if(label)label.textContent='Join RAC →';
        }else if(state==='WAITLIST'){
          if(seats)seats.textContent=`WL ${entry.nextWl||1} · Next position`;
          if(label)label.textContent='Join Waiting List →';
        }else if(state==='REGRET'||state==='FULL'){
          tile.disabled=true;
          if(seats)seats.textContent='REGRET';
          if(label)label.textContent='';
          tile.title='REGRET — No new ticket booking is available for this train and class.';
        }
      }
    }
  }
  const routeForm=$('searchForm');
  if(routeForm){
    let routeRequestSequence=0;
    const normaliseStation=value=>String(value??'').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
    const stationAliases=station=>[station.name,station.fullName,station.code]
      .filter(Boolean).map(normaliseStation);
    const matchStation=(stations,entry)=>{
      const input=normaliseStation(entry);
      if(!input)return null;
      const direct=stations.filter(st=>stationAliases(st).includes(input));
      if(direct.length===1)return direct[0];
      if(direct.length>1)return null;
      // Friendly support for a UNIQUE typed station-name prefix (3+ chars).
      if(input.length<3)return null;
      const prefix=stations.filter(st=>
        [st.name,st.fullName].filter(Boolean).some(name=>normaliseStation(name).startsWith(input)));
      return prefix.length===1 ? prefix[0] : null;
    };
    const sameStation=(a,b)=>{
      const codeA=normaliseStation(a.code),codeB=normaliseStation(b.code);
      if(codeA&&codeB)return codeA===codeB;
      return normaliseStation(a.name||a.fullName)===normaliseStation(b.name||b.fullName);
    };
    const isTrainStation=(trainValue,station)=>stationAliases(station).includes(normaliseStation(trainValue));
    const showRouteError=message=>{
      const toastTarget=$('toast');
      if(toastTarget){
        toastTarget.textContent=message;
        toastTarget.classList.add('show');
      }else alert(message);
    };
    routeForm.addEventListener('submit',event=>{
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      const currentRequest=++routeRequestSequence;
      displayedRouteQuery=null;
      const rawFrom=$('from')?.value||'';
      const rawTo=$('to')?.value||'';
      const travelDate=$('date')?.value||'';
      const quota=$('quota')?.value||'GN';
      void (async()=>{
        if(!$('date')?.checkValidity()){
          $('date')?.reportValidity();return;
        }
        const response=await fetch('/api/catalog',{cache:'no-store',credentials:'same-origin'});
        if(!response.ok)throw Error(`Could not load saved stations (HTTP ${response.status}).`);
        const live=await response.json();
        if(!Array.isArray(live.stations)||!Array.isArray(live.trains))
          throw Error('Station catalog response is incomplete. Please reload the page.');
        const from=matchStation(live.stations,rawFrom);
        const to=matchStation(live.stations,rawTo);
        if(!from||!to)throw Error('Choose valid departure and arrival stations from Popular Stations.');
        if(sameStation(from,to))throw Error('Departure and arrival stations must be different.');
        if(currentRequest!==routeRequestSequence)return;
        const fromName=from.name||from.fullName||from.code;
        const toName=to.name||to.fullName||to.code;
        $('from').value=fromName;
        $('to').value=toName;
        for(const [field,station] of [['from',from],['to',to]]){
          const helper=$(field+'Code');
          if(helper)helper.textContent=[station.code,station.fullName||station.name].filter(Boolean).join(' · ');
        }
        closePopularStations();
        // The back end now understands ordered intermediate station stops,
        // segment-wise seat reuse, and RAC / waiting list queues.
        if(typeof renderResults!=='function'||typeof results==='undefined')
          throw Error('Train search renderer is unavailable. Please refresh the page.');
        if(typeof searchSequence!=='undefined')searchSequence++;
        const searchURL='/api/route-search?'+new URLSearchParams({
          from:fromName,to:toName,date:travelDate
        }).toString();
        const searchStarted=performance.now();
        const serviceResponse=await fetch(searchURL,{cache:'no-store',credentials:'same-origin'});
        if(!serviceResponse.ok){
          let detail='Unable to search station routes.';
          try{detail=(await serviceResponse.json()).error||detail;}catch{}
          throw Error(detail);
        }
        const routeData=await serviceResponse.json();
        if(currentRequest!==routeRequestSequence)return;
        sampleServerClock(routeData.serverNow,performance.now()-searchStarted);
        const serviceList=Array.isArray(routeData.trains)?routeData.trains:[];
        const nextRouteDetails=new Map(serviceList.map(service=>[service.id,service]));
        results=serviceList.map(service=>{
          const base=live.trains.find(train=>String(train.id)===String(service.id))||{id:service.id,name:service.name};
          const availability={};
          for(const [code,details] of Object.entries(service.classes||{})){
            const open=Number(details.seats)||0;
            availability[code]=open>0?open:(details.queue==='RAC'||details.queue==='WAITLIST'?1:0);
          }
          return {...base,id:service.id,name:service.name,classes:Object.keys(service.classes||{}),from:service.from,to:service.to,
            departure:service.departure,minutes:service.minutes,
            date:travelDate,quota,availabilityError:false,
            available:availability,routeStops:service.stops,
            routeClassDetails:service.classes||{}};
        }).filter(Boolean);
        routeResultData=nextRouteDetails;
        displayedRouteQuery={from:fromName,to:toName,date:travelDate,quota};
        const output=$('results');
        if(output)output.hidden=false;
        const heading=$('resultsTitle');
        if(heading)heading.textContent=fromName+' → '+toName;
        const meta=$('resultsMeta');
        if(meta){
          const friendlyDate=typeof dateText==='function'?dateText(travelDate):travelDate;
          meta.textContent=`${friendlyDate} · ${quota==='DP'?'Duty Pass / Staff':'General'} · ${results.length} services · Choose your coach below`;
        }
        if(typeof online!=='undefined')online=true;
        if(currentRequest!==routeRequestSequence)return;
        renderResults();
        decorateRouteCards();
        output?.scrollIntoView({behavior:'smooth',block:'start'});
      })().catch(error=>{
        if(currentRequest===routeRequestSequence){
          console.warn('Swift Rail route search:',error);
          showRouteError(error.message);
        }
      });
    },true);
  }

  // Refresh the displayed route in place, without submitting the search
  // form, moving the page, or touching a passenger's open booking wizard.
  let routePollBusy=false;
  async function refreshDisplayedRoute(){
    if(routePollBusy||document.hidden||$('results')?.hidden!==false||!displayedRouteQuery)return;
    const context=displayedRouteQuery,snapshot=routeResultData;
    routePollBusy=true;
    try{
      const query=new URLSearchParams({from:context.from,to:context.to,date:context.date});
      const started=performance.now();
      const response=await fetch('/api/route-search?'+query,{cache:'no-store',credentials:'same-origin'});
      if(!response.ok)return;
      const data=await response.json();
      if(context!==displayedRouteQuery||snapshot!==routeResultData)return;
      sampleServerClock(data.serverNow,performance.now()-started);
      if(!Array.isArray(data.trains))return;
      const list=data.trains,byId=new Map(list.map(service=>[service.id,service]));
      const changed=JSON.stringify([...snapshot.values()])!==JSON.stringify(list);
      if(changed){
        const prior=new Map(results.map(t=>[String(t.id),t]));
        results=list.map(service=>{
          const base=prior.get(String(service.id))||{};
          const availability=Object.fromEntries(Object.entries(service.classes||{}).map(([code,entry])=>[code,Number(entry.seats)||(['RAC','WAITLIST'].includes(entry.queue)?1:0)]));
          return {...base,id:service.id,name:service.name,classes:Object.keys(service.classes||{}),from:service.from,to:service.to,departure:service.departure,minutes:service.minutes,date:context.date,quota:context.quota,availabilityError:false,available:availability,routeStops:service.stops,routeClassDetails:service.classes||{}};
        });
        routeResultData=byId;
        const meta=$('resultsMeta');
        if(meta){const friendlyDate=typeof dateText==='function'?dateText(context.date):context.date;meta.textContent=friendlyDate+' · '+(context.quota==='DP'?'Duty Pass / Staff':'General')+' · '+results.length+' services · Choose your coach below';}
        renderResults();
      }
      decorateRouteCards();tickIST();
    }catch{}finally{routePollBusy=false;}
  }
  setInterval(()=>{void refreshDisplayedRoute();},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshDisplayedRoute();});

  // Legacy sort and availability refreshes should retain route stop labels
  // and RAC / Waiting List availability instead of reverting to 'Direct'.
  const legacySort=$('sort');
  if(legacySort)legacySort.addEventListener('change',()=>queueMicrotask(decorateRouteCards));
  if(typeof window.refreshAvailability==='function'){
    const previousAvailabilityRefresh=window.refreshAvailability;
    window.refreshAvailability=async function(...args){
      if(routeResultData.size&&$('results')?.hidden===false){
        $('searchForm')?.requestSubmit();
        return;
      }
      return previousAvailabilityRefresh.apply(this,args);
    };
  }

  // Capture booking clicks before older app.js handlers. This eliminates the
  // old "Request virtual ticket" dialog without requiring a third-file edit.
  document.addEventListener('click',event=>{
    const coachButton=event.target.closest?.('.coach-tile[data-coach]');
    if(!coachButton || coachButton.disabled)return;
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    (async()=>{
      const id=coachButton.closest('.train-card')?.querySelector('.train-number')?.textContent?.trim();
      if(!id)throw Error('Train number not found. Search again.');
      const publicData=await fetch('/api/catalog',{cache:'no-store',credentials:'same-origin'})
        .then(async r=>{if(!r.ok)throw Error('Train list could not load.');return r.json();});
      const train=publicData.trains.find(t=>t.id===id);
      if(!train)throw Error('Train was updated. Please search again.');
      const selectedRoute=routeResultData.get(id);
      if(!selectedRoute)throw Error('Choose a route from Find a Train before booking.');
      const status=selectedRoute.classes?.[coachButton.dataset.coach]?.queue;
      if(hasDeparted(selectedRoute)||status==='DEPARTED')throw Error('TRAIN DEPARTED — this train has left the selected departure station.');
      if(status==='CHART_PROCESSING')throw Error('Final chart preparation is in progress. Refresh shortly.');
      if(status==='REGRET'||status==='FULL')
        throw Error('REGRET — no tickets can be booked. Please choose another train.');
      await bookingWizard({
        ...train,from:selectedRoute.from,to:selectedRoute.to,
        departure:selectedRoute.departure,minutes:selectedRoute.minutes,
        coach:coachButton.dataset.coach,
        date:selectedRoute.journeyDate||$('date')?.value,quota:$('quota')?.value||'GN'
      });
    })().catch(err=>{
      console.error('Swift Rail Book Now:',err);
      const toast=$('toast');if(toast){toast.textContent=err.message;toast.classList.add('show');}
      else alert(err.message);
    });
  },true);

  // Older app.js versions expose a download button even for Pending tickets.
  // Enforce the same confirmation-only rule in the UI and on the backend.
  if(typeof window.showTicket === 'function'){
    const previous=window.showTicket;
    window.showTicket=function(ticket,fresh){
      const outcome=previous(ticket,fresh);
      // Add food to the existing ticket details panel (including My Tickets -> View).
      // No booking, API, PDF, identity or inventory logic changes.
      const foodBox=$('modalContent')?.querySelector('.ticket-box');
      if(foodBox && !foodBox.querySelector('.sr-food-preference-row')){
        const foodRow=el('div',undefined,'ticket-row sr-food-preference-row');
        foodRow.append(el('span','Food Preference'),
          el('span',String(ticket?.foodPreference||'Not specified')));
        foodBox.append(foodRow);
      }
      if(foodBox&&!foodBox.querySelector('.sr-boarding-ticket-row')){
        const boardingRow=el('div',undefined,'ticket-row sr-boarding-ticket-row');
        boardingRow.append(el('span','Boarding At'),el('span',String(ticket?.boardingAt||ticket?.from||'Not specified')));
        foodBox.append(boardingRow);
      }
      if(ticket?.vikalpOpted && foodBox && !foodBox.querySelector('.sr-vikalp-ticket-row')){
        const vikalp=el('div',undefined,'ticket-row sr-vikalp-ticket-row');
        vikalp.append(el('span','VIKALP / Alternate Train'),
          el('span',ticket.vikalpTransferredAt
            ? 'Transferred from '+String(ticket.vikalpOriginalTrainId||'original train')
            : 'Opted in • not guaranteed'));
        foodBox.append(vikalp);
      }
      if(foodBox&&!foodBox.querySelector('.sr-chart-ticket-row')){
        const chartRow=el('div',undefined,'ticket-row sr-chart-ticket-row');
        const status=el('span',ticket.chartStatus||'Checking chart status…');
        status.style.cssText='text-align:right;white-space:pre-line;font-weight:650;';
        function chartText(t){
          const stamp=t.chartPreparedAt||t.chartCheckedAt;
          const fmt=v=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(v)).replace(',','')+' IST';
          status.textContent=t.chartStatus||'Chart status unavailable';
          if(stamp)status.textContent+='\n'+(t.chartPreparedAt?'Prepared: ':'As of: ')+fmt(stamp);
          if(!t.chartPreparedAt&&t.chartDue)status.textContent+='\nDue: '+fmt(t.chartDue);
          status.style.color=t.chartPreparedAt?'var(--sr-ui-good)':'var(--sr-ui-warn)';
        }
        chartRow.append(el('span','Final Reservation Chart'),status);
        foodBox.append(chartRow);
        if(ticket.chartStatus)chartText(ticket);
        const refresh=btn('Refresh PNR / Chart Status',async()=>{
          const fresh=await api('/api/bookings/'+encodeURIComponent(ticket.pnr));
          if(chartRow.isConnected)window.showTicket(fresh);
        },'secondary sr-chart-refresh');
        const toolbar=document.querySelector('#modalContent .ticket-actions');
        if(toolbar)toolbar.append(refresh);else foodBox.append(refresh);
        // My Tickets may contain a previously fetched object. Refresh from the
        // same owner-only PNR endpoint, including any newly promoted seat.
        void api('/api/bookings/'+encodeURIComponent(ticket.pnr)).then(latest=>{
          if(!chartRow.isConnected)return;
          if(latest.status!==ticket.status||latest.seat!==ticket.seat||latest.coachId!==ticket.coachId){
            window.showTicket(latest);return;
          }
          chartText(latest);
        }).catch(()=>{if(chartRow.isConnected&&!ticket.chartStatus)status.textContent='Chart status unavailable — refresh PNR.';});
      }
      if(!['Confirmed','Rejected'].includes(ticket?.status)){
        $('download')?.remove();
      }else if($('download')){
        const dlBtn=$('download');
        dlBtn.type='button';
        dlBtn.onclick=async()=>{
          if(dlBtn.disabled)return;
          const prevLabel=dlBtn.textContent;
          dlBtn.disabled=true;
          dlBtn.textContent='Downloading PDF…';
          $('modalContent')?.querySelectorAll('.sr-pdf-error').forEach(n=>n.remove());
          try{
            await window.download(ticket);
          }catch(err){
            console.error('Swift Rail PDF download:',err);
            const errBox=el('p','PDF Download Failed: '+(err?.message||'Please try again.'),'sr-pdf-error');
            errBox.style.cssText='margin:10px 0 0;padding:10px 12px;border-radius:9px;background:var(--sr-ui-error-bg);color:var(--sr-ui-error);font-weight:650;font-size:13px;';
            $('modalContent')?.querySelector('.ticket-actions')?.after(errBox);
          }finally{
            dlBtn.disabled=false;
            dlBtn.textContent=prevLabel;
          }
        };
      }
      if(ticket?.status==='Rejected'){
        const reason=String(ticket.reason||'').trim()||'Reason not recorded';
        const title=document.querySelector('#modalContent h2');
        if(title)title.textContent='Rejected booking';
        const ticketBox=document.querySelector('#modalContent .ticket-box');
        if(ticketBox){
          ticketBox.querySelectorAll('.ticket-row').forEach(existing=>{
            const cells=existing.querySelectorAll('span');
            if(cells.length<2)return;
            if(cells[0].textContent==='Coach / Seat')cells[1].textContent='Not allocated (rejected)';
            if(cells[0].textContent==='Berth / Seat Type')cells[1].textContent='Not assigned (rejected)';
          });
          const row=el('div',undefined,'ticket-row sr-rejection-row');
          row.style.cssText='background:var(--sr-ui-error-bg);border-left:3px solid #b83a3a;padding:10px;border-radius:8px;align-items:start;';
          const caption=el('span','Rejection Reason');
          const explanation=el('span',reason);
          explanation.style.cssText='font-weight:650;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--sr-ui-error);text-align:right;';
          row.append(caption,explanation);
          ticketBox.append(row);
        }
        const toolbar=document.querySelector('#modalContent .ticket-actions');
        if(toolbar && !$('download')){
          const button=el('button','Download Rejection PDF ↓');
          button.type='button';button.id='download';button.className='primary';
          button.onclick=()=>{window.download(ticket).catch(error=>{
            console.error('Rejected ticket PDF:',error);
            alert(error?.message||'Could not download the rejection PDF.');
          });};
          toolbar.prepend(button);
        }
      }
      if(ticket && ['RAC','Waitlisted'].includes(ticket.status)){
        const label=ticket.status==='RAC'?`RAC ${ticket.queueNumber||1}`:
          `WL ${ticket.queueNumber||1}`;
        const info=el('p',ticket.status==='RAC'
          ? `${label} — shared sitting reservation only. A full berth may be allotted at final chart preparation one hour before origin departure, subject to vacancy.`
          : `${label} — no berth allocated. Wait for promotion; do not treat this as a confirmed boarding pass.`, 'sr-note');
        $('modalContent')?.prepend(info);
        const toolbar=document.querySelector('#modalContent .ticket-actions');
        if(toolbar && !$('cancel')){
          const cancel=btn('Cancel This Request',async()=>{
            if(!confirm(`Cancel ${label} reservation ${ticket.pnr}?`))return;
            const response=await fetch(`/api/bookings/${encodeURIComponent(ticket.pnr)}/cancel`,{
              method:'POST',credentials:'same-origin',
              headers:{'Content-Type':'application/json','X-CSRF-Token':(await fetch('/api/me',{credentials:'same-origin'}).then(r=>r.json())).csrf},
              body:'{}'
            });
            const result=await response.json();
            if(!response.ok)throw Error(result.error||'Could not cancel this request.');
            if(typeof window.loadTickets==='function')await window.loadTickets();
            window.showTicket(result);
          },'danger');
          toolbar.append(cancel);
        }
      }
      return outcome;
    };
  }
  if(typeof window.download === 'function'){
    window.download=async function(ticket){
      if(!['Confirmed','Rejected'].includes(ticket?.status))throw Error('PDF is available only for confirmed or rejected bookings.');
      const response=await fetch(`/api/bookings/${encodeURIComponent(ticket.pnr)}/pdf`,{credentials:'same-origin',cache:'no-store'});
      if(!response.ok){
        let message='Could not download this ticket PDF (HTTP '+response.status+').';
        try{message=(await response.json()).error||message;}catch{}
        throw Error(message);
      }
      if(!(response.headers.get('Content-Type')||'').toLowerCase().includes('application/pdf'))throw Error('Server did not return a PDF.');
      const blob=await response.blob();
      if(!blob||blob.size<100)throw Error('Generated PDF was empty. Please retry.');
      const url=URL.createObjectURL(blob);
      const a=el('a');a.href=url;a.rel='noopener';
      a.download=`Swift-Rail-${ticket.pnr}${ticket.status==='Rejected'?'-Rejected':''}.pdf`;
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    };
  }

  // Add rejection reasons to the My Tickets list without replacing the
  // original booking list, navigation or staff-only Admin Portal implementation.
  if(typeof window.myTickets==='function'){
    const oldMyTickets=window.myTickets;
    window.myTickets=async function(...args){
      const result=await oldMyTickets.apply(this,args);
      const content=$('modalContent');
      if(!content || !/^My tickets$/i.test(content.querySelector('h2')?.textContent?.trim()||''))return result;
      try{
        const response=await fetch('/api/bookings',{credentials:'same-origin',cache:'no-store'});
        if(!response.ok)return result;
        const all=await response.json();
        if(!Array.isArray(all))return result;
        content.querySelectorAll('.saved-ticket').forEach((card,index)=>{
          const ticket=all[index];
          if(!ticket)return;
          // All statuses: show food preference directly in the My Tickets list.
          // Preserve the existing rejection-reason and PDF buttons below.
          if(!card.querySelector('.sr-food-list-note')){
            const food=el('p','Food Preference: '+String(ticket.foodPreference||'Not specified'),
              'sr-food-list-note');
            food.style.cssText='margin:9px 0 0;padding:7px 11px;border-radius:8px;'+
              'background:var(--sr-ui-card);color:var(--sr-ui-ink);font-size:13px;font-weight:650;';
            card.append(food);
          }
          if(ticket.status!=='Rejected')return;
          const note=el('p',`Rejection reason: ${String(ticket.reason||'').trim()||'Reason not recorded'}`);
          note.style.cssText='color:var(--sr-ui-error);background:var(--sr-ui-error-bg);border-radius:7px;padding:8px 10px;margin:9px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;';
          card.append(note);
          const button=el('button','Download Rejection PDF ↓');
          button.type='button';button.className='secondary';
          button.style.marginTop='8px';
          button.onclick=()=>{window.download(ticket).catch(error=>{
            console.error('Rejected ticket PDF:',error);
            alert(error?.message||'Could not download the rejection PDF.');
          });};
          card.append(button);
        });
      }catch(error){console.warn('My Tickets reason display:',error.message);}
      return result;
    };
  }

  // Keep old list button text from showing 'Choose coach' on stale app.js.
  const trainList=$('trainList');
  if(trainList){
    const updateLabels=()=>trainList.querySelectorAll('.coach-action').forEach(n=>{
      if(n.textContent?.includes('Choose coach')||n.textContent?.includes('Request virtual ticket'))n.textContent='Book Now ↗';
    });
    new MutationObserver(updateLabels).observe(trainList,{childList:true,subtree:true});
    updateLabels();
  }

  // Intercept the original Admin Portal link, keeping its same modal.
  const adminButton=$('adminButton');
  if(adminButton) adminButton.addEventListener('click',event=>{
    event.preventDefault(); event.stopImmediatePropagation();
    void launch();
  },true);

  // Compatibility with the previous app.js "Admin Centre V2" link.
  const hiddenBar=el('div'); hiddenBar.id='srv2-bar';
  hiddenBar.append(btn('Admin Centre V2',launch));
  document.body.append(hiddenBar);

  // Swift Rail mobile-only navigation and layout patch. No booking or admin API changes.
  (() => {
    const mobileCSS = el('style');
    mobileCSS.id = 'swift-mobile-responsive-v1';
    mobileCSS.textContent = `
      @media (max-width: 760px) {
        html,body { max-width:100%; overflow-x:hidden; }
        body { padding-bottom:calc(86px + env(safe-area-inset-bottom, 0px)) !important; }
        .site-header,.header-inner,.header-actions,header,header .container { min-width:0; max-width:100%; }
        .hero,.hero-copy,.hero-art,.booking-panel,.booking-widget,
        .search-panel,.search-card,.journey-search,.destination-grid,
        .section-heading,.section-header,.train-list,.train-card,.train-times,
        .train-topline,.train-identity,.coach-strip { min-width:0; max-width:100%; }
        .hero { grid-template-columns:minmax(0,1fr)!important; gap:16px!important; }
        .hero-copy h1,.hero h1 { font-size:clamp(34px,11vw,55px)!important; line-height:1.08!important; overflow-wrap:anywhere; }
        .hero-art img { width:100%!important; max-width:100%!important; height:auto!important; }
        #searchForm { max-width:100%; }
        #searchForm .search-fields,#searchForm .search-grid,#searchForm .field-row {
          grid-template-columns:minmax(0,1fr)!important;
        }
        #searchForm input,#searchForm select { max-width:100%; min-width:0; }
        #trainList .train-card,.train-card { overflow-wrap:anywhere; }
        .train-times { gap:9px!important; }
        .train-times > * { min-width:0; }
        .coach-strip { display:grid!important; grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr))!important; }
        .destination-grid { grid-template-columns:minmax(0,1fr)!important; }
        #modal { width:calc(100vw - 16px)!important; max-width:calc(100vw - 16px)!important;
          max-height:calc(100dvh - 22px)!important; overflow-y:auto!important; margin:auto!important;
          box-sizing:border-box!important; }
        #modal #modalContent,#modal .modal-content { min-width:0!important; max-width:100%!important; overflow-wrap:anywhere; }
        #modal.admin-dialog { width:calc(100vw - 12px)!important; max-width:calc(100vw - 12px)!important; }
        #sr-panel { width:100%!important; max-width:100%!important; overflow-x:hidden; }
        #sr-panel .sr-layout { display:flex!important; flex-direction:column!important; gap:12px!important; }
        #sr-panel .sr-nav { position:static!important; display:flex!important; flex-direction:row!important;
          flex-wrap:nowrap!important; overflow-x:auto!important; gap:6px!important; width:100%!important;
          padding:8px!important; scrollbar-width:none; -webkit-overflow-scrolling:touch; }
        #sr-panel .sr-nav::-webkit-scrollbar { display:none; }
        #sr-panel .sr-nav button { flex:0 0 auto!important; white-space:nowrap!important; min-height:40px!important; padding:8px 12px!important; }
        #sr-panel .sr-subtabs { flex-wrap:nowrap!important; overflow-x:auto!important; scrollbar-width:none; }
        #sr-panel .sr-subtabs::-webkit-scrollbar { display:none; }
        #sr-panel .sr-subtabs button { flex:0 0 auto!important; white-space:nowrap!important; }
        #sr-panel .sr-content,#sr-panel .sr-card,#sr-panel .sr-route-section { min-width:0!important; max-width:100%!important; }
        #sr-panel .sr-grid { grid-template-columns:minmax(0,1fr)!important; }
        #sr-panel .sr-actions { flex-wrap:wrap!important; }
        #sr-panel .sr-actions button { min-height:44px!important; }
        #sr-panel .sr-field input,#sr-panel .sr-field select,#sr-panel .sr-field textarea { font-size:16px!important; }
        #sr-panel .sr-seats { grid-template-columns:repeat(4,minmax(0,1fr))!important; }
        #sr-panel .sr-coach-card { width:100%!important; max-width:100%!important; }
        #sr-panel .sr-route-section { padding:12px!important; }
        #swift-mobile-dock { display:grid!important; }
      }
      @media (max-width:390px) {
        #sr-panel .sr-seats { grid-template-columns:repeat(3,minmax(0,1fr))!important; }
      }
      #swift-mobile-dock { display:none; position:fixed; left:10px; right:10px;
        bottom:max(10px, env(safe-area-inset-bottom,0px)); z-index:9990;
        grid-template-columns:repeat(4,minmax(0,1fr)); gap:5px; padding:7px;
        background:rgba(12, 20, 35, 0.88); backdrop-filter:blur(18px); -webkit-backdrop-filter:blur(18px);
        color:#f8fafc; border:1px solid rgba(255, 133, 66, 0.28);
        border-radius:20px; box-shadow:0 16px 42px rgba(2, 6, 23, 0.55);
        font-family:var(--body,system-ui,sans-serif);
      }
      #swift-mobile-dock button { display:flex; flex-direction:column; align-items:center; justify-content:center;
        gap:4px; padding:8px 2px; min-width:0; min-height:52px; background:transparent;
        color:#f1f5f9; border:0; border-radius:13px; font:600 11px/1.15 var(--body,system-ui); cursor:pointer; }
      #swift-mobile-dock button:active,#swift-mobile-dock button:focus-visible {
        background:rgba(255, 133, 66, 0.2); color:#ff9b62; outline:2px solid #ff8542; outline-offset:0; }
      #swift-mobile-dock .swift-dock-icon { font-size:18px; line-height:1; }
      #swift-mobile-dock button span:last-child { white-space:nowrap; }
      :root[data-theme='light'] #swift-mobile-dock { background:rgba(12, 25, 44, 0.92); border-color:rgba(217, 83, 30, 0.35); }
      :root[data-theme='dark'] #swift-mobile-dock { background:rgba(10, 16, 29, 0.90); }
      @media (min-width:761px) { #swift-mobile-dock { display:none!important; } }
    `;
    document.head.append(mobileCSS);
    if (document.getElementById('swift-mobile-dock')) return;
    const dock = el('nav'); dock.id = 'swift-mobile-dock';
    dock.setAttribute('aria-label', 'Mobile quick navigation');
    const add = (icon, label, action) => {
      const b = el('button'); b.type='button';
      b.setAttribute('aria-label',label);
      b.append(el('span',icon,'swift-dock-icon'),el('span',label));
      b.addEventListener('click',()=>{
        try { action(); } catch(err) { console.error('Swift Rail mobile navigation:',err); }
      });
      dock.append(b);
    };
    add('🚆','Find Train',()=>{
      const candidate=document.querySelector('[data-view="search"], [data-view="find"], [data-view="trains"]');
      if(candidate) candidate.click();
      const search=document.getElementById('searchForm') || document.querySelector('.booking-panel');
      search?.scrollIntoView({behavior:'smooth',block:'start'});
    });
    add('🔎','Track PNR',()=>{
      const link=document.querySelector('[data-view="pnr"]');
      if(link) link.click();
      else console.warn('PNR button is unavailable on this page');
    });
    add('🎟️','My Tickets',()=>{
      const link=document.querySelector('[data-view="bookings"]');
      if(link) link.click();
      else if(typeof window.myTickets==='function') void window.myTickets();
      else console.warn('My Tickets button is unavailable on this page');
    });
    add('⚙️','Admin',()=>{
      const link=document.getElementById('adminButton');
      if(link) link.click();
      else console.warn('Admin Portal button is unavailable on this page');
    });
    document.body.append(dock);
  })();
})();
