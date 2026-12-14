import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

test('admin cleanup isolates normal bookings, EFTs and timetable configuration', async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'swift-cleanup-'));
  const port=35100+Math.floor(Math.random()*1000),base='http://localhost:'+port;
  const child=spawn(process.execPath,['--import','./tests/discord-fixture.mjs','server.mjs'],{
    cwd:new URL('../',import.meta.url),
    env:{...process.env,PORT:String(port),BASE_URL:base,DATA_DIR:dir,DISCORD_CLIENT_ID:'test',DISCORD_CLIENT_SECRET:'test',DISCORD_BOT_TOKEN:'test',DISCORD_GUILD_ID:'test-guild'},
    stdio:['ignore','pipe','pipe']
  });
  let db;
  try{
    await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',code=>reject(Error('Server exited '+code)));});
    const eftPath='/api/admin/clear-all-eft',ttPath='/api/admin/clear-all-timetable';
    assert.equal((await fetch(base+eftPath)).status,401);
    assert.equal((await fetch(base+ttPath)).status,401);
    const start=await fetch(base+'/auth/discord',{redirect:'manual'});
    const state=new URL(start.headers.get('location')).searchParams.get('state');
    const callback=await fetch(base+'/auth/discord/callback?state='+state+'&code=test',{redirect:'manual',headers:{Cookie:'sr_oauth='+state}});
    assert.equal(callback.status,302);
    const cookie=callback.headers.getSetCookie().find(c=>c.startsWith('sr_session')).split(';')[0];
    const me=await(await fetch(base+'/api/me',{headers:{Cookie:cookie}})).json();
    assert.equal(me.admin,true);
    const headers={Cookie:cookie,Origin:base,'Content-Type':'application/json','X-CSRF-Token':me.csrf};
    const stats=async endpoint=>{const r=await fetch(base+endpoint,{headers});assert.equal(r.status,200);return r.json();};
    const post=(endpoint,data,custom=headers)=>fetch(base+endpoint,{method:'POST',headers:custom,body:JSON.stringify(data)});
    db=new DatabaseSync(path.join(dir,'swift-rail.sqlite'));
    db.exec('PRAGMA busy_timeout=5000');
    const day='2099-01-01',id='cleanup-test';
    db.prepare('INSERT INTO swift_timetable_calendar_v1 VALUES(?,?,?,?)').run(id,day,'test','{}');
    db.prepare('INSERT INTO swift_train_schedules VALUES(?,?)').run(id,day);
    db.prepare('INSERT INTO swift_train_limits VALUES(?,?)').run(id,30);
    db.prepare('INSERT INTO swift_train_stops VALUES(?,?)').run(id,'[]');
    db.prepare('INSERT INTO swift_onboard_eft_v1 VALUES(?,?,?,?,?,?,?)').run('EFT-TEST',id,day,'123','TestUser','{"serial":"EFT-TEST","coach":"B1","seat":1}',new Date().toISOString());
    db.prepare('INSERT INTO bookings VALUES(?,?,?,?,?,?,?,?)').run('SR00000001','test',id,day,'SL',1,'Confirmed','{"pnr":"SR00000001"}');
    let tt=await stats(ttPath),eft=await stats(eftPath);
    assert.equal(eft.total,1);
    const ttInput=()=>({confirm:'DELETE ALL TIMETABLE DATA',expectedCount:tt.total,revision:tt.revision});
    assert.equal((await post(ttPath,ttInput())).status,409);
    assert.equal((await post(eftPath,{confirm:'wrong',expectedCount:1})).status,400);
    assert.equal((await post(eftPath,{confirm:'DELETE ALL EFT',expectedCount:0})).status,409);
    assert.equal((await post(eftPath,{confirm:'DELETE ALL EFT',expectedCount:1},{...headers,'X-CSRF-Token':'wrong'})).status,403);
    assert.equal((await post(eftPath,{confirm:'DELETE ALL EFT',expectedCount:1})).status,200);
    assert.equal((await stats(eftPath)).total,0);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM bookings WHERE pnr=?').get('SR00000001').n,1);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM swift_timetable_calendar_v1 WHERE train_id=?').get(id).n,1);
    assert.equal((await post(ttPath,ttInput())).status,409);
    db.prepare("UPDATE bookings SET status='Cancelled' WHERE pnr=?").run('SR00000001');
    db.prepare('INSERT INTO swift_journey_automation(train_id,journey_date,locked_at,lock_reason) VALUES(?,?,?,?)').run(id,day,new Date().toISOString(),'CAPACITY_REACHED');
    tt=await stats(ttPath);
    const catalogBefore=db.prepare('SELECT body,revision FROM catalog WHERE id=1').get();
    const result=await post(ttPath,ttInput());assert.equal(result.status,200);
    assert.equal((await stats(ttPath)).total,0);
    assert.equal(db.prepare('SELECT COUNT(*) AS n FROM bookings WHERE pnr=?').get('SR00000001').n,1);
    assert.equal(db.prepare('SELECT max_bookings FROM swift_train_limits WHERE train_id=?').get(id).max_bookings,30);
    assert.equal(db.prepare('SELECT stops_json FROM swift_train_stops WHERE train_id=?').get(id).stops_json,'[]');
    const catalogAfter=db.prepare('SELECT body,revision FROM catalog WHERE id=1').get();
    assert.equal(catalogAfter.body,catalogBefore.body);
    assert.equal(catalogAfter.revision,catalogBefore.revision+1);
  }finally{
    db?.close();
    if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
