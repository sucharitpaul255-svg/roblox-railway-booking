/* Swift Rail Seat Map entrypoint v2: isolated from legacy booking UI.
   Visible beside Book Now; all live data comes from the existing public API. */
(() => {
  'use strict';
  if (window.__swiftSeatMapEntrypointV2) return;
  window.__swiftSeatMapEntrypointV2 = true;
  document.documentElement.dataset.swiftSeatMapVersion = '2.0';

  const css = document.createElement('style');
  css.id = 'swift-seat-map-entry-style';
  css.textContent = [
    '.coach-strip .sr-map-choice.sr-seat-map-side-by-side{display:flex!important;flex-direction:row!important;align-items:stretch!important;gap:10px!important;flex:1 1 340px!important;min-width:min(100%,310px)!important;max-width:460px!important;scroll-snap-align:start!important}',
    '.coach-strip .sr-seat-map-side-by-side>.coach-tile{flex:1 1 190px!important;min-width:135px!important;width:auto!important;max-width:none!important}',
    '.coach-strip .sr-seat-map-side-by-side>.sr-map-launch{display:flex!important;align-items:center;justify-content:center;gap:5px;flex:0 0 126px!important;min-width:112px!important;border-radius:12px!important;border:2px solid #e88b4a!important;background:#fff8ee!important;color:#a34818!important;font:800 13px system-ui!important;box-shadow:0 2px 8px #a3481818;cursor:pointer!important;white-space:nowrap}',
    '.coach-strip .sr-seat-map-side-by-side>.sr-map-launch:hover,.coach-strip .sr-seat-map-side-by-side>.sr-map-launch:focus-visible{background:#ffe6cd!important;outline:2px solid #e88b4a;outline-offset:2px}',
    '.sr-seatmap-v2-dialog{position:fixed;inset:0;margin:auto;padding:0;border:0;border-radius:20px;width:min(940px,96vw);max-height:92vh;background:#fff9f0;color:#12365a;box-shadow:0 25px 90px #081b36aa;overflow:hidden;font:14px system-ui}',
    '.sr-seatmap-v2-dialog::backdrop{background:#081b37bb;backdrop-filter:blur(4px)}',
    '.sr-smv2-inner{display:flex;flex-direction:column;max-height:92vh}',
    '.sr-smv2-head{padding:19px 22px;background:linear-gradient(120deg,#0e355d,#19578b);color:white;display:flex;justify-content:space-between;gap:12px;align-items:start}',
    '.sr-smv2-head h2{font:850 24px system-ui;margin:0 0 6px}',
    '.sr-smv2-head p{font:500 12px system-ui;color:#e0ecff;margin:0}',
    '.sr-smv2-close{border:1px solid #ffffff80;background:#ffffff26;color:white;padding:9px 12px;border-radius:9px;font-weight:750;cursor:pointer}',
    '.sr-smv2-body{overflow:auto;padding:18px 22px 27px}',
    '.sr-smv2-status{font-weight:650;color:#365574;min-height:22px}',
    '.sr-smv2-types,.sr-smv2-coaches{display:flex;flex-wrap:wrap;gap:7px;margin:10px 0 14px}',
    '.sr-smv2-tab{border:1px solid #b9cbd8;background:#fff;color:#244965;padding:9px 13px;border-radius:10px;cursor:pointer;font-weight:750}',
    '.sr-smv2-tab[aria-pressed=true]{background:#154b7a;color:white;border-color:#154b7a}',
    '.sr-smv2-summary{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:12px 15px;border:1px solid #e8d8c8;border-radius:11px;background:#fff;margin:14px 0;font-weight:700}',
    '.sr-smv2-legend{display:inline-flex;align-items:center;gap:5px;font-weight:650;font-size:12px}',
    '.sr-smv2-swatch{display:inline-block;width:12px;height:12px;border-radius:3px;background:#bfead1;border:1px solid #71ba90}',
    '.sr-smv2-swatch.booked{background:#f7c7cf;border-color:#de8396}',
    '.sr-smv2-coach{border:3px solid #8b9eae;border-radius:37px;background:#f2f6fa;padding:17px clamp(10px,3vw,22px);max-width:690px;margin:0 auto}',
    '.sr-smv2-doors{display:flex;justify-content:space-between;color:#355a79;font-weight:750;font-size:11px;padding:9px 8px;background:#e5edf5;border-radius:15px;margin:0 0 12px}',
    '.sr-smv2-doors.bottom{margin:12px 0 0}',
    '.sr-smv2-cabin{padding:10px;background:white;border:1px solid #d5dfe9;border-radius:12px;margin:8px 0}',
    '.sr-smv2-cabin-title{font-size:11px;font-weight:850;color:#486883;margin:0 0 8px}',
    '.sr-smv2-rows{display:grid;grid-template-columns:minmax(0,3fr) 26px minmax(0,1.2fr);align-items:stretch;gap:8px}',
    '.sr-smv2-main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;align-content:start}',
    '.sr-smv2-side{display:grid;grid-template-columns:repeat(1,minmax(0,1fr));gap:5px;align-content:start}',
    '.sr-smv2-cabin.chair .sr-smv2-rows{grid-template-columns:minmax(0,3fr) 26px minmax(0,2fr)}',
    '.sr-smv2-cabin.chair .sr-smv2-side{grid-template-columns:repeat(2,minmax(0,1fr))}',
    '.sr-smv2-aisle{border-left:2px dashed #9aafc5;border-right:2px dashed #9aafc5;min-height:35px}',
    '.sr-smv2-seat{border-radius:8px;border:1px solid #71ba90;background:#dcf7e8;color:#16623b;min-height:45px;padding:5px 2px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:850;font-size:12px}',
    '.sr-smv2-seat.booked{background:#f8d6dd;border-color:#d88998;color:#962a43}',
    '.sr-smv2-seat small{font-size:10px;margin-top:3px;opacity:.86}',
    '.sr-smv2-note{color:#516a7f;font-size:12px;line-height:1.5;margin:13px 0 3px}',
    '@media(max-width:620px){.sr-smv2-body{padding:12px}.sr-smv2-head{padding:14px}.sr-smv2-head h2{font-size:20px}.coach-strip .sr-map-choice.sr-seat-map-side-by-side{flex:1 1 100%!important;min-width:100%!important;max-width:none!important}.coach-strip .sr-seat-map-side-by-side>.sr-map-launch{flex-basis:110px!important}.sr-smv2-rows{gap:4px;grid-template-columns:minmax(0,3fr) 14px minmax(0,1.2fr)}.sr-smv2-seat{min-height:40px;font-size:11px}}'
  ].join('\n');
  document.head.append(css);

  const element=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=String(text);
    return node;
  };
  const button=(label,cls,fn)=>{
    const b=element('button',cls,label);
    b.type='button';b.addEventListener('click',fn);
    return b;
  };

  function openLiveMap({trainId,date,from,to}) {
    const dialog=element('dialog','sr-seatmap-v2-dialog');
    const root=element('div','sr-smv2-inner');
    const header=element('header','sr-smv2-head');
    const heading=element('div');
    heading.append(element('h2','', 'Swift Rail • Live Seat Map'),
      element('p','',trainId+'  |  '+from+' → '+to+'  |  '+date));
    const close=button('✕ Close','sr-smv2-close',()=>dialog.close());
    header.append(heading,close);
    const content=element('section','sr-smv2-body');
    const status=element('p','sr-smv2-status','Loading coach composition and live seat inventory…');
    const types=element('div','sr-smv2-types');
    const coaches=element('div','sr-smv2-coaches');
    const stage=element('div');
    const notice=element('p','sr-smv2-note','Only confirmed allocations appear as Booked. Pending, RAC and waitlisted passengers do not occupy a numbered berth.');
    content.append(status,types,coaches,stage,notice);
    root.append(header,content);dialog.append(root);document.body.append(dialog);
    let closed=false,cycle=0,selectedType='',selectedCoach='',snapshot=null;
    let ticker;
    const dispose=()=>{closed=true;cycle++;clearInterval(ticker);dialog.remove();};
    dialog.addEventListener('close',dispose,{once:true});
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');

    function render() {
      types.replaceChildren();coaches.replaceChildren();stage.replaceChildren();
      const groups=snapshot && Array.isArray(snapshot.coachTypes)?snapshot.coachTypes:[];
      if(!groups.length){stage.textContent='No coach composition is configured for this train.';return;}
      if(!groups.some(g=>g.code===selectedType))selectedType=groups[0].code;
      groups.forEach(g=>{
        const tab=button(g.name+' ('+g.code+')','sr-smv2-tab',()=>{
          selectedType=g.code;selectedCoach='';render();
        });
        tab.setAttribute('aria-pressed',String(g.code===selectedType));
        types.append(tab);
      });
      const group=groups.find(g=>g.code===selectedType);
      const roster=Array.isArray(group.coaches)?group.coaches:[];
      if(!roster.length){stage.textContent='This coach type has no physical coaches.';return;}
      if(!roster.some(c=>c.id===selectedCoach))selectedCoach=roster[0].id;
      roster.forEach(c=>{
        const tab=button(c.id,'sr-smv2-tab',()=>{selectedCoach=c.id;render();});
        tab.setAttribute('aria-pressed',String(c.id===selectedCoach));
        coaches.append(tab);
      });
      const coach=roster.find(c=>c.id===selectedCoach);
      const summary=element('div','sr-smv2-summary');
      summary.append(element('strong','',group.name+' • '+coach.id+' • '+(coach.capacity-coach.booked)+' available / '+coach.booked+' booked'));
      for(const [name,booked] of [['Available',false],['Booked',true]]){
        const key=element('span','sr-smv2-legend');
        key.append(element('i','sr-smv2-swatch'+(booked?' booked':'')),
          document.createTextNode(name));
        summary.append(key);
      }
      stage.append(summary);
      const railcar=element('div','sr-smv2-coach');
      const doors=()=>element('div','sr-smv2-doors');
      const upper=doors();
      upper.append(element('span','', '🚪 ENTRY'),element('span','',group.design||'SWIFT RAIL'),element('span','', 'WC / TOILET'));
      railcar.append(upper);
      const cabinSets=new Map();
      for(const place of Array.isArray(coach.seats)?coach.seats:[]){
        const bay=Number(place.bay)||1;
        if(!cabinSets.has(bay))cabinSets.set(bay,[]);
        cabinSets.get(bay).push(place);
      }
      const chair=String(group.layout||'').startsWith('chair');
      for(const [bay,places] of cabinSets){
        const cabin=element('section','sr-smv2-cabin'+(chair?' chair':''));
        cabin.append(element('p','sr-smv2-cabin-title',
          (chair?'ROW ':'CABIN ')+bay+' · Seats '+places[0].number+'–'+places[places.length-1].number));
        const rows=element('div','sr-smv2-rows');
        const main=element('div','sr-smv2-main'),side=element('div','sr-smv2-side');
        const aisle=element('div','sr-smv2-aisle');
        for(let i=0;i<places.length;i++){
          const seat=places[i];
          const occupied=!!seat.booked;
          const seatButton=button(String(seat.number),'sr-smv2-seat'+(occupied?' booked':''),()=>{
            notice.textContent=coach.id+' · Seat '+seat.number+' · '+seat.label+
              ' · '+(occupied?'BOOKED':'AVAILABLE')+' · '+from+' → '+to;
          });
          seatButton.append(element('small','',seat.code||''));
          seatButton.title=coach.id+' / '+seat.number+' / '+seat.label+
            ' / '+(occupied?'BOOKED':'AVAILABLE');
          seatButton.setAttribute('aria-label',seatButton.title);
          const isSide=chair?i>=Math.max(0,places.length-(group.layout==='chair6'?3:2)):
            ['SL','SM','SU'].includes(seat.code);
          (isSide?side:main).append(seatButton);
        }
        rows.append(main,aisle,side);cabin.append(rows);railcar.append(cabin);
      }
      const bottom=doors();
      bottom.classList.add('bottom');
      bottom.append(element('span','', 'WC / TOILET'),element('span','', '🚪 COACH EXIT'));
      railcar.append(bottom);
      stage.append(railcar);
      notice.textContent='Confirmed seats marked Booked • Live occupancy refreshed at '+
        new Date().toLocaleTimeString('en-IN')+' • Map is informational, not a seat-selection control.';
    }
    async function refresh() {
      const ticket=++cycle;
      try {
        const params=new URLSearchParams({trainId,date,from,to});
        const response=await fetch('/api/public/seat-map?'+params,
          {credentials:'same-origin',cache:'no-store'});
        let data;
        try {data=await response.json();}
        catch {throw Error('Seat Map API returned an invalid response (HTTP '+response.status+').');}
        if(!response.ok)throw Error(data.error||'Seat Map API unavailable (HTTP '+response.status+').');
        if(closed||ticket!==cycle)return;
        snapshot=data;
        status.textContent='Live · '+data.trainName+' · '+data.coachTypes.length+
          ' coach types · Updated every 30 seconds';
        render();
      } catch(error) {
        if(closed||ticket!==cycle)return;
        status.textContent='Unable to load live map: '+error.message;
        if(!snapshot)stage.textContent='The new server API needs to be deployed together with the website.';
      }
    }
    void refresh();
    ticker=setInterval(()=>{if(!closed)void refresh();},30000);
  }

  function wire() {
    const list=document.getElementById('trainList');
    if(!list)return;
    let pending=false;
    const decorate=()=>{
      for(const card of list.querySelectorAll('.train-card')){
        for(const tile of card.querySelectorAll('.coach-tile[data-coach]')){
          let wrapper=tile.closest('.sr-map-choice');
          if(!wrapper || wrapper.parentNode!==tile.parentNode && wrapper!==tile.parentNode){
            wrapper=element('div','sr-map-choice');
            tile.parentNode.insertBefore(wrapper,tile);wrapper.append(tile);
          }
          wrapper.classList.add('sr-seat-map-side-by-side');
          let mapButton=wrapper.querySelector(':scope > .sr-map-launch');
          if(!mapButton){
            mapButton=element('button','sr-map-launch','▦ Seat Map');
            mapButton.type='button';
            wrapper.append(mapButton);
          } else if(mapButton.textContent!=='▦ Seat Map') mapButton.textContent='▦ Seat Map';
          mapButton.title='View all configured coaches and live booked seats';
          mapButton.setAttribute('aria-label','Seat Map for '+(tile.dataset.coach||'')+' class');
        }
      }
    };
    new MutationObserver(()=>{
      if(pending)return;pending=true;
      queueMicrotask(()=>{pending=false;decorate();});
    }).observe(list,{childList:true,subtree:true});
    decorate();
    list.addEventListener('click',event=>{
      const target=event.target.closest?.('.sr-map-launch');
      if(!target||!list.contains(target))return;
      event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
      const card=target.closest('.train-card');
      const times=card?.querySelectorAll('.train-times small');
      const trainId=card?.querySelector('.train-number')?.textContent?.trim();
      const date=document.getElementById('date')?.value||'';
      const from=times?.[0]?.textContent?.trim()||document.getElementById('from')?.value.trim()||'';
      const to=times?.[times.length-1]?.textContent?.trim()||document.getElementById('to')?.value.trim()||'';
      if(!trainId||!date||!from||!to){
        alert('Please search for a train with a valid date and route first.');return;
      }
      openLiveMap({trainId,date,from,to});
    },true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire,{once:true});
  else wire();
})();