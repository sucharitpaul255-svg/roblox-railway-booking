// Swift Rail — coach-aware ticket backend. Complete replacement.
import crypto from 'node:crypto';
import { validateCatalog } from './domain.mjs';

const API = 'https://discord.com/api/v10';
const PNR = /^SR[A-F0-9]{8}$/;
const CORE = new Set(['SL', '3A', '2A', '1A', 'CC', 'EC', '2S']);
// Railway Board coach prefixes. Layout variants are coach-design dependent.
const TYPES = {
  SL:   {name:'Sleeper',prefix:'S',variants:[['LHB 80',80,'three'],['ICF 72',72,'three']]},
  '3A': {name:'AC 3 Tier',prefix:'B',variants:[['LHB 72',72,'three'],['ICF 64',64,'three']]},
  '3E': {name:'AC 3 Tier Economy',prefix:'M',variants:[['Current 80',80,'three'],['Early LHB 83 (verify berth 81–83)',83,'three']]},
  '2A': {name:'AC 2 Tier',prefix:'A',variants:[['LHB 52',52,'two'],['ICF 46',46,'two']]},
  '1A': {name:'AC First Class',prefix:'H',variants:[['LHB 24',24,'first'],['ICF 18',18,'first']]},
  CC:   {name:'AC Chair Car',prefix:'C',variants:[['LHB 78',78,'chair5'],['Older 73',73,'chair5']]},
  EC:   {name:'Executive Chair Car',prefix:'E',variants:[['Executive 56',56,'chair4'],['Variant 52',52,'chair4']]},
  '2S': {name:'Second Sitting',prefix:'D',variants:[['LHB 108',108,'chair6'],['Older 102',102,'chair6']]},
  EA:   {name:'Anubhuti Class',prefix:'K',variants:[['Anubhuti 56',56,'chair4']]},
  FC:   {name:'Non-AC First Class',prefix:'F',variants:[['First Class 26 (verify rake)',26,'first'],['First Class 18 (verify rake)',18,'first']]},
  EV:   {name:'AC Vistadome',prefix:'EV',variants:[['LHB 44',44,'chair4'],['Custom 40 (verify rake)',40,'chair4']]},
  VS:   {name:'Non-AC Vistadome',prefix:'DV',variants:[['Tourist 44 (verify rake)',44,'chair4'],['Tourist 40 (verify rake)',40,'chair4']]},
  GR3A: {name:'Garib Rath AC 3 Tier',prefix:'G',variants:[['Garib Rath 81',81,'nine'],['Garib Rath 78',78,'nine']]},
  GRCC: {name:'Garib Rath Chair Car',prefix:'J',variants:[['Chair Car 78 (verify rake)',78,'chair5']]}
};
const clean = x => String(x ?? '—').replace(/[@`]/g,'').slice(0,160);
const integer = (x,min,max) => Number.isInteger(Number(x)) && Number(x)>=min && Number(x)<=max;
const clock = x => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x));

function position(kind, n) {
  const i = n-1;
  if (kind === 'three') {
    const labels = [['LB','Lower berth'],['MB','Middle berth'],['UB','Upper berth'],['LB','Lower berth'],['MB','Middle berth'],['UB','Upper berth'],['SL','Side lower'],['SU','Side upper']];
    return {...{code:labels[i%8][0],label:labels[i%8][1]},bay:Math.floor(i/8)+1};
  }
  if (kind === 'nine') {
    const labels = [['LB','Lower berth'],['MB','Middle berth'],['UB','Upper berth'],['LB','Lower berth'],['MB','Middle berth'],['UB','Upper berth'],['SL','Side lower'],['SM','Side middle'],['SU','Side upper']];
    return {code:labels[i%9][0],label:labels[i%9][1],bay:Math.floor(i/9)+1};
  }
  if (kind === 'two') {
    const labels = [['LB','Lower berth'],['UB','Upper berth'],['LB','Lower berth'],['UB','Upper berth'],['SL','Side lower'],['SU','Side upper']];
    return {code:labels[i%6][0],label:labels[i%6][1],bay:Math.floor(i/6)+1};
  }
  if (kind === 'first') return {code:i%2===0?'LB':'UB',label:(i%2===0?'Lower berth':'Upper berth')+' — first-class compartment (verify cabin/coupe chart)',bay:Math.floor(i/4)+1};
  // Sitting layouts are typical schematic labels, not a guarantee of rake geometry.
  const cols = kind==='chair6'?6:kind==='chair5'?5:4;
  const index=i%cols;
  const label=index===0||index===cols-1?'Window':index===1||index===cols-2?'Aisle':'Middle';
  return {code:label==='Window'?'W':label==='Aisle'?'A':'M',label:label+' seat (typical; verify coach chart)',bay:Math.floor(i/cols)+1};
}
const variant = (code, index=0) => TYPES[code].variants[index] || TYPES[code].variants[0];

export function createSwiftUpgrade({db,env,auth,csrf,body,json,fail,getCatalog,audit}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS swift_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
    INSERT OR IGNORE INTO swift_settings(key,value) VALUES('booking_open','1');
    CREATE TABLE IF NOT EXISTS swift_coaches(train_id TEXT NOT NULL,class_name TEXT NOT NULL,seats INTEGER NOT NULL,coaches INTEGER NOT NULL,PRIMARY KEY(train_id,class_name));
    CREATE TABLE IF NOT EXISTS swift_train_limits(train_id TEXT PRIMARY KEY,max_bookings INTEGER NOT NULL CHECK(max_bookings BETWEEN 1 AND 10000));
    CREATE TABLE IF NOT EXISTS swift_train_coach_plans(train_id TEXT PRIMARY KEY,plan_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_demo_payments(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires_at INTEGER NOT NULL,used_at INTEGER);
    CREATE TABLE IF NOT EXISTS swift_dm_logs(id INTEGER PRIMARY KEY AUTOINCREMENT,pnr TEXT,user_id TEXT,kind TEXT,delivered INTEGER,detail TEXT,at TEXT);
    CREATE INDEX IF NOT EXISTS idx_swift_dm_logs_at ON swift_dm_logs(id DESC);
  `);
  const send=(res,status,value)=>{json(res,status,value);return true;};
  const isOpen=()=>db.prepare("SELECT value FROM swift_settings WHERE key='booking_open'").get()?.value==='1';
  const train=id=>getCatalog().trains.find(t=>t.id===id);
  const limit=id=>db.prepare('SELECT max_bookings FROM swift_train_limits WHERE train_id=?').get(id)?.max_bookings??10;
  const getTicket=pnr=>{const row=db.prepare('SELECT body FROM bookings WHERE pnr=?').get(pnr);return row?JSON.parse(row.body):null;};
  const count=(id,date,statuses=['Pending','Confirmed'])=>{
    const placeholders=statuses.map(()=>'?').join(',');
    return db.prepare(`SELECT COUNT(*) AS n FROM bookings WHERE train_id=? AND date=? AND status IN (${placeholders})`).get(id,date,...statuses).n;
  };
  function plan(t) {
    const record=db.prepare('SELECT plan_json FROM swift_train_coach_plans WHERE train_id=?').get(t.id);
    if(record) return JSON.parse(record.plan_json);
    return t.classes.filter(code=>TYPES[code]).map(code=>{
      const prior=db.prepare('SELECT seats,coaches FROM swift_coaches WHERE train_id=? AND class_name=?').get(t.id,code);
      let v=0;
      if(prior) { const found=TYPES[code].variants.findIndex(x=>x[1]===prior.seats); if(found>=0)v=found; }
      return {code,count:Math.min(30,Math.max(1,Number(prior?.coaches||1))),variant:v,seats:prior?.seats||variant(code,v)[1]};
    });
  }
  function physical(t) {
    return plan(t).flatMap(entry=>Array.from({length:entry.count},(_,i)=>({
      id:`${TYPES[entry.code].prefix}${i+1}`,number:i+1,classCode:entry.code,
      seats:entry.seats||variant(entry.code,entry.variant)[1],
      layout:variant(entry.code,entry.variant)[2],variant:entry.variant
    })));
  }
  const classCoaches=(t,code)=>physical(t).filter(x=>x.classCode===code);
  function occupied(t,date,code){
    const used=new Map();
    const rows=db.prepare("SELECT body FROM bookings WHERE train_id=? AND date=? AND coach=? AND status='Confirmed'").all(t.id,date,code);
    for(const row of rows){const b=JSON.parse(row.body);const coachId=b.coachId || `${TYPES[code]?.prefix||'S'}${b.coachNumber||1}`;
      if(!used.has(coachId))used.set(coachId,new Set());used.get(coachId).add(Number(b.seat));}
    return used;
  }
  function available(t,date,code) {
    const used=occupied(t,date,code);
    let free=0;
    for(const coach of classCoaches(t,code)) for(let n=1;n<=coach.seats;n++) if(!used.get(coach.id)?.has(n))free++;
    return Math.max(0,Math.min(free,limit(t.id)-count(t.id,date)));
  }
  function update(b){db.prepare('UPDATE bookings SET coach=?,seat=?,status=?,body=? WHERE pnr=?').run(b.coach,Number(b.seat||0),b.status,JSON.stringify(b),b.pnr);}
  function assign(b, coachId, seatNumber) {
    const t=train(b.trainId);if(!t)fail(409,'This train was removed.');
    const coaches=classCoaches(t,b.coach);
    const coach=coaches.find(x=>x.id===coachId);
    if(!coach||!integer(seatNumber,1,coach.seats))fail(400,'Choose a valid coach and berth.');
    if(occupied(t,b.date,b.coach).get(coach.id)?.has(Number(seatNumber)))fail(409,'That berth is already occupied. Refresh the map.');
    if(count(t.id,b.date,['Confirmed'])>=limit(t.id))fail(409,'Train-wide booking limit reached.');
    const pos=position(coach.layout,Number(seatNumber));
    Object.assign(b,{coachId:coach.id,coachNumber:coach.number,seat:Number(seatNumber),berthType:pos.label,berthCode:pos.code,status:'Confirmed',confirmedAt:new Date().toISOString()});
    delete b.reason;update(b);
  }
  function choose(b){
    const t=train(b.trainId);if(!t)return null;
    const used=occupied(t,b.date,b.coach);
    const pref=String(b.preference||'').toLowerCase();
    const candidates=[];
    for(const coach of classCoaches(t,b.coach))for(let n=1;n<=coach.seats;n++)if(!used.get(coach.id)?.has(n))candidates.push({coachId:coach.id,seat:n,pos:position(coach.layout,n)});
    const specific=pref.includes('side lower')?'Side lower':pref.includes('side upper')?'Side upper':pref.includes('lower')?'Lower berth':pref.includes('middle')?'Middle berth':pref.includes('upper')?'Upper berth':pref.includes('window')?'Window':pref.includes('aisle')?'Aisle':'';
    return (specific?candidates.find(x=>x.pos.label.startsWith(specific)):null)||candidates[0]||null;
  }
  const buildEmbed=(b,kind='UPDATED')=>({
    title:`Swift Rail • ${({REQUESTED:'⏳ Request received',CONFIRMED:'✅ Ticket confirmed',REJECTED:'❌ Request rejected',CANCELLED:'🚫 Cancelled',UPDATED:'🎫 Ticket status'})[kind]||'Ticket status'}`,
    color:({Pending:0xf59e0b,Confirmed:0x16a34a,Rejected:0xdc2626,Cancelled:0x64748b})[b.status]||0x173765,
    description:b.status==='Pending'?'Your request awaits staff approval and coach/seat allocation.':b.status==='Confirmed'?'Your virtual ticket is confirmed.':b.status==='Rejected'?`Reason: ${clean(b.reason)}`:'Swift Rail virtual railway reservation.',
    fields:[{name:'PNR',value:`\`${clean(b.pnr)}\``,inline:true},{name:'Status',value:clean(b.status),inline:true},{name:'Train',value:`${clean(b.trainId)} • ${clean(b.trainName)}`},{name:'Journey',value:`${clean(b.from)} → ${clean(b.to)} | ${clean(b.date)}`},{name:'Class',value:clean(b.coach),inline:true},{name:'Allocated seat',value:b.status==='Confirmed'?`${clean(b.coachId||b.coach)} • ${b.seat} • ${clean(b.berthType||'Allocated')}`:'Awaiting staff',inline:true}],
    footer:{text:'Swift Rail • Roblox roleplay • No real payment'},timestamp:new Date().toISOString()
  });
  // Discord delivery is best effort: a passenger can disable server-member DMs.
  // Record each result so admins can distinguish Discord 50007 from a code error.
  async function discordPost(path, data) {
    for (let attempt = 0; attempt < 3; attempt++) {
      let resp;
      try {
        resp = await fetch(API + path, {
          method: 'POST',
          headers: {
            Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data),
          signal: AbortSignal.timeout(12000)
        });
      } catch (e) {
        if (attempt < 2) {
          await new Promise(resolve => setTimeout(resolve, 700 * (attempt + 1)));
          continue;
        }
        throw new Error('Discord connection timed out or failed');
      }
      if (resp.ok) return resp.json();
      let detail = {};
      try { detail = await resp.json(); } catch {}
      const code = Number(detail.code || 0);
      if ((resp.status === 429 || resp.status >= 500) && attempt < 2) {
        const retryMs = Math.min(4000, Math.max(700, Number(detail.retry_after || 1) * 1000));
        await new Promise(resolve => setTimeout(resolve, retryMs));
        continue;
      }
      const message = code === 50007
        ? 'Discord 50007: User has blocked DMs from this bot/server'
        : `Discord HTTP ${resp.status}${code ? ' / ' + code : ''}: ${String(detail.message || 'Delivery rejected').slice(0, 100)}`;
      throw new Error(message);
    }
    throw new Error('Discord DM retries exhausted');
  }

  async function deliverToUser(userId, embed) {
    if (!env.DISCORD_BOT_TOKEN) throw Error('DISCORD_BOT_TOKEN is missing');
    if (!/^\d{16,22}$/.test(String(userId))) throw Error('Invalid Discord user ID');
    const channel = await discordPost('/users/@me/channels', {
      recipient_id: String(userId)
    });
    await discordPost(`/channels/${channel.id}/messages`, {
      embeds: [embed],
      allowed_mentions: { parse: [] }
    });
  }

  async function notify(b, kind) {
    let delivered = false;
    let detail = 'Delivered';
    try {
      if (!b?.userId) throw Error('Missing Discord account on ticket');
      await deliverToUser(b.userId, buildEmbed(b, kind));
      delivered = true;
      console.log(`Swift Rail ticket DM delivered: ${kind} ${b.pnr}`);
    } catch (e) {
      detail = String(e.message || 'Unknown Discord error').slice(0, 220);
      console.warn(`Swift Rail ticket DM FAILED: ${kind} ${b?.pnr || ''}: ${detail}`);
    }
    try {
      db.prepare('INSERT INTO swift_dm_logs(pnr,user_id,kind,delivered,detail,at) VALUES(?,?,?,?,?,?)')
        .run(String(b?.pnr || ''), String(b?.userId || ''), kind,
          delivered ? 1 : 0, detail, new Date().toISOString());
    } catch (e) {
      console.warn('Swift Rail DM diagnostic log:', e.message);
    }
    return delivered;
  }

  const challengeSecret = crypto.createHash('sha256').update(
    String(env.DISCORD_CLIENT_SECRET || env.DISCORD_BOT_TOKEN || env.DISCORD_PUBLIC_KEY || crypto.randomBytes(32).toString('hex'))
  ).digest();
  function sign(value) {
    return crypto.createHmac('sha256', challengeSecret).update(value).digest('hex');
  }
  function captchaAnswer(nonce) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const digest = crypto.createHmac('sha256', challengeSecret)
      .update('captcha:' + nonce).digest();
    return Array.from(digest.subarray(0, 6), b => alphabet[b % alphabet.length]).join('');
  }
  function captchaFor(userId) {
    const nonce = crypto.randomBytes(12).toString('hex');
    const expires = Date.now() + 5 * 60 * 1000;
    const signature = sign(`challenge:${nonce}:${expires}:${userId}`);
    return {
      captchaId: `${nonce}.${expires}.${signature}`,
      captchaText: captchaAnswer(nonce),
      expiresInSeconds: 300
    };
  }
  function verifyCaptcha(captchaId, response, userId) {
    const parts = String(captchaId || '').split('.');
    if (parts.length !== 3) return false;
    const [nonce, expires, signature] = parts;
    if (!/^[a-f0-9]{24}$/.test(nonce) || !/^\d{13}$/.test(expires) || !/^[a-f0-9]{64}$/.test(signature)) return false;
    if (Number(expires) < Date.now() || Number(expires) > Date.now() + 5 * 60 * 1000) return false;
    const expected = sign(`challenge:${nonce}:${expires}:${userId}`);
    return crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex')) &&
      String(response || '').trim().toUpperCase() === captchaAnswer(nonce);
  }
  function interaction(i){if(i.type!==2)return null;const sub=i.data?.options?.find(o=>o.type===1),name=i.data?.name;const answer=(embed,privateReply=false)=>({type:4,data:{embeds:[embed],flags:privateReply?64:0}});
    if((name==='swift'&&sub?.name==='status')||name==='ticket-status'){const open=isOpen();return answer({title:open?'🟢 Swift Rail Bookings Open':'🔴 Swift Rail Bookings Closed',description:open?'Booking requests require manual staff approval.':'Please wait for bookings to reopen.',color:open?0x16a34a:0xdc2626});}
    if((name==='swift'&&sub?.name==='pnr')||name==='pnr'){const options=name==='swift'?sub.options:i.data.options;const pnr=String(options?.find(x=>x.name==='number')?.value||'').toUpperCase().trim();const uid=i.member?.user?.id||i.user?.id;const b=PNR.test(pnr)?getTicket(pnr):null;return b?.userId===uid?answer(buildEmbed(b),true):answer({title:'PNR not found',description:'No matching ticket belongs to your Discord account.',color:0xdc2626},true);}
    return null;
  }
  async function pdf(res,b){const {default:PDFDocument}=await import('pdfkit');const doc=new PDFDocument({size:'A4',margin:0,info:{Title:`Swift Rail ${b.pnr}`}});doc.on('error',e=>{console.warn('PDF:',e.message);if(!res.destroyed)res.destroy(e);});res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="SwiftRail-${b.pnr}.pdf"`,'Cache-Control':'no-store'});doc.pipe(res);
    const dark='#14335e',accent='#ed6f2e';doc.rect(0,0,595,206).fill(dark);doc.rect(0,0,595,9).fill(accent);doc.fillColor('white').font('Helvetica-Bold').fontSize(34).text('SWIFT RAIL',40,43);doc.font('Helvetica').fontSize(11).fillColor('#bfdafa').text('VIRTUAL RAILWAY RESERVATION',43,95);doc.roundedRect(35,126,525,59,12).fill('#224b82');doc.fillColor('white').font('Helvetica-Bold').fontSize(19).text(b.pnr,53,143);doc.fontSize(11).fillColor('#ffd28a').text(b.status.toUpperCase(),412,150,{width:115,align:'right'});
    doc.roundedRect(34,229,527,451,12).fill('#f4f8ff');doc.fillColor(dark).fontSize(18).text('JOURNEY DETAILS',55,253);doc.moveTo(55,287).lineTo(535,287).strokeColor('#cad7e5').stroke();doc.fontSize(19).text(clean(b.from),56,305,{width:205});doc.fillColor(accent).text('>',272,305,{width:30});doc.fillColor(dark).text(clean(b.to),331,305,{width:206,align:'right'});
    const data=[['Passenger',b.passenger],['Train',`${b.trainId} • ${b.trainName}`],['Journey date',b.date],['Departure',b.departure],['Class',b.coach],['Coach ID',b.status==='Confirmed'?(b.coachId||`Coach ${b.coachNumber||1}`):'Awaiting approval'],['Seat / Berth',b.status==='Confirmed'?`${b.seat} • ${b.berthType||'Assigned'}`:'Not yet assigned']];let y=372;for(const [k,v]of data){doc.font('Helvetica-Bold').fontSize(10).fillColor('#72829a').text(k.toUpperCase(),57,y,{width:160});doc.font('Helvetica').fontSize(12).fillColor(dark).text(clean(v),226,y-1,{width:299,ellipsis:true,height:27});y+=39;}
    doc.roundedRect(43,701,510,56,10).fill('#fff0e1');doc.font('Helvetica-Bold').fontSize(12).fillColor(dark).text(b.status==='Confirmed'?'CONFIRMED VIRTUAL TICKET':'STAFF ALLOCATION REQUIRED',60,721);doc.font('Helvetica').fontSize(9).fillColor('#657a92').text('Roblox roleplay only • Not valid on real Indian Railways • No payment',44,788,{width:508,align:'center'});doc.end();
  }
  function duration(dep,arr){if(!clock(dep)||!clock(arr))fail(400,'Use 24-hour HH:MM times.');const [h1,m1]=dep.split(':').map(Number),[h2,m2]=arr.split(':').map(Number);let n=h2*60+m2-h1*60-m1;if(n<=0)n+=1440;return n;}
  function validatePlan(input){
    if(!Array.isArray(input)||input.length>14)fail(400,'Invalid coach plan.');const out=[];let total=0;const ids=new Set();
    for(const item of input){if(!TYPES[item.code])fail(400,'Unknown coach type.');if(!integer(item.count,0,30)||!integer(item.variant,0,TYPES[item.code].variants.length-1))fail(400,'Invalid coach count or model.');
      if(out.some(x=>x.code===item.code))fail(400,'Duplicate coach type.');const count=Number(item.count),v=Number(item.variant),seats=variant(item.code,v)[1];total+=count;
      for(let i=1;i<=count;i++){const id=`${TYPES[item.code].prefix}${i}`;if(ids.has(id))fail(400,`Coach number ${id} appears twice. Choose non-overlapping types.`);ids.add(id);}
      if(count)out.push({code:item.code,count,variant:v,seats});
    }
    if(total<1||total>100)fail(400,'Select 1 to 100 reserved passenger coaches.');return out;
  }
  async function handle(req,res,p,url){
    if (p === '/api/booking-captcha' && req.method === 'GET') {
      const s = await auth(req);
      return send(res, 200, captchaFor(s.user.id));
    }
    if (p === '/api/mock-payment' && req.method === 'POST') {
      const s = await auth(req);
      csrf(req, s);
      const data = await body(req);
      if (!['DEMO_UPI','DEMO_WALLET','DEMO_CARD'].includes(data.method))
        fail(400, 'Select a demo payment method.');
      if (!verifyCaptcha(data.captchaId, data.captchaAnswer, s.user.id))
        fail(400, 'Incorrect or expired captcha. Go back to verification and refresh it.');
      const token = crypto.randomBytes(32).toString('hex');
      const hash = crypto.createHash('sha256').update(token).digest('hex');
      db.prepare('INSERT INTO swift_demo_payments(token_hash,user_id,expires_at,used_at) VALUES(?,?,?,NULL)')
        .run(hash, s.user.id, Date.now() + 10 * 60 * 1000);
      return send(res, 200, {
        paymentToken: token,
        paymentStatus: 'SIMULATED_SUCCESS',
        charged: false,
        amount: 0,
        message: 'Demo payment complete. No real transaction took place.'
      });
    }
    if (p === '/api/admin/dm-diagnostics' && req.method === 'GET') {
      await auth(req, true);
      const rows = db.prepare('SELECT pnr,kind,delivered,detail,at FROM swift_dm_logs ORDER BY id DESC LIMIT 30').all();
      return send(res, 200, { entries: rows });
    }
    if (p === '/api/admin/test-dm' && req.method === 'POST') {
      const s = await auth(req, true);
      csrf(req, s);
      const example = {
        userId: s.user.id, pnr: 'TEST', status: 'Pending',
        trainId: 'TEST', trainName: 'Discord DM Diagnostic',
        from: 'Swift Rail', to: 'Your Discord inbox', date: 'Test', coach: 'TEST'
      };
      const delivered = await notify(example, 'REQUESTED');
      const latest = db.prepare('SELECT detail FROM swift_dm_logs ORDER BY id DESC LIMIT 1').get();
      return send(res, 200, {
        delivered,
        message: delivered ? 'Test DM delivered to your Discord inbox.' : (latest?.detail || 'Discord DM failed.'),
        hint: delivered ? '' : 'Enable Direct Messages from server members, check bot access and blocked-user settings.'
      });
    }
    if(p==='/api/coach-types'&&req.method==='GET')return send(res,200,{types:TYPES});
    if(p==='/api/catalog'&&req.method==='GET'){
      const source=getCatalog();const trains=source.trains.map(t=>({...t,classes:plan(t).map(p=>p.code)}));
      return send(res,200,{...source,trains});
    }
    if(p==='/api/booking-status'&&req.method==='GET')return send(res,200,{open:isOpen()});
    if(p==='/api/admin/booking-status'&&req.method==='PUT'){const s=await auth(req,true);csrf(req,s);const b=await body(req);if(typeof b.open!=='boolean')fail(400,'Expected boolean open.');db.prepare("UPDATE swift_settings SET value=? WHERE key='booking_open'").run(b.open?'1':'0');audit(s,b.open?'Bookings opened':'Bookings closed');return send(res,200,{open:b.open});}
    if(p==='/api/availability'&&req.method==='GET'){const date=url.searchParams.get('date');if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))fail(400,'Invalid date.');return send(res,200,{date,trains:getCatalog().trains.filter(t=>t.active).map(t=>({trainId:t.id,coaches:Object.fromEntries(plan(t).map(x=>[x.code,available(t,date,x.code)])),remainingTrainBookings:Math.max(0,limit(t.id)-count(t.id,date))}))});}
    if(p==='/api/bookings'&&req.method==='POST'){
      const s=await auth(req);csrf(req,s);if(!isOpen())fail(423,'Bookings are closed.');const data=await body(req),t=train(data.trainId);
      if(!t||!t.active||!plan(t).some(x=>x.code===data.coach))fail(400,'Choose an active train and valid travel class.');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(String(data.date||''))||data.date<new Date(Date.now()-86400000).toISOString().slice(0,10))fail(400,'Invalid journey date.');
      if(!['GN','TQ','DP'].includes(data.quota))fail(400,'Invalid booking quota.');
      if(!/^[\s\S]{2,40}$/.test(String(data.passenger||'').trim())||!/^[A-Za-z0-9_]{3,20}$/.test(String(data.robloxUsername||'')))fail(400,'Invalid passenger or Roblox username.');
      if(data.discordUsername!==s.user.username)fail(400,'Use your signed-in Discord username.');
      if (!integer(data.age,1,120)) fail(400,'Enter a valid passenger age (1–120).');
      if (!['Male','Female','Other','Prefer not to say'].includes(data.gender)) fail(400,'Choose a valid gender option.');
      if (!['Indian','Other','Prefer not to say'].includes(data.citizenship)) fail(400,'Choose a citizenship option.');
      if (!/^[a-f0-9]{64}$/.test(String(data.paymentToken || ''))) fail(400,'Complete the demo payment step first.');

      if(data.quota==='DP'){
        let staff=false;try{if(env.DISCORD_BOT_TOKEN&&env.DISCORD_GUILD_ID){const resp=await fetch(`${API}/guilds/${env.DISCORD_GUILD_ID}/members/${encodeURIComponent(s.user.id)}`,{headers:{Authorization:`Bot ${env.DISCORD_BOT_TOKEN}`},signal:AbortSignal.timeout(10000)});if(resp.ok)staff=(await resp.json()).roles?.includes(env.DISCORD_STAFF_ROLE_ID)||false;}}catch{}
        if(!staff){try{await auth(req,true);staff=true;}catch{}}
        if(!staff)fail(403,'Duty Pass is staff-only.');
      }
      let b;db.exec('BEGIN IMMEDIATE');try{
        const paymentHash = crypto.createHash('sha256').update(data.paymentToken).digest('hex');
        const demoPayment = db.prepare('SELECT token_hash FROM swift_demo_payments WHERE token_hash=? AND user_id=? AND expires_at>? AND used_at IS NULL')
          .get(paymentHash, s.user.id, Date.now());
        if (!demoPayment) fail(409,'Demo payment verification expired or already used. Restart the booking flow.');
        if(count(t.id,data.date)>=limit(t.id))fail(409,'This train has reached its total booking limit for the date.');
        if(available(t,data.date,data.coach)<1)fail(409,'No available seats in this class.');
        b={pnr:'SR'+crypto.randomBytes(4).toString('hex').toUpperCase(),userId:s.user.id,trainId:t.id,trainName:t.name,from:t.from,to:t.to,departure:t.departure,minutes:t.minutes,date:data.date,coach:data.coach,quota:data.quota,passenger:String(data.passenger).trim(),discordUsername:s.user.username,robloxUsername:data.robloxUsername,preference:String(data.preference||'No preference').slice(0,60),age:Number(data.age),gender:data.gender,citizenship:data.citizenship,paymentType:'DEMO',coachId:null,coachNumber:null,seat:0,status:'Pending',createdAt:new Date().toISOString()};
        db.prepare('INSERT INTO bookings VALUES(?,?,?,?,?,?,?,?)').run(b.pnr,s.user.id,t.id,b.date,b.coach,0,'Pending',JSON.stringify(b));
        db.prepare('UPDATE swift_demo_payments SET used_at=? WHERE token_hash=? AND used_at IS NULL').run(Date.now(), paymentHash);
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      void notify(b,'REQUESTED');return send(res,201,b);
    }
    if(p==='/api/admin/train-limits'&&req.method==='GET'){await auth(req,true);return send(res,200,{limits:Object.fromEntries(getCatalog().trains.map(t=>[t.id,limit(t.id)]))});}
    if(p==='/api/admin/coach-plans'&&req.method==='GET'){await auth(req,true);return send(res,200,{plans:Object.fromEntries(getCatalog().trains.map(t=>[t.id,plan(t)]))});}
    if(p==='/api/admin/train-with-limit'&&req.method==='PUT'){
      const s=await auth(req,true);csrf(req,s);const data=await body(req);const cap=Number(data.maxBookings);
      if(!integer(cap,1,10000))fail(400,'Total Bookings must be 1–10,000.');
      const current=getCatalog();if(Number(data.revision)!==current.revision)fail(409,'Catalog changed; refresh Admin Portal.');
      const incoming=data.train;if(!incoming||typeof incoming!=='object')fail(400,'Train details required.');
      const orig=String(data.originalId||''),old=orig?current.trains.find(t=>t.id===orig):null;
      if(orig&&!old)fail(404,'Train not found.');if(orig&&orig!==incoming.id)fail(400,'Train number cannot change after creation.');
      if(!orig&&current.trains.some(t=>t.id===incoming.id))fail(409,'Train number already exists.');
      const coachPlan=validatePlan(data.coachPlan);
      const allowedCore=coachPlan.filter(x=>CORE.has(x.code)).map(x=>x.code);
      // Core domain validation only knows the original seven classes. Keep that
      // schema valid and store extended class types in our separate coach plan.
      const legacyClasses=allowedCore.length?allowedCore:['SL'];
      const merged={...old,...incoming,minutes:duration(incoming.departure,data.arrival),classes:legacyClasses,capacity:Number(old?.capacity||72)};
      const next={...current,trains:orig?current.trains.map(x=>x.id===orig?merged:x):[...current.trains,merged]};
      const checked=validateCatalog(next);
      const maxUsed=Number(db.prepare("SELECT MAX(n) AS m FROM (SELECT COUNT(*) AS n FROM bookings WHERE train_id=? AND status IN ('Pending','Confirmed') GROUP BY date)").get(merged.id)?.m||0);
      if(maxUsed>cap)fail(409,`Already ${maxUsed} active tickets on a date; raise the train-wide limit.`);
      const bookings=db.prepare("SELECT body FROM bookings WHERE train_id=? AND status IN ('Pending','Confirmed')").all(merged.id).map(x=>JSON.parse(x.body));
      for(const b of bookings){const group=coachPlan.find(x=>x.code===b.coach);
        if(!group)fail(409,`Existing ticket ${b.pnr} requires ${b.coach}. Restore that coach type.`);
        if(b.status==='Confirmed'){
          const expectedId=`${TYPES[b.coach].prefix}${b.coachNumber||1}`;
          if((b.coachId&&b.coachId!==expectedId)||(b.coachNumber||1)>group.count||Number(b.seat)>group.seats)fail(409,`Coach configuration conflicts with confirmed ticket ${b.pnr}.`);
        }
      }
      db.exec('BEGIN IMMEDIATE');try{
        db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1').run(JSON.stringify(checked));
        db.prepare('INSERT INTO swift_train_limits(train_id,max_bookings) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET max_bookings=excluded.max_bookings').run(merged.id,cap);
        db.prepare('INSERT INTO swift_train_coach_plans(train_id,plan_json) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET plan_json=excluded.plan_json').run(merged.id,JSON.stringify(coachPlan));
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      audit(s,`Train ${merged.id} saved: ${cap} bookings; ${coachPlan.reduce((n,x)=>n+x.count,0)} coaches`);
      return send(res,200,{ok:true,train:merged,catalog:getCatalog(),coachPlan,maxBookings:cap});
    }
    if(p==='/api/admin/pending'&&req.method==='GET'){await auth(req,true);return send(res,200,db.prepare("SELECT body FROM bookings WHERE status='Pending' ORDER BY rowid ASC").all().map(x=>JSON.parse(x.body)));}
    if(p==='/api/admin/seat-map'&&req.method==='GET'){
      await auth(req,true);const pnr=url.searchParams.get('pnr');if(!PNR.test(pnr||''))fail(400,'Invalid PNR.');const b=getTicket(pnr);if(!b)fail(404,'Ticket not found.');const t=train(b.trainId);if(!t)fail(409,'Train no longer exists.');
      const used=occupied(t,b.date,b.coach),coaches=classCoaches(t,b.coach).map(c=>({id:c.id,number:c.number,capacity:c.seats,seats:Array.from({length:c.seats},(_,i)=>({number:i+1,taken:!!used.get(c.id)?.has(i+1),...position(c.layout,i+1)}))}));
      return send(res,200,{pnr,className:b.coach,coaches,remainingTrainBookings:Math.max(0,limit(t.id)-count(t.id,b.date,['Confirmed']))});
    }
    if(p==='/api/admin/seat-config'&&req.method==='GET'){await auth(req,true);const t=train(url.searchParams.get('trainId'));if(!t)fail(404,'Train not found.');return send(res,200,{trainId:t.id,classes:plan(t).map(x=>({name:x.code,seats:x.seats,coaches:x.count}))});}
    const action=p.match(/^\/api\/admin\/tickets\/(SR[A-F0-9]{8})\/(confirm|reject)$/);
    if(action&&req.method==='POST'){
      const s=await auth(req,true);csrf(req,s);const data=await body(req);
      db.exec('BEGIN IMMEDIATE');let b;try{b=getTicket(action[1]);if(!b)fail(404,'Ticket not found.');if(b.status!=='Pending')fail(409,'Only pending requests can be reviewed.');
        if(action[2]==='confirm'){const t=train(b.trainId);const coachId=String(data.coachId||`${TYPES[b.coach]?.prefix||'S'}${data.coachNumber||1}`);assign(b,coachId,data.seat);}
        else{b.status='Rejected';b.seat=0;b.reason=String(data.reason||'Rejected by staff').slice(0,160);update(b);}
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      audit(s,`${b.status}: ${b.pnr}`);void notify(b,b.status==='Confirmed'?'CONFIRMED':'REJECTED');return send(res,200,b);
    }
    if(p==='/api/admin/auto-confirm'&&req.method==='POST'){
      const s=await auth(req,true);csrf(req,s);const data=await body(req);if(data.confirm!=='AUTO CONFIRM PENDING')fail(400,'Type AUTO CONFIRM PENDING.');
      const rows=db.prepare("SELECT body FROM bookings WHERE status='Pending' ORDER BY rowid ASC").all();const confirmed=[],skipped=[];
      db.exec('BEGIN IMMEDIATE');try{for(const row of rows){const b=JSON.parse(row.body);if(count(b.trainId,b.date,['Confirmed'])>=limit(b.trainId)){skipped.push(b.pnr);continue;}const chosen=choose(b);if(!chosen){skipped.push(b.pnr);continue;}assign(b,chosen.coachId,chosen.seat);confirmed.push(b);}db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      audit(s,`Auto-confirmed ${confirmed.length}`);for(const b of confirmed)void notify(b,'CONFIRMED');return send(res,200,{confirmed:confirmed.length,skipped:skipped.length,skippedPnrs:skipped});
    }
    const remove=p.match(/^\/api\/admin\/remove-all-(trains|stations|destinations|faqs)$/);
    if(remove&&req.method==='POST'){
      const s=await auth(req,true);csrf(req,s);const data=await body(req),kind=remove[1],phrase=`REMOVE ALL ${kind.toUpperCase()}`;if(data.confirm!==phrase)fail(400,`Type ${phrase} to continue.`);
      const current=getCatalog();if(kind==='trains'&&db.prepare("SELECT 1 FROM bookings WHERE status IN ('Pending','Confirmed') LIMIT 1").get())fail(409,'Active bookings exist: reject/cancel them first.');if(kind==='stations'&&(current.trains.length||current.destinations.length))fail(409,'Remove trains and destinations before stations.');
      db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1').run(JSON.stringify({...current,[kind]:[]}));
      if(kind==='trains'){db.prepare('DELETE FROM swift_train_limits').run();db.prepare('DELETE FROM swift_train_coach_plans').run();}audit(s,`Removed all ${kind}`);return send(res,200,{ok:true,kind});
    }
    const pdfMatch=p.match(/^\/api\/bookings\/(SR[A-F0-9]{8})\/pdf$/);
    if(pdfMatch&&req.method==='GET'){const s=await auth(req),b=getTicket(pdfMatch[1]);if(!b||b.userId!==s.user.id)fail(404,'Ticket not found.');if(b.status!=='Confirmed')fail(403,'PDF tickets are available only after staff confirmation.');await pdf(res,b);return true;}
    const updateMatch=p.match(/^\/api\/admin\/ticket-update\/(SR[A-F0-9]{8})$/);
    if(updateMatch&&req.method==='PATCH'){const s=await auth(req,true);csrf(req,s);const d=await body(req),b=getTicket(updateMatch[1]);if(!b)fail(404,'Ticket not found.');if(!['Rejected','Cancelled'].includes(d.status))fail(400,'Use manual confirmation to assign a seat.');b.status=d.status;b.seat=0;b.reason=String(d.reason||'Updated by staff').slice(0,160);update(b);audit(s,`${b.status}: ${b.pnr}`);void notify(b,b.status==='Rejected'?'REJECTED':'CANCELLED');return send(res,200,b);}
    return false;
  }
  return {isOpen,handle,interaction,notify};
}
