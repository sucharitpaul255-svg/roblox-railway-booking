import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ExcelJS from 'exceljs';

test('opt-in timetable correction retains PNR, berth, queues and EFT while changing boarding time',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swift-correct-'));
  const port=36100+Math.floor(Math.random()*1000),base='http://localhost:'+port;
  const child=spawn(process.execPath,['--import','./tests/discord-fixture.mjs','server.mjs'],{
    cwd:new URL('../',import.meta.url),
    env:{...process.env,PORT:String(port),BASE_URL:base,DATA_DIR:dir,DISCORD_CLIENT_ID:'test',DISCORD_CLIENT_SECRET:'test',DISCORD_BOT_TOKEN:'test',DISCORD_GUILD_ID:'test-guild',SWIFT_DM_ENABLED:'0'},
    stdio:['ignore','pipe','pipe']
  });
  let db;
  try{
    await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',code=>reject(Error('Server exited '+code)));});
    const start=await fetch(base+'/auth/discord',{redirect:'manual'});
    const state=new URL(start.headers.get('location')).searchParams.get('state');
    const callback=await fetch(base+'/auth/discord/callback?state='+state+'&code=test',{redirect:'manual',headers:{Cookie:'sr_oauth='+state}});
    assert.equal(callback.status,302);
    const cookie=callback.headers.getSetCookie().find(c=>c.startsWith('sr_session')).split(';')[0];
    const me=await(await fetch(base+'/api/me',{headers:{Cookie:cookie}})).json();
    assert.equal(me.admin,true);
    const headers={Cookie:cookie,Origin:base,'Content-Type':'application/json','X-CSRF-Token':me.csrf};
    const post=(endpoint,data)=>fetch(base+endpoint,{method:'POST',headers,body:JSON.stringify(data)});
    db=new DatabaseSync(path.join(dir,'swift-rail.sqlite'));
    db.exec('PRAGMA busy_timeout=5000');
    const date=new Date(Date.now()+3*86400000).toISOString().slice(0,10),id='SR204';
    const old={trainId:id,trainName:'Konkan Coastliner',from:'Mumbai',to:'Goa',departure:'10:00',arrival:'14:00',minutes:240,originDay:0,stops:[{code:'JP',station:'Jaipur',arrival:'11:00',departure:'11:05',arrivalOffset:60,departureOffset:65}],pass:[]};
    db.prepare('INSERT INTO swift_timetable_calendar_v1 VALUES(?,?,?,?)').run(id,date,'old',JSON.stringify(old));
    const common={userId:'test-user',trainId:id,trainName:old.trainName,date,from:'Mumbai',to:'Goa',boardingAt:'Jaipur',boardingDeparture:'11:05',departure:'10:00',minutes:240,coach:'SL',quota:'GN',createdAt:new Date().toISOString()};
    const confirmed={...common,pnr:'SR00000001',status:'Confirmed',seat:1,coachId:'S1',coachNumber:1};
    const rac={...common,pnr:'SR00000002',status:'RAC',seat:0,queueNumber:1};
    const cancelled={...common,pnr:'SR00000003',status:'Cancelled',seat:0};
    for(const b of [confirmed,rac,cancelled])db.prepare('INSERT INTO bookings VALUES(?,?,?,?,?,?,?,?)').run(b.pnr,b.userId,id,date,b.coach,b.seat,b.status,JSON.stringify(b));
    const eft={serial:'EFT-TEST',from:'Jaipur',to:'Goa',departure:'11:05',coach:'S1',seat:2,class:'SL'};
    db.prepare('INSERT INTO swift_onboard_eft_v1 VALUES(?,?,?,?,?,?,?)').run(eft.serial,id,date,'123','TestUser',JSON.stringify(eft),new Date().toISOString());
    const stamp=new Date().toISOString();
    db.prepare('INSERT INTO swift_journey_automation(train_id,journey_date,locked_at,lock_reason,chart_at) VALUES(?,?,?,?,?)').run(id,date,stamp,'CAPACITY_REACHED',stamp);
    async function scan(preserveBookings,keepStop=true){
      const workbook=new ExcelJS.Workbook(),sheet=workbook.addWorksheet('Timetable');
      sheet.addRow(['Train Number','From','To','Departure','Arrival','JP ARR','JP DEP']);
      sheet.addRow([id,'Mumbai','Goa','12:00','16:30',keepStop?'13:00':'',keepStop?'13:10':'']);
      const data=Buffer.from(await workbook.xlsx.writeBuffer()).toString('base64');
      const res=await post('/api/admin/timetable/preview',{name:'test.xlsx',data,mode:'range',eventDate:date,endDate:date,preserveBookings});
      assert.equal(res.status,200);return res.json();
    }
    assert.ok((await scan(false)).candidates[0].blocked);
    assert.ok((await scan(true,false)).candidates[0].blocked);
    const preview=await scan(true),candidate=preview.candidates[0];
    assert.equal(candidate.blocked,null);
    assert.equal(candidate.correction.bookings,2);
    assert.equal(candidate.correction.efts,1);
    const payload={token:preview.token,candidateIds:[candidate.candidateId]};
    assert.equal((await post('/api/admin/timetable/apply',payload)).status,400);
    const applied=await post('/api/admin/timetable/apply',{...payload,confirmCorrection:'UPDATE BOOKED TRAIN TIMES'});
    assert.equal(applied.status,200);
    assert.deepEqual((await applied.json()).correctionTotals,{bookings:2,efts:1});
    const read=pnr=>JSON.parse(db.prepare('SELECT body FROM bookings WHERE pnr=?').get(pnr).body);
    const b=read(confirmed.pnr);assert.equal(b.departure,'12:00');assert.equal(b.boardingDeparture,'13:10');assert.equal(b.minutes,270);assert.equal(b.status,'Confirmed');assert.equal(b.seat,1);assert.equal(b.coachId,'S1');assert.equal(b.pnr,confirmed.pnr);
    assert.equal(read(rac.pnr).queueNumber,1);assert.equal(read(rac.pnr).status,'RAC');
    assert.deepEqual(read(cancelled.pnr),cancelled);
    const e=JSON.parse(db.prepare('SELECT body FROM swift_onboard_eft_v1 WHERE serial=?').get(eft.serial).body);
    assert.equal(e.departure,'13:10');assert.equal(e.seat,2);
    assert.equal(db.prepare('SELECT chart_at FROM swift_journey_automation WHERE train_id=? AND journey_date=?').get(id,date).chart_at,stamp);
    assert.equal(JSON.parse(db.prepare('SELECT body FROM swift_timetable_calendar_v1 WHERE train_id=? AND journey_date=?').get(id,date).body).departure,'12:00');
  }finally{
    db?.close();
    if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
