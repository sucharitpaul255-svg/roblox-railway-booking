// Swift Rail — Integrated Admin Portal
// Complete replacement for public/public-upgrade.js
(() => {
  'use strict';
  if (window.__swiftIntegratedAdmin) return;
  window.__swiftIntegratedAdmin = true;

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
    #sr-panel { color:#193456; font:14px system-ui,sans-serif; }
    #sr-panel * { box-sizing:border-box; }
    #sr-panel .sr-layout { display:grid; grid-template-columns:175px minmax(0,1fr); gap:18px; }
    #sr-panel .sr-nav { display:flex; flex-direction:column; gap:7px; }
    #sr-panel button { cursor:pointer; border:1px solid #dbb89c; padding:9px 12px; border-radius:9px; background:#fff1e3; color:#193456; font:600 13px system-ui; }
    #sr-panel button:disabled { cursor:not-allowed; opacity:.5; }
    #sr-panel button.selected,#sr-panel button.primary { background:#153965; border-color:#153965; color:#fff; }
    #sr-panel button.danger { background:#ae2926; border-color:#ae2926; color:#fff; }
    #sr-panel .sr-nav button { text-align:left; }
    #sr-panel .sr-card { margin:10px 0; border:1px solid #dfc6ad; border-radius:12px; background:#fff0df; padding:13px; }
    #sr-panel .sr-actions { display:flex; gap:8px; flex-wrap:wrap; margin:12px 0; align-items:center; }
    #sr-panel .sr-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:10px; }
    #sr-panel .sr-field { display:flex; flex-direction:column; gap:5px; margin:8px 0; font-size:12px; font-weight:650; }
    #sr-panel .sr-field input,#sr-panel .sr-field select,#sr-panel .sr-field textarea { width:100%; min-width:0; padding:10px; border-radius:8px; border:1px solid #c8a989; background:#fffaf4; color:#193456; font:14px system-ui; }
    #sr-panel .sr-field input[type=checkbox] { width:auto; }
    #sr-panel .sr-field textarea { min-height:80px; }
    #sr-panel .sr-note { color:#60738a; font-size:12px; }
    #sr-panel .sr-error { color:#961e22; background:#ffe9e7; padding:10px; border-radius:8px; margin:10px 0; }
    #sr-panel .sr-good { color:#17633d; background:#e6f9ed; padding:10px; border-radius:8px; margin:10px 0; }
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
    #sr-panel .sr-dm-status {white-space:pre-wrap;overflow-wrap:anywhere}
  `;
  document.head.append(css);

  let session = null;
  let catalog = null;
  let limits = {};
  let coachTypes = {};
  let coachPlans = {};
  let activeTab = 'overview';
  let version = 0;

  function error(e) {
    console.error('Swift Rail Admin:', e);
    const target = $('sr-content');
    if (target) target.prepend(el('p', e?.message || String(e), 'sr-error'));
  }
  const btn = (label, task, cls = '') => {
    const b = el('button', label, cls);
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
    const wrapper = el('label', label, 'sr-field');
    const input = el(kind === 'textarea' ? 'textarea' : kind === 'select' ? 'select' : 'input');
    if (!['textarea', 'select'].includes(kind)) input.type = kind;
    if (kind === 'checkbox') input.checked = !!value;
    else if (kind !== 'select') input.value = value ?? '';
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

  async function api(url, method = 'GET', data) {
    const response = await fetch(url, {
      method, cache: 'no-store', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': session?.csrf || '' },
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    let result;
    try { result = await response.json(); }
    catch { throw Error(`Server returned HTTP ${response.status} instead of JSON.`); }
    if (!response.ok) throw Error(result.error || `Request failed (${response.status}).`);
    return result;
  }
  async function refreshCatalog() {
    const [nextCatalog, nextLimits, types, plans] = await Promise.all([
      api('/api/admin/catalog'), api('/api/admin/train-limits'),
      api('/api/coach-types'), api('/api/admin/coach-plans')
    ]);
    catalog = nextCatalog;
    limits = nextLimits.limits || {};
    coachTypes = types.types || {};
    coachPlans = plans.plans || {};
  }
  const stations = () => (catalog.stations || []).map(s => ({ value:s.name, label:s.name }));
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
  const tabs = [
    ['overview','Overview'], ['stations','Stations'], ['trains','Trains'],
    ['destinations','Destinations'], ['faqs','FAQs'], ['settings','Settings'],
    ['bookings','All Bookings'], ['pending','Pending Approvals'],
    ['booking-status','Booking OPEN/CLOSED'], ['auto-confirm','Emergency Auto Confirm'],
    ['audit','Audit Log']
  ];
  function nav() {
    const target = $('sr-nav');
    if (!target) return;
    target.replaceChildren(...tabs.map(([id, name]) => btn(name, () => changeTab(id), id === activeTab ? 'selected' : '')));
  }
  function page(title) {
    const target = $('sr-content');
    if (!target) return null;
    target.replaceChildren(el('h3', title));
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
        case 'bookings': return await bookings(false, request);
        case 'pending': return await bookings(true, request);
        case 'booking-status': return await bookingStatus(request);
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
    out.append(el('p','Manage website content, pending ticket approvals, train-wide booking quotas and staff seat assignment in one Admin Portal.','sr-note'));
    out.append(row(
      btn('Pending Approvals', () => changeTab('pending'), 'primary'),
      btn('Manage Trains', () => changeTab('trains')),
      btn('Booking Status', () => changeTab('booking-status'))
    ));
    out.append(btn('Export Catalog Backup', () => {
      const u = URL.createObjectURL(new Blob([JSON.stringify(catalog,null,2)],{type:'application/json'}));
      const a = el('a'); a.href=u; a.download='SwiftRail-catalog.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(u),15000);
    }));
  }
  function collection(kind) {
    const out = page(`Manage ${kind}`);
    const items = catalog[kind] || [];
    out.append(row(
      btn('Add New', () => editItem(kind,-1), 'primary'),
      btn(`Remove ALL ${kind}`, async () => {
        const phrase=`REMOVE ALL ${kind.toUpperCase()}`;
        if (prompt(`Type ${phrase} to remove every ${kind} entry:`) !== phrase) return;
        await api(`/api/admin/remove-all-${kind}`,'POST',{confirm:phrase});
        await refreshCatalog(); collection(kind);
      }, 'danger')
    ));
    out.append(el('p',`${items.length} entries`,'sr-note'));
    items.forEach((item,index) => {
      const card = el('div',undefined,'sr-card');
      card.append(el('strong',item.name||item.title||item.question||item.id||'Item'));
      if (kind === 'trains') card.append(el('p',`${item.id} • ${item.from} → ${item.to} • ${item.departure}–${clock(item.departure,item.minutes)} • Max ${limits[item.id] ?? 10} bookings per date`,'sr-note'));
      if (kind === 'stations') card.append(el('p',`${item.code} • ${item.fullName}`,'sr-note'));
      card.append(row(
        btn('Edit',()=>editItem(kind,index)),
        btn('Remove',async()=>{
          if (!confirm(`Remove ${item.name||item.title||item.question||'this item'}?`)) return;
          const next=await api('/api/admin/catalog');
          next[kind].splice(index,1);
          await api('/api/admin/catalog','PUT',next);
          await refreshCatalog(); collection(kind);
        },'danger')
      ));
      out.append(card);
    });
  }
  function editItem(kind,index) {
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
        const next=await api('/api/admin/catalog');
        if (index<0) next[kind].push(updated); else next[kind][index]=updated;
        await api('/api/admin/catalog','PUT',next);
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
  function trainEditor(index) {
    const existing = index < 0 ? null : catalog.trains[index];
    const initial = existing || {
      id:'', name:'', from:catalog.stations?.[0]?.name||'',
      to:catalog.stations?.[1]?.name||'',departure:'09:00',minutes:120,
      capacity:72,classes:['SL'],active:true
    };
    const out=page(index<0?'Add Train':'Edit Train');
    const form=el('form');
    const id=field('Train Number',initial.id);
    const name=field('Train Name',initial.name);
    id.input.required=true;name.input.required=true;
    if(existing)id.input.readOnly=true;
    const from=selectField('Departure Station',stations(),initial.from);
    const to=selectField('Arrival Station',stations(),initial.to);
    const departure=field('Departure Time',initial.departure,'time');
    const arrival=field('Arrival Time',clock(initial.departure,initial.minutes),'time');
    departure.input.required=true;arrival.input.required=true;
    const max=field('Total Bookings Per Train (per journey date)',limits[initial.id]??10,'number');
    max.input.min='1';max.input.max='10000';max.input.required=true;
    const active=selectField('Service Active',[
      {value:'true',label:'Yes'},{value:'false',label:'No'}
    ],String(!!initial.active));
    form.append(grid(id.wrapper,name.wrapper,from.wrapper,to.wrapper,departure.wrapper,arrival.wrapper,max.wrapper,active.wrapper));
    form.append(el('h3','Coach Composition • Auto-numbered'));
    form.append(el('p','Enter the number of coaches for each class. Example: 3AC = 5 → B1–B5, Sleeper = 10 → S1–S10. Choose the actual rake variant; berth capacities differ between ICF and LHB.','sr-note'));
    const composition=el('div',undefined,'sr-grid');
    const saved=new Map((coachPlans[initial.id]||[]).map(x=>[x.code,x]));
    const controls={};
    const previewCount=()=>{
      for(const [code,control] of Object.entries(controls)){
        const count=Number(control.count.value)||0;
        const type=coachTypes[code],variant=type.variants[Number(control.variant.value)];
        const ids=Array.from({length:Math.min(count,30)},(_,i)=>`${type.prefix}${i+1}`);
        control.preview.textContent=count
          ? `${ids.join(' · ')}  |  ${variant[1]} seats/coach • ${count*variant[1]} physical places`
          : 'No coaches selected';
      }
    };
    for(const [code,type] of Object.entries(coachTypes)){
      const prior=saved.get(code);
      const card=el('div',undefined,'sr-card sr-coach-card');
      card.append(el('strong',`${type.name} (${code}) — ${type.prefix}1…`));
      const count=field('Number of coaches',prior?.count||0,'number');
      count.input.min='0';count.input.max='30';count.input.step='1';
      const variation=selectField('Coach design / capacity',type.variants.map((v,i)=>({value:i,label:v[0]+` • ${v[1]} seats`})),prior?.variant||0);
      const preview=el('p','','sr-coach-preview');
      controls[code]={count:count.input,variant:variation.input,preview};
      count.input.addEventListener('input',previewCount);
      variation.input.addEventListener('change',previewCount);
      card.append(count.wrapper,variation.wrapper,preview);
      composition.append(card);
    }
    form.append(composition);
    previewCount();
    form.append(el('p','Coach IDs and berth types are generated automatically. For coach-specific deviations or unusual tourist rakes, check the actual rake chart before using the preset.','sr-note'));
    const save=el('button','Save Train & Coach Composition','primary');save.type='submit';
    form.append(row(save,btn('Back',()=>changeTab('trains'))));
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(save.disabled)return;save.disabled=true;
      try{
        if(!from.input.value||!to.input.value||from.input.value===to.input.value)throw Error('Choose two different stations.');
        if(!departure.input.value||!arrival.input.value||departure.input.value===arrival.input.value)throw Error('Enter different departure and arrival times.');
        const quota=Number(max.input.value);
        if(!Number.isInteger(quota)||quota<1||quota>10000)throw Error('Total bookings must be 1–10,000.');
        const plan=Object.entries(controls).map(([code,c])=>({code,count:Number(c.count.value),variant:Number(c.variant.value)})).filter(x=>x.count>0);
        if(!plan.length)throw Error('Select at least one reserved coach.');
        if(plan.some(x=>!Number.isInteger(x.count)||x.count<1||x.count>30))throw Error('Each coach count must be between 0 and 30.');
        if(plan.reduce((n,x)=>n+x.count,0)>100)throw Error('Maximum 100 coaches per train.');
        const next={...initial,id:id.input.value.trim(),name:name.input.value.trim(),from:from.input.value,to:to.input.value,departure:departure.input.value,active:active.input.value==='true'};
        const result=await api('/api/admin/train-with-limit','PUT',{train:next,originalId:existing?.id||null,arrival:arrival.input.value,maxBookings:quota,revision:catalog.revision,coachPlan:plan});
        await refreshCatalog();
        collection('trains');
      }catch(e){error(e);}finally{save.disabled=false;}
    });
    out.append(form);
  }
  function settings() {
    const out=page('Website Settings');
    const form=el('form');
    const controls={};
    for(const [key,value] of Object.entries(catalog.settings||{})) {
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
      image.input.addEventListener('change',()=>{
        if(imageIsSafe(image.input.value.trim()))cover.src=image.input.value.trim();
      });
      const upload=field('Upload photo','', 'file');
      upload.input.accept='image/png,image/jpeg,image/webp';
      card.append(upload.wrapper);
      upload.input.addEventListener('change',()=>{
        const file=upload.input.files?.[0];if(!file)return;
        if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>750000){
          error(Error('Please choose a PNG, JPEG or WebP image under 750 KB.'));return;
        }
        const reader=new FileReader();
        reader.onload=()=>{image.input.value=reader.result;cover.src=reader.result;};
        reader.readAsDataURL(file);
      });
      const saveImage=btn('Save Destination Image',async()=>{
        const value=image.input.value.trim();
        if(value && !imageIsSafe(value))throw Error('Use an HTTPS image URL or upload a PNG/JPEG/WebP file.');
        saveImage.disabled=true;
        try{
          const latest=await api('/api/admin/catalog');
          if(!latest.destinations?.[index])throw Error('Destination changed. Refresh this settings page.');
          latest.destinations[index].image=value;
          await api('/api/admin/catalog','PUT',latest);
          await refreshCatalog();
          const info=el('p','Saved successfully. Refresh the public website to display the new cover image.','sr-good');
          card.append(info);
        }finally{saveImage.disabled=false;}
      },'primary');
      card.append(row(saveImage,btn('Remove Image',async()=>{
        if(!confirm('Remove this destination cover image and restore the default background?'))return;
        const latest=await api('/api/admin/catalog');
        if(!latest.destinations?.[index])throw Error('Destination changed. Refresh Settings.');
        latest.destinations[index].image='';
        await api('/api/admin/catalog','PUT',latest);
        await refreshCatalog();
        settings();
      })));
      out.append(card);
    }

    // DM diagnostics are deliberate, visible, and never expose the bot token.
    out.append(el('h3','Discord Bot • Direct Message Diagnostics'));
    out.append(el('p','The bot attempts a DM when a request is received, confirmed, rejected or cancelled. Discord can refuse messages if a recipient has disabled DMs or blocked the bot.','sr-note'));
    const dmInfo=el('p','Use Test DM to check your own account.','sr-dm-status sr-note');
    const dmHistory=el('div');
    out.append(row(
      btn('Send Test DM to My Discord',async()=>{
        dmInfo.textContent='Sending a test DM…';
        const response=await api('/api/admin/test-dm','POST',{});
        dmInfo.textContent=(response.delivered?'✅ ':'⚠ ') + response.message + (response.hint?'\n'+response.hint:'');
        dmInfo.className='sr-dm-status '+(response.delivered?'sr-good':'sr-error');
      },'primary'),
      btn('View Recent DM Results',async()=>{
        const results=await api('/api/admin/dm-diagnostics');
        dmHistory.replaceChildren();
        for(const item of results.entries||[]){
          dmHistory.append(el('p',`${item.delivered?'✅':'❌'} ${item.kind} ${item.pnr||''} • ${item.at} • ${item.detail}`,'sr-note'));
        }
        if(!results.entries?.length)dmHistory.append(el('p','No DM attempts logged yet.','sr-note'));
      })
    ),dmInfo,dmHistory);
  }
  async function bookings(pending,request) {
    page(pending?'Pending Approvals':'All Bookings').append(el('p','Loading bookings…','sr-note'));
    const list=await api(pending?'/api/admin/pending':'/api/admin/bookings');
    if(request!==version) return;
    const out=page(pending?'Pending Approvals':'All Bookings');
    out.append(row(btn('Refresh',()=>changeTab(pending?'pending':'bookings')),btn('Emergency Auto Confirm',()=>changeTab('auto-confirm'),'danger')));
    if(!list.length) {out.append(el('p','No bookings found.','sr-note'));return;}
    for(const b of list) {
      const card=el('div',undefined,'sr-card');
      card.append(el('strong',`${b.pnr} • ${b.passenger} • ${b.status}`),el('p',`${b.trainName} • ${b.from} → ${b.to} • ${b.date} • ${b.coach}`,'sr-note'));
      if(b.status==='Pending') card.append(row(btn('Select Seat / Confirm',()=>allocate(b.pnr),'primary'),btn('Reject',()=>rejectBooking(b.pnr),'danger')));
      if(b.status==='Confirmed') card.append(el('p',`Coach ${b.coachNumber||1}, Seat ${b.seat}`,'sr-note'));
      out.append(card);
    }
  }
  async function allocate(pnr) {
    const request=++version;
    page(`Seat Allocation • ${pnr}`).append(el('p','Loading live coach/berth map…','sr-note'));
    const data=await api(`/api/admin/seat-map?pnr=${encodeURIComponent(pnr)}`);
    if(request!==version)return;
    const out=page(`Manual Seat Allocation • ${pnr}`);
    if(!data.coaches.length){out.append(el('p','No coaches configured for this class. Edit the train composition first.','sr-error'),btn('Back',()=>changeTab('pending')));return;}
    out.append(el('p',`Class: ${data.className}. Choose the exact coach code (B1, S5, M2, etc.) and an available berth. Occupied seats are disabled.`,'sr-note'));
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
    out.append(row(
      btn('Confirm Coach + Seat',async()=>{
        if(!picked)throw Error('Choose a free berth first.');
        await api(`/api/admin/tickets/${pnr}/confirm`,'POST',{coachId:chooser.input.value,seat:picked});
        await changeTab('pending');
      },'primary'),
      btn('Reject',()=>rejectBooking(pnr),'danger'),
      btn('Back',()=>changeTab('pending'))
    ));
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
    const s=await api('/api/booking-status'); if(request!==version)return;
    const out=page('Booking OPEN/CLOSED');
    out.append(el('p',s.open?'🟢 Booking OPEN':'🔴 Booking CLOSED',s.open?'sr-good':'sr-error'));
    out.append(btn(s.open?'Close Bookings':'Open Bookings',async()=>{
      await api('/api/admin/booking-status','PUT',{open:!s.open});
      await changeTab('booking-status');
    },s.open?'danger':'primary'));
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
      card.append(el('strong',r.action),el('p',`${r.at} • Actor ${r.actor}`,'sr-note')); out.append(card);
    }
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
})();
