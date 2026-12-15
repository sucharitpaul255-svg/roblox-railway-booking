import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createSwiftUpgrade} from '../swift-upgrade.mjs';

test('complete imports hide omitted trains, keep tickets, and publish live coach formations and tablet names',async()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE catalog(id INTEGER PRIMARY KEY,body TEXT,revision INTEGER);
    CREATE TABLE bookings(pnr TEXT PRIMARY KEY,user_id TEXT,train_id TEXT,date TEXT,coach TEXT,seat INTEGER,status TEXT,body TEXT);
    CREATE TABLE audit(id INTEGER PRIMARY KEY,actor TEXT,action TEXT,at TEXT);`);
  const make=(id,name)=>({id,name,from:'Walton',to:'Milindagar',departure:'10:00',minutes:60,classes:['3A'],capacity:72,active:true});
  db.prepare('INSERT INTO catalog VALUES(1,?,1)').run(JSON.stringify({
    trains:[make('12259','Duronto'),make('22221','Rajdhani'),make('11321','Superfast')],
    stations:[{code:'WLT',name:'Walton'},{code:'MLD',name:'Milindagar'}],destinations:[],settings:{}
  }));
  const getCatalog=()=>{const row=db.prepare('SELECT * FROM catalog').get();return {...JSON.parse(row.body),revision:row.revision};};
  const key='test-bridge';const user={user:{id:'test-admin'}};
  const upgrade=createSwiftUpgrade({db,env:{ROBLOX_BRIDGE_KEY:key,SWIFT_DM_ENABLED:'0'},auth:async()=>user,csrf:()=>{},body:async req=>req.data,json:(res,status,body)=>Object.assign(res,{status,body}),fail:(status,message)=>{throw Object.assign(Error(message),{status});},getCatalog,audit:()=>{}});
  const request=async(path,method='GET',data={},headers={})=>{
    const url=new URL(path,'http://localhost'),res={};
    try{assert.equal(await upgrade.handle({method,data,headers},res,url.pathname,url),true);return res;}
    catch(e){if(!e.status)throw e;return {status:e.status,body:{error:e.message}};}
  };
  const date='2099-01-01',next='2099-01-02',bridge={'x-api-key':key};
  const candidate={candidateId:'1',trainId:'22221',trainName:'Rajdhani',from:'Walton',to:'Milindagar',departure:'10:00',arrival:'11:00',minutes:60,originDay:0,stops:[],pass:[],source:'test.xlsx'};
  const dated={...candidate,trainId:'11321'};
  db.prepare('INSERT INTO swift_train_schedules VALUES(?,?)').run('12259',date);
  db.prepare('INSERT INTO swift_timetable_calendar_v1 VALUES(?,?,?,?)').run('11321',date,'older',JSON.stringify(dated));
  const ticket={pnr:'SR00000001',trainId:'12259',date,coach:'3A',status:'Confirmed',seat:1,coachId:'B1',from:'Walton',to:'Milindagar'};
  db.prepare('INSERT INTO bookings VALUES(?,?,?,?,?,?,?,?)').run(ticket.pnr,'uid',ticket.trainId,date,ticket.coach,1,'Confirmed',JSON.stringify(ticket));
  const editor=(await request('/api/admin/train-editor-state')).body;
  const token='a'.repeat(48);
  const preview={mode:'calendar',baseDate:date,endDate:next,name:'test.xlsx',fullImport:true,sourceTrainNumbers:['22221'],rejectedCount:0,revision:editor.catalog.revision,signatures:editor.signatures,candidates:[candidate]};
  db.prepare('INSERT INTO swift_timetable_previews VALUES(?,?,?,?)').run(token,'test-admin',Date.now()+120000,JSON.stringify(preview));
  const applied=await request('/api/admin/timetable/apply','POST',{token,candidateIds:['1']});
  assert.equal(applied.status,200,JSON.stringify(applied.body));
  assert.equal(applied.body.services,2);
  for(const day of [date,next]){
    const roster=await request('/api/route-search?from=Walton&to=Milindagar&date='+day);
    assert.deepEqual(roster.body.trains.map(t=>t.id),['22221']);
    const availability=await request('/api/availability?date='+day);
    assert.deepEqual(availability.body.trains.map(t=>t.trainId),['22221']);
  }
  assert.equal((await request('/api/public/seat-map?trainId=12259&date='+date)).status,404);
  assert.equal((await request('/api/public/boarding-stations?trainId=12259&date='+date+'&from=Walton&to=Milindagar')).status,404);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM bookings').get().n,1);
  assert.equal(db.prepare('SELECT body FROM bookings WHERE pnr=?').get(ticket.pnr).body,JSON.stringify(ticket));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM swift_train_schedules WHERE train_id=?').get('12259').n,1);
  const editor2=(await request('/api/admin/train-editor-state')).body;
  const saved=await request('/api/admin/train-with-limit','PUT',{
    originalId:'22221',expectedSignature:editor2.signatures['22221'],
    train:{...make('22221','Swift Rajdhani'),pushPull:true},arrival:'11:00',journeyDate:'',
    maxBookings:30,stops:[],coachPlan:[{code:'3A',count:20,variant:0}],
    serviceCoaches:{EOG:2,SCBP:1},coachOrder:['EOG1','B1','SCBP1']
  });
  assert.equal(saved.status,200,JSON.stringify(saved.body));
  const position=await request('/api/public/coach-positions?date='+date);
  assert.equal(position.status,200);
  assert.equal(position.body.trains.length,1);
  const [formation]=position.body.trains;
  assert.equal(formation.name,'Swift Rajdhani');
  assert.equal(formation.pushPull,true);
  assert.equal(formation.coaches.length,23);
  assert.deepEqual(formation.coaches.slice(0,3).map(c=>c.id),['EOG1','B1','HCPV1']);
  assert.equal(formation.coaches.filter(c=>!c.passenger).length,3);
  assert.equal(saved.body.catalog.trains.find(t=>t.id==='22221').serviceCoaches.HCPV,1);
  const types=(await request('/api/coach-types')).body.types;
  assert.deepEqual(Object.keys(types).slice(0,3),['3A','EOG','HCPV']);
  assert.ok(!types.SCBP);
  const oldCatalog=getCatalog(),oldTrain=oldCatalog.trains.find(t=>t.id==='22221');
  oldTrain.serviceCoaches={EOG:2,SCBP:1};
  oldTrain.coachOrder=oldTrain.coachOrder.map(id=>id.replace(/^HCPV/,'SCBP'));
  db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1').run(JSON.stringify(oldCatalog));
  const migrated=await request('/api/public/coach-positions?date='+date);
  assert.deepEqual(migrated.body.trains[0].coaches.slice(0,3).map(c=>c.id),['EOG1','B1','HCPV1']);
  const after=await request('/api/admin/train-editor-state');
  assert.deepEqual(after.body.plans['22221'].map(c=>c.code),['3A']);
  const classes=await request('/api/route-search?from=Walton&to=Milindagar&date='+date);
  assert.deepEqual(Object.keys(classes.body.trains[0].classes),['3A']);
  assert.equal((await request('/api/roblox/live-ttc/trains?date='+date)).status,401);
  const all=await request('/api/roblox/live-ttc/trains?date='+date+'&q=swift','GET',{},bridge);
  assert.deepEqual(all.body.trains.map(t=>t.trainName),['Swift Rajdhani']);
  const services=await request('/api/roblox/live-ttc/services?date='+date,'GET',{},bridge);
  assert.deepEqual(services.body.services.map(t=>t.trainName),['Swift Rajdhani']);
  // An omitted train's legacy ticket remains available for inspection.
  const existing=await request('/api/roblox/live-ttc/passengers?date='+date+'&trainNumber=12259','GET',{},bridge);
  assert.equal(existing.body.rows[0].pnr,ticket.pnr);
  const newTrain=await request('/api/admin/train-with-limit','PUT',{
    revision:getCatalog().revision,train:make('90001','New service'),arrival:'11:00',maxBookings:30,
    stops:[],coachPlan:[{code:'3A',count:1,variant:0}]
  });
  assert.equal(newTrain.status,200,JSON.stringify(newTrain.body));
  assert.equal(newTrain.body.journeyDate,'');
  // Keep DB alive for the unref'd periodic workers while the test process exits.
});
