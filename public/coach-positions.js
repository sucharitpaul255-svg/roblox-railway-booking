(() => {
  'use strict';
  const launch=document.getElementById('coachPositionsButton');
  if(!launch)return;
  const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n;};
  const dialog=el('dialog');dialog.id='sr-coach-positions';dialog.setAttribute('aria-labelledby','sr-cp-title');
  const head=el('div',undefined,'sr-cp-head'),title=el('h2','Coach positions');title.id='sr-cp-title';
  const close=el('button','Close','secondary');close.type='button';close.addEventListener('click',()=>dialog.close());head.append(title,close);
  const controls=el('div',undefined,'sr-cp-controls');
  const dateLabel=el('label','Journey date (IST)'),date=el('input');date.type='date';dateLabel.append(date);
  const trainLabel=el('label','Select train'),choice=el('select');trainLabel.append(choice);
  const refresh=el('button','Refresh','secondary');refresh.type='button';
  controls.append(dateLabel,trainLabel,refresh);
  const warning=el('p','Coach positions reflect the latest configured rake, not GPS. Actual positions may differ or be reversed. Please check the coach-position display at the station before boarding.','sr-cp-warning');
  const status=el('p','','sr-cp-meta');status.setAttribute('role','status');
  const content=el('div');dialog.append(head,controls,warning,status,content);
  document.body.append(dialog);
  let trains=[],sequence=0,timer;
  const render=()=>{
    content.replaceChildren();
    const t=trains.find(x=>x.id===choice.value);
    if(!t)return;
    const heading=el('div',undefined,'sr-cp-summary');
    heading.append(el('h3',t.id+' · '+t.name),el('p',t.from+' → '+t.to+' · '+t.departure+' IST · '+t.coaches.length+' coaches'+(t.pushPull?' · Push-pull':''),'sr-cp-meta'));
    const rake=el('div',undefined,'sr-cp-rake');rake.tabIndex=0;rake.setAttribute('aria-label','Coach formation, front to rear');
    const car=(name,desc,cls)=>{const n=el('div',undefined,'sr-cp-car '+cls);n.append(el('strong',name),el('small',desc));return n;};
    rake.append(car('ENGINE','Leading locomotive','engine'));
    const list=el('div',undefined,'sr-cp-positions-list');
    t.coaches.forEach((c,i)=>{
      rake.append(car(c.id,c.name,c.passenger?'':'service'));
      list.append(el('span',(i+1)+'. '+c.id+' · '+c.code));
    });
    if(t.pushPull)rake.append(car('ENGINE','Rear locomotive','engine rear'));
    content.append(heading,rake,el('p','Front → Rear • positions counted after the leading engine','sr-cp-meta'),list);
  };
  async function load(){
    if(!dialog.open||!date.value)return;
    const request=++sequence,day=date.value,selected=choice.value;
    refresh.disabled=true;status.textContent='Loading coach positions…';
    try{
      const res=await fetch('/api/public/coach-positions?'+new URLSearchParams({date:day}),{cache:'no-store'});
      const data=await res.json();
      if(!res.ok)throw Error(data.error||'Could not load coach positions.');
      if(request!==sequence||!dialog.open)return;
      trains=data.trains||[];
      choice.replaceChildren(...trains.map(t=>{const opt=el('option',t.id+' · '+t.name);opt.value=t.id;opt.selected=t.id===selected;return opt;}));
      choice.disabled=!trains.length;
      status.textContent=trains.length?trains.length+' published trains · refreshed '+new Date(data.updatedAt).toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata'})+' IST':'No trains are published for this date.';
      warning.textContent=data.notice||warning.textContent;
      render();
    }catch(error){if(request===sequence){trains=[];choice.replaceChildren();choice.disabled=true;content.replaceChildren();status.textContent=error.message||'Could not load coach positions.';}}
    finally{if(request===sequence)refresh.disabled=false;}
  }
  launch.addEventListener('click',()=>{
    date.value=document.getElementById('date')?.value||new Date(Date.now()+19800000).toISOString().slice(0,10);
    dialog.showModal();void load();clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)void load();},30000);
  });
  date.addEventListener('change',()=>{trains=[];choice.replaceChildren();content.replaceChildren();void load();});
  choice.addEventListener('change',render);refresh.addEventListener('click',load);
  dialog.addEventListener('close',()=>{clearInterval(timer);sequence++;});
})();
