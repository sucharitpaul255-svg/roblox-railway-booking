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
        if (!confirm(`REMOVE ALL ${kind.toUpperCase()}? This will permanently remove every ${kind} entry from the website. Existing tickets will be preserved.`)) return;
        if (!confirm(`FINAL CONFIRMATION: Delete all ${kind} now?`)) return;
        const response = await api(`/api/admin/remove-all-${kind}`,'POST',{confirm:phrase});
        if (!response.ok) throw Error('Server did not confirm the removal.');
        await refreshCatalog();
        await repaintDestinations();
        collection(kind);
        showMessage($('sr-content'), `All ${kind} removed successfully.`, true);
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
          await refreshCatalog(); await repaintDestinations(); collection(kind);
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
    // Only a configured Discord guild role can use Duty Pass. The backend
    // verifies membership against Discord for every booking request.
    const roleCard=el('div',undefined,'sr-card');
    roleCard.append(el('h3','Duty Pass / Staff Role Security'));
    roleCard.append(el('p','Yahan Discord Staff Role ID daalo. Sirf is exact role ke members Duty Pass quota book kar sakte hain. Blank = Duty Pass disabled. Admin hona alone permission nahi dega.','sr-note'));
    const roleInput=field('Discord Staff Role ID','');
    roleInput.input.placeholder='Example: 1234567890123456789';
    roleInput.input.inputMode='numeric';
    roleInput.input.maxLength=22;
    roleCard.append(roleInput.wrapper);
    const roleFeedback=el('p','','sr-note');
    roleCard.append(roleFeedback);
    const roleSave=btn('Save Duty Pass Role',async()=>{
      const id=roleInput.input.value.trim();
      if(id && !/^\d{16,22}$/.test(id))throw Error('Enter a valid Discord role ID, or leave empty to disable.');
      roleSave.disabled=true;
      try {
        const saved=await api('/api/admin/duty-pass-role','PUT',{roleId:id});
        roleFeedback.textContent=saved.configured?'Staff role saved. Server-side check active.':'Duty Pass quota disabled.';
        roleFeedback.className='sr-good';
      } finally {roleSave.disabled=false;}
    },'primary');
    roleCard.append(row(roleSave));
    out.append(roleCard);
    api('/api/admin/duty-pass-role').then(d=>{
      if(roleInput.input.isConnected){
        roleInput.input.value=d.roleId||'';
        roleFeedback.textContent=d.configured?'Current role security is enabled.':'No role selected. Duty Pass is disabled.';
      }
    }).catch(e=>{if(roleFeedback.isConnected)roleFeedback.textContent='Could not load role setting: '+e.message;});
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

  const safeText = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safePhoto = value => typeof value === 'string' && (
    /^https:\/\/[^\s<>"']{1,2000}$/.test(value) ||
    (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) && value.length <= 1100000)
  );

  let latestCoverCatalog = [];
  async function repaintDestinations(source) {
    const publicData = source || await fetch('/api/catalog',{cache:'no-store',credentials:'same-origin'})
      .then(async r => { if(!r.ok)throw Error('Public catalog could not refresh.');return r.json(); });
    const holder = document.querySelector('.destination-grid');
    if (!holder) return;
    latestCoverCatalog = publicData.destinations || [];
    // Always re-render the list, including when all destinations were removed.
    holder.replaceChildren();
    for (const destination of publicData.destinations || []) {
      const index = holder.children.length;
      const card = el('button');
      card.type = 'button';
      card.className = `destination ${/^(coast|desert|city|river)$/.test(destination.style) ? destination.style : 'coast'}`;
      card.dataset.routeIndex = String(index);
      const scene = el('span','↗','destination-scene');
      const top = el('span',undefined,'destination-top');
      top.append(document.createTextNode(destination.tag || ''),el('b','↗'));
      const bottom = el('span',undefined,'destination-bottom');
      const start = el('small',`FROM ${String(destination.from||'').toUpperCase()} TO`);
      bottom.append(start,el('strong',destination.title||''),el('span',destination.subtitle||''));
      card.append(scene,top,bottom);
      if(safePhoto(destination.image)){
        card.style.setProperty('--sr-cover',`url("${destination.image}")`);
        card.classList.add('sr-photo-card','has-image');
      }
      card.addEventListener('click',()=>{
        const from=$('from'),to=$('to');
        if(from)from.value=destination.from;
        if(to)to.value=destination.to;
        if(typeof window.hints === 'function')window.hints();
        $('searchForm')?.requestSubmit();
      });
      holder.append(card);
    }
  }

  // app.js may finish its async initialization after this script and replace
  // the cards. Keep saved covers applied without rebinding click handlers.
  const destinationContainer = document.querySelector('.destination-grid');
  if (destinationContainer) {
    new MutationObserver(() => {
      for (const card of destinationContainer.querySelectorAll('[data-route-index]')) {
        const item = latestCoverCatalog[Number(card.dataset.routeIndex)];
        if (item && safePhoto(item.image)) {
          card.style.setProperty('--sr-cover', `url("${item.image}")`);
          card.classList.add('sr-photo-card','has-image');
        } else {
          card.classList.remove('sr-photo-card');
          card.style.removeProperty('--sr-cover');
        }
      }
    }).observe(destinationContainer, {childList:true});
  }
  // Set public-facing destination photo styles on initial load, too.
  void repaintDestinations().catch(e => console.warn('Swift destination covers:',e.message));

  const wField = (label,id,value='',type='text',extra='') =>
    `<label class="srw-field" for="${id}">${label}<input id="${id}" type="${type}" value="${safeText(value)}" ${extra}></label>`;
  const wSelect = (label,id,items,current='') =>
    `<label class="srw-field" for="${id}">${label}<select id="${id}" required>${items.map(o=>`<option value="${safeText(o)}" ${current===o?'selected':''}>${safeText(o)}</option>`).join('')}</select></label>`;

  // This wizard supersedes the old app.js passenger form, even when the old
  // frontend is still cached. A real server-side captcha + demo token is used.
  async function bookingWizard(train) {
    const user = await fetch('/api/me',{credentials:'same-origin',cache:'no-store'}).then(r=>r.json());
    if(!user.user){ window.location.href='/auth/discord'; return; }
    if(train.quota==='DP'){
      const r=await fetch('/api/duty-pass-eligibility',{credentials:'same-origin',cache:'no-store'});
      const permission=await r.json();
      if(!r.ok || !permission.eligible)throw Error('Duty Pass quota sirf configured Discord Staff Role wale users ke liye hai. Admin Portal → Settings mein role set karna hoga.');
    }
    if(train.quota==='TQ'){
      // Swift Rail custom virtual Tatkal window: final 24 hours (IST).
      const depart=Date.parse(`${train.date}T${train.departure}:00+05:30`);
      const remaining=depart-Date.now();
      if(!Number.isFinite(remaining)||remaining<=0||remaining>86400000)
        throw Error('Swift Rail Tatkal booking sirf train departure se 24 hours pehle open hoti hai (IST). Abhi General quota select karo.');
    }
    const details = {
      trainId:train.id,date:train.date,coach:train.coach,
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
    let captcha = null;
    let captchaAnswer = '';
    let busy = false;

    const writePage = (step, html, heading) => {
      const modal=$('modal');
      $('modalEyebrow').textContent='SWIFT RAIL • BOOK NOW';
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

    function detailsStep() {
      writePage(1,`<form id="srw-details-form">
        ${wField('PASSENGER DISPLAY NAME','srw-name',details.passenger||'','text','minlength="2" maxlength="40" required')}
        <div class="srw-grid">
          ${wField('AGE','srw-age',details.age??'','number','min="1" max="120" required')}
          ${wSelect('GENDER','srw-gender',['Select gender','Male','Female','Other','Prefer not to say'],details.gender)}
        </div>
        <div class="srw-grid">
          ${wSelect('CITIZENSHIP','srw-citizen',['Select citizenship','Indian','Other'],details.citizenship)}
          ${wField('ROBLOX USERNAME','srw-roblox',details.robloxUsername||'','text','pattern="[A-Za-z0-9_]{3,20}" maxlength="20" required')}
        </div>
        <div id="srw-other-country" ${details.citizenship==='Other'?'':'hidden'}>
          ${wField('COUNTRY NAME','srw-country',details.countryName||'','text','maxlength="60" placeholder="Type your country" autocomplete="country-name"')}
        </div>
        <div class="srw-grid">
          ${wField('DISCORD USERNAME','srw-discord',user.user.username,'text','readonly')}
          ${wSelect('SEAT / BERTH PREFERENCE','srw-preference',preferences,details.preference)}
        </div>
        <p class="srw-notice">Swift Rail is a Roblox roleplay railway. No Aadhaar, address, passport number, real payment details or identity document required.</p>
        <div class="srw-actions"><button class="primary" type="submit">Next → Captcha</button></div>
        </form>`,'Passenger Details');
      const countryBox=$('srw-other-country');
      const countryInput=$('srw-country');
      const syncCountry=()=>{
        const isOther=$('srw-citizen').value==='Other';
        countryBox.hidden=!isOther;
        countryInput.required=isOther;
        if(!isOther)countryInput.setCustomValidity('');
      };
      $('srw-citizen').onchange=syncCountry;
      syncCountry();
      $('srw-details-form').onsubmit=safeAction(async event=>{
        event.preventDefault();
        if(['Select gender','Select citizenship'].includes($('srw-gender').value)||['Select gender','Select citizenship'].includes($('srw-citizen').value)){
          throw Error('Please choose your gender and citizenship.');
        }
        details.passenger=$('srw-name').value.trim();
        details.age=Number($('srw-age').value);
        details.gender=$('srw-gender').value;
        details.citizenship=$('srw-citizen').value;
        details.countryName=details.citizenship==='Other' ? countryInput.value.trim() : 'India';
        if(details.citizenship==='Other' && !/^[\p{L}\p{M} .'-]{2,60}$/u.test(details.countryName))
          throw Error('Please type a valid country name.');
        details.robloxUsername=$('srw-roblox').value.trim();
        details.preference=$('srw-preference').value;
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
            writePage(3,`<p class="srw-notice">Booking request received. PNR: <strong>${safeText(ticket.pnr)}</strong>. Your status is Pending until admin confirmation. PDF is available only after confirmation.</p>`,'Request Submitted');
          }
        }catch(err){
          if(/captcha/i.test(err.message)){await captchaStep(true);message(err);}
          else message(err);
        }finally{
          busy=false;
          if($('srw-submit'))$('srw-submit').disabled=false;
        }
      });
    }
    detailsStep();
  }

  // Small inline notice appears as soon as the passenger chooses Tatkal.
  const quotaChoice=$('quota');
  if(quotaChoice){
    const hint=el('p','Swift Rail Tatkal quota sirf departure se last 24 hours mein available hai (IST).','srw-tatkal-hint');
    hint.style.cssText='color:#9A4C13;font:600 12px system-ui;margin:7px 0;';
    hint.hidden=true;
    quotaChoice.insertAdjacentElement('afterend',hint);
    const syncTatkalHint=()=>{hint.hidden=quotaChoice.value!=='TQ';};
    quotaChoice.addEventListener('change',syncTatkalHint);
    syncTatkalHint();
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
      await bookingWizard({
        ...train,coach:coachButton.dataset.coach,
        date:$('date')?.value,quota:$('quota')?.value||'GN'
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
      if(ticket?.status!=='Confirmed'){
        $('download')?.remove();
      }
      return outcome;
    };
  }
  if(typeof window.download === 'function'){
    window.download=async function(ticket){
      if(ticket?.status!=='Confirmed')throw Error('PDF is only available once staff confirms your ticket.');
      const response=await fetch(`/api/bookings/${encodeURIComponent(ticket.pnr)}/pdf`,{credentials:'same-origin',cache:'no-store'});
      if(!response.ok)throw Error('Could not download confirmed PDF ticket.');
      if(!(response.headers.get('Content-Type')||'').includes('application/pdf'))throw Error('Server did not return a PDF.');
      const url=URL.createObjectURL(await response.blob());
      const a=el('a');a.href=url;a.download=`Swift-Rail-${ticket.pnr}.pdf`;
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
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
})();
