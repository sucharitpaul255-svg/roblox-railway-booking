(() => {
  'use strict';
  const launch=document.getElementById('coachPositionsButton');
  if(!launch)return;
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
  dialog.append(head,controls,warning,status,content);document.body.append(dialog);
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
    reset();date.value=document.getElementById('date')?.value||new Date(Date.now()+19800000).toISOString().slice(0,10);
    dialog.showModal();void load();clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)void load();},30000);
  });
  close.addEventListener('click',()=>dialog.close());
  date.addEventListener('change',()=>{reset();sequence++;refresh.disabled=false;if(date.value)void load();else status.textContent='Choose a journey date.';});
  choice.addEventListener('change',()=>{selectedVehicle='';render({force:true});content.querySelector('.sr-cp-rake')?.scrollTo({left:0});});
  refresh.addEventListener('click',load);
  dialog.addEventListener('close',()=>{clearInterval(timer);sequence++;});
})();
