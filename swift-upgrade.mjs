// Swift Rail booking note + single PNR delete · verified full-file update · 2026-11-18
// Swift Rail — coach-aware ticket backend. Complete replacement.
import crypto from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
import {PassThrough} from 'node:stream';
import {extractTimetable} from './swift-timetable.mjs';

const API = '[https://discord.com/api/v10](https://discord.com/api/v10)';
const PNR = /^SR[A-F0-9]{8}$/;
const DEFAULT_FOOD_OPTIONS = Object.freeze(['No meal required','Vegetarian','Non-Vegetarian','Jain','Eggetarian','Vegan']);
// Scaled copy of the Swift Rail badge supplied by the owner. Used on both PDF corners.
const SWIFT_RAIL_BADGE_PNG = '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';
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

// Genuine XLSX (Office Open XML) writer, dependency-free.
// Cells are inline strings, so untrusted passenger text is never parsed as formulas.
const XML = x => String(x ?? '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'')
  .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const REPORT_HEADERS = [
  'PNR','Status','Passenger Name','Roblox Username','Discord Username','Discord User ID',
  'Train Number','Train Name','From Station','Boarding At','To Station','Journey Date','Departure Time','Arrival Time',
  'Class','Coach ID','Coach Number','Seat Number','Berth Type','Seat Preference','Quota',
  'Fictional Card Style','Boarding Note','Request Created (UTC)','Confirmed (UTC)','Rejection / Cancellation Reason',
  'Recorded Age (Legacy)','Recorded Gender (Legacy)','Recorded Citizenship (Legacy)','Recorded Country (Legacy)',
  'Food Preference','VIKALP Opt-in','VIKALP Alternate Train','VIKALP Original Train'
];
function reportRow(b){
  const mins = (String(b.departure||'').split(':').map(Number));
  const total = Number.isFinite(mins[0]) && Number.isFinite(mins[1])
    ? mins[0]*60+mins[1]+Number(b.minutes||0) : NaN;
  const arrive = Number.isFinite(total)
    ? `${String(Math.floor(total/60)%24).padStart(2,'0')}:${String(total%60).padStart(2,'0')}${total>=1440?' (+1 day)':''}` : '';
  return [b.pnr,b.status==='RAC'?`RAC ${b.queueNumber||1}`:b.status==='Waitlisted'?`WL ${b.queueNumber||1}`:b.status,b.passenger,b.robloxUsername,b.discordUsername,b.userId,
    b.trainId,b.trainName,b.from,b.boardingAt||b.from,b.to,b.date,b.departure,arrive,b.coach,
    b.coachId,b.coachNumber,b.seat || '',b.berthType,b.preference,
    ({GN:'General',TQ:'Tatkal (legacy)',DP:'Duty Pass'})[b.quota]||b.quota||'General',
    b.demoCardBrand,b.boardingNote,b.createdAt,b.confirmedAt,b.reason,
    b.age??'',b.gender??'',b.citizenship??'',b.countryName??'',b.foodPreference||'Not specified',b.vikalpOpted?'Yes':'No',b.vikalpTransferredAt?(b.trainName||b.trainId):'',b.vikalpOriginalTrainName||''].map(x=>String(x??''));
}
function zipArchive(entries){
  const blocks=[],directory=[];let offset=0;
  const table=new Uint32Array(256);
  for(let n=0;n<256;n++){let c=n;for(let j=0;j<8;j++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);table[n]=c>>>0;}
  for(const [filename,content] of entries){
    const name=Buffer.from(filename,'utf8'),data=Buffer.from(content,'utf8');
    const compressed=deflateRawSync(data,{level:6});
    let crc=0xFFFFFFFF;for(const byte of data)crc=table[(crc^byte)&0xFF]^(crc>>>8);crc=(crc^0xFFFFFFFF)>>>0;
    const local=Buffer.alloc(30);
    local.writeUInt32LE(0x04034B50,0);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);
    local.writeUInt16LE(8,8);local.writeUInt32LE(crc,14);
    local.writeUInt32LE(compressed.length,18);local.writeUInt32LE(data.length,22);
    local.writeUInt16LE(name.length,26);
    blocks.push(local,name,compressed);
    const central=Buffer.alloc(46);
    central.writeUInt32LE(0x02014B50,0);central.writeUInt16LE(20,4);central.writeUInt16LE(20,6);
    central.writeUInt16LE(0x800,8);central.writeUInt16LE(8,10);
    central.writeUInt32LE(crc,16);central.writeUInt32LE(compressed.length,20);
    central.writeUInt32LE(data.length,24);central.writeUInt16LE(name.length,28);
    central.writeUInt32LE(offset,42);directory.push(central,name);
    offset+=local.length+name.length+compressed.length;
  }
  const directoryBytes=Buffer.concat(directory);
  const end=Buffer.alloc(22);end.writeUInt32LE(0x06054B50,0);
  end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);
  end.writeUInt32LE(directoryBytes.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...blocks,directoryBytes,end]);
}
function bookingWorkbook(tickets,scope){
  const rows=[REPORT_HEADERS,...tickets.map(reportRow)];
  const cellName=n=>{let result='';for(let v=n+1;v;v=Math.floor((v-1)/26))result=String.fromCharCode(65+(v-1)%26)+result;return result;};
  const sheetRows=rows.map((values,r)=>`<row r="${r+1}" ht="${r===0?26:21}" customHeight="1">${values.map((val,c)=>
    `<c r="${cellName(c)}${r+1}" t="inlineStr" s="${r===0?1:r%2===0?2:0}"><is><t xml:space="preserve">${XML(val)}</t></is></c>`
  ).join('')}</row>`).join('');
  const lastCol=cellName(REPORT_HEADERS.length-1);
  const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="[http://schemas.openxmlformats.org/spreadsheetml/2006/main](http://schemas.openxmlformats.org/spreadsheetml/2006/main)"><fonts count="2"><font><sz val="11"/><name val="Aptos"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17365B"/><bgColor indexed="64"/></fill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFECF4FD"/><bgColor indexed="64"/></fill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const cols=REPORT_HEADERS.map((_,i)=>`<col min="${i+1}" max="${i+1}" width="${[17,14,25,24,21,24,18,28,19,22,19,17,17,18,12,13,15,15,23,22,19,22,25,26,26,36,19,20,26,20,24,20,30,30][i]}" customWidth="1"/>`).join('');
  const ws=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="[http://schemas.openxmlformats.org/spreadsheetml/2006/main](http://schemas.openxmlformats.org/spreadsheetml/2006/main)"><dimension ref="A1:${lastCol}${rows.length}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols>${cols}</cols><sheetData>${sheetRows}</sheetData><autoFilter ref="A1:${lastCol}${rows.length}"/><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>`;
  const summaryRows=[['SWIFT RAIL BOOKING ARCHIVE',''],['Export scope',scope==='confirmed'?'Confirmed tickets only':'All bookings'],['Total rows',String(tickets.length)],['Confirmed',String(tickets.filter(x=>x.status==='Confirmed').length)],['Pending',String(tickets.filter(x=>x.status==='Pending').length)],['Rejected',String(tickets.filter(x=>x.status==='Rejected').length)],['Cancelled',String(tickets.filter(x=>x.status==='Cancelled').length)],['Generated (UTC)',new Date().toISOString()],['Privacy','Admin-only export. Store passenger records securely.']];
  const summarySheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="[http://schemas.openxmlformats.org/spreadsheetml/2006/main](http://schemas.openxmlformats.org/spreadsheetml/2006/main)"><dimension ref="A1:B9"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="2" width="70" customWidth="1"/></cols><sheetData>${summaryRows.map((values,r)=>`<row r="${r+1}">${values.map((v,c)=>`<c r="${c?'B':'A'}${r+1}" t="inlineStr" s="${r===0?1:0}"><is><t xml:space="preserve">${XML(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const entries=[
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="[http://schemas.openxmlformats.org/package/2006/content-types](http://schemas.openxmlformats.org/package/2006/content-types)"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="[http://schemas.openxmlformats.org/package/2006/relationships](http://schemas.openxmlformats.org/package/2006/relationships)"><Relationship Id="rId1" Type="[http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument](http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument)" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="[http://schemas.openxmlformats.org/spreadsheetml/2006/main](http://schemas.openxmlformats.org/spreadsheetml/2006/main)" xmlns:r="[http://schemas.openxmlformats.org/officeDocument/2006/relationships](http://schemas.openxmlformats.org/officeDocument/2006/relationships)"><sheets><sheet name="Bookings" sheetId="1" r:id="rId1"/><sheet name="Summary" sheetId="2" r:id="rId2"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="[http://schemas.openxmlformats.org/package/2006/relationships](http://schemas.openxmlformats.org/package/2006/relationships)"><Relationship Id="rId1" Type="[http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet](http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet)" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="[http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet](http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet)" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="[http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles](http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles)" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml',styles],['xl/worksheets/sheet1.xml',ws],['xl/worksheets/sheet2.xml',summarySheet]
  ];
  return zipArchive(entries);
}

export function createSwiftUpgrade({db,env,auth,csrf,body,json,fail,getCatalog,audit}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS swift_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
    INSERT OR IGNORE INTO swift_settings(key,value) VALUES('booking_open','1');
    CREATE TABLE IF NOT EXISTS swift_journey_automation(train_id TEXT NOT NULL,journey_date TEXT NOT NULL,locked_at TEXT NOT NULL,lock_reason TEXT NOT NULL,chart_at TEXT,chart_result TEXT,PRIMARY KEY(train_id,journey_date));
    CREATE TABLE IF NOT EXISTS swift_timetable_previews(token TEXT PRIMARY KEY,owner TEXT NOT NULL,expires INTEGER NOT NULL,body TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS swift_timetable_previews_expiry ON swift_timetable_previews(expires);
    CREATE TABLE IF NOT EXISTS swift_timetable_history_v1(id TEXT PRIMARY KEY,created_at TEXT NOT NULL,owner TEXT NOT NULL,name TEXT NOT NULL,kind TEXT NOT NULL,start_date TEXT,end_date TEXT,body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_timetable_calendar_v1(train_id TEXT NOT NULL,journey_date TEXT NOT NULL,profile_id TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(train_id,journey_date));
    CREATE INDEX IF NOT EXISTS swift_timetable_calendar_date_v1 ON swift_timetable_calendar_v1(journey_date);

    CREATE TABLE IF NOT EXISTS swift_coaches(train_id TEXT NOT NULL,class_name TEXT NOT NULL,seats INTEGER NOT NULL,coaches INTEGER NOT NULL,PRIMARY KEY(train_id,class_name));
    CREATE TABLE IF NOT EXISTS swift_train_limits(train_id TEXT PRIMARY KEY,max_bookings INTEGER NOT NULL CHECK(max_bookings BETWEEN 1 AND 10000));
    CREATE TABLE IF NOT EXISTS swift_train_coach_plans(train_id TEXT PRIMARY KEY,plan_json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_train_stops(train_id TEXT PRIMARY KEY,stops_json TEXT NOT NULL DEFAULT '[]');
    CREATE TABLE IF NOT EXISTS swift_train_schedules(train_id TEXT PRIMARY KEY,journey_date TEXT NOT NULL);
    -- V18: An override row forces all NEW tickets on this train to REGRET.
    CREATE TABLE IF NOT EXISTS swift_manual_regret(train_id TEXT PRIMARY KEY,activated_at TEXT NOT NULL,activated_by TEXT NOT NULL);
    INSERT OR IGNORE INTO swift_settings(key,value) VALUES('announce_channel_id','');
    INSERT OR IGNORE INTO swift_settings(key,value) VALUES('announce_role_id','');
    CREATE TABLE IF NOT EXISTS swift_train_queues(train_id TEXT PRIMARY KEY,rac_slots INTEGER NOT NULL DEFAULT 6, waitlist_slots INTEGER NOT NULL DEFAULT 50);

    CREATE TABLE IF NOT EXISTS swift_demo_payments(token_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires_at INTEGER NOT NULL,used_at INTEGER);
    CREATE TABLE IF NOT EXISTS swift_dm_logs(id INTEGER PRIMARY KEY AUTOINCREMENT,pnr TEXT,user_id TEXT,kind TEXT,delivered INTEGER,detail TEXT,at TEXT);
    CREATE INDEX IF NOT EXISTS idx_swift_dm_logs_at ON swift_dm_logs(id DESC);
    -- Store uploaded covers as binary blobs, not huge data URLs inside catalog JSON.
    CREATE TABLE IF NOT EXISTS swift_destination_photos(
      digest TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      content BLOB NOT NULL,
      added_at TEXT NOT NULL
    );

  `);
  // Content-addressed photos keep catalog payloads small and prevent the
  // old data:image/base64 catalog-bloat issue from recurring.
  db.prepare("INSERT OR IGNORE INTO swift_settings(key,value) VALUES('pdf_qr_secret',?)")
    .run(crypto.randomBytes(32).toString('hex'));
  const publicBase = /^https:\/\//.test(String(env.BASE_URL || ''))
    ? String(env.BASE_URL).replace(/\/+$/,'')
    : '[https://swiftrail-ticket-booking-bot.injectcloud.space](https://swiftrail-ticket-booking-bot.injectcloud.space)';
  const coverURL = digest => `${publicBase}/api/destination-cover/${digest}`;
  // Unpredictable, constant-time validated QR bearer link. Only a holder of a
  // confirmed PDF (or this QR) can obtain a copy without Discord login.
  // Revoked automatically if a booking is cancelled, rejected or deleted.
  const pdfQRSecret=()=>String(db.prepare("SELECT value FROM swift_settings WHERE key='pdf_qr_secret'").get()?.value||'');
  function pdfShareToken(b){
    return crypto.createHmac('sha256',Buffer.from(pdfQRSecret(),'hex'))
      .update('swift-rail-pdf-v1|'+b.pnr+'|'+b.userId+'|'+b.createdAt)
      .digest('hex').slice(0,40);
  }
  const publicPDFLink=b=>publicBase+'/ticket-download/'+b.pnr+'/'+pdfShareToken(b);

  function photoFromDataURL(value) {
    const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(value);
    if (!match || match[2].length > 1400000) throw Error('Upload a PNG, JPG or WebP under 750 KB.');
    const data = Buffer.from(match[2], 'base64');
    if (data.byteLength > 750000 || data.byteLength < 20)
      throw Error('Destination photo must be between 20 bytes and 750 KB.');
    const png = data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
    const jpeg = data[0]===255 && data[1]===216 && data[2]===255;
    const webp = data.toString('ascii',0,4)==='RIFF' && data.toString('ascii',8,12)==='WEBP';
    const mime = 'image/'+match[1];
    if (!(mime==='image/png' && png || mime==='image/jpeg' && jpeg || mime==='image/webp' && webp))
      throw Error('Photo contents do not match PNG/JPEG/WebP format.');
    return {data,mime};
  }
  function storePhoto(data,mime) {
    const digest=crypto.createHash('sha256').update(data).digest('hex');
    db.prepare('INSERT OR IGNORE INTO swift_destination_photos(digest,mime,content,added_at) VALUES(?,?,?,?)')
      .run(digest,mime,data,new Date().toISOString());
    return coverURL(digest);
  }
  // Upgrade V5's existing inline cover images on startup. The migration is
  // deliberately non-fatal so a bad photo never prevents the bot from starting.
  try {
    const row=db.prepare('SELECT body FROM catalog WHERE id=1').get();
    if(row) {
      const snapshot=JSON.parse(row.body);
      let changed=false;
      for(const destination of snapshot.destinations || []) {
        const old=destination.image;
        if(typeof old==='string' && old.startsWith('data:image/')) {
          try {
            const photo=photoFromDataURL(old);
            destination.image=storePhoto(photo.data,photo.mime);
            changed=true;
          } catch(e) {
            console.warn('Swift Rail legacy destination photo migration skipped:',e.message);
          }
        }
      }
      if(changed) db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1').run(JSON.stringify(snapshot));
    }
  } catch(error) {
    console.warn('Swift Rail photo recovery skipped without stopping web server:',error.message);
  }
  db.prepare("INSERT OR IGNORE INTO swift_settings(key,value) VALUES('duty_pass_role_id',?)")
    .run(String(env.DISCORD_STAFF_ROLE_ID || '').trim());
  // TTC access is configured in Admin Portal, not by a hardcoded inspector ID list.
  // Default off: no one receives TTC permission until an administrator selects a role.
  db.prepare("INSERT OR IGNORE INTO swift_settings(key,value) VALUES('ttc_role_id','')").run();
  // Administrator-managed labels only. Existing booking bodies are NEVER rewritten.
  // Keep labels short and ASCII for the Roblox paper ticket and PDF font.
  db.prepare("INSERT OR IGNORE INTO swift_settings(key,value) VALUES('food_options',?)")
    .run(JSON.stringify(DEFAULT_FOOD_OPTIONS));
  const FOOD_OPTION_MAX = 24;
  function storedFoodOptions() {
    const row=db.prepare("SELECT value FROM swift_settings WHERE key='food_options'").get();
    let options;
    try { options=JSON.parse(row?.value||'null'); }catch { options=null; }
    return Array.isArray(options)&&options.length>0?options:[...DEFAULT_FOOD_OPTIONS];
  }
  const currentFoodRevision=options=>crypto.createHash('sha256')
    .update(JSON.stringify(options)).digest('hex');
  const foodNameValid=name=>typeof name==='string'&&name.length>=2&&
    name.length<=FOOD_OPTION_MAX&&/^[A-Za-z0-9][A-Za-z0-9 ,.&()/'-]*$/.test(name);
  function normalizedFoodOptions(options) {
    if(!Array.isArray(options)||options.length<1||options.length>15)
      fail(400,'Keep between 1 and 15 food options.');
    const values=options.map(name=>typeof name==='string'?name.trim().replace(/\s+/g,' '):'');
    if(values.some(name=>!foodNameValid(name)))
      fail(400,'Each meal name must be 2-24 characters: English letters, numbers and simple punctuation only.');
    if(new Set(values.map(name=>name.toLowerCase())).size!==values.length)
      fail(400,'Duplicate food option names are not allowed.');
    return values;
  }
  const dutyRole = () => String(db.prepare("SELECT value FROM swift_settings WHERE key='duty_pass_role_id'").get()?.value || '').trim();
  const ttcRole = () => String(db.prepare("SELECT value FROM swift_settings WHERE key='ttc_role_id'").get()?.value || '').trim();
  async function memberHasRole(userId, role) {
    // Fail closed when Discord cannot verify guild membership or role.
    if(!/^\d{16,22}$/.test(role) || !env.DISCORD_BOT_TOKEN || !env.DISCORD_GUILD_ID) return false;
    try {
      const r=await fetch(`${API}/guilds/${encodeURIComponent(env.DISCORD_GUILD_ID)}/members/${encodeURIComponent(userId)}`,{
        headers:{Authorization:`Bot ${env.DISCORD_BOT_TOKEN}`},signal:AbortSignal.timeout(9000)
      });
      if(!r.ok) return false;
      const member=await r.json();
      return Array.isArray(member.roles) && member.roles.includes(role);
    } catch(e) {
      console.warn('Swift Rail role permission check failed:',e.message);
      return false;
    }
  }
  // An absent multi-role setting migrates the previous single role without
  // altering the database. An explicit [] means disabled, never fall back.
  function dutyRoles(){
    const stored=db.prepare("SELECT value FROM swift_settings WHERE key='duty_pass_role_ids'").get();
    const guildId=String(env.DISCORD_GUILD_ID||'').trim();
    let values;
    if(!stored)values=[dutyRole()];
    else {try{values=JSON.parse(stored.value);}catch{values=[];}}
    if(!Array.isArray(values))return [];
    return [...new Set(values.filter(id=>typeof id==='string'&&/^\d{16,22}$/.test(id)&&id!==guildId))].sort();
  }
  const dutyRoleRevision=()=>JSON.stringify(dutyRoles());
  async function dutyPassCheck(userId){
    const selected=dutyRoles(),guildId=String(env.DISCORD_GUILD_ID||'').trim();
    const result=(reason,extra={})=>({eligible:reason==='MATCH',configured:selected.length>0,reason,...extra});
    if(!selected.length)return result('NOT_CONFIGURED');
    if(!env.DISCORD_BOT_TOKEN||!/^\d{16,22}$/.test(guildId))return result('BOT_CONFIGURATION');
    const id=String(userId||'');
    if(!/^\d{16,22}$/.test(id))return result('IDENTITY_MISMATCH');
    try{
      const response=await fetch(API+'/guilds/'+encodeURIComponent(guildId)+'/members/'+encodeURIComponent(id),{
        headers:{Authorization:'Bot '+env.DISCORD_BOT_TOKEN},signal:AbortSignal.timeout(9000)
      });
      if(response.status===404){
        const error=await response.json().catch(()=>({}));
        return result(Number(error.code)===10007?'NOT_MEMBER':'GUILD_UNAVAILABLE');
      }
      if(!response.ok)return result(response.status===429?'RATE_LIMITED':response.status===401||response.status===403?'BOT_ACCESS':'DISCORD_UNAVAILABLE');
      const member=await response.json();
      if(String(member.user?.id||'')!==id)return result('IDENTITY_MISMATCH');
      if(!Array.isArray(member.roles))return result('DISCORD_UNAVAILABLE');
      const held=new Set(member.roles.filter(role=>typeof role==='string'));
      const matched=selected.filter(role=>held.has(role));
      // Reject stale permission decisions if an administrator changed roles
      // while the Discord request was in flight.
      if(JSON.stringify(selected)!==dutyRoleRevision())return result('ROLES_CHANGED');
      return result(matched.length?'MATCH':'NO_MATCH',{matchedRoleIds:matched,revision:JSON.stringify(selected)});
    }catch{return result('DISCORD_UNAVAILABLE');}
  }
  function dutyPassMessage(reason){
    return ({
      NOT_CONFIGURED:'Duty Pass is disabled. Ask an administrator to select eligible Discord roles.',
      NO_MATCH:'Your signed-in Discord account does not have any of the selected Duty Pass roles.',
      NOT_MEMBER:'Your signed-in Discord account is not a member of the configured Swift Rail server.',
      BOT_CONFIGURATION:'Duty Pass verification is unavailable: the Discord bot or server is not configured.',
      BOT_ACCESS:'Duty Pass verification is unavailable: the bot cannot access the configured Discord server.',
      GUILD_UNAVAILABLE:'Duty Pass verification is unavailable: the configured Discord server could not be found.',
      RATE_LIMITED:'Discord is temporarily rate limiting role verification. Please try again shortly.',
      IDENTITY_MISMATCH:'Discord account identity could not be verified. Sign in again.',
      ROLES_CHANGED:'Duty Pass roles were changed. Please try again.',
      DISCORD_UNAVAILABLE:'Discord role verification is temporarily unavailable. Please try again.'
    })[reason]||'Duty Pass role verification failed.';
  }
  async function listDutyRoles(){
    const guildId=String(env.DISCORD_GUILD_ID||'').trim();
    const roles=await discordRequest('/guilds/'+encodeURIComponent(guildId)+'/roles');
    if(!Array.isArray(roles))throw Error('Discord role list is unavailable.');
    return roles.filter(role=>role.id!==guildId&&typeof role.id==='string'&&snowflake(role.id)).map(role=>({id:role.id,name:String(role.name||role.id),position:Number(role.position)||0})).sort((a,b)=>b.position-a.position||a.name.localeCompare(b.name));
  }
  function normalizeDutyRoleSelection(values,roles){
    if(!Array.isArray(values)||values.length>250||values.some(id=>typeof id!=='string'||!/^\d{16,22}$/.test(id)))fail(400,'Select valid Discord roles from the server list.');
    const allowed=new Set(roles.map(role=>role.id)),selected=[...new Set(values)].sort();
    if(selected.some(id=>!allowed.has(id)))fail(400,'One or more selected roles do not belong to this Discord server. Refresh the role list.');
    return selected;
  }
  const ttcEligible = userId => memberHasRole(userId, ttcRole());
  const send=(res,status,value)=>{json(res,status,value);return true;};
  const setting=key=>db.prepare('SELECT value FROM swift_settings WHERE key=?').get(key)?.value;
  const setSetting=(key,value)=>db.prepare('INSERT INTO swift_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,String(value));
  const bookingSchedule=()=>{
    try{const x=JSON.parse(setting('booking_schedule')||'null');return x&&Number.isFinite(x.openAt)&&Number.isFinite(x.closeAt)&&x.openAt<x.closeAt?x:null;}
    catch{return null;}
  };
  const isOpen=(now=Date.now())=>{const schedule=bookingSchedule();return schedule?now>=schedule.openAt&&now<schedule.closeAt:setting('booking_open')==='1';};
  function parseISTDateTime(value){
    const v=String(value||'');
    if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)||!validDay(v.slice(0,10))||!clock(v.slice(11)))return NaN;
    return Date.parse(v+':00+05:30');
  }
  const istToday=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
  const addDays=(date,days)=>new Date(Date.parse(date+'T00:00:00Z')+days*86400000).toISOString().slice(0,10);

  function calendarOverlay(t,date,row){
    if(!t||!row)return t;
    const c=JSON.parse(row.body);
    return {...t,from:c.from,to:c.to,departure:c.departure,minutes:c.minutes,_calendarDate:date,_calendarStops:c.stops,_calendarProfile:row.profile_id};
  }
  const train=(id,date)=>{
    const t=getCatalog().trains.find(t=>t.id===id);
    if(!t||!date)return t;
    const row=db.prepare('SELECT body,profile_id FROM swift_timetable_calendar_v1 WHERE train_id=? AND journey_date=?').get(id,date);
    return calendarOverlay(t,date,row);
  };
  function trainsForDate(date){
    const entries=db.prepare('SELECT train_id,body,profile_id FROM swift_timetable_calendar_v1 WHERE journey_date=?').all(date);
    const byId=new Map(entries.map(x=>[x.train_id,x]));
    return getCatalog().trains.map(t=>calendarOverlay(t,date,byId.get(t.id))).filter(t=>journeyDate(t)===date);
  }
  function calendarUsesStation(station){
    const rows=db.prepare('SELECT body FROM swift_timetable_calendar_v1 WHERE journey_date>=?').all(istToday());
    return rows.some(row=>{const c=JSON.parse(row.body);return c.from===station.name||c.to===station.name||c.stops.some(x=>x.code===station.code);});
  }
  function automationTrains(now=Date.now()){
    const today=new Date(now+19800000).toISOString().slice(0,10),tomorrow=addDays(today,1),yesterday=addDays(today,-1);
    const base=getCatalog().trains.map(t=>train(t.id,journeyDate(t)));
    const seen=new Map();
    for(const t of [...base,...trainsForDate(yesterday),...trainsForDate(today),...trainsForDate(tomorrow)])if(t)seen.set(t.id+'|'+journeyDate(t),t);
    return [...seen.values()];
  }
  // An unscheduled legacy train is intentionally not bookable until an admin
  // selects its journey date in the Train Editor. Historical tickets remain.
  const journeyDate=t=>t?._calendarDate || (t ? (db.prepare('SELECT journey_date FROM swift_train_schedules WHERE train_id=?').get(t.id)?.journey_date || '') : '');
  const validDay=value=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(value||'')))return false;
    const day=Date.parse(`${value}T00:00:00Z`);
    return Number.isFinite(day) && new Date(day).toISOString().slice(0,10)===value;
  };
  const announceSetting=key=>String(db.prepare('SELECT value FROM swift_settings WHERE key=?').get(key)?.value||'').trim();
  const snowflake=value=>/^\d{16,22}$/.test(String(value||''));
  async function discordRequest(route,options={}){
    if(!env.DISCORD_BOT_TOKEN||!snowflake(env.DISCORD_GUILD_ID))throw Error('Discord bot or server is not configured.');
    const result=await fetch(`${API}${route}`,{
      ...options,headers:{Authorization:`Bot ${env.DISCORD_BOT_TOKEN}`,...options.headers},signal:AbortSignal.timeout(8500)
    });
    const response=await result.json().catch(()=>({}));
    if(!result.ok)throw Error(`Discord HTTP ${result.status}${response.message?' — '+String(response.message).slice(0,160):''}`);
    return response;
  }
  async function announcementChoices(){
    const id=encodeURIComponent(env.DISCORD_GUILD_ID||'');
    const [channels,roles]=await Promise.all([
      discordRequest(`/guilds/${id}/channels`),discordRequest(`/guilds/${id}/roles`)
    ]);
    if(!Array.isArray(channels)||!Array.isArray(roles))throw Error('Discord server channel/role list is unavailable.');
    return {
      channels:channels.filter(ch=>[0,5].includes(ch.type)).map(ch=>({id:ch.id,name:ch.name,type:ch.type})).sort((a,b)=>a.name.localeCompare(b.name)),
      roles:roles.filter(role=>role.id!==env.DISCORD_GUILD_ID).map(role=>({id:role.id,name:role.name,mentionable:!!role.mentionable})).sort((a,b)=>a.name.localeCompare(b.name))
    };
  }
  function bookingAnnouncementDate(epoch){
    return new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(epoch)).replace(',','')+' IST';
  }
  // Shared by the preview endpoint and the actual Discord sender.
  function buildBookingAnnouncement(isNowOpen,schedule=null){
    const window=!!schedule&&Number.isFinite(schedule.openAt)&&Number.isFinite(schedule.closeAt)&&schedule.openAt<schedule.closeAt;
    const description=isNowOpen
      ? ['**Swift Rail ticket bookings are now OPEN!** 🚆',
         '🎟️ Choose your train, journey date and coach to reserve your virtual ticket for free.',
         window?'🕒 **Booking opens:** '+bookingAnnouncementDate(schedule.openAt)+'\n🔒 **Booking closes:** '+bookingAnnouncementDate(schedule.closeAt):'🕒 **Closing time:** Not scheduled. Please watch this channel for updates.',
         '⚡ **Live Automatic Seat Allotment**\nAvailable seats are assigned instantly. No manual pending approval is required for normal reservations. When confirmed seats are full, eligible bookings enter RAC or Waiting List.\n\n📋 **Final Reservation Chart**\nThe chart is prepared 1 hour before the train’s originating departure. Confirmed seats remain confirmed; RAC and Waiting List are reviewed in existing priority order against available berths. Confirmation is not guaranteed. Check PNR Status and download a fresh PDF after chart preparation.\n\n🚉 **Station-wise Booking Cutoff**\nBookings remain open for upcoming departure stations, even after the train leaves its originating station, subject to confirmed seat availability and the global booking window. After chart preparation only confirmed vacant berths may be booked; RAC and Waiting List are closed. Once the scheduled departure time at your selected station is reached, the service displays TRAIN DEPARTED and new bookings from that station are disabled. All times follow the live IST clock on the website.',
         '🌐 **Booking Website:** '+publicBase,
         '⚠️ **Booking Guidelines**\n• Use your correct Roblox username and journey details.\n• Do not spam or submit duplicate reservations.\n• Availability is live; individual trains may reach REGRET before the global window closes. Search from your actual departure station and complete booking before its scheduled departure.\n• Enable Direct Messages in the Swift Rail Discord server for ticket updates and journey reminders.\n• If DMs are unavailable, run **/myticket** (optional PNR) in a Swift Rail Discord server channel where application commands are enabled. Your reply is private. Alternatively, check PNR or My Tickets on the website.',
         '*Swift Rail is a Roblox roleplay railway. No real tickets or payments.*'].join('\n\n')
      : ['**Swift Rail ticket bookings are now CLOSED.** 🔒',
         window?'🕒 **Scheduled closing:** '+bookingAnnouncementDate(schedule.closeAt):'🕒 The booking window has been closed manually.',
         '🎟️ New reservations are currently unavailable. Existing tickets remain valid subject to their individual reservation status. RAC and Waiting List passengers should check their latest ticket status. The final chart is prepared 1 hour before the train’s originating departure, and confirmations depend on vacant berths.\n\n📋 Check PNR Status and download a fresh PDF after chart preparation.\n🔔 Enable server Direct Messages for ticket updates; if unavailable, run **/myticket** in a Swift Rail Discord channel where application commands are enabled.',
         '📢 The next booking window will be announced in this channel. Please check official updates before planning your journey.',
         '🌐 **Booking Website:** '+publicBase,
         'Thank you for travelling with Swift Rail!',
         '*Swift Rail is a Roblox roleplay railway. No real tickets or payments.*'].join('\n\n');
    return {title:isNowOpen?'🟢 BOOKINGS NOW OPEN':'🔴 BOOKINGS NOW CLOSED',description,
      color:isNowOpen?0x16a34a:0xdc2626,footer:{text:'Swift Rail • Booking Status Announcement'},url:publicBase};
  }
  async function postBookingAnnouncement(isNowOpen,channelId,roleId,schedule=null){
    const embed={...buildBookingAnnouncement(isNowOpen,schedule),timestamp:new Date().toISOString()};
    const content=roleId?`<@&${roleId}>`:'';
    const payload={content,embeds:[embed],allowed_mentions:{roles:roleId?[roleId]:[],users:[],replied_user:false}};
    return discordRequest(`/channels/${encodeURIComponent(channelId)}/messages`,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
    });
  }
  const limit=id=>db.prepare('SELECT max_bookings FROM swift_train_limits WHERE train_id=?').get(id)?.max_bookings??10;
  const manualRegret=id=>!!db.prepare('SELECT 1 AS enabled FROM swift_manual_regret WHERE train_id=?').get(id);
  const stationKey=x=>String(x??'').trim().toLocaleLowerCase('en').replace(/\s+/g,' ');
  function stationFor(value) {
    const query=stationKey(value);
    return getCatalog().stations.find(st=>[st.code,st.name,st.fullName].some(n=>stationKey(n)===query))||null;
  }
  const timeMinutes=value=>{const m=/^(\d{2}):(\d{2})$/.exec(String(value));return m?Number(m[1])*60+Number(m[2]):NaN;};
  const timeAt=(origin,offset)=>{const n=timeMinutes(origin)+offset;return `${String(Math.floor(n/60)%24).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;};
  function stopPlan(t) {
    if(Array.isArray(t?._calendarStops))return t._calendarStops;
    const row=db.prepare('SELECT stops_json FROM swift_train_stops WHERE train_id=?').get(t.id);
    if(!row)return [];
    try {const stops=JSON.parse(row.stops_json);return Array.isArray(stops)?stops:[];}catch{return [];}
  }
  // Swift Rail simulation rules: one shared RAC pool (4) and one shared
  // waiting-list pool (6) for an entire train on each journey date.
  // This is NOT the official Indian Railways quota algorithm. Neither pool
  // is multiplied by coach count or coach class. RAC applies only to berth
  // classes where standing/sitting RAC is meaningful.
  const RAC_SLOTS_PER_TRAIN=4;
  const WAITING_SLOTS_PER_TRAIN=6;
  function queueLimits(t,code) {
    if(!plan(t).some(item=>item.code===code))return {racSlots:0,waitlistSlots:0};
    return {racSlots:RAC_CLASSES.has(code)?RAC_SLOTS_PER_TRAIN:0,
      waitlistSlots:WAITING_SLOTS_PER_TRAIN,scope:'train/date shared across classes'};
  }
  function routePoints(t) {
    const points=[{station:t.from,offsetArrival:0,offsetDeparture:0,code:stationFor(t.from)?.code||''}];
    const total=Number(t.minutes)||0;
    const stops=stopPlan(t);
    for(const stop of stops){
      const st=stationFor(stop.code);
      if(st)points.push({station:st.name,code:st.code,offsetArrival:stop.arrivalOffset,offsetDeparture:stop.departureOffset});
    }
    points.push({station:t.to,offsetArrival:total,offsetDeparture:total,code:stationFor(t.to)?.code||''});
    return points;
  }
  function routeLeg(t,from,to) {
    const points=routePoints(t);
    const resolve=value=>{
      const key=stationKey(value);
      return points.findIndex(pt=>[pt.station,pt.code].some(v=>stationKey(v)===key));
    };
    const start=resolve(from),end=resolve(to);
    if(start<0||end<0||end<=start)return null;
    const departure=points[start],arrival=points[end];
    return {start,end,from:departure.station,to:arrival.station,
      departure:timeAt(t.departure,departure.offsetDeparture),
      arrival:timeAt(t.departure,arrival.offsetArrival),
      departureDay:Math.floor((timeMinutes(t.departure)+departure.offsetDeparture)/1440),
      arrivalDay:Math.floor((timeMinutes(t.departure)+arrival.offsetArrival)/1440),
      minutes:arrival.offsetArrival-departure.offsetDeparture,
      stops:Math.max(0,end-start-1),route:points.map(p=>p.station)};
  }
  const ticketLeg=(t,b)=>routeLeg(t,b.from||t.from,b.to||t.to)||routeLeg(t,t.from,t.to);

  function boardableStops(t,bookedFrom,to){
    const leg=routeLeg(t,bookedFrom,to);
    if(!leg)return [];
    // A passenger may start at the booked-from station or a later scheduled
    // stop, but never at the destination or after it. Original reserved leg
    // still controls seat inventory to avoid premature resale/double booking.
    const points=routePoints(t);
    return points.slice(leg.start,leg.end).map((point,i)=>({
      name:point.station,code:point.code||'',
      departure:timeAt(t.departure,point.offsetDeparture),
      isOrigin:i===0
    }));
  }

  const overlap=(a,b)=>a.start<b.end&&b.start<a.end;
  const activeTicketStatuses=new Set(['Pending','Confirmed']);
  function relevantTickets(t,date,statuses,code=null){
    const list=db.prepare('SELECT body FROM bookings WHERE train_id=? AND date=?').all(t.id,date);
    const allowed=new Set(statuses);
    return list.map(row=>JSON.parse(row.body)).filter(b=>allowed.has(b.status)&&(!code||b.coach===code));
  }
  function peakCount(t,date,leg,statuses=['Pending','Confirmed']) {
    const booked=relevantTickets(t,date,statuses).map(b=>ticketLeg(t,b)).filter(Boolean);
    let maximum=0;
    for(let edge=leg.start;edge<leg.end;edge++){
      const n=booked.filter(b=>b.start<=edge&&b.end>edge).length;
      maximum=Math.max(maximum,n);
    }
    return maximum;
  }
  function queueCount(t,date,_leg,_code,kind){
    // Shared train/date pools: no duplicate 4 RAC + 6 WL allowances
    // for every coach class, route leg or coach instance.
    return relevantTickets(t,date,[kind]).length;
  }
  const RAC_CLASSES=new Set(['SL','3A','3E','2A','GR3A']);
  function newQueueNumber(t,date,leg,code,kind) {
    // The next passenger is RAC 1 / WL 1 when the queue is empty.
    return queueCount(t,date,leg,code,kind)+1;
  }
  function renumberQueues(t,date) {
    if(!t)return;
    const rows=db.prepare('SELECT body FROM bookings WHERE train_id=? AND date=? ORDER BY rowid ASC').all(t.id,date);
    const preceding=[];
    for(const row of rows) {
      const b=JSON.parse(row.body);
      if(!['RAC','Waitlisted'].includes(b.status))continue;
      const leg=ticketLeg(t,b);if(!leg)continue;
      const position=1+preceding.filter(prior=>prior.b.status===b.status).length;
      if(b.queueNumber!==position){b.queueNumber=position;update(b);}
      preceding.push({b,leg});
    }
  }
  function queueLabel(b,t){
    if(b.status==='RAC')return `RAC ${b.queueNumber||1}`;
    if(b.status!=='Waitlisted')return b.status;
    // Swift Rail uses only two queue labels: RAC and WL.
    // Historical GNWL/RLWL/PQWL/DPWL values are left in stored records
    // for backwards compatibility, but never displayed to passengers.
    return `WL ${b.queueNumber||1}`;
  }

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

  // Swift Rail game-only 72-berth LHB 3AC (B coaches).
  // Numbering is the user's actual Roblox 3AC layout, not standard IR 3AC.
  const SWIFT_LHB_3AC_72 = [
    ['LB','Lower berth'],['MB','Middle berth'],['UB','Upper berth'],
    ['SL','Side lower'],['SU','Side upper'],['UB','Upper berth'],
    ['MB','Middle berth'],['LB','Lower berth']
  ];
  function seatPosition(coach,seatNumber) {
    if(coach.classCode!=='3A'||coach.seats!==72||coach.variant!==0)
      return position(coach.layout,seatNumber);
    const i=seatNumber-1, bay=Math.floor(i/8),offset=i%8;
    // Cabins 2 and 9 swap seats 4 and 5, as supplied by the game owner.
    const labels=[...SWIFT_LHB_3AC_72];
    if((bay===1||bay===8)&&offset===3) return {code:'SU',label:'Side upper',bay:bay+1};
    if((bay===1||bay===8)&&offset===4) return {code:'SL',label:'Side lower',bay:bay+1};
    return {code:labels[offset][0],label:labels[offset][1],bay:bay+1};
  }
  const classCoaches=(t,code)=>physical(t).filter(x=>x.classCode===code);
  function occupied(t,date,code,from=t.from,to=t.to){
    const requested=routeLeg(t,from,to)||routeLeg(t,t.from,t.to);
    const used=new Map();
    for(const b of relevantTickets(t,date,['Confirmed'],code)){
      const assigned=ticketLeg(t,b);
      if(!assigned||!overlap(requested,assigned))continue;
      const coachId=b.coachId || `${TYPES[code]?.prefix||'S'}${b.coachNumber||1}`;
      if(!used.has(coachId))used.set(coachId,new Set());
      used.get(coachId).add(Number(b.seat));
    }
    return used;
  }
  function available(t,date,code,from=t.from,to=t.to){
    const leg=routeLeg(t,from,to);
    if(!leg)return 0;
    const used=occupied(t,date,code,from,to);
    let free=0;
    for(const coach of classCoaches(t,code))for(let n=1;n<=coach.seats;n++)if(!used.get(coach.id)?.has(n))free++;
    // Pending approvals are unassigned but still reserve a physical place
    // in their class. Without this check a 20-seat rake could accept 30
    // pending requests while every berth appeared free on the live map.
    const classCapacity=classCoaches(t,code).reduce((sum,coach)=>sum+coach.seats,0);
    const classReserved=relevantTickets(t,date,['Pending','Confirmed'],code).length;
    return Math.max(0,Math.min(free,limit(t.id)-count(t.id,date),
      classCapacity-classReserved));
  }
  // Admission is capped at configured confirmed quota + the existing shared
  // RAC/WL pools. Once reached, a durable train/date seal cannot be reopened
  // by chart promotion, cancellation, restart, or the manual global switch.
  const liveStatuses=['Pending','Confirmed','RAC','Waitlisted'];
  const admissionCap=t=>limit(t.id)+RAC_SLOTS_PER_TRAIN+WAITING_SLOTS_PER_TRAIN;
  const admittedCount=(t,date)=>count(t.id,date,liveStatuses);
  const departureEpoch=(t,date)=>t&&validDay(date)&&clock(t.departure)?Date.parse(date+'T'+t.departure+':00+05:30'):NaN;
  const CHART_LEAD_MINUTES=60;
  const chartEpoch=(t,date)=>departureEpoch(t,date)-CHART_LEAD_MINUTES*60000;
  const journeyControl=(t,date)=>db.prepare('SELECT locked_at,lock_reason,chart_at,chart_result FROM swift_journey_automation WHERE train_id=? AND journey_date=?').get(t.id,date);
  function sealJourney(t,date,reason,now=Date.now()){
    db.prepare('INSERT OR IGNORE INTO swift_journey_automation(train_id,journey_date,locked_at,lock_reason) VALUES(?,?,?,?)').run(t.id,date,new Date(now).toISOString(),reason);
    // A later capacity seal must remain durable even if the chart already exists.
    if(reason==='CAPACITY_REACHED')db.prepare("UPDATE swift_journey_automation SET lock_reason='CAPACITY_REACHED' WHERE train_id=? AND journey_date=? AND lock_reason='CHART_PREPARED'").run(t.id,date);
  }
  function journeyLocked(t,date,now=Date.now()){
    if(!t||!validDay(date))return false;
    if(journeyControl(t,date))return true;
    const cutoff=chartEpoch(t,date);
    return (Number.isFinite(cutoff)&&now>=cutoff)||admittedCount(t,date)>=admissionCap(t);
  }
  // Chart preparation freezes the original RAC/WL allocation, not the
  // availability of every future station. Server time controls each leg.
  function stationDepartureEpoch(t,date,from,to){
    const leg=routeLeg(t,from,to),dep=departureEpoch(t,date);
    if(!leg||!Number.isFinite(dep))return NaN;
    const offset=Number(routePoints(t)[leg.start]?.offsetDeparture);
    return Number.isFinite(offset)?dep+offset*60000:NaN;
  }
  function lastBoardingEpoch(t
