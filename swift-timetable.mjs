import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 2500;
const normalize = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const text = value => String(value ?? '').trim();
const cleanTrainNumber=value=>{
  const raw=text(value);
  const numeric=raw.match(/^(?:(?:train\s*(?:no\.?|number|#)\s*[:#-]?\s*)|#\s*)?(\d+)(?:\.0+)?$/i);
  return numeric?numeric[1]:raw;
};
const numberKey = value => /^\d+$/.test(cleanTrainNumber(value)) ? cleanTrainNumber(value).replace(/^0+(?=\d)/,'') : normalize(cleanTrainNumber(value));
const trainHeader = h => /^(train(no|number|num|id|code|numbercode)|train|servicenumber|train#|trnno|trnnumber|trainnoid|service(no|id))$/.test(normalize(h));
const tripHeader = h => /^(trip(id|number|no)?|serviceid|run(id|number|no)?|leg)$/.test(normalize(h));
const routeHeader = h => /^(route|origindestination|fromto|journeyroute)$/.test(normalize(h));
const stationHeader = h => /^(station|stationcode|stationname|stop|stopname)$/.test(normalize(h));
const arrHeader = h => /^(arr|arrival|arrivaltime)$/.test(normalize(h));
const depHeader = h => /^(dep|departure|departuretime)$/.test(normalize(h));

function stationResolver(stations) {
  const aliasGroups = [
    ['wal','wlt','wltn','waltan','walton'],
    ['mil','mld','milindagar','milindnagar'],
    ['sul','sulivar','suliver'],
    ['lub','lubypass','ludhianabypass','ludhianabyp']
  ];
  const variants = st => {
    const keys=[st.code,st.name,st.fullName].filter(Boolean).map(normalize);
    for(const group of aliasGroups)if(group.some(k=>keys.includes(k)))keys.push(...group);
    return [...new Set(keys)];
  };
  return value => {
    const key = normalize(value);
    if(!key) return null;
    const exact = stations.filter(st => variants(st).includes(key));
    if(exact.length === 1) return exact[0];
    // Resolve WLT/WLTN-style short code variations only if uniquely matched.
    if(key.length >= 3 && key.length <= 5){
      const matches = stations.filter(st => {
        const code=normalize(st.code);
        return code.length >= 3 && (code.startsWith(key)||key.startsWith(code));
      });
      if(matches.length === 1) return matches[0];
    }
    const bracket = /\(([A-Za-z0-9-]{2,8})\)\s*$/.exec(text(value));
    if(bracket && normalize(bracket[1])!==key) {
      const code=normalize(bracket[1]);
      const matches=stations.filter(st=>normalize(st.code)===code || (code.length>=3 && normalize(st.code).length>=3 && (normalize(st.code).startsWith(code)||code.startsWith(normalize(st.code)))));
      if(matches.length===1)return matches[0];
    }
    const near = stations.filter(st=>variants(st).some(v=>v.length>=6&&(key.startsWith(v)||v.startsWith(key))&&Math.min(v.length,key.length)>=6));
    return near.length===1?near[0]:null;
  };
}
function stationColumn(h,resolve){
  const raw=text(h);
  const suffix=raw.match(/(?:[\s/_-]+|\s*\()(arr(?:ival)?|dep(?:arture)?)(?:\s+time)?\)?$/i);
  const prefix=raw.match(/^(arr(?:ival)?|dep(?:arture)?)(?:\s+time)?[\s/_-]+/i);
  const station=resolve(suffix?raw.slice(0,suffix.index):prefix?raw.slice(prefix[0].length):raw);
  if(!station)return null;
  const label=suffix?.[1]||prefix?.[1];
  return {station,kind:label?(/^arr/i.test(label)?'arr':'dep'):'cell'};
}
function headerInfo(row,resolve){
  const h=row.map(text), train=h.findIndex(trainHeader);
  if(train<0)return null;
  const trip=h.findIndex(tripHeader),route=h.findIndex(routeHeader);
  const columns=h.map((value,index)=>({index,col:stationColumn(value,resolve)})).filter(x=>x.col).map(x=>({index:x.index,...x.col}));
  const origin=h.findIndex(x=>/^(origin|from|source|start|startingstation|originstation|fromstation|boardingstation)$/.test(normalize(x)));
  const dest=h.findIndex(x=>/^(dest|dstn|dst|destination|to|terminal|end|terminus|destinationstation|tostation|endingstation)$/.test(normalize(x)));
  const departure=h.findIndex(x=>/^(dep|depart|departure|deptime|departuretime|origindeparture|starttime|scheduleddeparture)$/.test(normalize(x)));
  const arrival=h.findIndex(x=>/^(arr|arrival|arrtime|arrivaltime|destinationarrival|endtime|scheduledarrival)$/.test(normalize(x)));
  if([origin,dest,departure,arrival].every(i=>i>=0)){
    const serviceType=h.findIndex(x=>/^(type|servicetype|stoptype|stoppingpattern|stoppattern)$/.test(normalize(x)));
    const cycle=h.findIndex(x=>/^(cycle|runcycle|runphase)$/.test(normalize(x)));
    const known=new Set([train,trip,route,origin,dest,departure,arrival,serviceType,cycle,...columns.map(c=>c.index)]);
    const other=h.map((name,index)=>({name,index})).filter(x=>x.name&&!known.has(x.index)&&!/^(trainname|name|dir|direction|type|category|class|platform|remarks|notes|duration|traveltime|runtime(?:min|mins|minutes)?|lp(?:linked)?|alp(?:linked)?|overtakeloopnotes|overtakenotes|loopnotes|halt|haltminutes|stopduration|serialno|srno|sno|priority|speed|distance|date|journeydate|day)$/.test(normalize(x.name)));
    return {kind:'compact',train,trip,route,origin,dest,departure,arrival,columns,other,serviceType,cycle};
  }
  if(new Set(columns.map(x=>x.station.code)).size>=2){
    const known=new Set(columns.map(x=>x.index));
    const other=h.map((name,index)=>({name,index})).filter(x=>!known.has(x.index)&&x.index!==train&&x.index!==trip&&x.index!==route&&!/^(?:departure|depart|dep|arrival|arr|arrivaltime|departuretime|terminalarrival|terminaldeparture|platformarrival|platformdeparture|scheduledarrival|scheduleddeparture|originarrival|origindeparture|destinationarrival|destinationdeparture|nextdeparture.*|nextarrival.*)$/.test(normalize(x.name)));
    // Base-cycle worksheets often pair ARR with a separate "Halt" cell.
    // Tie it to its immediately preceding ARR column; never assume a dwell.
    const haltColumns=h.flatMap((value,index)=>{
      if(!/^(halt|haltmin|haltminutes|dwell|dwellminutes|stopduration)$/.test(normalize(value)))return [];
      const prior=columns.find(c=>c.index===index-1&&c.kind==='arr');
      return prior?[{index,station:prior.station}]:[];
    });
    return {kind:'matrix',train,trip,route,columns,other,haltColumns};
  }
  const station=h.findIndex(stationHeader),arr=h.findIndex(arrHeader),dep=h.findIndex(depHeader);
  if(station>=0 && arr>=0 && dep>=0)return {kind:'long',train,trip,route,station,arr,dep};
  return null;
}
function cellText(cell){
  let value=cell.value;
  if(value&&typeof value==='object'&&'result' in value)value=value.result;
  if(value instanceof Date){
    if(!Number.isFinite(value.getTime()))return '';
    return String(value.getUTCHours()).padStart(2,'0')+':'+String(value.getUTCMinutes()).padStart(2,'0');
  }
  if(typeof value==='number'&&value>=0&&value<1&&(value!==0||/[hHsS]/.test(cell.numFmt||''))){
    const m=Math.round(value*1440)%1440;
    return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  }
  if(value&&typeof value==='object'&&Array.isArray(value.richText))return value.richText.map(x=>x.text||'').join('');
  return text(value==null?'':typeof value==='object'?(value.text||''):value);
}
function readTimes(value){
  // Only normalize alternate punctuation when the entire cell is an explicit
  // clock. Never interpret dates, train numbers or prose as alternate clocks.
  const raw=text(value);
  const normalized=raw.replace(/^([01]?\d|2[0-3])[-.]([0-5]?\d)(\s*(?:[ap]\.?m\.?)?(?:\s*\(\+\d\))?)$/i,(_,h,m,suffix)=>h+':'+m.padStart(2,'0')+suffix).replace(/^([01]?\d|2[0-3]):(\d)(\s*(?:[ap]\.?m\.?)?(?:\s*\(\+\d\))?)$/i,(_,h,m,suffix)=>h+':0'+m+suffix);
  return [...normalized.matchAll(/(?<!\d)([01]?\d|2[0-3]):([0-5]\d)(?!\d)(?:\s*([ap])\.?m\.?)?(?:\s*\(\+([0-9])\))?/gi)].map(m=>{
    let h=Number(m[1]);if(m[3]){if(h<1||h>12)throw Error('Invalid AM/PM clock');h=h%12+(m[3].toLowerCase()==='p'?12:0);}
    return {minute:h*60+Number(m[2]),day:m[4]==null?null:Number(m[4]),clock:String(h).padStart(2,'0')+':'+m[2]};
  });
}
function mergeEvent(event,kind,time){
  if(event[kind] && (event[kind].minute!==time.minute||event[kind].day!==time.day))throw Error('Conflicting '+kind+' at '+event.station.name);
  event[kind]=time;
}
function ingestCell(event,kind,value){
  const v=text(value);
  if(!v||/^(?:[—–-]+|n\/a|nil|skip|skipped|no stop|non-stop)$/i.test(v))return;
  const chunks=v.split(/\r?\n|;|\s+\/\s+/);
  for(const chunk of chunks){
    const times=readTimes(chunk);
    if(!times.length){
      if(/^\s*pass(?:ing)?\s*$/i.test(chunk))event.passOnly=true;
      else if(!/^\s*(?:[—–-]+|n\/a|nil|skip|skipped|no stop|non-stop)?\s*$/i.test(chunk))throw Error('Unreadable timing at '+event.station.name+': '+text(chunk).slice(0,50));
      continue;
    }
    if(/\bpass(?:ing)?\b/i.test(chunk)){
      if(times.length!==1)throw Error('Ambiguous passing time at '+event.station.name);
      mergeEvent(event,'pass',times[0]);continue;
    }
    if(kind==='arr'||kind==='dep'){
      if(times.length!==1)throw Error('Ambiguous '+kind+' time at '+event.station.name);
      mergeEvent(event,kind,times[0]);continue;
    }
    const hasArr=/\barr(?:ival)?\b/i.test(chunk),hasDep=/\bdep(?:arture)?\b/i.test(chunk);
    if(times.length===2){
      if(hasArr!==hasDep)throw Error('Ambiguous arrival/departure at '+event.station.name);
      mergeEvent(event,'arr',times[0]);mergeEvent(event,'dep',times[1]);continue;
    }
    if(times.length!==1||hasArr&&hasDep)throw Error('Ambiguous timetable cell at '+event.station.name);
    mergeEvent(event,hasArr?'arr':hasDep?'dep':'single',times[0]);
  }
}
// Dispatch Type controls passenger stops; Cycle describes the listed run,
// not an instruction to invent a return journey or departure time.
function dispatchType(value){
  const key=normalize(value);
  if(/^(allstop|allstops|stopsall|allstations)$/.test(key))return 'All-Stop';
  if(/^(1stop|onestop|singlestop)$/.test(key))return '1-Stop';
  if(/^(nonstop|direct|0stop|nostop)$/.test(key))return 'Non-Stop';
  return '';
}
function validateDispatchStops(candidate,events,type,resolve){
  if(!type)return;
  const sul=resolve('SUL'),lub=resolve('LUB');
  const stops=new Set(candidate.stops.map(s=>s.code));
  if(type==='Non-Stop'&&stops.size)throw Error('Non-Stop conflicts with passenger halt timings.');
  if(type==='1-Stop'&&(!lub||stops.size!==1||!stops.has(lub.code)))throw Error('1-Stop requires exactly one passenger halt at Ludhiana Bypass.');
  if(type==='All-Stop'){
    if(!sul||!lub)throw Error('All-Stop requires configured Sulivar and Ludhiana Bypass stations.');
    const endpoints=new Set([resolve(candidate.from)?.code,resolve(candidate.to)?.code]);
    const intermediate=[...events.values()].filter(e=>!endpoints.has(e.station.code));
    if([sul,lub].some(st=>!endpoints.has(st.code)&&!stops.has(st.code))||intermediate.some(e=>!stops.has(e.station.code)))throw Error('All-Stop requires arrival/departure at every listed intermediate station.');
  }
}
function findTrain(trains,value){
  const raw=cleanTrainNumber(value),exact=trains.filter(t=>text(t.id)===raw);
  if(exact.length===1)return exact[0];
  if(exact.length>1)return null;
  const similar=trains.filter(t=>numberKey(t.id)===numberKey(raw));
  return similar.length===1?similar[0]:null;
}
function eventFor(map,station){
  if(!map.has(station.code))map.set(station.code,{station});
  return map.get(station.code);
}
function buildCandidate(train,events,route,trip,source,resolve){
  const routeParts=text(route).split(/\s*(?:→|->|⇒| to )\s*/i);
  let routeFrom=routeParts.length===2?resolve(routeParts[0]):null;
  let routeTo=routeParts.length===2?resolve(routeParts[1]):null;
  for(const event of events.values()){
    if(event.single){
      if(event.station.code===routeFrom?.code)mergeEvent(event,'dep',event.single);
      else if(event.station.code===routeTo?.code)mergeEvent(event,'arr',event.single);
      else throw Error('Unlabelled time at '+event.station.name+'; use ARR/DEP or paired columns');
      delete event.single;
    }
    if((event.pass||event.passOnly)&&(event.arr||event.dep))throw Error('Station is both PASS and STOP: '+event.station.name);
  }
  const starts=[...events.values()].filter(x=>x.dep&&!x.arr&&!x.pass&&!x.passOnly);
  const ends=[...events.values()].filter(x=>x.arr&&!x.dep&&!x.pass&&!x.passOnly);
  if(starts.length!==1||ends.length!==1)throw Error('Need one origin DEP-only cell and one terminal ARR-only cell');
  const origin=starts[0],terminal=ends[0];
  if(origin.station.code===terminal.station.code)throw Error('Origin equals destination');
  if(routeFrom&&routeFrom.code!==origin.station.code||routeTo&&routeTo.code!==terminal.station.code)throw Error('Route labels disagree with station timings');
  const offset=t=>{
    if(t.day!==null){
      const originDay=origin.dep.day??0;
      return (t.day-originDay)*1440+t.minute-origin.dep.minute;
    }
    return (t.minute-origin.dep.minute+1440)%1440;
  };
  const total=offset(terminal.arr);
  if(total<=0||total>=1440)throw Error('Journey must be shorter than 24 hours and arrive after departure');
  if(total>720&&terminal.arr.day===null&&terminal.arr.minute<origin.dep.minute)throw Error('Arrival precedes departure; for an intentional overnight journey over 12 hours mark arrival (+1).');
  const stops=[],pass=[];
  for(const event of events.values()){
    if(event===origin||event===terminal)continue;
    if(event.pass||event.passOnly){
      if(event.pass){
        const at=offset(event.pass);
        if(at<=0||at>=total)throw Error('Passing time outside route: '+event.station.name);
        pass.push({station:event.station.name,at:event.pass.clock});
      }
      continue;
    }
    if(!event.arr&&!event.dep)continue;
    if(!event.arr||!event.dep)throw Error('Incomplete stop time at '+event.station.name);
    const arrivalOffset=offset(event.arr),departureOffset=offset(event.dep);
    if(arrivalOffset<=0||departureOffset<arrivalOffset||departureOffset>=total)throw Error('Invalid stop timing at '+event.station.name);
    stops.push({code:event.station.code,station:event.station.name,arrival:event.arr.clock,departure:event.dep.clock,arrivalOffset,departureOffset});
  }
  stops.sort((a,b)=>a.arrivalOffset-b.arrivalOffset);
  let previous=0;
  for(const s of stops){if(s.arrivalOffset<=previous)throw Error('Overlapping stops at '+s.station);previous=s.departureOffset;}
  if(stops.length>60)throw Error('Maximum 60 passenger stops');
  return {trainId:String(train.id),trainName:train.name,trip:text(trip).slice(0,70),source:text(source).slice(0,120),from:origin.station.name,to:terminal.station.name,departure:origin.dep.clock,arrival:terminal.arr.clock,originDay:origin.dep.day??0,minutes:total,stops,pass};
}
export function parseScheduleSheets(sheets,stations,trains,options={}){
  const resolve=stationResolver(stations),warnings=[],out=[];
  const terminals=(options.terminalCodes||[]).map(code=>stations.find(s=>s.code===code)).filter(Boolean);
  function terminalRoute(train,route,direction){
    if(text(route)||terminals.length!==2)return route;
    const dir=normalize(direction);
    if(/^(up|u)$/.test(dir))return terminals[0].name+' → '+terminals[1].name;
    if(/^(dn|down|d)$/.test(dir))return terminals[1].name+' → '+terminals[0].name;
    const from=resolve(train.from),to=resolve(train.to);
    if(from&&to&&from.code!==to.code&&terminals.some(s=>s.code===from.code)&&terminals.some(s=>s.code===to.code))return from.name+' → '+to.name;
    return route;
  }
  function endpointEvents(events,route){
    if(terminals.length!==2)return;
    const parts=text(route).split(/\s*(?:→|->|⇒| to )\s*/i);
    if(parts.length!==2)return;
    const from=resolve(parts[0]),to=resolve(parts[1]);
    if(!from||!to||from.code===to.code||!terminals.some(s=>s.code===from.code)||!terminals.some(s=>s.code===to.code))return;
    const a=events.get(from.code),b=events.get(to.code);
    if(a&&!a.pass&&!a.passOnly){
      if(a.single&&!a.dep){mergeEvent(a,'dep',a.single);delete a.single;}
      if(a.dep)delete a.arr;
    }
    if(b&&!b.pass&&!b.passOnly){
      if(b.single&&!b.arr){mergeEvent(b,'arr',b.single);delete b.single;}
      if(b.arr)delete b.dep;
    }
  }
  // A single stop clock is not enough to invent a departure. Use the
  // workbook's explicit halt setting and explicit arrival/departure convention.
  const halts=new Set(),clockKinds=new Set();
  for(const sheet of sheets)for(const row of sheet.rows){
    for(let i=0;i<row.length;i++){
      const label=normalize(row[i]);
      if(/^(haltperstopmin|haltperstop|haltminutes|defaultstopminutes|dwellminutes|dwelltime|minuteseachstop|stopdurationminutes)$/.test(label)){
        const raw=text(row[i+1]);const n=Number(raw);
        if(raw&&Number.isInteger(n)&&n>=0&&n<=120)halts.add(n);
      }
      const note=text(row[i]);
      if(/(?:times?\s+(?:shown\s+)?at|intermediate\s+(?:station\s+)?times?|stop\s+times?).{0,100}(?:are|mean|represent)\s+arrival\s+times?/i.test(note))clockKinds.add('arr');
      if(/(?:times?\s+(?:shown\s+)?at|intermediate\s+(?:station\s+)?times?|stop\s+times?).{0,100}(?:are|mean|represent)\s+departure\s+times?/i.test(note))clockKinds.add('dep');
    }
  }
  const halt=halts.size===1?[...halts][0]:null,clockKind=clockKinds.size===1?[...clockKinds][0]:null;
  const shifted=(t,delta)=>{
    const minute=t.minute+delta,wrap=Math.floor(minute/1440),m=(minute%1440+1440)%1440;
    return {minute:m,day:t.day===null?null:t.day+wrap,clock:String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
  };
  let rowsSeen=0,detectedRows=0;
  const rejected=[],sourceNumbers=new Set();
  // Split independent horizontally adjacent tables at repeated train headers.
  // A vertical repeated header is still handled by the original row parser.
  const chosen=[];
  for(const sheet of sheets){
    const bands=sheet.rows.map((row,i)=>({i,starts:row.flatMap((cell,j)=>trainHeader(cell)?[j]:[])})).filter(x=>x.starts.length>1);
    if(!bands.length){chosen.push(sheet);continue;}
    if(bands[0].i>0)chosen.push({name:sheet.name,rows:sheet.rows.slice(0,bands[0].i)});
    for(let k=0;k<bands.length;k++){
      const {i,starts}=bands[k],end=bands[k+1]?.i??sheet.rows.length;
      for(let j=0;j<starts.length;j++){
        const left=j===0?0:starts[j],right=starts[j+1];
        const rows=sheet.rows.slice(i,end).map(r=>r.slice(left,right));
        chosen.push({name:sheet.name+' table '+(j+1)+' (from row '+(i+1)+')',rows});
      }
    }
  }
  // A chronological dispatch master is authoritative over its mirrored
  // UP/DOWN board, but only if every board departure is represented in it.
  function compactRows(sheet){
    let info=null;const result=[];
    for(let ri=0;ri<sheet.rows.length;ri++){
      const row=sheet.rows[ri],header=headerInfo(row,resolve);
      if(header){info=header;continue;}
      if(!info||info.kind!=='compact')continue;
      const raw=text(row[info.train]);
      if(!raw||!/\d/.test(raw))continue;
      const t=findTrain(trains,raw),from=resolve(row[info.origin]),to=resolve(row[info.dest]);
      let times=[];try{times=readTimes(row[info.departure]);}catch{}
      if(!from||!to||times.length!==1)continue;
      const time=times[0],id=t?String(t.id):numberKey(raw);
      result.push({sheet,ri,id,from:from.code,to:to.code,when:(time.day??0)*1440+time.minute,dispatch:info.cycle>=0&&info.serviceType>=0});
    }
    return result;
  }
  const compactBySheet=new Map(chosen.map(sheet=>[sheet,compactRows(sheet)]));
  const masters=chosen.filter(sheet=>/master.*chronological|chronological.*dispatch/i.test(sheet.name)&&compactBySheet.get(sheet).some(r=>r.dispatch));
  const signature=r=>JSON.stringify([r.id,r.from,r.to,r.when]);
  const masterKeys=new Set(masters.flatMap(sheet=>compactBySheet.get(sheet).map(signature)));
  const activeSheets=chosen.filter(sheet=>{
    const rows=compactBySheet.get(sheet);
    return !(/^dispatch board(?: table \d+ \(from row \d+\))?$/i.test(sheet.name)&&rows.length&&masterKeys.size&&rows.every(r=>masterKeys.has(signature(r))));
  });
  // Keep the earliest listed service in each direction for each registered
  // train number. The return service has its own registered number in Swift
  // Rail; never manufacture a return number or silently combine reverse runs.
  const dispatchRows=activeSheets.flatMap(sheet=>compactBySheet.get(sheet)).filter(r=>r.dispatch);
  const first=new Map(),ignoredBySheet=new Map();
  for(const row of dispatchRows.sort((a,b)=>a.when-b.when)){
    const key=JSON.stringify([row.id,row.from,row.to]);
    const earlier=first.get(key);
    if(!earlier){first.set(key,row);continue;}
    if(row.when===earlier.when)continue; // duplicate views are deduplicated later
    if(!ignoredBySheet.has(row.sheet))ignoredBySheet.set(row.sheet,new Set());
    ignoredBySheet.get(row.sheet).add(row.ri);
  }
  const ignoredRuns=[...ignoredBySheet.values()].reduce((n,rows)=>n+rows.size,0);
  if(ignoredRuns)warnings.push(ignoredRuns+' later repeat departure(s) ignored; only the earliest listed outbound and separately numbered return services are imported.');
  for(const sheet of activeSheets){
    let info=null,groups=new Map(),invalidGroups=new Set();
    const flush=()=>{
      for(const [key,g] of groups){
        if(invalidGroups.has(key))continue;
        try{endpointEvents(g.events,g.route);out.push(buildCandidate(g.train,g.events,g.route,g.trip,g.source,resolve));}
        catch(error){warnings.push(g.source+': '+error.message);rejected.push({trainId:g.train.id,source:g.source,reason:error.message});}
      }
      groups=new Map();invalidGroups=new Set();
    };
    for(let ri=0;ri<sheet.rows.length;ri++){
      if(++rowsSeen>MAX_ROWS)throw Error('Timetable exceeds '+MAX_ROWS+' rows');
      if(ignoredBySheet.get(sheet)?.has(ri))continue;
      const row=sheet.rows[ri];
      const detected=headerInfo(row,resolve);
      if(detected){flush();info={...detected,direction:row.findIndex(x=>/^(dir|direction)$/.test(normalize(x)))};continue;}
      const numberColumn=row.findIndex(x=>trainHeader(x)&&normalize(x)!=='train');
      if(numberColumn>=0){flush();info={kind:'unsupported',train:numberColumn};continue;}
      if(!info)continue;
      const raw=text(row[info.train]),source=sheet.name+' row '+(ri+1);
      if(!raw||!/[a-z0-9]/i.test(raw)||!/[0-9]/.test(raw))continue;
      detectedRows++;
      const train=findTrain(trains,raw);
      sourceNumbers.add(train?String(train.id):cleanTrainNumber(raw));
      if(!train){const reason='unknown or ambiguous train number '+raw.slice(0,30);warnings.push(source+': '+reason);rejected.push({trainId:raw,source,reason});continue;}
      try{
        if(info.kind==='unsupported')throw Error('Train number found, but station/time headers could not be mapped.');
        const trip=info.trip<0?'':row[info.trip],route=terminalRoute(train,info.route<0?'':row[info.route],info.direction<0?'':row[info.direction]);
        if(info.kind==='compact'){
          const events=new Map();
          const origin=resolve(row[info.origin]),terminal=resolve(row[info.dest]);
          if(!origin||!terminal)throw Error('Unknown origin/destination: '+text(row[info.origin])+' / '+text(row[info.dest]));
          if(origin.code===terminal.code)throw Error('Origin equals destination');
          const start=readTimes(row[info.departure]),end=readTimes(row[info.arrival]);
          if(start.length!==1||end.length!==1)throw Error('Need one origin departure and destination arrival');
          mergeEvent(eventFor(events,origin),'dep',start[0]);
          mergeEvent(eventFor(events,terminal),'arr',end[0]);
          for(const x of info.other||[]){
            const value=text(row[x.index]);
            if(readTimes(value).length||/^\s*pass(?:ing)?\s*$/i.test(value))throw Error('Unrecognised station timing column: '+x.name.slice(0,80));
          }
          let inferred=0;
          for(const col of info.columns){
            if(col.station.code===origin.code||col.station.code===terminal.code){
              if(readTimes(row[col.index]).length)throw Error('Duplicate terminal timing at '+col.station.name);
              continue;
            }
            ingestCell(eventFor(events,col.station),col.kind,row[col.index]);
          }
          for(const e of events.values()){
            if(e.station.code===origin.code||e.station.code===terminal.code||e.pass||e.passOnly)continue;
            if(e.single){if(!clockKind)throw Error('Single stop time at '+e.station.name+' needs an ARR/DEP label or workbook note');mergeEvent(e,clockKind,e.single);delete e.single;}
            if(Boolean(e.arr)!==Boolean(e.dep)){
              if(halt===null)throw Error('Missing stop arrival/departure at '+e.station.name+'; specify dwell minutes in workbook settings');
              if(e.arr)mergeEvent(e,'dep',shifted(e.arr,halt));else mergeEvent(e,'arr',shifted(e.dep,-halt));
              inferred++;
            }
          }
          const candidate=buildCandidate(train,events,info.route<0?'':row[info.route],trip,source,resolve);
          const serviceType=dispatchType(info.serviceType>=0?row[info.serviceType]:'');
          const cycleRaw=info.cycle>=0?text(row[info.cycle]):'',cycleKey=normalize(cycleRaw);
          const cycle=cycleKey==='base'?'Base':cycleKey==='cycle'?'Cycle':'';
          validateDispatchStops(candidate,events,serviceType,resolve);
          out.push({...candidate,...(serviceType?{serviceType}:{}),...(cycle?{cycle}:{}),...(cycle&&!candidate.trip?{trip:cycle}:{})});
          if(inferred)warnings.push(source+': '+inferred+' stop departure/arrival time(s) derived using the workbook halt setting ('+halt+' min). Verify before applying.');
        }else if(info.kind==='matrix'){
          const events=new Map();
          for(const x of info.other||[]){
            const value=text(row[x.index]);
            if(readTimes(value).length&&(/\b(?:arr(?:ival)?|dep(?:arture)?|pass(?:ing)?)\b/i.test(value)||/[\s/_-]+(?:arr(?:ival)?|dep(?:arture)?)(?:\s+time)?$/i.test(x.name)))throw Error('Unrecognised station timing column: '+x.name.slice(0,80));
          }
          for(const col of info.columns)ingestCell(eventFor(events,col.station),col.kind,row[col.index]);
          for(const col of info.haltColumns||[]){
            const event=events.get(col.station.code),rawHalt=text(row[col.index]);
            if(!event?.arr||event.pass||event.passOnly)continue;
            if(!rawHalt||/^(?:[—–-]+|skip|n\/a)$/i.test(rawHalt))continue;
            const match=/^(\d{1,3})\s*(?:m|min|mins|minutes?)?$/i.exec(rawHalt);
            if(!match||Number(match[1])>120)throw Error('Invalid halt duration at '+col.station.name);
            const expected=shifted(event.arr,Number(match[1]));
            if(event.dep&&(event.dep.minute!==expected.minute||event.dep.day!==expected.day))throw Error('Halt duration conflicts with departure at '+col.station.name);
            if(!event.dep)mergeEvent(event,'dep',expected);
          }
          endpointEvents(events,route);
          out.push(buildCandidate(train,events,route,trip,source,resolve));
        }else{
          const key=train.id+'|'+text(trip);
          if(invalidGroups.has(key))continue;
          const station=resolve(row[info.station]);
          if(!station){invalidGroups.add(key);groups.delete(key);throw Error('Unknown station '+text(row[info.station]).slice(0,80));}
          if(!groups.has(key))groups.set(key,{train,events:new Map(),route,trip,source});
          const g=groups.get(key);
          try{
            const event=eventFor(g.events,station);
            ingestCell(event,'arr',row[info.arr]);ingestCell(event,'dep',row[info.dep]);
          }catch(error){invalidGroups.add(key);groups.delete(key);throw error;}
        }
      }catch(error){warnings.push(source+' • '+raw+': '+error.message);rejected.push({trainId:raw,source,reason:error.message});}
    }
    flush();
  }
  const seen=new Set(),candidates=[];
  for(const c of out){
    const key=JSON.stringify([c.trainId,c.from,c.to,c.departure,c.arrival,c.originDay,c.stops.map(s=>[s.code,s.arrival,s.departure])]);
    if(seen.has(key))continue;seen.add(key);
    candidates.push({...c,candidateId:String(candidates.length+1)});
  }
  if(candidates.length>300)throw Error('Maximum 300 detected journeys per upload');
  if(!candidates.length)warnings.unshift('No complete timetable found. Use a supported train/station table with explicit arrival and departure times.');
  return {candidates,warnings:warnings.slice(0,100),warningCount:warnings.length,detectedRows,ignoredRuns,sourceTrainNumbers:[...sourceNumbers],rejectedCount:rejected.length,rejected:rejected.slice(0,300)};
}
// Text-based PDF tables exported from a spreadsheet: infer column positions from
// the visible header and append wrapped station cells to their preceding row.
export function pdfLayoutSheets(layout,stations){
  const resolve=stationResolver(stations),sheets=[];
  for(const [pi,page] of String(layout).split('\f').entries()){
    const rows=[];let cols=null,info=null,current=null;
    for(const line of page.split(/\r?\n/)){
      if(!line.trim())continue;
      const segments=[...line.matchAll(/\S(?:.*?\S)?(?=\s{2,}|$)/g)];
      const words=segments.map(m=>m[0].trim());
      const detected=headerInfo(words,resolve);
      if(detected){
        if(current)rows.push(current);
        cols=segments.map(m=>({start:m.index,end:m.index+m[0].length}));
        info=detected;rows.push(words);current=null;continue;
      }
      if(!cols||!info)continue;
      const values=Array(cols.length).fill('');
      for(const seg of segments){
        const start=seg.index,center=start+seg[0].length/2;
        // Choose a column by its header span or nearest center. Preview is
        // mandatory; rejected/ambiguous rows are never written.
        let best=0,distance=Infinity;
        for(let i=0;i<cols.length;i++){
          const c=cols[i],middle=(c.start+c.end)/2;
          const dist=Math.abs(center-middle);
          if(dist<distance){distance=dist;best=i;}
        }
        values[best]+=(values[best]?' ':'')+seg[0];
      }
      const id=values[info.train];
      if(id&&/\d/.test(id)&&/^[A-Za-z0-9-]{2,20}$/.test(id.trim())){
        if(current)rows.push(current);
        current=values;
      }else if(current){
        for(let k=0;k<values.length;k++)if(values[k]&&k!==info.train)current[k]+='\n'+values[k];
      }
    }
    if(current)rows.push(current);
    if(rows.length)sheets.push({name:'PDF page '+(pi+1),rows});
  }
  return sheets;
}
// Preflight the ZIP central directory before ExcelJS decompresses anything.
function checkXlsx(bytes){
  const b=Buffer.from(bytes);
  if(b.length<22||b.readUInt32LE(0)!==0x04034b50)throw Error('Upload a real .xlsx workbook');
  let end=-1;
  for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(b.readUInt32LE(i)===0x06054b50){end=i;break;}
  if(end<0)throw Error('Invalid workbook ZIP');
  const entries=b.readUInt16LE(end+10),offset=b.readUInt32LE(end+16);
  if(!entries||entries>256||offset>=end||b.readUInt16LE(end+4)||b.readUInt16LE(end+6))throw Error('Workbook is too complex or unsupported');
  let pos=offset,total=0;
  for(let n=0;n<entries;n++){
    if(pos+46>end||b.readUInt32LE(pos)!==0x02014b50)throw Error('Invalid workbook directory');
    if(b.readUInt16LE(pos+8)&1)throw Error('Encrypted workbooks are unsupported');
    const size=b.readUInt32LE(pos+24);
    total+=size;
    if(total>24*1024*1024||size>12*1024*1024)throw Error('Workbook expands beyond the safe size limit');
    pos+=46+b.readUInt16LE(pos+28)+b.readUInt16LE(pos+30)+b.readUInt16LE(pos+32);
  }
}
// Normalize only tags belonging to the SpreadsheetML namespace. Some
// standards-compliant exporters emit prefixed workbook/worksheet tags.
function normalizeSpreadsheetXml(xml){
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const root=xml.match(/<([A-Za-z_][\w.-]*):(?:workbook|worksheet|styleSheet|sst|table)(?=[\s/>])[^>]*>/);
  if(!root)return xml;
  const prefix=root[1],safe=prefix.replace(/\./g,'\\.');
  const decl=new RegExp('\\bxmlns:'+safe+'\\s*=\\s*(["\\x27])([^"\\x27]+)\\1');
  if(root[0].match(decl)?.[2]!==ns||/\sxmlns\s*=/.test(root[0]))return xml;
  const tag=root[0].replace(new RegExp('^<'+safe+':'),'<').replace(/(\s*\/?>)$/,' xmlns="'+ns+'"$1');
  return xml.replace(root[0],()=>tag).replace(new RegExp('(<\\/?\\s*)'+safe+':(?=[A-Za-z_][\\w.-]*(?:\\s|/?>))','g'),'$1');
}
async function normalizeWorkbookBytes(bytes){
  const {createRequire}=await import('node:module');
  const require=createRequire(import.meta.url),excelRequire=createRequire(require.resolve('exceljs'));
  const JSZip=excelRequire('jszip'),zip=await JSZip.loadAsync(Buffer.from(bytes));
  let changed=false;
  for(const [name,entry] of Object.entries(zip.files)){
    if(entry.dir||!/^xl\/(?:workbook\.xml|styles\.xml|sharedStrings\.xml|worksheets\/[^/]+\.xml|tables\/[^/]+\.xml)$/.test(name))continue;
    const xml=await entry.async('string'),next=normalizeSpreadsheetXml(xml);
    if(next!==xml){zip.file(name,next);changed=true;}
  }
  return changed?await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE'}):Buffer.from(bytes);
}
async function readWorkbook(bytes){
  checkXlsx(bytes);
  bytes=await normalizeWorkbookBytes(bytes);
  const {default:ExcelJS}=await import('exceljs');
  const workbook=new ExcelJS.Workbook();
  // The importer only needs cell data. ExcelJS can crash while reconciling
  // table relationships using absolute OPC paths (e.g. openpyxl exports).
  await workbook.xlsx.load(Buffer.from(bytes),{ignoreNodes:['tableParts','drawing','conditionalFormatting','extLst','dataValidations','hyperlinks','autoFilter']});
  let count=0;
  const sheets=[];
  for(const ws of workbook.worksheets){
    if(ws.state==='hidden'||ws.state==='veryHidden')continue;
    const rows=[];
    ws.eachRow({includeEmpty:false},row=>{
      if(++count>MAX_ROWS)throw Error('Too many spreadsheet rows');
      if(row.cellCount>100)throw Error('Too many timetable columns');
      rows.push(Array.from({length:row.cellCount},(_,i)=>cellText(row.getCell(i+1))));
    });
    sheets.push({name:ws.name,rows});
  }
  return sheets;
}
async function readPDF(bytes,stations){
  if(!Buffer.from(bytes).subarray(0,5).equals(Buffer.from('%PDF-')))throw Error('Upload a real PDF');
  const dir=await mkdtemp(join(tmpdir(),'swift-schedule-'));
  try{
    const file=join(dir,'timetable.pdf');await writeFile(file,bytes,{mode:0o600});
    const {stdout:meta}=await exec('pdfinfo',[file],{timeout:6000,maxBuffer:128*1024});
    const pages=Number(meta.match(/^Pages:\s+(\d+)/m)?.[1]);
    if(!pages||pages>30)throw Error('PDF must contain 1–30 readable pages');
    const {stdout}=await exec('pdftotext',['-layout','-enc','UTF-8',file,'-'],{timeout:10000,maxBuffer:2*1024*1024});
    if(!stdout.trim())throw Error('Scanned/image-only PDFs are not supported. Upload Excel or a text-based PDF.');
    return pdfLayoutSheets(stdout,stations);
  }finally{await rm(dir,{recursive:true,force:true});}
}
export async function extractTimetable({name,bytes,stations,trains,options={}}){
  const maxBytes=options.publicationUpload===true?12*1024*1024:MAX_BYTES;
  if(!bytes?.length||bytes.length>maxBytes)throw Error('Maximum file size is '+(maxBytes/1024/1024)+' MB');
  const ext=text(name).toLowerCase().split('.').pop();
  if(ext!=='xlsx'&&ext!=='pdf')throw Error('Upload .xlsx or text-based .pdf only');
  return await new Promise((resolve,reject)=>{
    const worker=new Worker(new URL(import.meta.url),{workerData:{swiftTimetable:true,ext,bytes,stations,trains,options},resourceLimits:{maxOldGenerationSizeMb:96,maxYoungGenerationSizeMb:16,stackSizeMb:4}});
    let done=false;
    const finish=(error,result)=>{
      if(done)return;done=true;clearTimeout(timer);void worker.terminate();
      if(error)reject(error);else resolve(result);
    };
    const timer=setTimeout(()=>finish(Error('Timetable parsing timed out. Use a smaller file.')),25000);
    worker.once('message',m=>m.ok?finish(null,m.result):finish(Error(m.error)));
    worker.once('error',()=>finish(Error('Timetable parser exceeded its resources or could not read the file.')));
    worker.once('exit',code=>{if(!done)finish(Error('Timetable parser stopped ('+code+').'));});
  });
}
if(!isMainThread&&workerData?.swiftTimetable){
  try{
    const {ext,bytes,stations,trains,options}=workerData;
    const sheets=ext==='xlsx'?await readWorkbook(bytes):await readPDF(bytes,stations);
    const result=parseScheduleSheets(sheets,stations,trains,options);
    parentPort.postMessage({ok:true,result});
  }catch(error){parentPort.postMessage({ok:false,error:String(error.message||'Cannot read timetable').slice(0,220)});}
}
