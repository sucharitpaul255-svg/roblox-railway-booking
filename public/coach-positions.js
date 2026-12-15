(() => {
  'use strict';
  const launch=document.getElementById('coachPositionsButton');
  if(!launch)return;
  // Keep the viewer's markup and styling in one versioned asset.
  // The shadow root isolates it from both old cached v4.css and global button rules.
  const host=document.createElement('div');host.id='sr-coach-viewer-host';
  const root=typeof host.attachShadow==='function'?host.attachShadow({mode:'open'}):host;
  const stylesheet=document.createElement('style');stylesheet.id='sr-coach-viewer-style';
  stylesheet.textContent=`/* Passenger coach positions: rolling-stock diagram, not seat-allocation UI. */
#sr-coach-positions {
  --cp-orange:#f07831;--accent:#c44b17;--surface:#f6f8fc;--surface2:#ffffff;--cp-surface:#eaf0f8;--cp-rail:#6d8299;
  --ink:#182e50;--muted:#516987;--line:#c7d5e6;color-scheme:light;
  font-size:14px;line-height:1.5;
  box-sizing:border-box;width:min(1120px,calc(100% - 24px));max-width:none;max-height:90dvh;
  overflow:auto;padding:clamp(16px,2.6vw,30px);margin:auto;border:1px solid var(--line);border-radius:18px;
  background:var(--surface);color:var(--ink);box-shadow:0 22px 100px #0007;text-align:left;
  font: 14px/1.5 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
#sr-coach-positions[data-theme="dark"] { --accent:#ffad63;--cp-orange:#ff913d;--surface:#131e34;--surface2:#1e2d48;--cp-surface:#1a2943;--cp-rail:#94a7bd;--ink:#f5f7fc;--muted:#aebfdb;--line:#3b506d;color-scheme:dark; }
#sr-coach-positions:not([open]) { display:none; }
#sr-coach-positions::backdrop { background:#071022bf; }
#sr-coach-positions *, #sr-coach-positions *::before, #sr-coach-positions *::after { box-sizing:border-box; }
#sr-coach-positions button,#sr-coach-positions input,#sr-coach-positions select { font-family:inherit; }
#sr-coach-positions button { -webkit-appearance:none;appearance:none; }
#sr-coach-positions button:focus-visible,#sr-coach-positions input:focus-visible,#sr-coach-positions select:focus-visible { outline:2px solid var(--cp-orange);outline-offset:2px; }
#sr-coach-positions h2 { margin:0;font-size:clamp(24px,4vw,32px);line-height:1.2;letter-spacing:-.7px; }
#sr-coach-positions h3,#sr-coach-positions h4 { color:var(--ink);margin:0; }
#sr-coach-positions h4 { font-size:17px; }
#sr-coach-positions .sr-cp-meta { margin:5px 0 0;font-size:12px;color:var(--muted);line-height:1.5; }
.sr-cp-head { display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:22px; }
.sr-cp-close,.sr-cp-arrow,.sr-cp-button { color:var(--accent);background:var(--surface2);border:1px solid var(--cp-orange);border-radius:10px;cursor:pointer;font-weight:750; }
.sr-cp-button { color:#1c160f;background:#ff9a4c;border-color:#ff9a4c;box-shadow:0 3px 8px #c9672333; }
.sr-cp-button:not(:disabled):hover { color:#1c160f;background:#ffb36c; }
.sr-cp-close { background:transparent; }
.sr-cp-arrow:not(:disabled):hover { background:#f0783125; }
.sr-cp-close,.sr-cp-arrow { min-width:40px;height:40px;display:inline-grid;place-items:center;font-size:22px;line-height:1;padding:0; }
.sr-cp-close:hover,.sr-cp-arrow:hover { border-color:var(--accent);color:var(--accent); }
.sr-cp-button { padding:12px 18px;font-size:13px;font-weight:700;min-height:44px;white-space:nowrap; }
.sr-cp-arrow:disabled,.sr-cp-button:disabled { opacity:.6;cursor:default; }
.sr-cp-controls { display:grid;grid-template-columns:minmax(130px,1fr) minmax(180px,2.2fr) auto;align-items:end;gap:12px; }
.sr-cp-controls label { display:flex;flex-direction:column;gap:7px;color:var(--muted);font-size:12px;font-weight:700;min-width:0; }
.sr-cp-controls input,.sr-cp-controls select,.sr-cp-navigation select { box-sizing:border-box;min-width:0;width:100%;min-height:44px;padding:10px 12px;border:1px solid var(--line);border-radius:9px;background:var(--cp-surface);color:var(--ink);font:inherit;font-size:14px; }
#sr-coach-positions .sr-cp-warning { display:flex;gap:10px;align-items:flex-start;border:1px solid #b7803d;border-radius:9px;background:#e6a74712;color:var(--ink);padding:11px 13px;font-size:12px;line-height:1.6;margin:16px 0 8px; }
.sr-cp-warning::before { content:'!';display:inline-grid;place-items:center;border:1px solid #d6a34f;color:#d6a34f;font-weight:800;font-size:12px;min-width:20px;height:20px;border-radius:50%; }
#sr-coach-positions .sr-cp-status { color:var(--muted);font-size:11px;line-height:1.5;margin:9px 0 18px; }
.sr-cp-journey { display:grid;gap:5px;padding:16px 18px;background:var(--cp-surface);border:1px solid var(--line);border-radius:12px;margin:0 0 16px;border-left:3px solid var(--cp-orange); }
.sr-cp-summary { display:flex;align-items:center;gap:10px;flex-wrap:wrap; }
.sr-cp-summary h3 { font-size:clamp(19px,3vw,26px);line-height:1.25;font-weight:800; }
.sr-cp-train-number { color:#fff;background:#a94432;padding:5px 9px;border-radius:6px;font-weight:800;font-size:13px;font-variant-numeric:tabular-nums; }
.sr-cp-route { display:flex;gap:10px;align-items:center;font-weight:750;font-size:14px;flex-wrap:wrap; }
.sr-cp-route-arrow { color:var(--accent); }
.sr-cp-formation { border:1px solid var(--line);border-radius:14px;overflow:hidden; }
.sr-cp-formation-tools { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 17px;flex-wrap:wrap; }
.sr-cp-navigation { display:flex;align-items:center;gap:6px;min-width:0; }
.sr-cp-navigation select { width:160px;min-height:40px;font-size:12px; }
.sr-cp-track { margin:0 12px 12px;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--cp-surface); }
.sr-cp-direction { display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 14px;color:var(--muted);font-size:11px;font-weight:700;border-bottom:1px solid var(--line); }
.sr-cp-rake { overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;scrollbar-color:var(--cp-orange) transparent;overscroll-behavior-inline:contain; }
.sr-cp-train-line { display:flex;align-items:stretch;gap:0;min-width:100%;width:max-content;padding:10px 12px 13px;position:relative; }
.sr-cp-train-line::before { content:'';position:absolute;left:0;right:0;top:130px;height:10px;
  background:linear-gradient(var(--cp-rail),var(--cp-rail)) top/100% 3px no-repeat,
    linear-gradient(#62666c,#62666c) bottom/100% 2px no-repeat,
    repeating-linear-gradient(90deg,transparent 0 10px,#6c767d88 10px 19px,transparent 19px 27px);
  opacity:.7;
}
#sr-coach-positions .sr-cp-vehicle {
  --coach-red:#ac3429;--coach-mid:#d04437;--coach-band:#ddd9d0;--coach-lower:#9ea5a8;--coach-window:#142638;
  appearance:none;position:relative;flex:none;width:184px;display:flex;flex-direction:column;align-items:center;gap:0;isolation:isolate;
  border:0;border-radius:8px;padding:4px 4px 8px;margin:0;background:none;color:var(--ink);font:inherit;cursor:pointer;box-shadow:none;transform:none;
}
#sr-coach-positions .sr-cp-vehicle:hover,#sr-coach-positions .sr-cp-vehicle[aria-pressed=true] { background:#f0783120;box-shadow:inset 0 0 0 1.5px var(--cp-orange); }
#sr-coach-positions .sr-cp-vehicle:focus-visible { outline:2px solid var(--cp-orange);outline-offset:-2px; }
.sr-cp-marker { display:inline-flex;align-items:center;justify-content:center;height:19px;color:var(--muted);font-size:9px;font-weight:750;letter-spacing:.055em; }
.sr-cp-vehicle[aria-pressed=true] .sr-cp-marker { color:var(--accent); }
.sr-cp-illustration { position:relative;display:block;width:174px;height:98px;flex:none;margin-top:4px; }
.sr-cp-roof { position:absolute;top:9px;left:4px;right:4px;height:17px;border-radius:50% 50% 2px 2px / 60% 60% 2px 2px;
  background:linear-gradient(#aeb5b8 0%,#e3e6e7 28%,#7b858f 100%);box-shadow:inset 0 1px 0 #fff9,0 1px 2px #0006;z-index:1; }
.sr-cp-shell { position:absolute;top:22px;left:2px;right:2px;height:54px;border:1px solid #424755;border-radius:4px 4px 7px 7px;z-index:2;
  background:linear-gradient(180deg,var(--coach-red) 0%,var(--coach-mid) 12%,var(--coach-mid) 69%,var(--coach-lower) 70%,#727b84 98%);
  box-shadow:inset 0 2px 1px #ffffff3b,inset 0 -3px 2px #0003;overflow:hidden; }
.sr-cp-belt { position:absolute;left:0;right:0;height:4px;top:32px;background:var(--coach-band);box-shadow:0 1px 0 #0003; }
.sr-cp-door { position:absolute;top:5px;bottom:5px;width:12px;background:linear-gradient(90deg,#a0a5a9,var(--coach-red));border:1px solid #45474a;border-radius:2px; }
.sr-cp-door.left { left:4px; }.sr-cp-door.right { right:4px; }
.sr-cp-door::before { content:'';position:absolute;top:4px;left:2px;right:2px;height:10px;border:1px solid #778892;border-radius:2px;background:#293646; }
.sr-cp-door::after { content:'';position:absolute;top:22px;right:1px;height:8px;width:2px;background:#e3e3db;border-radius:1px; }
.sr-cp-windows { position:absolute;top:7px;left:21px;right:21px;height:19px;display:flex;align-items:stretch;gap:3px; }
.sr-cp-windows i { flex:1;border:1px solid #b9c1c4;border-radius:3px;background:linear-gradient(150deg,#779aae 0 14%,#243648 23% 70%,#466172 71% 85%,#142638 90%);box-shadow:0 1px 2px #0006; }
.sr-cp-windows i.barred { background:repeating-linear-gradient(0deg,#20374b 0 3px,#9cabb8 3px 4px); }
.sr-cp-body-mark { position:absolute;bottom:5px;left:20px;right:20px;color:#f8f8f4;font-size:7px;line-height:1;text-align:center;font-weight:800;letter-spacing:.1em;text-shadow:0 1px 1px #292f35; }
.sr-cp-chassis { position:absolute;top:75px;left:3px;right:3px;height:7px;background:#42484f;border-radius:1px 1px 3px 3px;z-index:1; }
.sr-cp-chassis::before { content:'';position:absolute;left:38%;right:38%;height:10px;top:1px;border-radius:2px;background:#313a45;box-shadow:0 1px 0 #0007; }
.sr-cp-bogie { display:flex;position:absolute;top:4px;width:31px;height:13px;align-items:center;justify-content:space-between;background:#4d535a;border:1px solid #272e36;border-radius:3px; }
.sr-cp-bogie.left { left:22px; }.sr-cp-bogie.right { right:22px; }
.sr-cp-bogie i { display:block;width:12px;height:12px;background:radial-gradient(circle,#7c858b 0 2px,#3e454d 3px,#242d38 5px);border:1px solid #222831;border-radius:50%;box-shadow:0 1px 0 #0008; }
.sr-cp-coupler { position:absolute;z-index:0;width:17px;height:6px;right:-11px;top:73px;background:#454c56;border-radius:1px; }
.sr-cp-vehicle:last-child .sr-cp-coupler { display:none; }
.sr-cp-vehicle-label { display:block;font-size:18px;line-height:1.1;font-weight:800;margin-top:10px;letter-spacing:.02em; }
.sr-cp-vehicle-sub { display:block;color:var(--muted);font-size:10px;line-height:1.45;margin-top:3px;min-height:15px; }
.sr-cp-vehicle[aria-pressed=true] .sr-cp-vehicle-label { color:var(--accent); }
/* Names select illustrative liveries; the underlying coach position is unchanged. */
.sr-cp-vehicle.livery-duronto { --coach-red:#1c7356;--coach-mid:#e5c443;--coach-band:#178260;--coach-lower:#2a9775; }
.sr-cp-vehicle.livery-tejas { --coach-red:#e78128;--coach-mid:#e8b940;--coach-band:#b44b32;--coach-lower:#bf642e; }
.sr-cp-vehicle.livery-humsafar { --coach-red:#197589;--coach-mid:#287eaa;--coach-band:#79cfc3;--coach-lower:#3c6f91; }
.sr-cp-vehicle.livery-garib { --coach-red:#497b29;--coach-mid:#79a83d;--coach-band:#e0d35e;--coach-lower:#6a8b48; }
#sr-coach-positions .sr-cp-vehicle.power { --coach-red:#993c36;--coach-mid:#bd5248;--coach-band:#dfd9d0;--coach-lower:#7e8790; }
#sr-coach-positions .sr-cp-vehicle.parcel { --coach-red:#aa592c;--coach-mid:#c68b49;--coach-band:#f1c878;--coach-lower:#93989a; }
.sr-cp-vents { position:absolute;top:6px;height:23px;left:23px;right:23px;border:2px solid #b4bac0;border-radius:2px;background:repeating-linear-gradient(90deg,#2c343c 0 2px,#929ba2 2px 4px);box-shadow:inset 0 0 0 2px #48505a; }
.sr-cp-roof-vent { position:absolute;top:-2px;left:41%;right:41%;height:4px;border-radius:3px;background:#646d73; }
.sr-cp-loading-door { position:absolute;top:5px;bottom:5px;width:38px;border:1px solid #c4ac82;border-radius:2px;background:repeating-linear-gradient(0deg,#785b40 0 3px,#d2b483 3px 4px);box-shadow:inset 0 0 0 2px #7e5e42; }
.sr-cp-loading-door.one { left:26px; }.sr-cp-loading-door.two { right:26px; }
#sr-coach-positions .sr-cp-vehicle.loco { width:160px; }
.sr-cp-vehicle.loco .sr-cp-illustration { width:150px; }
.sr-cp-vehicle.loco .sr-cp-shell { top:19px;height:57px;background:linear-gradient(#e0ddd3 0 35%,#b54336 36% 52%,#f0ede1 53% 76%,#6a747b 77%);border-radius:11px 5px 6px 6px; }
.sr-cp-vehicle.loco .sr-cp-belt { display:none; }
.sr-cp-vehicle.loco .sr-cp-roof { top:9px;border-radius:9px 6px 1px 1px; }
.sr-cp-vehicle.loco .sr-cp-body-mark { color:#942c23;text-shadow:none;bottom:15px;font-size:8px;letter-spacing:.11em; }
.sr-cp-vehicle.loco.rear .sr-cp-illustration { transform:scaleX(-1); }
.sr-cp-vehicle.loco.rear .sr-cp-body-mark { transform:scaleX(-1); }
.sr-cp-cab-glass { position:absolute;top:5px;left:7px;width:22px;height:14px;border:1px solid #5f737f;border-radius:5px 2px 2px 2px;background:linear-gradient(145deg,#6a8da0 20%,#253743 25%); }
.sr-cp-loco-grille { position:absolute;top:6px;left:39px;right:12px;height:14px;border:1px solid #93989b;background:repeating-linear-gradient(90deg,#596169 0 2px,#bfc2be 2px 4px); }
.sr-cp-engine-headlight { position:absolute;top:27px;left:4px;width:6px;height:6px;background:#ffdf8c;border-radius:50%;border:1px solid #fff; }
.sr-cp-panto { position:absolute;top:-9px;left:45%;width:21px;height:12px;border:2px solid #929ca1;transform:skew(-34deg);border-bottom:0;border-right:0;z-index:1; }
.sr-cp-panto::before { content:'';position:absolute;left:-8px;top:-3px;width:26px;height:2px;background:#929ca1; }
.sr-cp-info { display:flex;align-items:center;gap:14px;padding:13px 17px;border-top:1px solid var(--line);background:var(--surface);min-height:68px; }
.sr-cp-selected-id { display:flex;flex-direction:column;align-items:center;min-width:68px;border-left:3px solid var(--cp-orange);padding:6px 10px; }
.sr-cp-selected-id strong { font-size:20px;line-height:1.1; }.sr-cp-selected-id span { color:var(--muted);font-size:11px; }
.sr-cp-selected-description { min-width:0; }.sr-cp-selected-description strong { font-size:14px; }
#sr-coach-positions .sr-cp-selected-description p { font-size:12px;line-height:1.5;color:var(--muted);margin:4px 0 0; }
@media(max-width:720px) {
  #sr-coach-positions { max-height:94dvh;padding:14px; }
  .sr-cp-controls { grid-template-columns:1fr 1fr; }.sr-cp-controls label:nth-child(2) { grid-row:2;grid-column:1/-1; }
  .sr-cp-button { grid-row:1;grid-column:2; }
  .sr-cp-formation-tools { padding:12px; }.sr-cp-navigation { width:100%; }.sr-cp-navigation select { flex:1;width:auto; }
  .sr-cp-track { margin:0 7px 8px; }.sr-cp-info { padding:10px;gap:8px; }
  .sr-cp-journey { padding:12px; }.sr-cp-head { margin-bottom:15px; }
}


@media(prefers-reduced-motion:reduce){#sr-coach-positions *{scroll-behavior:auto!important;transition:none!important;}}
`;
  root.append(stylesheet);
  document.body.append(host);
  const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
  const button=(text,cls)=>{const b=el('button',text,cls);b.type='button';return b;};
  const field=(label,control)=>{const n=el('label',label);n.append(control);return n;};
  const date=el('input');date.type='date';
  const choice=el('select');choice.disabled=true;
  const refresh=button('Refresh','sr-cp-button');
  const close=button('×','sr-cp-close');close.setAttribute('aria-label','Close coach positions');
  const dialog=el('dialog');dialog.id='sr-coach-positions';dialog.setAttribute('aria-labelledby','sr-cp-title');
  const title=el('h2','Coach position');title.id='sr-cp-title';
  const head=el('header',undefined,'sr-cp-head');
  const headText=el('div');headText.append(title,el('p','Locate your coach before boarding.','sr-cp-meta'));head.append(headText,close);
  const controls=el('div',undefined,'sr-cp-controls');controls.append(field('Journey date (IST)',date),field('Select train',choice),refresh);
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
  const livery=t=>/duronto/i.test(t.name)?'duronto':/tejas/i.test(t.name)?'tejas':/humsafar/i.test(t.name)?'humsafar':/garib\s*rath/i.test(t.name)?'garib':'standard';
  // Stylised rolling-stock side profiles, using CSS instead of raster artwork.
  // Decorative geometry is deliberately separate from the actual saved IDs/order.
  function vehicle(v,train){
    const kind=v.engine?'loco':v.code==='EOG'?'power':v.code==='HCPV'?'parcel':'passenger';
    const item=button('', 'sr-cp-vehicle '+kind+' livery-'+livery(train)+(v.rear?' rear':''));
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
      shell.append(el('span',undefined,'sr-cp-door left'),el('span',undefined,'sr-cp-vents'),el('span',undefined,'sr-cp-door right'),number);
      roof.append(el('span',undefined,'sr-cp-roof-vent'));
    }else if(kind==='parcel'){
      shell.append(el('span',undefined,'sr-cp-door left'),el('span',undefined,'sr-cp-loading-door one'),el('span',undefined,'sr-cp-loading-door two'),el('span',undefined,'sr-cp-door right'),number);
    }else{
      const windows=el('span',undefined,'sr-cp-windows');
      const count=v.code==='1A'?5:v.code==='2A'?6:8;
      for(let i=0;i<count;i++)windows.append(el('i',undefined,v.code==='SL'||v.code==='2S'?'barred':''));
      shell.append(el('span',undefined,'sr-cp-door left'),windows,el('span',undefined,'sr-cp-door right'),number);
    }
    const chassis=el('span',undefined,'sr-cp-chassis');
    for(let i=0;i<2;i++){
      const bogie=el('span',undefined,'sr-cp-bogie '+(i?'right':'left'));
      bogie.append(el('i'),el('i'));chassis.append(bogie);
    }
    illustration.append(roof,shell,chassis,el('span',undefined,'sr-cp-coupler'));
    const label=el('span',v.label,'sr-cp-vehicle-label');
    const subtitle=el('span',v.engine?v.name:v.code==='EOG'?'Power car':v.code==='HCPV'?'Parcel van':v.name,'sr-cp-vehicle-sub');
    item.append(marker,illustration,label,subtitle);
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
    journey.append(summary,route,details);
    const section=el('section',undefined,'sr-cp-formation');
    const tools=el('div',undefined,'sr-cp-formation-tools');
    const caption=el('div');caption.append(el('h4','Train formation'),el('p','Front to rear · Select a coach for its position.','sr-cp-meta'));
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
      const ident=el('div',undefined,'sr-cp-selected-id');ident.append(el('strong',v.label),el('span',v.engine?'Locomotive':v.code));
      const description=el('div',undefined,'sr-cp-selected-description');
      description.append(el('strong',v.name),el('p',v.engine?(v.rear?'At the rear of the push-pull rake.':'At the leading end of the rake.'):'Coach '+v.position+' of '+t.coaches.length+' after the leading locomotive. '+(v.passenger?'Passenger coach.':'Not a passenger coach.')));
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
    if(!dialog.open||!date.value)return;
    const request=++sequence,day=date.value,selected=choice.value;
    refresh.disabled=true;
    if(!trains.length)status.textContent='Loading coach positions…';
    try{
      const response=await fetch('/api/public/coach-positions?'+new URLSearchParams({date:day}),{cache:'no-store'});
      if(!response.ok)throw Error('Coach positions are unavailable (HTTP '+response.status+'). Please refresh.');
      const data=await response.json();
      if(request!==sequence||!dialog.open)return;
      if(!Array.isArray(data.trains))throw Error('Unexpected coach positions response. Please refresh.');
      trains=data.trains;
      choice.replaceChildren();
      if(!trains.length){
        const empty=el('option','No trains published');empty.value='';choice.append(empty);
      }else{
        for(const t of trains){const opt=el('option',t.id+' · '+t.name);opt.value=String(t.id);choice.append(opt);}
        choice.value=trains.some(t=>String(t.id)===selected)?selected:String(trains[0].id);
      }
      choice.disabled=!trains.length;
      status.textContent=trains.length?trains.length+' published trains · Updated '+new Date(data.updatedAt||Date.now()).toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata'})+' IST':'No trains are published for this journey date.';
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
    date.value=document.getElementById('date')?.value||new Date(Date.now()+19800000).toISOString().slice(0,10);
    dialog.showModal();void load();clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)void load();},30000);
  });
  close.addEventListener('click',()=>dialog.close());
  date.addEventListener('change',()=>{reset();sequence++;refresh.disabled=false;if(date.value)void load();else status.textContent='Choose a journey date.';});
  choice.addEventListener('change',()=>{selectedVehicle='';render({force:true});content.querySelector('.sr-cp-rake')?.scrollTo({left:0});});
  refresh.addEventListener('click',load);
  dialog.addEventListener('close',()=>{clearInterval(timer);sequence++;});
})();
