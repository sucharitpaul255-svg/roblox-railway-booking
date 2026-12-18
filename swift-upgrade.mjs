// Swift Rail booking note + single PNR delete · verified full-file update · 2026-11-18
// Swift Rail — coach-aware ticket backend. Complete replacement.
import crypto from 'node:crypto';
import {deflateRawSync} from 'node:zlib';
import {PassThrough} from 'node:stream';
import {extractTimetable,parseScheduleSheets} from './swift-timetable.mjs';

const API = 'https://discord.com/api/v10';
const PNR = /^SR[A-F0-9]{8}$/;
const DEFAULT_FOOD_OPTIONS = Object.freeze(['No meal required','Vegetarian','Non-Vegetarian','Jain','Eggetarian','Vegan']);
// Scaled copy of the Swift Rail badge supplied by the owner. Used on both PDF corners.
const SWIFT_RAIL_BADGE_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAYAAADDPmHLAAAIPUlEQVR42u2dUWgUVxSG/5mJTRMxuEXS+CClaSy+lViECC3qi0RqISoS+qStEJAgAREJpc9WqwgiGhBS61MJQROoxeiDWCi4UDTkodKauLRI6zak3RC7xs3u3NuHzaYx2Zmd2Z2dubPzHwjIZjMzu/e75/7n3HOuWubL3RIKmNZUD5q/NvHnv9BVeRg5l+GIBGC6Sg9DCCIOACEgAISAABACAkAICAAhIACvQEAQIgwAvQEBoBEALgcEgMsBASAEBIAQEABCQAAIAQEgBASAEBAAQkAACAEBIAQEgBAQAEJAAAgBASAEBIAQEABCQAAIQUmri9KHZQNqiADQzBeVzXCjUYlZrzp06gKweXtlf6/ScjPzCwFwa8bB0zXhYkV8CHLyPhCLUQTSCACNANCoATwwc7jfHek7eqA1t65eo8dvQk79WJngXLcRemcfAfDLcgNdQCoFaTRCM18UDflWhpSy7YOiAACAnLxf8hr2178P+fxZKIVr6AAwB3uWBt8q3neSE1iyTHopXpdzmTLj9nrIyfswh/tDB0G4AEhOQcw8BVzOVjdJJbtkUQGSwr9XQqYB9AAqWjnu3coTFF63AoEA+GxaUz3q9p0DWtogpxPW77NY/4sKxg2boH/cX/Rv5HQCWnMr5HQC5vXjFSwbBKDywTdfQH+7E2hpcz3IpVy/1bUKr2vNrdA2bIGcm2AegEYAvF+3bdw5jR6ARgBoBIBGAJSyuX8IQFRMjN9UutLHcR5AS2ch164J7yd4mfY+AlmYhhi/WfyXmTQwm4Q5MVYTINcBQOgh8BqAuQzErbP2b1qWXg5ziflSJpAQrIDAxf6B1lQPpFJA0xvh1gBaOhu+kXp9bfDPkEpB27w9lPUAq0Rg2CCQz5/5fs+Vmz/61v2hrWIuuhkUluVAGo2QiQlgsMdW0Ontn0Dv6PYOgA1bYBzI31MTYmkzqmYACJsmEDNP7X9/9zK01m2OdwtX7vmvul5iAtq671zXAaq4dWybB1BtOZB6+WkLmfjJ+Qx/rRnGgfPQN2yyrCYSD2/AHOxxvWmlWsRQ8htVCQKtuRXGjsNAat79H9c7F4tyYTp/ryNXoG3eXhQCaTRCzDyFef04kJwKLQSOplQQEGhCFH/gjm4YO/flISjyU2lTacEDLIX7B09D37rf8rpyLoPstWPWiSPFIXBcEaSSJtA7+4D1LcBs0jIyEIkJb+/35jsw71yy1hm3zgKZtCuxqYImcFUSphQENl+0iA8BD+JArMG7+7Xvhb5xC3IjJ4rOXmk0Qox/6zraCBoC16pKS2fDmTDywlrabMXh8qUjLMtB2bI6qhAsF4eeRjgBQVDRdnBkPUFBHLa+5zkEfoNQcT1AGCCQc9Xr2XEadbgZWD8h8KQgxDcIklOuu4KrDlcFTaUqQOBZRZBfEIgH8bIycEF5CNXN05IwXyCINUBMPkbuaq8SvQNeJJ6C9AKe1wT6BQEA5K725mP+GrZqC8OqFIX6KQzN0QGIsQs176qrBUHVqoJ9gyDWAPPeSGlxmEkTAj8BqBoExXYCYw1L4jDQAVqYDh0EVe8L8BSCljZob623hmDycR6C5BNoTdLXMDDfqr4rdJ7Al8YQLyGoOzoK/f0OawhmnkI8ul21+NwqCtC37vf1pDCvIPCtM8hLCIyDp/+vCbCZlX55AGN3byDHxHkBga+tYY4hSM2XLP/SO/tgdJ+w1gV+fJ51G7Hm0EXo7Xut35R8UlUgK4XA995ARxDEGhzF+Hr7Xqw5dNFaF1Q7idLZZ1sRbA73Qzy6rbQnCKQ51KkncBTjt7TZ64IgLDmF3EBXxQdQ+gFBYN3BTj2BeW/EUe7fOHgaRtdRTyCoJJwT8SFkrx3LZ/B81CLlQhBoe7hTCJzm/vWObtQd/zowXSDGLkDcvRxsLsINBC9zwZ8P4BQCLZ1F7vxnJXWB1tyKuk8vQd/8rm8QyOkEzMEeiIc3fJ/1lUKgxAERTiCQa9fkl4TRgZJp30LZltGxuywI3NT2yelE3jv99asSg+8WAmVOCHEcIi6mfXMDXSUbMvSuz/O6oEoaQMSHkLva63vuwUsIlDop1HHZeawB8vdZZK8dg7HjsG0ptt7RDa11m/OHSM1Dc1DrJ0ZP5UM8BQd+JQSrDrZe9ppyR8W6gaAQKmI2aZuJs20KXd4ylpqHsXOffVYvOQXz+68gJh8DMbUH3w4CJT2AawiWhYryj59hHLni/mbLtomN7hO2WT0xfhPmnUv5/H9IBr8UBMqeEuZq72AxVMye2eO+TGw2CcQaSqZ0xdiFpXODpBGuwbfTBNrCF7uk0g/tphVtUfEbXUcdt2gVjn+3M3O4H8LjVrPAJ1hTPSYSs9DlQk7tB3XpCQqhohg95ez6doO/mNKttcFfpQEKEGiv1SkLgStPEGuAGb8D+fdvMD46WdYRLiI+BPOHb14RnLVo+qvxb05pT1CWLiijd1+MXchHFxEwfXUSJFc7n64QKg6dc1w5bA73w7w3UtOzvmQYKBdySi8HrsVhIVS0+b/9CildpOYjM/i2YWBNicPCkvAgjuyZPatSyMtTulEa/JJ5gFqEAKn5vC5Y3FWM0npf9DvMnPywZB5A1eWgrFzBysgiYi5/VR7A0Rdca55gERotnY3k4DteAqIAQdTN1V5ALUJAANzOGkIQbQAIAQEgBASAEBAAQkAACAEBIAQEgBAQAEJAAAgBASAEBIAQhMUKPQJVbwwhBBH2AISAABACAkAICMAKCFRvQCEAEfcGUYIg0PbwmmpFIwDUBQSAEBAAGgFgdEAAKAwJADUBASAEBIAQEABCoLL9BxoAcONqHA7hAAAAAElFTkSuQmCC';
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
const SERVICE_TYPES = {
  EOG:{name:'End-on Generation Power Car',prefix:'EOG',variants:[['LHB Power Car',0,'service']],nonPassenger:true},
  HCPV:{name:'High Capacity Parcel Van',prefix:'HCPV',variants:[['LHB HCPV',0,'service']],nonPassenger:true}
};
// SCBP was the old label in v36. Preserve the saved vehicle counts and positions.
const normalizeFormationId=id=>typeof id==='string'?id.replace(/^SCBP(?=\d+$)/,'HCPV'):id;
function formationCoaches(passengerPlan,serviceCoaches={},order=[]){
  const eogCount=Number(serviceCoaches.EOG)||0;
  const hcpvCount=Number(serviceCoaches.HCPV??serviceCoaches.SCBP)||0;
  const makeCoaches=(code,count,variantIdx=0,startNum=1)=>{
    const type=TYPES[code]||SERVICE_TYPES[code];
    const design=type.variants?.[Number(variantIdx)||0]?.[0]||type.variants?.[0]?.[0]||'';
    const rakeType=/\bICF\b|Older/i.test(design)?'ICF':(code==='GR3A'||code==='GRCC')?'GARIB':'LHB';
    return Array.from({length:count},(_,i)=>({
      id:type.prefix+(startNum+i),code,name:type.name,passenger:!type.nonPassenger,design,rakeType
    }));
  };
  // Place EOG power cars end-to-end (EOG1 right behind leading engine, EOG2+ at rear end)
  const coaches=[
    ...makeCoaches('EOG',Math.min(1,eogCount),0,1),
    ...passengerPlan.flatMap(g=>makeCoaches(g.code,g.count,g.variant,1)),
    ...makeCoaches('HCPV',hcpvCount,0,1),
    ...makeCoaches('EOG',Math.max(0,eogCount-1),0,2)
  ];
  const byId=new Map(coaches.map(c=>[c.id,c]));
  const result=[];
  for(const id of (Array.isArray(order)?order:[]).map(normalizeFormationId))if(byId.has(id)){result.push(byId.get(id));byId.delete(id);}
  return [...result,...byId.values()];
}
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
  const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Aptos"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17365B"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFECF4FD"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"/><xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  const cols=REPORT_HEADERS.map((_,i)=>`<col min="${i+1}" max="${i+1}" width="${[17,14,25,24,21,24,18,28,19,22,19,17,17,18,12,13,15,15,23,22,19,22,25,26,26,36,19,20,26,20,24,20,30,30][i]}" customWidth="1"/>`).join('');
  const ws=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${lastCol}${rows.length}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols>${cols}</cols><sheetData>${sheetRows}</sheetData><autoFilter ref="A1:${lastCol}${rows.length}"/><pageMargins left="0.25" right="0.25" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>`;
  const summaryRows=[['SWIFT RAIL BOOKING ARCHIVE',''],['Export scope',scope==='confirmed'?'Confirmed tickets only':'All bookings'],['Total rows',String(tickets.length)],['Confirmed',String(tickets.filter(x=>x.status==='Confirmed').length)],['Pending',String(tickets.filter(x=>x.status==='Pending').length)],['Rejected',String(tickets.filter(x=>x.status==='Rejected').length)],['Cancelled',String(tickets.filter(x=>x.status==='Cancelled').length)],['Generated (UTC)',new Date().toISOString()],['Privacy','Admin-only export. Store passenger records securely.']];
  const summarySheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:B9"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="2" width="70" customWidth="1"/></cols><sheetData>${summaryRows.map((values,r)=>`<row r="${r+1}">${values.map((v,c)=>`<c r="${c?'B':'A'}${r+1}" t="inlineStr" s="${r===0?1:0}"><is><t xml:space="preserve">${XML(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const entries=[
    ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Bookings" sheetId="1" r:id="rId1"/><sheet name="Summary" sheetId="2" r:id="rId2"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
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
    CREATE TABLE IF NOT EXISTS swift_public_timetable_dates_v1(journey_date TEXT PRIMARY KEY,train_ids TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_timetable_publication_stages_v1(id TEXT PRIMARY KEY,owner TEXT NOT NULL,created_at INTEGER NOT NULL,name TEXT NOT NULL,journey_date TEXT NOT NULL,revision INTEGER NOT NULL,body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_timetable_publication_sources_v1(id TEXT PRIMARY KEY,created_at TEXT NOT NULL,name TEXT NOT NULL,start_date TEXT NOT NULL,end_date TEXT NOT NULL,body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_timetable_discord_v1(history_id TEXT PRIMARY KEY, channel_id TEXT NOT NULL, role_id TEXT NOT NULL, status TEXT NOT NULL, detail TEXT NOT NULL DEFAULT '', message_id TEXT, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_cycle_timetables_v1(direction TEXT PRIMARY KEY,name TEXT NOT NULL,from_code TEXT NOT NULL,to_code TEXT NOT NULL,uploaded_at TEXT NOT NULL,body TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_cycle_train_map_v1(direction TEXT NOT NULL,pdf_name_key TEXT NOT NULL,train_id TEXT NOT NULL,PRIMARY KEY(direction,pdf_name_key));
    CREATE TABLE IF NOT EXISTS swift_train_booking_notice_v1(token TEXT PRIMARY KEY,owner TEXT NOT NULL,created_at INTEGER NOT NULL,expires INTEGER NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL,message_id TEXT);
    CREATE TABLE IF NOT EXISTS swift_whats_new_v1(id TEXT PRIMARY KEY,created_at TEXT NOT NULL,actor TEXT NOT NULL,title TEXT NOT NULL,feature_ids TEXT NOT NULL,channel_id TEXT NOT NULL,role_ids TEXT NOT NULL,description TEXT NOT NULL,status TEXT NOT NULL,message_id TEXT);
    CREATE TABLE IF NOT EXISTS swift_reschedule_notice_v1(history_id TEXT PRIMARY KEY,channel_id TEXT NOT NULL,roles TEXT NOT NULL,status TEXT NOT NULL,message_id TEXT,updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS swift_onboard_eft_v1(serial TEXT PRIMARY KEY,train_id TEXT NOT NULL,journey_date TEXT NOT NULL,passenger_roblox_id TEXT NOT NULL,passenger_username TEXT NOT NULL,body TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(train_id,journey_date,passenger_roblox_id));
    CREATE INDEX IF NOT EXISTS swift_onboard_eft_service_v1 ON swift_onboard_eft_v1(train_id,journey_date);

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
  try{db.exec("ALTER TABLE swift_whats_new_v1 ADD COLUMN color TEXT DEFAULT 'orange'");}catch{}
  try{db.exec("ALTER TABLE swift_whats_new_v1 ADD COLUMN updated_at TEXT");}catch{}
  // Content-addressed photos keep catalog payloads small and prevent the
  // old data:image/base64 catalog-bloat issue from recurring.
  db.prepare("INSERT OR IGNORE INTO swift_settings(key,value) VALUES('pdf_qr_secret',?)")
    .run(crypto.randomBytes(32).toString('hex'));
  const publicBase = /^https:\/\//.test(String(env.BASE_URL || ''))
    ? String(env.BASE_URL).replace(/\/+$/,'')
    : 'https://swiftrail-ticket-booking-bot.injectcloud.space';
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
  // Prefer the explicit multi-role configuration, falling back to the
  // original single role only when no multi-role setting has ever existed.
  const dutyRoles=()=>{
    const stored=setting('duty_pass_role_ids');
    if(stored===undefined)return snowflake(dutyRole())&&dutyRole()!==env.DISCORD_GUILD_ID?[dutyRole()]:[];
    try{
      const ids=JSON.parse(stored);
      return Array.isArray(ids)&&ids.every(id=>typeof id==='string'&&snowflake(id)&&id!==env.DISCORD_GUILD_ID)?[...new Set(ids)].sort():[];
    }catch{return [];}
  };
  const dutyRevision=()=>JSON.stringify(dutyRoles().slice().sort());
  async function dutyEligibility(userId){
    const configured=dutyRoles(),revision=dutyRevision();
    if(!configured.length)return {eligible:false,configured:false,matchedRoleIds:[],revision,message:'No Duty Pass roles are configured.'};
    try{
      const member=await discordRequest('/guilds/'+encodeURIComponent(env.DISCORD_GUILD_ID||'')+'/members/'+encodeURIComponent(userId));
      if(!Array.isArray(member.roles))throw Error('Discord membership could not be verified.');
      const matchedRoleIds=configured.filter(id=>member.roles.includes(id));
      if(revision!==dutyRevision())return {eligible:false,configured:true,matchedRoleIds:[],revision,message:'Duty Pass roles changed. Please try again.'};
      return {eligible:matchedRoleIds.length>0,configured:true,matchedRoleIds,revision,message:matchedRoleIds.length?'Your Discord account has an authorized Duty Pass role.':'Your Discord account does not hold any configured Duty Pass role.'};
    }catch(error){
      return {eligible:false,configured:true,matchedRoleIds:[],revision,message:'Discord membership verification failed. Check server membership or try again.'};
    }
  }
  const roleEligible=async userId=>(await dutyEligibility(userId)).eligible;
  // Global public booking windows do not restrict authorized Duty Pass.
  // Actual staff eligibility is verified independently before issuing a ticket.
  const bookingWindowAllows=(quota,open=isOpen())=>open||quota==='DP';
  const send=(res,status,value)=>{json(res,status,value);return true;};
  const setting=key=>db.prepare('SELECT value FROM swift_settings WHERE key=?').get(key)?.value;
  const setSetting=(key,value)=>db.prepare('INSERT INTO swift_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,String(value));
  const saveBookingSchedules=rows=>setSetting('booking_schedules_v2',JSON.stringify(rows));
  function bookingSchedules(){
    const stored=setting('booking_schedules_v2');
    if(stored!==undefined){
      const rows=JSON.parse(stored);
      if(!Array.isArray(rows))throw Error('Invalid booking schedule storage.');
      return rows;
    }
    let legacy=null;
    try{legacy=JSON.parse(setting('booking_schedule')||'null');}catch{}
    const rows=[];
    if(legacy&&Number.isFinite(legacy.openAt)&&Number.isFinite(legacy.closeAt)&&legacy.openAt<legacy.closeAt){
      const now=Date.now(),observed=setting('booking_schedule_observed')||'';
      rows.push({...legacy,id:crypto.randomUUID(),journeyDate:'',openAttempted:now>=legacy.openAt&&observed===legacy.openAt+':'+legacy.closeAt+':1',closeAttempted:now>=legacy.closeAt&&observed===legacy.openAt+':'+legacy.closeAt+':0'});
    }
    saveBookingSchedules(rows);
    setSetting('booking_schedule_mode',rows.length?'scheduled':'manual');
    return rows;
  }
  const scheduleMode=()=>{const rows=bookingSchedules();return setting('booking_schedule_mode')|| (rows.length?'scheduled':'manual');};
  const scheduleState=(row,now=Date.now())=>row.cancelledAt?'Cancelled':now<row.openAt?'Upcoming':now<row.closeAt?'Active':'Completed';
  const bookingSchedule=(now=Date.now())=>{
    if(scheduleMode()!=='scheduled')return null;
    const rows=bookingSchedules().filter(row=>!row.cancelledAt).sort((a,b)=>a.openAt-b.openAt);
    return rows.find(row=>row.openAt<=now&&now<row.closeAt)||rows.find(row=>row.openAt>now)||rows.at(-1)||null;
  };
  const isOpen=(now=Date.now())=>{const schedule=bookingSchedule(now);return scheduleMode()==='scheduled'?!!schedule&&now>=schedule.openAt&&now<schedule.closeAt:setting('booking_open')==='1';};
  const scheduledClosure=()=>scheduleMode()==='scheduled';
  function updateScheduleRecord(id,patch){
    const rows=bookingSchedules(),index=rows.findIndex(row=>row.id===id);
    if(index<0)return;
    rows[index]={...rows[index],...patch};saveBookingSchedules(rows);
  }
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
  // A full import is the authoritative passenger roster for each covered date.
  // Keep old schedules for existing PNRs/EFTs and staff chart operations.
  function publicRoster(date){
    const row=db.prepare('SELECT train_ids FROM swift_public_timetable_dates_v1 WHERE journey_date=?').get(date);
    return row?new Set(JSON.parse(row.train_ids)):null;
  }
  function isPublicService(t,date){
    if(!t||!t.active||journeyDate(t)!==date)return false;
    const roster=publicRoster(date);
    return !roster||roster.has(t.id);
  }
  function publicTrainsForDate(date){
    const roster=publicRoster(date);
    return trainsForDate(date).filter(t=>t.active&&(!roster||roster.has(t.id)));
  }
  function savePublicRoster(days,choices){
    const wanted=new Map(days.map(d=>[d,new Set()]));
    for(const day of days)for(const c of choices){
      const date=addDays(day,c.originDay||0);
      if(!wanted.has(date))wanted.set(date,new Set());
      wanted.get(date).add(c.trainId);
    }
    const write=db.prepare('INSERT INTO swift_public_timetable_dates_v1 VALUES(?,?) ON CONFLICT(journey_date) DO UPDATE SET train_ids=excluded.train_ids');
    for(const [date,ids] of wanted)write.run(date,JSON.stringify([...ids]));
  }
  function calendarUsesStation(station){
    const rows=db.prepare('SELECT body FROM swift_timetable_calendar_v1 WHERE journey_date>=?').all(istToday());
    return rows.some(row=>{const c=JSON.parse(row.body);return c.from===station.name||c.to===station.name||c.stops.some(x=>x.code===station.code);});
  }
  function automationTrains(now=Date.now()){
    const today=new Date(now+19800000).toISOString().slice(0,10),tomorrow=addDays(today,1);
    const base=getCatalog().trains.map(t=>train(t.id,journeyDate(t)));
    const seen=new Map();
    for(const t of [...base,...trainsForDate(today),...trainsForDate(tomorrow)])if(t)seen.set(t.id+'|'+journeyDate(t),t);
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
  // Recover authoritative dates from older full file imports on first upgrade.
  // Later imports update the roster atomically; partial corrections never replace it.
  if(!db.prepare("SELECT 1 FROM swift_settings WHERE key='public_roster_migrated_v1'").get()){
    db.exec('BEGIN IMMEDIATE');
    try{
      const histories=db.prepare("SELECT name,start_date,end_date,body FROM swift_timetable_history_v1 WHERE kind='calendar' ORDER BY created_at,rowid").all();
      for(const h of histories){
        if(!/\.(xlsx|pdf|png|jpe?g|webp)$/i.test(h.name)||!validDay(h.start_date)||!validDay(h.end_date)||h.start_date>h.end_date)continue;
        const choices=JSON.parse(h.body).candidates;
        if(!Array.isArray(choices)||!choices.length||choices.some(c=>typeof c.trainId!=='string'||!Number.isInteger(c.originDay||0)||(c.originDay||0)<0||(c.originDay||0)>7))continue;
        const days=[];
        for(let d=h.start_date;d<=h.end_date&&days.length<366;d=addDays(d,1))days.push(d);
        if(days.at(-1)!==h.end_date||addDays(h.end_date,7)<istToday())continue;
        savePublicRoster(days,choices);
      }
      db.prepare("INSERT INTO swift_settings(key,value) VALUES('public_roster_migrated_v1','1')").run();
      db.exec('COMMIT');
    }catch(error){db.exec('ROLLBACK');throw error;}
  }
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
  const formatJourneyDate=value=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',weekday:'long',day:'2-digit',month:'long',year:'numeric'}).format(new Date(value+'T00:00:00+05:30'));
  const formatJourneyRange=(start,end)=>{
    if(!start)return 'Follow the published timetable.';
    if(end&&end!==start)return formatJourneyDate(start)+' – '+formatJourneyDate(end);
    return formatJourneyDate(start);
  };
  function parseJourneyRange(rawStart,rawEnd,required=false){
    const journeyDate=String(rawStart||'').trim();
    let journeyEndDate=String(rawEnd||'').trim();
    if(required&&!validDay(journeyDate))fail(400,'Choose a valid journey date.');
    if(journeyDate&&!validDay(journeyDate))fail(400,'Choose a valid journey start date.');
    if(journeyEndDate){
      if(!journeyDate)fail(400,'Choose a journey start date before selecting an end date.');
      if(!validDay(journeyEndDate))fail(400,'Choose a valid journey end date.');
      if(journeyEndDate<journeyDate)fail(400,'Journey end date must be on or after the start date.');
      if(journeyEndDate===journeyDate)journeyEndDate='';
    }
    return {journeyDate,journeyEndDate};
  }
  // One source of truth for preview and real Discord messages.
  function buildBookingAnnouncement(isNowOpen,schedule=null){
    const window=!!schedule&&Number.isFinite(schedule.openAt)&&Number.isFinite(schedule.closeAt)&&schedule.openAt<schedule.closeAt;
    const journeyText=formatJourneyRange(schedule?.journeyDate,schedule?.journeyEndDate);
    const description=isNowOpen?[
      '**Swift Rail ticket bookings are now OPEN!** 🚆\nYour next railway adventure starts here.',
      '🎟️ Pick your favourite train, choose your coach and reserve your free virtual ticket. Make every journey feel like a real railway adventure!',
      window?'🕒 **Booking opens:** '+bookingAnnouncementDate(schedule.openAt)+'\n🔒 **Booking closes:** '+bookingAnnouncementDate(schedule.closeAt):'🕒 **Closing time:** Not scheduled. Follow official updates.',
      '📅 **Select Date of Journey:** '+journeyText,
      '🔁 **Plan your round trip**\nBook both Walton → Milindagar and Milindagar → Walton services to enjoy the complete Swift Rail experience. You may book more than one ticket for distinct journeys, subject to availability.',
      '⚡ **Live Automatic Seat Allotment**\nAvailable seats are assigned instantly. Normal bookings do not require manual pending approval. Eligible passengers may receive RAC or Waiting List when confirmed seats are unavailable.',
      '📋 **Final Reservation Chart**\nRAC and Waiting List are reviewed at chart preparation against available berths. Confirmation is not guaranteed. Check PNR Status and download a fresh PDF after chart preparation. Individual services may stop accepting bookings before the global window closes.',
      '🚉 **Station-wise Booking Cutoff**\nBook from an upcoming station before its scheduled departure, subject to confirmed availability and the global booking window. After chart preparation, only vacant confirmed berths can be booked; RAC and Waiting List are closed.',
      '🌐 **Booking Website:** '+publicBase,
      '⚠️ **Booking Rules**\n• Use genuine Roblox usernames and accurate journey details.\n• Do not spam or submit duplicate booking requests.\n• Abuse or repeated spam may result in moderation action.\n• Enable Direct Messages in the Swift Rail Discord server for ticket updates and journey reminders.\n• If DMs are unavailable, use **/myticket** in a server channel where application commands are enabled, or check PNR / My Tickets on the website.',
      '*Swift Rail is a Roblox roleplay railway. No real tickets or payments.*'
    ].join('\n\n'):[
      '**Swift Rail virtual ticket booking is now CLOSED.** 🔒',
      window?'🕒 **Booking opens:** '+bookingAnnouncementDate(schedule.openAt)+'\n🔒 **Booking closes:** '+bookingAnnouncementDate(schedule.closeAt):'🕒 The booking window has been closed manually.',
      '📅 **Select Date of Journey:** '+journeyText,
      '🎟️ General reservations are currently unavailable. Authorized staff may still book Duty Pass tickets, subject to train availability and departure cutoff. Existing tickets remain subject to their reservation status. RAC and Waiting List passengers should check their latest PNR after chart preparation.',
      '🔔 Enable Discord Direct Messages for ticket updates. If unavailable, use **/myticket** in a server channel where application commands are enabled.',
      '📢 Please follow this channel for the next booking announcement.',
      '🌐 **Booking Website:** '+publicBase,
      'Thank you for travelling with Swift Rail!',
      '*Swift Rail is a Roblox roleplay railway. No real tickets or payments.*'
    ].join('\n\n');
    return {title:isNowOpen?'🟢 BOOKINGS NOW OPEN':'🔴 BOOKINGS NOW CLOSED',description,color:isNowOpen?0x16a34a:0xdc2626,footer:{text:'Swift Rail • Booking Status Announcement'},url:publicBase};
  }
  async function postBookingAnnouncement(isNowOpen,channelId,roleId,schedule=null){
    const embed={...buildBookingAnnouncement(isNowOpen,schedule),timestamp:new Date().toISOString()};
    const content=roleId?'<@&'+roleId+'>':'';
    const payload={content,embeds:[embed],allowed_mentions:{roles:roleId?[roleId]:[],users:[],replied_user:false}};
    return discordRequest('/channels/'+encodeURIComponent(channelId)+'/messages',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
    });
  }
  async function editBookingEmbed(channelId,messageId,open,schedule,legacy=false){
    if(!snowflake(channelId)||!snowflake(messageId))fail(400,'Invalid Discord message link.');
    const channel=await discordRequest('/channels/'+channelId);
    if(String(channel.guild_id)!==String(env.DISCORD_GUILD_ID))fail(400,'Choose a message from the configured Swift Rail server.');
    const route='/channels/'+channelId+'/messages/'+messageId;
    const old=await discordRequest(route),bot=await discordRequest('/users/@me');
    const prior=old.embeds?.[0];
    if(String(old.author?.id)!==String(bot.id)||!prior||!/^🟢 BOOKINGS NOW OPEN$|^🔴 BOOKINGS NOW CLOSED$/.test(prior.title||''))fail(400,'Only existing booking announcements sent by this bot can be edited.');
    const wasOpen=prior.title.includes('OPEN');
    if(open!==null&&wasOpen!==open)fail(400,'The linked announcement is not the selected opening/closing type.');
    const embed=buildBookingAnnouncement(wasOpen,schedule);
    if(legacy){
      // The older schedule may have been overwritten. Preserve its exact historical times.
      const lines=String(prior.description||'').split('\n').filter(line=>/^🕒 \*\*(Booking opens|Closing time|Scheduled closing):\*\*|^🔒 \*\*Booking closes:\*\*|^🕒 The booking window has been closed manually\./.test(line));
      if(!lines.length)fail(400,'Could not identify the original booking times; message unchanged.');
      embed.description=embed.description.replace(wasOpen?'🕒 **Closing time:** Not scheduled. Follow official updates.':'🕒 The booking window has been closed manually.',()=>lines.join('\n'));
    }
    if(prior.timestamp)embed.timestamp=prior.timestamp;
    await discordRequest(route,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({embeds:[embed],allowed_mentions:{parse:[]}})});
    return {channelId,messageId};
  }

  // Independent timetable announcement settings and durable, one-post-per-import outbox.
  const timetableRoleIds=value=>[...new Set(String(value||'').split(',').filter(snowflake))].slice(0,10);
  const timetableDiscordConfig=()=>({channelId:announceSetting('timetable_channel_id'),roleId:announceSetting('timetable_role_id'),roleIds:timetableRoleIds(announceSetting('timetable_role_id'))});
  const publicationSource=id=>db.prepare('SELECT * FROM swift_timetable_publication_sources_v1 WHERE id=?').get(id);
  const publicationStage=id=>db.prepare('SELECT * FROM swift_timetable_publication_stages_v1 WHERE id=?').get(id);
  function mergePublicationCandidates(groups){
    const unique=new Map();
    for(const rows of groups)for(const row of rows){
      const key=JSON.stringify([row.trainId,row.serviceDate,row.from,row.to,row.departure]);
      const previous=unique.get(key);
      const signature=x=>JSON.stringify([x.minutes,x.stops.map(s=>[s.code,s.arrivalOffset,s.departureOffset])]);
      if(previous&&signature(previous)!==signature(row))fail(400,'Conflicting timings for '+row.trainId+' across uploaded files.');
      if(!previous)unique.set(key,row);
    }
    if(!unique.size||unique.size>300)fail(400,'Publication must contain 1–300 distinct train timings.');
    return [...unique.values()];
  }
  const latestPublicationImport=()=>db.prepare("SELECT id,name,start_date,end_date,created_at FROM swift_timetable_history_v1 WHERE kind IN ('calendar','legacy') ORDER BY created_at DESC,rowid DESC LIMIT 1").get();
  const timetableJob=id=>db.prepare('SELECT * FROM swift_timetable_discord_v1 WHERE history_id=?').get(id);
  function timetableEnqueue(id,config){
    if(!snowflake(config.channelId))return false;
    db.prepare("INSERT OR IGNORE INTO swift_timetable_discord_v1(history_id,channel_id,role_id,status,updated_at) VALUES(?,?,?,'pending',?)").run(id,config.channelId,config.roleId||'',Date.now());
    return true;
  }
  function timetableJobStatus(id,status,detail='',messageId=null){
    db.prepare('UPDATE swift_timetable_discord_v1 SET status=?,detail=?,message_id=?,updated_at=? WHERE history_id=?').run(status,String(detail).slice(0,300),messageId,Date.now(),id);
  }
  function timetablePublication(id){
    const uploaded=publicationSource(id);
    const history=uploaded?{...uploaded,kind:'publication'}:db.prepare('SELECT * FROM swift_timetable_history_v1 WHERE id=?').get(id);
    if(!history)fail(404,'Timetable import not found.');
    if(!['calendar','legacy','publication'].includes(history.kind))fail(400,'Only applied imports or reviewed publication sources can be published.');
    const data=JSON.parse(history.body),candidates=data.candidates;
    if(!Array.isArray(candidates)||!candidates.length||candidates.length>300)fail(400,'No supported applied train timings in this snapshot.');
    // Use actual dates recorded at apply; older fixed-date snapshots retain their origin-day offsets.
    const rows=candidates.map(c=>{
      const date=c.serviceDate||(validDay(history.start_date)?addDays(history.start_date,c.originDay||0):null);
      const end=c.serviceEndDate||(history.kind==='calendar'&&validDay(history.end_date)?addDays(history.end_date,c.originDay||0):date);
      if(!validDay(date)||!validDay(end)||end<date||!clock(c.departure)||!Number.isInteger(c.minutes)||c.minutes<1||c.minutes>=1440||!Array.isArray(c.stops))fail(400,'Snapshot contains an unknown date or invalid timing. Import a dated timetable first.');
      const stamp=offset=>{
        if(!Number.isInteger(offset)||offset<0||offset>c.minutes)fail(400,'Invalid imported station offset.');
        const minute=timeMinutes(c.departure)+offset;
        const shift=Math.floor(minute/1440);
        return timeAt(c.departure,offset)+(shift?' +'+shift:'');
      };
      const stops=c.stops.map(s=>({code:String(s.code),name:String(s.station||stationFor(s.code)?.name||s.code),arr:stamp(s.arrivalOffset),dep:stamp(s.departureOffset),offset:s.arrivalOffset}));
      return {number:String(c.trainId),name:String(c.trainName||train(c.trainId)?.name||c.trainId),from:String(c.from),to:String(c.to),date,end,departure:c.departure,arrival:stamp(c.minutes),stops};
    });
    const routeMap=new Map();
    for(const row of rows){
      const key=JSON.stringify([row.from,row.to]);
      if(!routeMap.has(key))routeMap.set(key,{from:row.from,to:row.to,rows:[]});
      routeMap.get(key).rows.push(row);
    }
    const groups=[...routeMap.values()].sort((a,b)=>Number(!/walt[ao]n/i.test(a.from))-Number(!/walt[ao]n/i.test(b.from))||a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
    const pages=[];
    for(const group of groups){
      // Derive physical ordering from the actual passenger stop sequence, not assumed station names.
      const stations=new Map(),edges=new Map();
      for(const row of group.rows){
        for(const stop of row.stops){
          if(!stations.has(stop.code)){stations.set(stop.code,{code:stop.code,name:stop.name,offsets:[]});edges.set(stop.code,new Set());}
          stations.get(stop.code).offsets.push(stop.offset);
        }
        for(let i=1;i<row.stops.length;i++)edges.get(row.stops[i-1].code).add(row.stops[i].code);
      }
      const remaining=new Set(stations.keys()),order=[];
      const avg=x=>stations.get(x).offsets.reduce((a,b)=>a+b,0)/stations.get(x).offsets.length;
      while(remaining.size){
        const eligible=[...remaining].filter(x=>![...remaining].some(y=>edges.get(y).has(x))).sort((a,b)=>avg(a)-avg(b)||a.localeCompare(b));
        if(!eligible.length)fail(400,'Conflicting intermediate station order. Review the timetable before publication.');
        remaining.delete(eligible[0]);order.push(stations.get(eligible[0]));
      }
      if(order.length>12)fail(400,'This route has too many intermediate stations for a readable poster.');
      group.stations=order;
      group.rows.sort((a,b)=>a.date.localeCompare(b.date)||a.departure.localeCompare(b.departure)||a.number.localeCompare(b.number));
      const parts=Math.ceil(group.rows.length/18);
      for(let i=0;i<parts;i++)pages.push({from:group.from,to:group.to,stations:order,rows:group.rows.slice(i*18,i*18+18),part:i+1,parts});
    }
    if(pages.length>9)fail(400,'Timetable exceeds nine readable image pages. Publish smaller timetable imports.');
    const first=rows.map(r=>r.date).sort()[0],last=rows.map(r=>r.end).sort().at(-1);
    const dateText=first===last?formatJourneyDate(first):formatJourneyDate(first)+' – '+formatJourneyDate(last);
    const escapeMd=v=>String(v).replace(/([\\*_~\x60>|])/g,'\\$1').replace(/@/g,'＠').replace(/[\r\n]/g,' ');
    const summary=groups.map(g=>'**'+escapeMd(g.from)+' → '+escapeMd(g.to)+'**').join('\n');
    const description=['**Your next railway adventure awaits!** 🚆','📅 **Date of Journey:** '+dateText,'🕒 **All timings:** 24-hour format (IST)',summary,'📋 **Passenger Timetable**\nRead the complete train-by-train schedule directly in the embeds below, or open the attached timetable images. ARR = arrival, DEP = departure, +1 = next calendar day. Stations without a passenger stop are omitted from the text and marked with a dash in the images.','🔁 **Plan your complete journey**\nReserve your onward and return journeys separately and enjoy the full Swift Rail experience. Multiple tickets for distinct journeys are welcome, subject to availability.','🎟️ **Book your free virtual ticket:** '+publicBase,'*Imported timetable snapshot. Check the booking website for live availability, schedule changes and booking status. Roblox roleplay only; no real tickets or payments.*'].join('\n\n');
    if(description.length>4096)fail(400,'Timetable description is too large for Discord.');
    const embed={title:'🚆 SWIFT RAIL | PASSENGER TIMETABLE',description,color:0xe85d04,footer:{text:'Swift Rail • Official Passenger Timetable'}};
    // Narrow, train-by-train blocks wrap naturally on phones. Never use wide
    // monospaced tables or inline fields that collapse differently on mobile.
    const tick=String.fromCharCode(96),mono=value=>tick+value+tick;
    const textPages=[];
    for(const [imageIndex,page] of pages.entries()){
      const blocks=page.rows.map(row=>{
        const title='**'+escapeMd(row.number)+' | '+escapeMd(row.name)+'**';
        const dates=row.date===first&&row.end===last?'':'\nJourney date: '+row.date+(row.date!==row.end?' to '+row.end:'');
        return [title+dates,
          mono(row.departure)+' DEP · '+escapeMd(row.from),
          ...row.stops.map(stop=>mono(stop.arr)+' ARR / '+mono(stop.dep)+' DEP · '+escapeMd(stop.name)),
          mono(row.arrival)+' ARR · '+escapeMd(row.to)
        ].join('\n');
      });
      const chunks=[];let current=[];
      for(const block of blocks){
        if(block.length>3200)fail(400,'A train timing block is too long for Discord.');
        if(current.length&&(current.join('\n\n').length+block.length+2>3200||current.length>=12)){chunks.push(current);current=[];}
        current.push(block);
      }
      if(current.length)chunks.push(current);
      for(const [chunkIndex,chunk] of chunks.entries()){
        const part=page.parts>1?' · Image '+page.part+'/'+page.parts:'';
        const section=chunks.length>1?' · Text '+(chunkIndex+1)+'/'+chunks.length:'';
        textPages.push({imageIndex:chunkIndex===chunks.length-1?imageIndex:null,embed:{
          title:('🚆 '+page.from+' → '+page.to+part+section).slice(0,256),
          description:chunk.join('\n\n'),color:0xe85d04,
          footer:{text:'Swift Rail • 24-hour IST • +1 = next day'}
        }});
      }
    }
    return {embed,pages,textPages,trainCount:rows.length,dateText};
  }

  // Dedicated publication-only recognition. The original booking timetable
  // import is deliberately not modified. Tesseract runs locally with bounds.
  let publicationDetectBusy=false;
  function publicationImageSize(bytes,ext){
    let w=0,h=0;
    if(ext==='webp'){
      if(bytes.length<12||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid WebP image.');
      return; // Pillow independently verifies dimensions before decoding.
    }
    if(ext==='png'){
      if(bytes.length<24||bytes.readUInt32BE(0)!==0x89504e47||bytes.toString('ascii',12,16)!=='IHDR')throw Error('Invalid PNG image.');
      w=bytes.readUInt32BE(16);h=bytes.readUInt32BE(20);
    }else{
      if(bytes.length<4||bytes.readUInt16BE(0)!==0xffd8)throw Error('Invalid JPEG image.');
      let p=2;
      while(p+4<bytes.length){
        if(bytes[p++]!==0xff)break;
        while(bytes[p]===0xff)p++;
        const marker=bytes[p++];
        if(marker===0xda||marker===0xd9||p+2>bytes.length)break;
        const size=bytes.readUInt16BE(p);
        if(size<2||p+size>bytes.length)break;
        if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)&&size>=7){h=bytes.readUInt16BE(p+3);w=bytes.readUInt16BE(p+5);break;}
        p+=size;
      }
    }
    if(!w||!h||w>5000||h>5000||w*h>12000000)throw Error('Image must be at most 12 megapixels and 5000 pixels per side.');
  }
  function publicationOCRSheets(tsv,stations){
    const words=String(tsv).split(/\r?\n/).slice(1).map(line=>{
      const a=line.split('\t'),value=a.slice(11).join('\t').trim();
      if(a[0]!=='5'||!value)return null;
      const [x,y,w,h]=a.slice(6,10).map(Number);
      return {value,x:x+w/2,y:y+h/2,h,bottom:y+h,conf:Number(a[10])};
    }).filter(Boolean);
    if(!words.length)throw Error('No readable image text.');
    const key=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/ludhiyana/g,'ludhiana').replace(/walton/g,'waltan').replace(/suliver/g,'sulivar');
    const matchStation=value=>{
      const k=key(value);if(k.length<3)return null;
      const matches=stations.filter(st=>[st.code,st.name,st.fullName].filter(Boolean).some(n=>{const v=key(n);return v===k||k.length>=6&&v.length>=6&&(v.startsWith(k)||k.startsWith(v));}));
      return matches.length===1?matches[0]:null;
    };
    const median=arr=>{const a=[...arr].sort((a,b)=>a-b);return a[Math.floor(a.length/2)]||12;};
    const h=median(words.map(w=>w.h)),tol=Math.max(5,h*.65);
    const bands=[];
    for(const w of words.sort((a,b)=>a.y-b.y||a.x-b.x)){
      const last=bands.at(-1);
      if(last&&Math.abs(w.y-last.y)<=tol){last.words.push(w);last.y=last.words.reduce((n,v)=>n+v.y,0)/last.words.length;}
      else bands.push({y:w.y,words:[w]});
    }
    const labels=[],isLabel=w=>/^(arr|are|arh|arrival|dep|departure)$/i.test(w.value.replace(/[.:]/g,''));
    for(const band of bands){
      if(!band.words.some(isLabel))continue;
      const nearby=words.filter(w=>Math.abs(w.y-band.y)<=h*2.2&&isLabel(w)).sort((a,b)=>a.x-b.x);
      const cols=[];for(const w of nearby)if(!cols.some(v=>Math.abs(v.x-w.x)<h*1.1))cols.push(w);
      if(cols.length<2||!/^dep/i.test(cols[0].value)||!/^ar[reh]/i.test(cols.at(-1).value))continue;
      if(labels.some(old=>Math.abs(old.y-band.y)<h*5))continue;
      const top=Math.min(...cols.map(x=>x.y)),bottom=Math.max(...cols.map(x=>x.bottom));
      const headerWords=words.filter(w=>w.y<bottom&&w.y>=top-h*5);
      const gap=median(cols.slice(1).map((x,j)=>x.x-cols[j].x)),left=cols[0].x-gap/2;
      const trainLabel=headerWords.filter(w=>/^train$/i.test(w.value)&&w.x<left).sort((a,b)=>a.x-b.x)[0];
      if(!trainLabel)continue;
      const mapped=cols.map((col,j)=>{
        const lo=j?(cols[j-1].x+col.x)/2:left,hi=j===cols.length-1?col.x+gap/2:(cols[j+1].x+col.x)/2;
        const tokens=headerWords.filter(w=>w.x>=lo&&w.x<hi&&w.y<col.y-tol*.35&&!isLabel(w)&&/[a-z]{2,}/i.test(w.value)).sort((a,b)=>a.y-b.y||a.x-b.x);
        let station=matchStation(tokens.map(w=>w.value).join(' '));
        // A route banner can sit above a short header; try contiguous suffixes.
        for(let length=tokens.length-1;!station&&length>0;length--)for(let start=0;!station&&start+length<=tokens.length;start++)station=matchStation(tokens.slice(start,start+length).map(w=>w.value).join(' '));
        return {...col,station,kind:/^ar[reh]/i.test(col.value)?'ARR':'DEP'};
      });
      if(mapped.some(x=>!x.station)||mapped[0].station.code===mapped.at(-1).station.code)continue;
      labels.push({y:band.y,bottom,cols:mapped,trainX:trainLabel.x,left,gap});
    }
    if(!labels.length)throw Error('Could not map station headers. Upload a clear Train No. / station ARR/DEP table or Excel.');
    const timePattern=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
    const sheets=[];
    for(const [li,label] of labels.entries()){
      const {cols,left,gap,trainX}=label,end=labels[li+1]?.y-h*5||Infinity;
      const rows=[['Train No.','Train Name',...cols.map(x=>x.station.code+' '+x.kind)]];
      for(const band of bands){
        if(band.y<=label.bottom||band.y>=end)continue;
        const ids=band.words.filter(w=>w.x<left&&Math.abs(w.x-trainX)<gap*.65&&/^\d{3,8}$/.test(w.value));
        const timingWords=band.words.filter(w=>w.x>=left&&w.x<=cols.at(-1).x+gap/2&&(/[0-9]/.test(w.value)||/^[-–—_=]+$/.test(w.value)));
        if(!ids.length){if(timingWords.filter(w=>timePattern.test(w.value)).length>=2)throw Error('A timing row has an unreadable train number.');continue;}
        if(ids.length!==1||ids[0].conf<55)throw Error('Unreadable or ambiguous train number.');
        const cells=Array(cols.length).fill(''),seen=new Set();
        for(const w of timingWords){
          let best=0;for(let j=1;j<cols.length;j++)if(Math.abs(w.x-cols[j].x)<Math.abs(w.x-cols[best].x))best=j;
          if(Math.abs(w.x-cols[best].x)>gap*.48||seen.has(best))throw Error('Ambiguous timing column for train '+ids[0].value);
          seen.add(best);
          if(/^[-–—_=]+$/.test(w.value))continue;
          if(!timePattern.test(w.value)||w.conf<55)throw Error('Unreadable time for train '+ids[0].value);
          cells[best]=w.value;
        }
        if(!cells[0]||!cells.at(-1))throw Error('Missing terminal time for train '+ids[0].value);
        for(let j=1;j<cols.length-1;j++)if(cols[j].station.code===cols[j+1].station.code&&Boolean(cells[j])!==Boolean(cells[j+1]))throw Error('Incomplete ARR/DEP for train '+ids[0].value);
        rows.push([ids[0].value,'',...cells]);
      }
      if(rows.length>1)sheets.push({name:'OCR table '+(li+1),rows});
    }
    if(!sheets.length)throw Error('No complete train timing rows detected.');
    return sheets;
  }
  async function detectPublicationFile(name,bytes,stations,trains,options={}){
    const ext=name.toLowerCase().split('.').pop();
    if(!['xlsx','pdf','png','jpg','jpeg','webp'].includes(ext))throw Error('Upload Excel, PDF, PNG, JPEG or WebP.');
    if(ext==='xlsx'||ext==='pdf'){
      try{const parsed=await extractTimetable({name,bytes,stations,trains,options:{...options,publicationUpload:true}});if(ext==='xlsx'||parsed.candidates.length&&!parsed.rejectedCount)return parsed;}catch(error){if(ext==='xlsx')throw error;}
    }
    const [fs,os,path,cp,util]=await Promise.all([import('node:fs/promises'),import('node:os'),import('node:path'),import('node:child_process'),import('node:util')]);
    const run=util.promisify(cp.execFile),dir=await fs.mkdtemp(path.join(os.tmpdir(),'swift-publication-ocr-'));
    try{
      const file=path.join(dir,'input.'+ext);await fs.writeFile(file,bytes,{mode:0o600});
      let images=[file];
      if(ext==='pdf'){
        if(!bytes.subarray(0,5).equals(Buffer.from('%PDF-')))throw Error('Invalid PDF.');
        const {stdout}=await run('pdfinfo',[file],{timeout:6000,maxBuffer:128*1024});
        const count=Number(stdout.match(/^Pages:\s+(\d+)/m)?.[1]);
        if(!count||count>4)throw Error('Scanned PDFs must contain 1–4 pages.');
        const prefix=path.join(dir,'page');
        await run('pdftoppm',['-png','-scale-to','2600',file,prefix],{timeout:15000,maxBuffer:128*1024});
        images=Array.from({length:count},(_,i)=>prefix+'-'+(i+1)+'.png');
      }else publicationImageSize(bytes,ext);
      const sheets=[];
      for(const [index,image] of images.entries()){
        const cleaned=path.join(dir,'clean-'+index+'.png');
        await run('python3',['-c',"from PIL import Image\nimport numpy as np,sys\nim=Image.open(sys.argv[1])\nw,h=im.size\nif not w or not h or w>5000 or h>5000 or w*h>12000000:\n    raise ValueError('Image exceeds safe dimensions')\nim.thumbnail((2400,2400))\na=np.asarray(im.convert('RGB')).astype(np.int16)\nr,g,b=a.transpose(2,0,1)\norange=(r>g+40)&(r>b+50)&(r>105)\nheader=orange.mean(axis=1)>.40\nblack=(r+g+b<390)&~orange\nblack[header]=((r[header]>210)&(g[header]>200)&(b[header]>180))\nline=(r+g+b<650)&(abs(r-b)<80)\ndef groups(a):\n    if not len(a): return []\n    out=[[a[0]]]\n    for v in a[1:]:\n        if v-out[-1][-1]<=3: out[-1].append(v)\n        else: out.append([v])\n    return [int(np.median(x)) for x in out]\nys=groups(np.flatnonzero(line.mean(axis=1)>.65))\nxs=groups(np.flatnonzero(line.mean(axis=0)>.30))\n# Grid removal applies only when a plausible table is present.\nif len(xs)>=4 and len(ys)>=3:\n    for y in ys: black[max(0,y-3):y+4,:]=False\n    for x in xs: black[:,max(0,x-3):x+4]=False\n    for y0,y1 in zip(ys,ys[1:]):\n        if y1-y0<14 or y1-y0>120: continue\n        for x0,x1 in zip(xs,xs[1:]):\n            if x1-x0<28 or x0==xs[1]: continue\n            cell=black[y0+5:y1-4,x0+5:x1-4].copy()\n            if not cell.size or not cell.any(): continue\n            iy,ix=np.nonzero(cell)\n            crop=cell[iy.min():iy.max()+1,ix.min():ix.max()+1]\n            black[y0+4:y1-3,x0+4:x1-3]=False\n            yy=(y0+y1-crop.shape[0])//2\n            xx=(x0+x1-crop.shape[1])//2\n            black[yy:yy+crop.shape[0],xx:xx+crop.shape[1]]=crop\nImage.fromarray(np.where(black,0,255).astype('uint8')).save(sys.argv[2])",image,cleaned],{timeout:12000,maxBuffer:256*1024});
        const {stdout}=await run('tesseract',[cleaned,'stdout','-l','eng','--psm','6','tsv'],{timeout:15000,maxBuffer:3*1024*1024,env:{...process.env,OMP_THREAD_LIMIT:'1'}});
        sheets.push(...publicationOCRSheets(stdout,stations));
      }
      const parsed=parseScheduleSheets(sheets,stations,trains,options);return {...parsed,ocr:true};
    }finally{await fs.rm(dir,{recursive:true,force:true});}
  }

  let timetableRendering=false;
  async function renderTimetableImages(publication){
    if(timetableRendering||publicationDetectBusy)throw Error('Another timetable operation is running. Try again shortly.');
    timetableRendering=true;
    try{
      const [fs,os,path,cp,util]=await Promise.all([import('node:fs/promises'),import('node:os'),import('node:path'),import('node:child_process'),import('node:util')]);
      const dir=await fs.mkdtemp(path.join(os.tmpdir(),'swift-poster-'));
      try{
        const files=[];
        for(const [index,page] of publication.pages.entries()){
          const input=path.join(dir,'page.json'),output=path.join(dir,'poster.png');
          await fs.writeFile(input,JSON.stringify({page,logo:SWIFT_RAIL_BADGE_PNG}),{mode:0o600});
          try{await util.promisify(cp.execFile)('python3',['-c',"import sys, json, base64, io, os, re\nfrom datetime import datetime\nfrom PIL import Image, ImageDraw, ImageFont\n\np = json.load(open(sys.argv[1], encoding='utf-8'))\npage = p['page']\n\nS = 2\n\ndef load_font(size, bold=False, mono=False):\n    sz = max(10, int(round(size * S)))\n    if mono:\n        candidates = [\n            '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf' if bold else '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf',\n            '/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf' if bold else '/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf',\n            '/usr/share/fonts/truetype/liberation2/LiberationMono-Bold.ttf' if bold else '/usr/share/fonts/truetype/liberation2/LiberationMono-Regular.ttf',\n            '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',\n            'DejaVuSansMono-Bold.ttf' if bold else 'DejaVuSansMono.ttf',\n        ]\n    else:\n        candidates = [\n            '/usr/share/fonts/truetype/inter/Inter-Bold.ttf' if bold else '/usr/share/fonts/truetype/inter/Inter-Regular.ttf',\n            '/usr/share/fonts/truetype/roboto/unhinted/RobotoTTF/Roboto-Bold.ttf' if bold else '/usr/share/fonts/truetype/roboto/unhinted/RobotoTTF/Roboto-Regular.ttf',\n            '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',\n            '/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf',\n            '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',\n            'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf',\n        ]\n    for path in candidates:\n        try:\n            return ImageFont.truetype(path, sz)\n        except OSError:\n            pass\n    return ImageFont.load_default()\n\nf_brand     = load_font(28, bold=True)\nf_sub       = load_font(11.5, bold=True)\nf_route     = load_font(19, bold=True)\nf_pill      = load_font(11.5, bold=True)\nf_th_main   = load_font(11.5, bold=True)\nf_th_badge  = load_font(9.5, bold=True)\nf_train_no  = load_font(13, bold=True, mono=True)\nf_train_nm  = load_font(13.5, bold=True)\nf_date_cell = load_font(11.5, bold=True)\nf_time_term = load_font(14, bold=True, mono=True)\nf_time_mid  = load_font(13, bold=True, mono=True)\nf_plus1     = load_font(9.5, bold=True, mono=True)\nf_footer    = load_font(11, bold=False)\nf_footer_b  = load_font(11.5, bold=True)\n\nmeasure = ImageDraw.Draw(Image.new('RGB', (1, 1)))\n\ndef fmt_date_short(d):\n    try:\n        return datetime.strptime(str(d), '%Y-%m-%d').strftime('%d %b')\n    except Exception:\n        return str(d)\n\ndef fmt_date_full(d):\n    try:\n        return datetime.strptime(str(d), '%Y-%m-%d').strftime('%d %b %Y')\n    except Exception:\n        return str(d)\n\ndef fmt_range_compact(d1, d2):\n    if d1 == d2:\n        return fmt_date_short(d1)\n    try:\n        a = datetime.strptime(str(d1), '%Y-%m-%d')\n        b = datetime.strptime(str(d2), '%Y-%m-%d')\n        if a.year == b.year and a.month == b.month:\n            return f\"{a.strftime('%d')}\u2013{b.strftime('%d %b')}\"\n        return f\"{a.strftime('%d %b')}\u2013{b.strftime('%d %b')}\"\n    except Exception:\n        return f\"{d1} to {d2}\"\n\ndef fmt_range_header(rows):\n    starts = sorted({r['date'] for r in rows if r.get('date')})\n    ends = sorted({r.get('end', r['date']) for r in rows if r.get('date')})\n    if not starts:\n        return ''\n    d1, d2 = starts[0], ends[-1]\n    if d1 == d2:\n        return fmt_date_full(d1).upper()\n    try:\n        a = datetime.strptime(d1, '%Y-%m-%d')\n        b = datetime.strptime(d2, '%Y-%m-%d')\n        if a.year == b.year and a.month == b.month:\n            return f\"{a.strftime('%d')} \u2013 {b.strftime('%d %b %Y')}\".upper()\n        if a.year == b.year:\n            return f\"{a.strftime('%d %b')} \u2013 {b.strftime('%d %b %Y')}\".upper()\n    except Exception:\n        pass\n    return f\"{fmt_date_full(d1)} \u2013 {fmt_date_full(d2)}\".upper()\n\nKEEP_UPPER = {'AC', 'SF', 'EXP', 'CR', 'ER', 'WR', 'NR', 'SR', 'SER', 'NFR', 'ECR', 'WLTN', 'MLD', 'ICF', 'LHB', 'MEMU', 'DEMU', 'EMU', 'SPL', 'VIP', 'VB', 'GR'}\ndef smart_name(val):\n    s = str(val or '').strip()\n    if not s:\n        return ''\n    if s == s.upper() and any(c.isalpha() for c in s):\n        out = []\n        for w in s.split():\n            clean_w = re.sub(r'[^A-Za-z0-9]', '', w)\n            if clean_w in KEEP_UPPER or (len(clean_w) <= 2 and clean_w.isalpha()):\n                out.append(w)\n            else:\n                out.append(w.capitalize())\n        return ' '.join(out)\n    return s\n\ndef wrap(value, f, max_w):\n    lines = []\n    line = ''\n    for word in str(value).split():\n        trial = (line + ' ' + word).strip()\n        if measure.textlength(trial, font=f) <= max_w:\n            line = trial\n            continue\n        if line:\n            lines.append(line)\n            line = ''\n        for ch in word:\n            if line and measure.textlength(line + ch, font=f) > max_w:\n                lines.append(line)\n                line = ''\n            line += ch\n    return lines + ([line] if line else [''])\n\ndef line_h(f):\n    return int(round(f.size * 1.28))\n\ndef block_h(lines, f):\n    return len(lines) * line_h(f)\n\nrows_data = page['rows']\nstations = page['stations']\nsame_dates = len({(r['date'], r.get('end', r['date'])) for r in rows_data}) == 1\nheader_validity = fmt_range_header(rows_data)\n\ncols = [\n    ('num',  'TRAIN NO.',  None,  96, 'num'),\n    ('name', 'TRAIN NAME', None, 295, 'name'),\n]\nif not same_dates:\n    cols.append(('date', 'DATE', 'IST', 106, 'date'))\ncols.append(('dep', page['from'].upper(), 'DEP', 120, 'term'))\nfor st in stations:\n    sname = st['name'].upper()\n    cols.append(('arr_' + st['code'], sname, 'ARR', 118, 'mid'))\n    cols.append(('dep_' + st['code'], sname, 'DEP', 118, 'mid'))\ncols.append(('arr', page['to'].upper(), 'ARR', 120, 'term'))\n\npad_x = 26 * S\ntable_w = sum(c[3] for c in cols) * S\nW = max(table_w + pad_x * 2, 960 * S)\nextra = W - (table_w + pad_x * 2)\nif extra > 0:\n    cols = [(k, t, b, w + (extra // S if k == 'name' else 0), kd) for (k, t, b, w, kd) in cols]\n    table_w = sum(c[3] for c in cols) * S\n\nheader_lines = [wrap(title, f_th_main, w1 * S - 16 * S) for (k, title, badge, w1, kind) in cols]\nmax_th_text_h = max(block_h(ls, f_th_main) for ls in header_lines)\nhas_badge = any(c[2] for c in cols)\nth_h = max(64 * S, max_th_text_h + (44 * S if has_badge else 26 * S))\n\nprepared_rows = []\nrow_heights = []\nfor r in rows_data:\n    stop_map = {s['code']: s for s in r['stops']}\n    cells = []\n    for (k, title, badge, w1, kind) in cols:\n        if k == 'num':\n            cells.append(('num', str(r['number'])))\n        elif k == 'name':\n            cells.append(('name', wrap(smart_name(r['name']), f_train_nm, w1 * S - 24 * S)))\n        elif k == 'date':\n            cells.append(('date', wrap(fmt_range_compact(r['date'], r.get('end', r['date'])), f_date_cell, w1 * S - 14 * S)))\n        elif k == 'dep':\n            cells.append(('term', str(r['departure'])))\n        elif k == 'arr':\n            cells.append(('term', str(r['arrival'])))\n        elif k.startswith('arr_'):\n            cells.append(('mid', str(stop_map.get(k[4:], {}).get('arr', '\u2014'))))\n        elif k.startswith('dep_'):\n            cells.append(('mid', str(stop_map.get(k[4:], {}).get('dep', '\u2014'))))\n    name_h = block_h(cells[1][1], f_train_nm)\n    date_h = block_h(cells[2][1], f_date_cell) if not same_dates else 0\n    rh = max(44 * S, max(name_h, date_h) + 18 * S)\n    prepared_rows.append(cells)\n    row_heights.append(rh)\n\ntop_accent_h = 6 * S\nhero_h = 94 * S\nroute_h = 54 * S\ngap_before_table = 16 * S\nfooter_h = 56 * S\nbottom_pad = 22 * S\ntable_h = th_h + sum(row_heights)\nH = top_accent_h + hero_h + route_h + gap_before_table + table_h + footer_h + bottom_pad\n\nim = Image.new('RGB', (W, H), '#EDF1F7')\nd = ImageDraw.Draw(im)\n\ndef draw_h_grad(img, x0, y0, x1, y1, c1, c2):\n    r1, g1, b1 = c1\n    r2, g2, b2 = c2\n    span = max(1, x1 - x0)\n    dr = ImageDraw.Draw(img)\n    for x in range(x0, x1):\n        t = (x - x0) / span\n        col = (int(r1 + (r2 - r1) * t), int(g1 + (g2 - g1) * t), int(b1 + (b2 - b1) * t))\n        dr.line([(x, y0), (x, y1)], fill=col)\n\n# 1. Top Swift Rail Orange Gradient Strip\ndraw_h_grad(im, 0, 0, W, top_accent_h, (217, 78, 7), (255, 138, 61))\n\n# 2. Deep Navy Header Banner\ndraw_h_grad(im, 0, top_accent_h, W, top_accent_h + hero_h, (11, 25, 44), (24, 49, 82))\nd.polygon([(W - 280 * S, top_accent_h), (W, top_accent_h), (W, top_accent_h + hero_h), (W - 335 * S, top_accent_h + hero_h)], fill='#1A365C')\nd.polygon([(W - 150 * S, top_accent_h), (W, top_accent_h), (W, top_accent_h + hero_h), (W - 205 * S, top_accent_h + hero_h)], fill='#20416D')\n\nlogo_box_sz = 58 * S\nlogo_x = pad_x\nlogo_y = top_accent_h + (hero_h - logo_box_sz) // 2\nd.rounded_rectangle((logo_x, logo_y, logo_x + logo_box_sz, logo_y + logo_box_sz), radius=12 * S, fill='#FFFFFF')\ntry:\n    logo = Image.open(io.BytesIO(base64.b64decode(p['logo'] + '==='))).convert('RGBA')\n    logo.thumbnail((48 * S, 48 * S), Image.Resampling.LANCZOS)\n    im.paste(logo, (logo_x + (logo_box_sz - logo.width) // 2, logo_y + (logo_box_sz - logo.height) // 2), logo)\nexcept Exception:\n    d.rounded_rectangle((logo_x + 4 * S, logo_y + 4 * S, logo_x + logo_box_sz - 4 * S, logo_y + logo_box_sz - 4 * S), radius=9 * S, fill='#EA580C')\n    d.text((logo_x + logo_box_sz // 2, logo_y + logo_box_sz // 2), 'SR', font=load_font(22, True), fill='#FFFFFF', anchor='mm')\n\ntx = logo_x + logo_box_sz + 16 * S\nd.text((tx, top_accent_h + 19 * S), 'SWIFT RAIL', font=f_brand, fill='#FFFFFF')\nd.text((tx + 1 * S, top_accent_h + 57 * S), 'OFFICIAL PASSENGER TIMETABLE', font=f_sub, fill='#FFB074')\n\npill_h = 30 * S\nright_x = W - pad_x\nmeta_pills = [\n    (f\"PAGE {page['part']} OF {page['parts']}\", '#223B5E', '#CBD5E1', '#385780'),\n    ('24-HR IST', '#223B5E', '#FFB074', '#385780'),\n]\nif header_validity:\n    meta_pills.append((f\"VALID: {header_validity}\", '#EA580C', '#FFFFFF', '#FB923C'))\n\ncy_pill = top_accent_h + (hero_h - pill_h) // 2\nfor text, bg, fg, bd in meta_pills:\n    tw = int(measure.textlength(text, font=f_pill))\n    pw = tw + 24 * S\n    x0 = right_x - pw\n    d.rounded_rectangle((x0, cy_pill, right_x, cy_pill + pill_h), radius=pill_h // 2, fill=bg, outline=bd, width=S)\n    d.text((x0 + pw // 2, cy_pill + pill_h // 2), text, font=f_pill, fill=fg, anchor='mm')\n    right_x = x0 - 10 * S\n\n# 3. Route Corridor Bar\nroute_y = top_accent_h + hero_h\nd.rectangle((0, route_y, W, route_y + route_h), fill='#FFFFFF')\nd.line([(0, route_y + route_h - S), (W, route_y + route_h - S)], fill='#D8E1EC', width=S)\n\ndot_r = 5 * S\ndot_cx = pad_x + dot_r\ndot_cy = route_y + route_h // 2\nd.ellipse((dot_cx - dot_r, dot_cy - dot_r, dot_cx + dot_r, dot_cy + dot_r), fill='#EA580C')\n\nfrom_txt = page['from'].upper()\nto_txt = page['to'].upper()\nrx = dot_cx + dot_r + 12 * S\nr_font = f_route\nmax_route_w = W - pad_x * 2 - 200 * S\nr_size = 19\nwhile r_size > 11 and measure.textlength(f\"{from_txt}   \u2192   {to_txt}\", font=r_font) > max_route_w:\n    r_size -= 1\n    r_font = load_font(r_size, bold=True)\n\nd.text((rx, dot_cy), from_txt, font=r_font, fill='#0F1D33', anchor='lm')\nrx += int(measure.textlength(from_txt, font=r_font)) + 14 * S\n\n# Crisp vector arrow pill\narr_w = 38 * S\narr_h = 24 * S\nd.rounded_rectangle((rx, dot_cy - arr_h // 2, rx + arr_w, dot_cy + arr_h // 2), radius=arr_h // 2, fill='#FFF0E6', outline='#FDBA74', width=S)\nax0, ax1 = rx + 11 * S, rx + arr_w - 11 * S\nd.line([(ax0, dot_cy), (ax1, dot_cy)], fill='#EA580C', width=2 * S)\nd.polygon([(ax1 + 2 * S, dot_cy), (ax1 - 5 * S, dot_cy - 5 * S), (ax1 - 5 * S, dot_cy + 5 * S)], fill='#EA580C')\nrx += arr_w + 14 * S\nd.text((rx, dot_cy), to_txt, font=r_font, fill='#0F1D33', anchor='lm')\n\ncnt_txt = f\"{len(rows_data)} {'SERVICE' if len(rows_data) == 1 else 'SERVICES'}\"\ncnt_w = int(measure.textlength(cnt_txt, font=f_pill)) + 24 * S\ncnt_h = 28 * S\nd.rounded_rectangle((W - pad_x - cnt_w, dot_cy - cnt_h // 2, W - pad_x, dot_cy + cnt_h // 2), radius=cnt_h // 2, fill='#EEF4FB', outline='#CBD8E8', width=S)\nd.text((W - pad_x - cnt_w // 2, dot_cy), cnt_txt, font=f_pill, fill='#1E3A5F', anchor='mm')\n\n# 4. Rounded Table Card with soft shadow\nty = route_y + route_h + gap_before_table\ntx0 = pad_x\ntx1 = pad_x + table_w\nty1 = ty + table_h\nrad = 12 * S\n\nd.rounded_rectangle((tx0 + 2 * S, ty + 4 * S, tx1 + 2 * S, ty1 + 4 * S), radius=rad, fill='#D5DFEC')\nd.rounded_rectangle((tx0, ty, tx1, ty1), radius=rad, fill='#FFFFFF', outline='#CFD9E6', width=S)\n\n# Table Header\nd.rounded_rectangle((tx0, ty, tx1, ty + th_h), radius=rad, fill='#132642')\nd.rectangle((tx0, ty + th_h - rad, tx1, ty + th_h), fill='#132642')\nd.rectangle((tx0, ty + th_h - 3 * S, tx1, ty + th_h), fill='#EA580C')\n\ncx = tx0\nfor i, (k, title, badge, w1, kind) in enumerate(cols):\n    cw = w1 * S\n    if i > 0:\n        d.line([(cx, ty + 10 * S), (cx, ty + th_h - 10 * S)], fill='#243C61', width=S)\n    ls = header_lines[i]\n    th_txt_h = block_h(ls, f_th_main)\n    if badge:\n        badge_h = 17 * S\n        gap_b = 7 * S\n        total_h = th_txt_h + gap_b + badge_h\n        yy = ty + (th_h - 3 * S - total_h) // 2\n        for line in ls:\n            d.text((cx + cw // 2, yy), line, font=f_th_main, fill='#F8FAFC', anchor='mt')\n            yy += line_h(f_th_main)\n        by = yy + gap_b\n        bw = max(38 * S, int(measure.textlength(badge, font=f_th_badge)) + 16 * S)\n        bx0 = cx + (cw - bw) // 2\n        b_bg = '#EA580C' if badge == 'DEP' else ('#0284C7' if badge == 'ARR' else '#475569')\n        d.rounded_rectangle((bx0, by, bx0 + bw, by + badge_h), radius=badge_h // 2, fill=b_bg)\n        d.text((cx + cw // 2, by + badge_h // 2), badge, font=f_th_badge, fill='#FFFFFF', anchor='mm')\n    else:\n        yy = ty + (th_h - 3 * S - th_txt_h) // 2\n        for line in ls:\n            if kind == 'name':\n                d.text((cx + 14 * S, yy), line, font=f_th_main, fill='#F8FAFC', anchor='lt')\n            else:\n                d.text((cx + cw // 2, yy), line, font=f_th_main, fill='#F8FAFC', anchor='mt')\n            yy += line_h(f_th_main)\n    cx += cw\n\n# Table Body Rows\nry = ty + th_h\nfor ri, (cells, rh) in enumerate(zip(prepared_rows, row_heights)):\n    is_last = (ri == len(prepared_rows) - 1)\n    row_bg = '#F6F9FC' if ri % 2 else '#FFFFFF'\n    if is_last:\n        d.rounded_rectangle((tx0 + S, ry, tx1 - S, ry + rh - S), radius=rad - S, fill=row_bg)\n        d.rectangle((tx0 + S, ry, tx1 - S, ry + rad), fill=row_bg)\n    else:\n        d.rectangle((tx0 + S, ry, tx1 - S, ry + rh), fill=row_bg)\n        d.line([(tx0 + S, ry + rh - S), (tx1 - S, ry + rh - S)], fill='#E4EAF2', width=S)\n\n    cx = tx0\n    cy_mid = ry + rh // 2\n    for ci, (kind, val) in enumerate(cells):\n        cw = cols[ci][3] * S\n        if ci > 0:\n            d.line([(cx, ry + 7 * S), (cx, ry + rh - 7 * S)], fill='#EDF2F7', width=S)\n\n        if kind == 'num':\n            pw = min(cw - 14 * S, max(66 * S, int(measure.textlength(val, font=f_train_no)) + 18 * S))\n            ph = 26 * S\n            px0 = cx + (cw - pw) // 2\n            py0 = cy_mid - ph // 2\n            d.rounded_rectangle((px0, py0, px0 + pw, py0 + ph), radius=7 * S, fill='#FFF1E6', outline='#FCD5B5', width=S)\n            d.text((cx + cw // 2, cy_mid), val, font=f_train_no, fill='#C2410C', anchor='mm')\n        elif kind == 'name':\n            bh = block_h(val, f_train_nm)\n            yy = ry + (rh - bh) // 2\n            for line in val:\n                d.text((cx + 14 * S, yy), line, font=f_train_nm, fill='#0F1D33', anchor='lt')\n                yy += line_h(f_train_nm)\n        elif kind == 'date':\n            bh = block_h(val, f_date_cell)\n            yy = ry + (rh - bh) // 2\n            for line in val:\n                d.text((cx + cw // 2, yy), line, font=f_date_cell, fill='#475569', anchor='mt')\n                yy += line_h(f_date_cell)\n        else:\n            if val == '\u2014':\n                d.line([(cx + cw // 2 - 8 * S, cy_mid), (cx + cw // 2 + 8 * S, cy_mid)], fill='#CBD5E1', width=2 * S)\n            else:\n                parts = val.split(' ')\n                main_t = parts[0]\n                sup_t = parts[1] if len(parts) > 1 else ''\n                tf = f_time_term if kind == 'term' else f_time_mid\n                col = '#0B192C' if kind == 'term' else '#334155'\n                if sup_t:\n                    mw = measure.textlength(main_t, font=tf)\n                    sw = measure.textlength(sup_t, font=f_plus1)\n                    tot = mw + 4 * S + sw\n                    sx = cx + (cw - tot) / 2\n                    d.text((sx, cy_mid), main_t, font=tf, fill=col, anchor='lm')\n                    d.text((sx + mw + 4 * S, cy_mid - 4 * S), sup_t, font=f_plus1, fill='#EA580C', anchor='lm')\n                else:\n                    d.text((cx + cw // 2, cy_mid), main_t, font=tf, fill=col, anchor='mm')\n        cx += cw\n    ry += rh\n\nd.rounded_rectangle((tx0, ty, tx1, ty1), radius=rad, outline='#C8D4E3', width=S)\n\n# 5. Footer Strip\nfy = ty1 + 14 * S\nd.text((pad_x + 4 * S, fy), '\u2014  No passenger stop     \u2022     +1  Next calendar day     \u2022     Journey date refers to origin departure', font=f_footer, fill='#475569')\nd.text((pad_x + 4 * S, fy + 19 * S), 'For passenger guidance only. Check the Swift Rail booking website for live availability & updates.', font=f_footer, fill='#64748B')\nd.text((W - pad_x - 4 * S, fy + 8 * S), 'SWIFT RAIL', font=f_footer_b, fill='#EA580C', anchor='rt')\n\ndraw_h_grad(im, 0, H - 5 * S, W, H, (217, 78, 7), (255, 138, 61))\n\nif im.width > 2400 or im.height > 2400:\n    im.thumbnail((2400, 2400), Image.Resampling.LANCZOS)\nim.save(sys.argv[2], format='PNG', optimize=True)\n",input,output],{timeout:20000,maxBuffer:256*1024});}
          catch(error){throw Error(error.code==='ENOENT'?'PNG renderer is missing; rebuild with the updated Dockerfile.':'PNG renderer failed. Check server logs for details.',{cause:error});}
          const bytes=await fs.readFile(output);
          if(bytes.length>8*1024*1024)throw Error('A generated timetable image exceeds Discord’s attachment limit.');
          files.push({name:'swift-rail-timetable-'+String(index+1).padStart(2,'0')+'.png',bytes,route:page.from+' → '+page.to});
        }
        return files;
      }finally{await fs.rm(dir,{recursive:true,force:true});}
    }finally{timetableRendering=false;}
  }
  let timetablePosting=false;
  async function tickTimetableDiscord(){
    if(timetablePosting||timetableRendering||publicationDetectBusy||timetableImportBusy)return;
    const job=db.prepare("SELECT * FROM swift_timetable_discord_v1 WHERE status='pending' ORDER BY updated_at LIMIT 1").get();
    if(!job)return;
    timetablePosting=true;let dispatched=false;
    try{
      timetableJobStatus(job.history_id,'rendering');
      const publication=timetablePublication(job.history_id);
      const config=timetableDiscordConfig();
      if(config.channelId!==job.channel_id||config.roleId!==job.role_id)throw Error('Announcement settings changed. Queue again with the new settings.');
      const choices=await announcementChoices();
      if(!choices.channels.some(x=>x.id===job.channel_id)||timetableRoleIds(job.role_id).some(id=>!choices.roles.some(x=>x.id===id)))throw Error('Configured timetable channel or role is unavailable.');
      const files=await renderTimetableImages(publication);
      // One Discord message per text page; attach the matching direction poster
      // to its final text page. Only the first message can ping the selected role.
      // Validate the whole batch before sending the first message.
      const messages=publication.textPages.map((entry,i)=>{
        const file=entry.imageIndex===null?null:files[entry.imageIndex];
        const textEmbed={...entry.embed,...(file?{image:{url:'attachment://'+file.name}}:{})};
        const embeds=i===0?[publication.embed,textEmbed]:[textEmbed];
        if(embeds.some(e=>e.description.length>4096)||embeds.reduce((n,e)=>n+(e.title||'').length+(e.description||'').length+(e.footer?.text||'').length,0)>6000)throw Error('Combined Discord embed text exceeds its limit.');
        const roles=i===0?timetableRoleIds(job.role_id):[];
        const payload={content:roles.map(role=>'<@&'+role+'>').join(' '),embeds,allowed_mentions:{parse:[],roles},attachments:file?[{id:0,filename:file.name,description:file.route.slice(0,1024)}]:[],nonce:crypto.createHash('sha256').update(job.history_id+':'+i).digest('hex').slice(0,24),enforce_nonce:true};
        return {payload,file};
      });
      let firstMessageId=null,sentCount=0;
      try{
        for(const {payload,file} of messages){
          const form=new FormData();form.append('payload_json',JSON.stringify(payload));
          if(file)form.append('files[0]',new Blob([file.bytes],{type:'image/png'}),file.name);
          timetableJobStatus(job.history_id,'sending',sentCount+' / '+messages.length+' messages published',firstMessageId);
          dispatched=true;
          const response=await fetch(API+'/channels/'+job.channel_id+'/messages',{method:'POST',headers:{Authorization:'Bot '+env.DISCORD_BOT_TOKEN},body:form,signal:AbortSignal.timeout(30000)});
          const result=await response.json().catch(()=>({}));
          if(!response.ok){
            if(response.status>=400&&response.status<500&&sentCount===0)dispatched=false;
            throw Error('Discord HTTP '+response.status+' '+String(result.message||'').slice(0,180));
          }
          if(!snowflake(result.id))throw Error('Discord returned no message ID.');
          firstMessageId ||= result.id;sentCount++;
          timetableJobStatus(job.history_id,'sending',sentCount+' / '+messages.length+' messages published',firstMessageId);
        }
        timetableJobStatus(job.history_id,'sent',sentCount+' Discord messages published',firstMessageId);
      }catch(error){
        timetableJobStatus(job.history_id,dispatched?'uncertain':'failed',sentCount+' / '+messages.length+' messages published. '+String(error.message||error),firstMessageId);
      }
    }catch(error){timetableJobStatus(job.history_id,dispatched?'uncertain':'failed',error.message||error);}
    finally{timetablePosting=false;}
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
  // EFT allocations are separate from public ticket admission, but occupy
  // the very same physical berth inventory for their booked route segment.
  function eftAllocations(t,date,code=null){
    return db.prepare('SELECT body FROM swift_onboard_eft_v1 WHERE train_id=? AND journey_date=?').all(t.id,date)
      .map(r=>JSON.parse(r.body)).filter(e=>e.coach&&Number.isInteger(Number(e.seat))&&Number(e.seat)>0&&(!code||e.class===code));
  }
  function hasCurrentEftAllocations(trainId=null){
    const rows=trainId===null?db.prepare('SELECT body FROM swift_onboard_eft_v1 WHERE journey_date>=?').all(istToday()):db.prepare('SELECT body FROM swift_onboard_eft_v1 WHERE train_id=? AND journey_date>=?').all(trainId,istToday());
    return rows.some(({body})=>{const e=JSON.parse(body);return e.coach&&Number(e.seat)>0;});
  }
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
    for(const e of eftAllocations(t,date,code)){
      const assigned=ticketLeg(t,e);
      if(!assigned||!overlap(requested,assigned))continue;
      if(!used.has(e.coach))used.set(e.coach,new Set());
      used.get(e.coach).add(Number(e.seat));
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
  const chartEpoch=(t,date)=>departureEpoch(t,date)-3600000;
  const journeyControl=(t,date)=>db.prepare('SELECT locked_at,lock_reason,chart_at,chart_result FROM swift_journey_automation WHERE train_id=? AND journey_date=?').get(t.id,date);
  function sealJourney(t,date,reason,now=Date.now()){
    db.prepare('INSERT OR IGNORE INTO swift_journey_automation(train_id,journey_date,locked_at,lock_reason) VALUES(?,?,?,?)').run(t.id,date,new Date(now).toISOString(),reason);
    if(reason==='CAPACITY_REACHED')db.prepare("UPDATE swift_journey_automation SET lock_reason='CAPACITY_REACHED' WHERE train_id=? AND journey_date=? AND lock_reason<>'CAPACITY_REACHED'").run(t.id,date);
  }
  function journeyLocked(t,date,now=Date.now()){
    if(!t||!validDay(date))return false;
    // Chart preparation is distinct from a full-capacity seal.
    return journeyControl(t,date)?.lock_reason==='CAPACITY_REACHED'||admittedCount(t,date)>=admissionCap(t);
  }
  const publicRegret=(t,date)=>manualRegret(t.id)||journeyLocked(t,date);
  const chartQueueClosed=(t,date,now=Date.now())=>!!journeyControl(t,date)?.chart_at||now>=chartEpoch(t,date);
  const legDepartureEpoch=(t,date,leg)=>leg?departureEpoch(t,date)+routePoints(t)[leg.start].offsetDeparture*60000:NaN;
  const legDeparted=(t,date,leg,now=Date.now())=>{const dep=legDepartureEpoch(t,date,leg);return Number.isFinite(dep)&&now>=dep;};
  // Existing queued passengers have first claim on a newly freed berth in
  // their overlapping class/route. No new passenger can jump that queue.
  function publicSeats(t,date,code,from=t.from,to=t.to){
    if(publicRegret(t,date))return 0;
    const leg=routeLeg(t,from,to);
    if(!leg||legDeparted(t,date,leg))return 0;
    if(relevantTickets(t,date,['RAC','Waitlisted'],code).some(b=>{const prior=ticketLeg(t,b);return prior&&overlap(prior,leg);}))return 0;
    return available(t,date,code,from,to);
  }
  // A staff-approved VIKALP move is an existing PNR, not a public sale.
  // Permit it into a chart-closed service only if the target was not sold out,
  // still has normal confirmed quota/physical vacancy, and has not departed.
  function vikalpTransferSeats(t,date,code,from,to){
    const control=journeyControl(t,date);
    if(control?.lock_reason==='CAPACITY_REACHED'||manualRegret(t.id)||admittedCount(t,date)>=admissionCap(t)||Date.now()>=departureEpoch(t,date))return 0;
    const leg=routeLeg(t,from,to);if(!leg)return 0;
    if(relevantTickets(t,date,['RAC','Waitlisted'],code).some(b=>{const prior=ticketLeg(t,b);return prior&&overlap(prior,leg);}))return 0;
    return available(t,date,code,from,to);
  }
  function chartPrepare(t,date,now){
    const dep=departureEpoch(t,date),cutoff=chartEpoch(t,date);
    if(!Number.isFinite(dep)||now<cutoff||now>=dep)return null;
    db.exec('BEGIN IMMEDIATE');
    try{
      if(journeyControl(t,date)?.chart_at){db.exec('COMMIT');return null;}
      sealJourney(t,date,'CHART_PREPARED',now);
      const rows=db.prepare("SELECT body FROM bookings WHERE train_id=? AND date=? AND status IN ('Pending','RAC','Waitlisted') ORDER BY CASE status WHEN 'Pending' THEN 0 WHEN 'RAC' THEN 1 ELSE 2 END,rowid").all(t.id,date);
      let confirmed=0,remaining=0;
      const stamp=new Date(now).toISOString();
      for(const row of rows){
        const b=JSON.parse(row.body);
        const suggested=choose(b);
        b.chartPreparedAt=stamp;
        if(suggested){
          b.queueNumber=null;b.waitlistType=null;
          assign(b,suggested.coachId,suggested.seat);confirmed++;
        }else{
          // Retain the reservation and true queue status. Never invent a seat,
          // cancel an existing booking, or overbook a physical berth.
          b.reason='Final chart prepared. No compatible vacant berth was available; your reservation remains unconfirmed.';
          update(b);remaining++;
        }
      }
      renumberQueues(t,date);
      const result={confirmed,remaining,processed:rows.length};
      db.prepare('UPDATE swift_journey_automation SET chart_at=?,chart_result=? WHERE train_id=? AND journey_date=?').run(stamp,JSON.stringify(result),t.id,date);
      audit({user:{id:'SYSTEM'}},'Automatic final chart '+t.id+' / '+date+': '+confirmed+' confirmed, '+remaining+' unconfirmed');
      db.exec('COMMIT');return result;
    }catch(error){db.exec('ROLLBACK');throw error;}
  }
  function runJourneyCharts(now=Date.now()){
    for(const t of automationTrains(now)){
      const date=journeyDate(t),dep=departureEpoch(t,date);
      if(!t.active||!Number.isFinite(dep)||now>=dep)continue;
      try{
        if(!journeyControl(t,date)&&admittedCount(t,date)>=admissionCap(t))sealJourney(t,date,'CAPACITY_REACHED',now);
        const result=chartPrepare(t,date,now);
        if(result)console.info('Swift Rail final chart prepared: '+t.id+' / '+date+' • '+result.confirmed+' confirmed, '+result.remaining+' unconfirmed');
      }catch(error){console.warn('Swift Rail final chart failed: '+t.id+' • '+String(error.name||'Error'));}
    }
  }
  function journeyAutomationState(t){
    const date=journeyDate(t),dep=departureEpoch(t,date),cutoff=chartEpoch(t,date),control=validDay(date)?journeyControl(t,date):null;
    let result=null;try{result=control?.chart_result?JSON.parse(control.chart_result):null;}catch{}
    return {id:t.id,name:t.name,date,active:!!t.active,departure:t.departure,chartDue:Number.isFinite(cutoff)?new Date(cutoff).toISOString():null,
      departed:Number.isFinite(dep)&&Date.now()>=dep,manualRegret:manualRegret(t.id),locked:validDay(date)&&journeyLocked(t,date),reason:control?.lock_reason||null,
      chartAt:control?.chart_at||null,result,confirmedLimit:limit(t.id),totalLimit:admissionCap(t),
      counts:validDay(date)?Object.fromEntries(liveStatuses.map(status=>[status,count(t.id,date,[status])])):{}};
  }
  // Apply booking-window boundary changes without relying on timer timing for
  // actual admission. isOpen() itself checks the saved IST window.
  let scheduleAnnouncing=false;
  async function tickBookingWindow(){
    if(scheduleAnnouncing)return;
    if(scheduleMode()!=='scheduled')return;
    scheduleAnnouncing=true;
    try{
      for(const initial of bookingSchedules().sort((a,b)=>a.openAt-b.openAt)){
        const schedule=bookingSchedules().find(row=>row.id===initial.id);
        if(!schedule||schedule.cancelledAt)continue;
        const now=Date.now();
        const open=now>=schedule.openAt&&now<schedule.closeAt;
        const closed=now>=schedule.closeAt;
        if(open?schedule.openAttempted:!closed||schedule.closeAttempted)continue;
        const kind=open?'open':'close',attempt=kind+'Attempted';
        // Never send a stale opening for a completely missed window.
        if(closed&&!schedule.openAttempted){updateScheduleRecord(schedule.id,{closeAttempted:true});continue;}
        const channel=announceSetting('announce_channel_id'),role=announceSetting('announce_role_id');
        if(!snowflake(channel)||!snowflake(role))continue;
        updateScheduleRecord(schedule.id,{[attempt]:true});
        audit({user:{id:'SYSTEM'}},'Scheduled booking '+(open?'OPEN':'CLOSED')+' '+schedule.id);
        try{
          const posted=await postBookingAnnouncement(open,channel,role,schedule);
          updateScheduleRecord(schedule.id,{[kind+'Message']:{channelId:channel,messageId:posted.id},[kind+'Error']:null});
        }catch(error){
          updateScheduleRecord(schedule.id,{[kind+'Error']:String(error.message||error).slice(0,200)});
          console.warn('Swift Rail scheduled booking announcement failed: '+String(error.name||'Error'));
        }
      }
    }finally{scheduleAnnouncing=false;}
  }
  const autoDeleteConfig=()=>{
    const clampHours=v=>{const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=720?n:24;};
    return {
      bookingsEnabled:setting('auto_delete_bookings_enabled')==='1',
      bookingsHours:clampHours(setting('auto_delete_bookings_hours')||24),
      eftEnabled:setting('auto_delete_eft_enabled')==='1',
      eftHours:clampHours(setting('auto_delete_eft_hours')||24),
      lastRunAt:setting('auto_delete_last_run')||null,
      lastDeletedBookings:Number(setting('auto_delete_last_deleted_bookings')||0),
      lastDeletedEft:Number(setting('auto_delete_last_deleted_eft')||0)
    };
  };
  function autoDeleteDueCounts(cfg=autoDeleteConfig(),now=Date.now()){
    const bCutoff=now-cfg.bookingsHours*3600000;
    const eCutoff=now-cfg.eftHours*3600000;
    let dueBookings=0,dueEft=0;
    for(const row of db.prepare('SELECT body FROM bookings').all()){
      try{
        const b=JSON.parse(row.body);
        const ts=Date.parse(b.createdAt||'');
        if(Number.isFinite(ts)&&ts<=bCutoff)dueBookings++;
      }catch{}
    }
    for(const row of db.prepare('SELECT created_at FROM swift_onboard_eft_v1').all()){
      const ts=Date.parse(row.created_at||'');
      if(Number.isFinite(ts)&&ts<=eCutoff)dueEft++;
    }
    return {dueBookings,dueEft};
  }
  let lastAutoDeleteCheck=0;
  function runAutoDeleteCleanup(force=false,actor={user:{id:'SYSTEM'}}){
    const now=Date.now();
    if(!force&&now-lastAutoDeleteCheck<60000)return null;
    lastAutoDeleteCheck=now;
    const cfg=autoDeleteConfig();
    if(!cfg.bookingsEnabled&&!cfg.eftEnabled)return {deletedBookings:0,deletedEft:0,ran:false};
    const bCutoff=now-cfg.bookingsHours*3600000;
    const eCutoff=now-cfg.eftHours*3600000;
    let deletedBookings=0,deletedEft=0;
    const affectedGroups=new Map();
    db.exec('BEGIN IMMEDIATE');
    try{
      if(cfg.bookingsEnabled){
        const delBooking=db.prepare('DELETE FROM bookings WHERE pnr=?');
        for(const row of db.prepare('SELECT pnr,train_id,date,body FROM bookings').all()){
          try{
            const b=JSON.parse(row.body);
            const ts=Date.parse(b.createdAt||'');
            if(Number.isFinite(ts)&&ts<=bCutoff){
              deletedBookings+=delBooking.run(row.pnr).changes;
              affectedGroups.set(row.train_id+'|'+row.date,{trainId:row.train_id,date:row.date});
            }
          }catch{}
        }
        for(const g of affectedGroups.values())renumberQueues(train(g.trainId,g.date),g.date);
      }
      if(cfg.eftEnabled){
        const delEft=db.prepare('DELETE FROM swift_onboard_eft_v1 WHERE serial=?');
        for(const row of db.prepare('SELECT serial,created_at FROM swift_onboard_eft_v1').all()){
          const ts=Date.parse(row.created_at||'');
          if(Number.isFinite(ts)&&ts<=eCutoff){
            deletedEft+=delEft.run(row.serial).changes;
          }
        }
      }
      const stamp=new Date(now).toISOString();
      if(deletedBookings>0||deletedEft>0||force){
        setSetting('auto_delete_last_run',stamp);
        setSetting('auto_delete_last_deleted_bookings',String(deletedBookings));
        setSetting('auto_delete_last_deleted_eft',String(deletedEft));
      }
      if(deletedBookings>0||deletedEft>0){
        audit(actor,'AUTO-DELETE CLEANUP: '+deletedBookings+' old bookings (>'+cfg.bookingsHours+'h), '+deletedEft+' old EFTs (>'+cfg.eftHours+'h)');
      }
      db.exec('COMMIT');
    }catch(error){db.exec('ROLLBACK');throw error;}
    return {deletedBookings,deletedEft,ran:true};
  }
  function automationTick(){
    try{runJourneyCharts();}catch(error){console.warn('Swift Rail journey automation:',String(error.name||'Error'));}
    try{runAutoDeleteCleanup(false);}catch(error){console.warn('Swift Rail auto-delete cleanup:',String(error.name||'Error'));}
    void tickBookingWindow().catch(error=>console.warn('Swift Rail booking window:',String(error.name||'Error')));
  }
  function routeAvailability(t,date,from,to){
    const leg=routeLeg(t,from,to);
    if(!leg)return null;
    const classes={},queueClosed=chartQueueClosed(t,date),departed=legDeparted(t,date,leg);
    for(const item of plan(t)){
      const code=item.code, seats=publicSeats(t,date,code,from,to);
      const q=queueLimits(t,code);
      const racUsed=queueCount(t,date,leg,null,'RAC');
      const waitUsed=queueCount(t,date,leg,null,'Waitlisted');
      const racRemaining=!queueClosed&&RAC_CLASSES.has(code)?Math.max(0,q.racSlots-racUsed):0;
      const waitRemaining=queueClosed?0:Math.max(0,q.waitlistSlots-waitUsed);
      classes[code]={seats,queue:seats>0?'AVAILABLE':racRemaining>0?'RAC':waitRemaining>0?'WAITLIST':'REGRET',
        racRemaining,waitRemaining,nextRac:racUsed+1,nextWl:waitUsed+1};
    }
    const isRegretManual=publicRegret(t,date);
    if(isRegretManual||departed){
      // Keep confirmed physical berth occupancy intact for existing staff ops.
      // Show REGRET to all new customers regardless of real free seats.
      for(const item of Object.values(classes)){
        item.seats=0;item.queue=departed?'DEPARTED':'REGRET';item.racRemaining=0;item.waitRemaining=0;
        // Public API intentionally does not reveal whether REGRET was
        // automatic or manually activated by Swift Rail administration.
      }
    }
    return {...leg,classes,departureAt:legDepartureEpoch(t,date,leg),stationStatus:departed?'DEPARTED':'AVAILABLE',chartPrepared:!!journeyControl(t,date)?.chart_at,remaining:isRegretManual||departed?0:Math.max(0,limit(t.id)-count(t.id,date))};
  }
  function update(b){db.prepare('UPDATE bookings SET coach=?,seat=?,status=?,body=? WHERE pnr=?').run(b.coach,Number(b.seat||0),b.status,JSON.stringify(b),b.pnr);}
  function assign(b, coachId, seatNumber) {
    const t=train(b.trainId,b.date);if(!t)fail(409,'This train was removed.');
    const coaches=classCoaches(t,b.coach);
    const coach=coaches.find(x=>x.id===coachId);
    if(!coach||!integer(seatNumber,1,coach.seats))fail(400,'Choose a valid coach and berth.');
    if(occupied(t,b.date,b.coach,b.from,b.to).get(coach.id)?.has(Number(seatNumber)))fail(409,'That berth is already occupied. Refresh the map.');
    // STAFF ALLOTMENT OVERRIDE: the train's maxBookings setting is a PUBLIC
    // booking-admission cap, NOT a limit on staff confirmation of EXISTING
    // reservations. An authenticated admin may assign any available GREEN
    // berth (even when 30/30 public bookings have been admitted).
    // Only actual coach + seat existence and overlap-aware physical occupancy
    // checks above control this action. Never disable based on maxBookings.
    const pos=seatPosition(coach,Number(seatNumber));
    Object.assign(b,{coachId:coach.id,coachNumber:coach.number,seat:Number(seatNumber),berthType:pos.label,berthCode:pos.code,status:'Confirmed',confirmedAt:new Date().toISOString()});
    delete b.reason;update(b);
  }
  // Swift Rail sparse-rake allocation: establish small groups before opening
  // another coach, then spread those groups across the eligible class.
  // Never change the admission cap, manual staff allocation or issued tickets.
  function choose(b){
    const t=train(b.trainId,b.date);if(!t)return null;
    const used=occupied(t,b.date,b.coach,b.from,b.to);
    const pref=String(b.preference||'').toLowerCase();
    const specific=pref.includes('side lower')?'Side lower':pref.includes('side upper')?'Side upper':pref.includes('lower')?'Lower berth':pref.includes('middle')?'Middle berth':pref.includes('upper')?'Upper berth':pref.includes('window')?'Window':pref.includes('aisle')?'Aisle':'';
    const coaches=classCoaches(t,b.coach);
    const seed=JSON.stringify([t.id,b.date,b.coach,b.pnr||'',b.from,b.to]);
    // Stable pseudo-random ordering: repeated previews of the same ticket do
    // not jump around, but trains/dates/PNRs do not all start in coach 1.
    const rank=value=>{
      let h=2166136261;
      const key=seed+'|'+value;
      for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
      h=Math.imul(h^(h>>>16),0x85ebca6b);
      return (h^(h>>>13))>>>0;
    };
    const groups=coaches.map((coach,index)=>{
      const taken=used.get(coach.id)||new Set();
      const seats=[];
      for(let n=1;n<=coach.seats;n++)if(!taken.has(n))
        seats.push({coachId:coach.id,seat:n,pos:seatPosition(coach,n)});
      return {coach,index,load:taken.size,seats};
    });
    // Preserve the existing preference-first policy; fall back only when
    // no available seat of the requested berth type exists anywhere.
    const matching=specific&&groups.some(g=>g.seats.some(x=>x.pos.label.startsWith(specific)));
    const eligible=groups.map(g=>({...g,seats:matching?g.seats.filter(x=>x.pos.label.startsWith(specific)):g.seats})).filter(g=>g.seats.length);
    if(!eligible.length)return null;
    const occupiedGroups=groups.filter(g=>g.load>0);
    const singles=eligible.filter(g=>g.load===1);
    const empty=eligible.filter(g=>g.load===0);
    let selected;
    const randomCoach=(a,b)=>rank('coach:'+a.coach.id)-rank('coach:'+b.coach.id)||a.index-b.index;
    if(singles.length){
      // Pair isolated passengers before opening a new coach.
      selected=singles.sort(randomCoach)[0];
    }else if(empty.length){
      // Spread groups by maximizing the gap to the nearest occupied coach.
      const gap=g=>occupiedGroups.length?Math.min(...occupiedGroups.map(o=>Math.abs(o.index-g.index))):0;
      selected=empty.sort((a,b)=>gap(b)-gap(a)||randomCoach(a,b))[0];
    }else{
      // Once eligible coaches are in use, keep the occupancy balanced.
      selected=eligible.sort((a,b)=>a.load-b.load||randomCoach(a,b))[0];
    }
    // Randomize the physical berth, rather than always issuing low seat
    // numbers. Occupied() already excludes conflicting journey segments.
    return selected.seats.sort((a,b)=>rank('seat:'+a.coachId+':'+a.seat)-rank('seat:'+b.coachId+':'+b.seat)||a.seat-b.seat)[0];
  }
  // Check whether the admin could actually confirm the original ticket.
  // Pending reservations can consume a virtual booking cap; using available()
  // alone would incorrectly suggest a transfer despite free physical berths.
  function originalCanConfirm(b) {
    const t=train(b.trainId,b.date);
    if(!t)return false;
    const leg=ticketLeg(t,b);
    if(!leg || !choose(b))return false;
    if(b.status==='Pending')return count(t.id,b.date,['Confirmed'])<limit(t.id);
    // This is the NORMAL booking-capacity test used for VIKALP eligibility.
    // When the train's public quota is full (perhaps due to Pending tickets),
    // opted RAC/WL passengers should still get alternate-train choices.
    // Staff can independently allot a green seat on the original via the
    // canAllotSeat field, which uses confirmed capacity + physical vacancy.
    return available(t,b.date,b.coach,b.from,b.to)>0;
  }
  // Swift Rail's VIKALP is an opt-in, admin-approved alternative train transfer.
  // This simulation checks real seat availability; it does not promise transfer.
  function vikalpChoices(b) {
    if(!b || !b.vikalpOpted || !['Pending','RAC','Waitlisted'].includes(b.status) || originalCanConfirm(b))return [];
    const original=train(b.trainId,b.date);
    const legOriginal=original?routeLeg(original,b.from,b.to):null;
    const requestTime=legOriginal?timeMinutes(legOriginal.departure):0;
    const pref=String(b.preference||'No preference').toLowerCase();
    const specific=pref==='no preference'||!pref?'':
      pref.includes('side lower')?'Side lower':pref.includes('side upper')?'Side upper':
      pref.includes('lower')?'Lower berth':pref.includes('middle')?'Middle berth':
      pref.includes('upper')?'Upper berth':pref.includes('window')?'Window':
      pref.includes('aisle')?'Aisle':'';
    return publicTrainsForDate(b.date).filter(candidate=>candidate.id!==b.trainId&&
      journeyDate(candidate)===b.date&&plan(candidate).some(c=>c.code===b.coach))
      .map(candidate=>{
        const leg=routeLeg(candidate,b.from,b.to);
        if(!leg)return null;
        if(!boardableStops(candidate,b.from,b.to).some(stop=>stop.name===(b.boardingAt||b.from)))return null;
        const seats=vikalpTransferSeats(candidate,b.date,b.coach,leg.from,leg.to);
        if(seats<=0)return null;
        const selected=choose({...b,trainId:candidate.id});
        if(!selected)return null;
        const matching=!!specific&&selected.pos.label.startsWith(specific);
        const minutesDelta=Math.min(1440,Math.abs(timeMinutes(leg.departure)-requestTime));
        const score=Math.round(100+Math.min(seats,20)*3+(matching?35:0)-
          Math.min(32,minutesDelta/20)-Math.min(40,leg.stops*5));
        return {id:candidate.id,name:candidate.name,date:b.date,coach:b.coach,from:leg.from,to:leg.to,
          departure:leg.departure,arrival:leg.arrival,stops:leg.stops,freeSeats:seats,
          preferenceMatched:matching,estimatedMatchScore:score,
          suggestedSeat:{coachId:selected.coachId,seat:selected.seat,berthType:selected.pos.label}};
      }).filter(Boolean)
      .sort((a,b)=>b.estimatedMatchScore-a.estimatedMatchScore||b.freeSeats-a.freeSeats||a.id.localeCompare(b.id))
      .slice(0,10);
  }

  function promoteQueues(t,date) {
    // Preserve existing cancellation/manual/VIKALP paths, but no automatic
    // pre-chart confirmation or WL-to-Pending promotion. The final chart
    // allocates the admitted queue in priority order, exactly once.
    if(!t)return {promoted:0};
    renumberQueues(t,date);
    return {promoted:0};
  }
  // Fix historical RAC/WL numbers from older releases, retaining every PNR.
  try {
    const groups=db.prepare("SELECT DISTINCT train_id,date FROM bookings WHERE status IN ('RAC','Waitlisted')").all();
    for(const g of groups)renumberQueues(train(g.train_id,g.date),g.date);
  } catch(error) { console.warn('Swift Rail queue numbering migration skipped:',error.message); }
  // V20: private Discord notifications; no network I/O in booking transactions.
  // Legacy calls are retained for compatibility. SQL triggers capture every
  // committed reservation change, including queue promotions and VIKALP.
  async function notify(_ticket,_event){return false;}
  const dmEnabled=()=>!!env.DISCORD_BOT_TOKEN&&String(env.SWIFT_DM_ENABLED??'1')!=='0';
  const dmActive=new Set(['Pending','Confirmed','RAC','Waitlisted']);
  let dmBusy=false,dmCooldown=0;
  function dmSetup(){
    db.exec([
      "CREATE TABLE IF NOT EXISTS swift_dm_outbox_v20(pnr TEXT PRIMARY KEY,user_id TEXT NOT NULL,previous_status TEXT,previous_queue INTEGER,nonce TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,next_try INTEGER NOT NULL DEFAULT 0);",
      "CREATE TABLE IF NOT EXISTS swift_dm_reminders_v20(pnr TEXT NOT NULL,departure INTEGER NOT NULL,minutes INTEGER NOT NULL,nonce TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,next_try INTEGER NOT NULL DEFAULT 0,done INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(pnr,departure,minutes));",
      "CREATE TRIGGER IF NOT EXISTS swift_dm_insert_v20 AFTER INSERT ON bookings BEGIN INSERT INTO swift_dm_outbox_v20(pnr,user_id,nonce) VALUES(NEW.pnr,NEW.user_id,lower(hex(randomblob(10)))) ON CONFLICT(pnr) DO UPDATE SET user_id=excluded.user_id,previous_status=NULL,previous_queue=NULL,nonce=excluded.nonce,attempts=0,next_try=0; END;",
      "CREATE TRIGGER IF NOT EXISTS swift_dm_update_v20 AFTER UPDATE ON bookings WHEN OLD.status IS NOT NEW.status OR OLD.train_id IS NOT NEW.train_id OR OLD.seat IS NOT NEW.seat OR OLD.coach IS NOT NEW.coach OR OLD.date IS NOT NEW.date OR (json_valid(OLD.body) AND json_valid(NEW.body) AND (json_extract(OLD.body,'$.queueNumber') IS NOT json_extract(NEW.body,'$.queueNumber') OR json_extract(OLD.body,'$.coachId') IS NOT json_extract(NEW.body,'$.coachId') OR json_extract(OLD.body,'$.boardingAt') IS NOT json_extract(NEW.body,'$.boardingAt') OR json_extract(OLD.body,'$.reason') IS NOT json_extract(NEW.body,'$.reason') OR json_extract(OLD.body,'$.vikalpTransferredAt') IS NOT json_extract(NEW.body,'$.vikalpTransferredAt'))) BEGIN INSERT INTO swift_dm_outbox_v20(pnr,user_id,previous_status,previous_queue,nonce) VALUES(NEW.pnr,NEW.user_id,OLD.status,CASE WHEN json_valid(OLD.body) THEN json_extract(OLD.body,'$.queueNumber') ELSE NULL END,lower(hex(randomblob(10)))) ON CONFLICT(pnr) DO UPDATE SET user_id=excluded.user_id,previous_status=swift_dm_outbox_v20.previous_status,previous_queue=swift_dm_outbox_v20.previous_queue,nonce=excluded.nonce,attempts=0,next_try=0; END;",
      "CREATE TRIGGER IF NOT EXISTS swift_dm_schedule_correction_v1 AFTER UPDATE ON bookings WHEN json_valid(OLD.body) AND json_valid(NEW.body) AND json_extract(OLD.body,'$.scheduleUpdatedAt') IS NOT json_extract(NEW.body,'$.scheduleUpdatedAt') BEGIN INSERT INTO swift_dm_outbox_v20(pnr,user_id,previous_status,previous_queue,nonce) VALUES(NEW.pnr,NEW.user_id,OLD.status,json_extract(OLD.body,'$.queueNumber'),lower(hex(randomblob(10)))) ON CONFLICT(pnr) DO UPDATE SET user_id=excluded.user_id,nonce=excluded.nonce,attempts=0,next_try=0; END;",
      "CREATE TRIGGER IF NOT EXISTS swift_dm_delete_v20 AFTER DELETE ON bookings BEGIN DELETE FROM swift_dm_outbox_v20 WHERE pnr=OLD.pnr; DELETE FROM swift_dm_reminders_v20 WHERE pnr=OLD.pnr; END;"
    ].join('\n'));
  }
  const dmSafe=v=>String(v??'—').replace(/[\x00-\x1f\x7f]/g,' ').replace(/([\\*_~|\x60<>\[\]])/g,'\\$1').slice(0,140)||'—';
  const dmStatus=(status,n)=>status==='RAC'?'RAC '+(n||1):status==='Waitlisted'?'WL '+(n||1):String(status||'Unknown').toUpperCase();
  function dmSchedule(b){
    const t=train(b.trainId,b.date);
    if(!t||!t.active||journeyDate(t)!==b.date||!validDay(b.date)||!clock(t.departure))return null;
    const leg=routeLeg(t,b.boardingAt||b.from,b.to),booked=routeLeg(t,b.from,b.to);
    if(!leg||!booked||leg.start<booked.start)return null;
    const base=Date.parse(b.date+'T'+t.departure+':00+05:30'),pts=routePoints(t);
    const departure=base+Number(pts[leg.start].offsetDeparture)*60000,arrival=base+Number(pts[leg.end].offsetArrival)*60000;
    return Number.isFinite(departure)&&Number.isFinite(arrival)?{departure,arrival}:null;
  }
  function dmDate(ms){
    return new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(ms))+' IST';
  }
  function dmEmbed(b,event,hasPDF,scheduled){
    const confirmed=b.status==='Confirmed',dp=b.quota==='DP',cancelled=['Cancelled','Rejected'].includes(b.status);
    const reminder=event.minutes!=null,transfer=!reminder&&confirmed&&!!b.vikalpTransferredAt&&event.previous_status!=='Confirmed';
    const titles={Pending:'📩 RESERVATION REQUEST RECEIVED',Confirmed:dp?'🎖️ DUTY PASS TICKET CONFIRMED':'✅ YOUR TICKET IS CONFIRMED',RAC:'🟠 RAC RESERVATION UPDATE',Waitlisted:'🟡 WAITING LIST UPDATE',Cancelled:'❌ RESERVATION CANCELLED',Rejected:'❌ RESERVATION REJECTED'};
    const timeLabel=event.minutes===120?'2 HOURS':event.minutes===60?'1 HOUR':'30 MINUTES';
    const colour=cancelled?0xe15b59:reminder?0x4e9de5:transfer||confirmed&&dp?0xa786e8:confirmed?0x35b978:b.status==='RAC'?0xe89a36:b.status==='Waitlisted'?0xd8b43f:0x438fe1;
    const title=event.lookup?'🎫 YOUR LIVE RESERVATION':reminder?'⏰ JOURNEY REMINDER • '+timeLabel:transfer?'🔄 VIKALP TRANSFER CONFIRMED':titles[b.status]||'🎫 TICKET STATUS UPDATED';
    const intro=reminder?'Your scheduled boarding time is approaching.':cancelled?'Your reservation is no longer valid for travel.':transfer?'Your reservation has been transferred to an alternate service.':confirmed?'Your coach and berth have been allotted successfully.':b.status==='Pending'?'Your existing request is awaiting chart preparation or staff action.':'Your current reservation status is shown below. A confirmed berth is not guaranteed.';
    const section=(name,lines)=>({name,value:lines.filter(Boolean).join('\n').slice(0,1022)+'\n\u200b',inline:false});
    const line=(label,v)=>'**'+label+':** '+dmSafe(v);
    const fields=[
      section('👤 PASSENGER INFORMATION',[line('Passenger name',b.passenger),line('Roblox username',b.robloxUsername),line('Discord username',b.discordUsername)]),
      section('🎟️ RESERVATION INFORMATION',[line('PNR',b.pnr),line('📌 Status',({Confirmed:'🟢',Pending:'🔵',RAC:'🟠',Waitlisted:'🟡',Cancelled:'🔴',Rejected:'🔴'})[b.status]+' '+dmStatus(b.status,b.queueNumber)),event.previous_status?line('Previous status',dmStatus(event.previous_status,event.previous_queue)):null,line('🎖️ Quota',dp?'Duty Pass (DP)':b.quota==='TQ'?'Tatkal (legacy)':'General (GN)'),line('🚆 Train number',b.trainId),transfer?line('Original train',b.vikalpOriginalTrainId||b.vikalpOriginalTrainName):null]),
      section('🚉 JOURNEY & BOARDING',[line('Journey date',b.date),line('Booked from',b.from),line('📍 Boarding at',b.boardingAt||b.from),line('Destination',b.to),line('🕒 Boarding departure',scheduled?dmDate(scheduled.departure):(b.boardingDeparture||b.departure||'—')+' IST'),line('Scheduled arrival',scheduled?dmDate(scheduled.arrival):'See ticket schedule')]),
      section('💺 COACH & BERTH',[line('Travel class',b.coach),line('Coach',confirmed?b.coachId||b.coachNumber:'Not allotted'),line('🛏️ Seat / berth',confirmed?String(b.seat)+' • '+(b.berthType||'Berth type unavailable'):'Not allotted'),line('Berth preference',b.preference),line('🍽️ Meal preference',b.foodPreference),line('VIKALP',b.vikalpOpted?'Opted in':'Not opted in')]),
      section('💳 VIRTUAL PAYMENT',[line('Total fare','₹0.00')+'\n*No real payment is required.*'])
    ];
    if(b.scheduleUpdatedAt&&!cancelled)fields.push(section('🕒 TIMETABLE CORRECTION',[line('Schedule last corrected',dmDate(Date.parse(b.scheduleUpdatedAt))),'Your latest ticket contains the corrected timings. Check it before boarding.']));
    if(cancelled&&b.reason)fields.push(section('📋 BOOKING DECISION',[line('Reason',b.reason)]));
    if(b.chartPreparedAt&&!confirmed&&!cancelled)fields.push(section('📋 FINAL CHART',['*The final chart has been prepared. No compatible vacant berth was available. Check your latest status before boarding.*']));
    if(confirmed)fields.push(section('📄 YOUR E-TICKET',[hasPDF?'*Your latest Swift Rail PDF ticket is attached to this message.*':'*Sign in with your Discord account to download your latest PDF.*','[Download current ticket]('+publicBase+'/api/bookings/'+b.pnr+'/pdf)','[Open Swift Rail]('+publicBase+')','*Keep your ticket private. Older attachments may become invalid after a status change.*']));
    fields.push(section('🔔 STAY UPDATED',['Keep **Direct Messages** enabled in the Swift Rail server for automatic ticket updates and journey reminders.','Use **/myticket** for your current reservation, even if automated DMs are unavailable.']));
    if(reminder&&!confirmed)fields.push(section('⚠️ IMPORTANT',['*Your berth is not confirmed. Check your latest status before travelling.*']));
    return {author:{name:'SWIFT RAIL • RESERVATION SERVICES'},title,description:'*Dear* **'+dmSafe(b.passenger)+'**,\n\n'+intro+'\n\n**🚆 '+dmSafe(b.trainName)+'**\n'+dmSafe(b.from)+' → '+dmSafe(b.to),color:colour,fields,footer:{text:'Swift Rail • '+(dp?'Staff Travel Services':'Reservation Services')+' • Roblox virtual journeys only'},timestamp:new Date().toISOString()};
  }
  async function dmPDF(b){
    const stream=new PassThrough(),chunks=[];let bytes=0;
    stream.writeHead=()=>stream;
    const result=new Promise((resolve,reject)=>{
      stream.on('data',chunk=>{bytes+=chunk.length;if(bytes>8*1024*1024)stream.destroy(Error('PDF exceeds attachment limit'));else chunks.push(chunk);});
      stream.once('end',()=>resolve(Buffer.concat(chunks)));stream.once('error',reject);
    });
    const [,file]=await Promise.all([Promise.resolve().then(()=>pdf(stream,b)).catch(e=>{stream.destroy(e);throw e;}),result]);
    if(file.subarray(0,5).toString()!=='%PDF-')throw Error('Invalid PDF output');
    return file;
  }
  async function dmRequest(route,options){
    const res=await fetch(API+route,{...options,headers:{Authorization:'Bot '+env.DISCORD_BOT_TOKEN,...options.headers},signal:AbortSignal.timeout(12000)});
    const payload=await res.json().catch(()=>({}));
    if(!res.ok){
      const retry=res.status===429?Math.max(1000,Math.ceil(Number(payload.retry_after||res.headers.get('retry-after')||1)*1000)):0;
      if(retry)dmCooldown=Math.max(dmCooldown,Date.now()+retry);
      throw Object.assign(Error('Discord HTTP '+res.status),{status:res.status,retry,discordCode:Number(payload.code)||0});
    }
    return payload;
  }
  function dmRead(pnr){
    const row=db.prepare('SELECT user_id,body FROM bookings WHERE pnr=?').get(pnr);
    if(!row)return null;
    let b;try{b=JSON.parse(row.body);}catch{return null;}
    return b.pnr===pnr&&String(b.userId)===String(row.user_id)&&snowflake(row.user_id)?b:null;
  }
  function dmLog(b,kind,delivered,detail){
    try{db.prepare('INSERT INTO swift_dm_logs(pnr,user_id,kind,delivered,detail,at) VALUES(?,?,?,?,?,?)').run(b.pnr,b.userId,kind,delivered?1:0,String(detail).slice(0,200),new Date().toISOString());}catch{}
  }
  async function dmSend(b,event,stillCurrent,scheduled){
    let file=null,pdfFailed=false;
    if(b.status==='Confirmed'){try{file=await dmPDF(b);}catch{pdfFailed=true;}}
    if(!stillCurrent())return {stale:true};
    const channel=await dmRequest('/users/@me/channels',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({recipient_id:String(b.userId)})});
    if(!snowflake(channel.id))throw Error('Invalid Discord DM channel');
    if(!stillCurrent())return {stale:true};
    const payload={embeds:[dmEmbed(b,event,!!file,scheduled)],allowed_mentions:{parse:[]},nonce:event.nonce,enforce_nonce:true};
    if(file){
      const name='SwiftRail_'+(b.quota==='DP'?'DutyPass_':'Ticket_')+b.pnr+'.pdf';
      payload.attachments=[{id:0,filename:name}];
      const form=new FormData();form.append('payload_json',JSON.stringify(payload));
      form.append('files[0]',new Blob([file],{type:'application/pdf'}),name);
      await dmRequest('/channels/'+channel.id+'/messages',{method:'POST',body:form});
    }else await dmRequest('/channels/'+channel.id+'/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    return {pdfFailed};
  }
  function dmReminderDue(b,now){
    if(!dmActive.has(b.status))return null;
    const schedule=dmSchedule(b);if(!schedule||schedule.departure<=now)return null;
    for(const minutes of [30,60,120]){
      const due=schedule.departure-minutes*60000;
      if(now>=due&&now<due+300000&&Date.parse(b.createdAt||'')<=due)return {minutes,schedule};
    }
    return null;
  }
  function dmReminderCandidates(now){
    const day=offset=>new Date(now+19800000+offset*86400000).toISOString().slice(0,10);
    const rows=db.prepare("SELECT pnr FROM bookings WHERE date BETWEEN ? AND ? AND status IN ('Pending','Confirmed','RAC','Waitlisted') ORDER BY date,rowid").all(day(-1),day(1));
    const list=[];
    for(const row of rows){
      const b=dmRead(row.pnr);if(!b)continue;
      const due=dmReminderDue(b,now);if(!due)continue;
      const dep=due.schedule.departure;
      db.prepare('INSERT OR IGNORE INTO swift_dm_reminders_v20(pnr,departure,minutes,nonce) VALUES(?,?,?,lower(hex(randomblob(10))))').run(b.pnr,dep,due.minutes);
      const record=db.prepare('SELECT * FROM swift_dm_reminders_v20 WHERE pnr=? AND departure=? AND minutes=? AND done=0 AND next_try<=?').get(b.pnr,dep,due.minutes,now);
      if(record)list.push(record);
    }
    return list;
  }
  async function dmTick(){
    if(!dmEnabled()||dmBusy||Date.now()<dmCooldown)return;
    dmBusy=true;
    try{
      runJourneyCharts();
      const reminders=dmReminderCandidates(Date.now()).slice(0,12);
      const events=db.prepare('SELECT * FROM swift_dm_outbox_v20 WHERE next_try<=? ORDER BY rowid LIMIT 12').all(Date.now());
      const jobs=[];for(let i=0;i<12;i++){if(reminders[i])jobs.push(reminders[i]);if(events[i])jobs.push(events[i]);}
      for(const event of jobs.slice(0,12)){
        if(!dmEnabled()||Date.now()<dmCooldown)break;
        const b=dmRead(event.pnr),reminder=event.minutes!=null;
        const done=()=>reminder?db.prepare('UPDATE swift_dm_reminders_v20 SET done=1 WHERE pnr=? AND departure=? AND minutes=? AND nonce=?').run(event.pnr,event.departure,event.minutes,event.nonce):db.prepare('DELETE FROM swift_dm_outbox_v20 WHERE pnr=? AND nonce=?').run(event.pnr,event.nonce);
        if(!b||(!reminder&&String(b.userId)!==String(event.user_id))){done();continue;}
        const scheduled=dmSchedule(b),snapshot=JSON.stringify(b);
        const stillCurrent=()=>{
          const current=dmRead(event.pnr);if(!current||JSON.stringify(current)!==snapshot)return false;
          if(reminder){const due=dmReminderDue(current,Date.now());return !!due&&due.minutes===event.minutes&&due.schedule.departure===event.departure;}
          return db.prepare('SELECT nonce FROM swift_dm_outbox_v20 WHERE pnr=?').get(event.pnr)?.nonce===event.nonce;
        };
        if(!stillCurrent())continue;
        const kind=reminder?'REMINDER_'+event.minutes:'STATUS_'+b.status;
        try{
          const sent=await dmSend(b,event,stillCurrent,scheduled);
          if(sent.stale)continue;
          done();dmLog(b,kind,true,sent.pdfFailed?'Sent without PDF; My Tickets fallback':'Delivered');
        }catch(error){
          const attempts=event.attempts+1,terminal=[400,401,403,404,413].includes(error.status)||attempts>=4;
          const next=Date.now()+Math.max(error.retry||0,Math.min(300000,15000*2**attempts));
          if(terminal)done();
          else if(reminder)db.prepare('UPDATE swift_dm_reminders_v20 SET attempts=?,next_try=? WHERE pnr=? AND departure=? AND minutes=? AND nonce=?').run(attempts,next,event.pnr,event.departure,event.minutes,event.nonce);
          else db.prepare('UPDATE swift_dm_outbox_v20 SET attempts=?,next_try=? WHERE pnr=? AND nonce=?').run(attempts,next,event.pnr,event.nonce);
          dmLog(b,kind,false,error.status?'Discord HTTP '+error.status+(error.discordCode?' / '+error.discordCode:'')+(terminal?' (not retried)':' (retry scheduled)'):'DM delivery failure');
        }
        await new Promise(resolve=>setTimeout(resolve,500));
      }
    }catch(error){console.warn('Swift Rail DM worker:',error.name||'Error');}
    finally{dmBusy=false;}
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
  function buildEmbed(b){
    const statusColor = b.status==='Confirmed' ? 0x16a34a : b.status==='Rejected' || b.status==='Cancelled' ? 0xdc2626 : 0x2563eb;
    const quotaName = ({GN:'General',DP:'Duty Pass / Staff'})[b.quota] || 'General';
    const seatText = b.status==='Confirmed'
      ? `${b.coachId || 'Coach pending'} • ${b.seat || '—'}${b.berthType ? ` • ${b.berthType}` : ''}`
      : 'Seat will appear after admin confirmation';
    const fields = [
      {name:'Passenger', value: clean(b.passenger || 'Not provided'), inline:true},
      {name:'Train', value: clean(`${b.trainId || '—'} • ${b.trainName || '—'}`), inline:true},
      {name:'Route', value: clean(`${b.from || '—'} → ${b.to || '—'}`), inline:false},
      {name:'Journey', value: clean(`${b.date || '—'} • ${b.departure || '—'} • ${b.coach || '—'}`), inline:true},
      {name:'Status', value: clean(queueLabel(b,train(b.trainId,b.date))), inline:true},
      {name:'Quota', value: clean(quotaName), inline:true},
      {name:'Seat / Berth', value: clean(seatText), inline:false}
    ];
    if(b.robloxUsername) fields.push({name:'Roblox username', value: clean(b.robloxUsername), inline:true});
    if(b.preference) fields.push({name:'Preference', value: clean(b.preference), inline:true});
    if(b.reason && ['Rejected','Cancelled'].includes(b.status)) fields.push({name:'Reason', value: clean(b.reason), inline:false});
    return {
      title:`Swift Rail • ${clean(b.pnr)}`,
      description:'Your virtual booking status on Swift Rail.',
      color:statusColor,
      fields,
      footer:{text:'PDF download is available only after confirmation.'}
    };
  }
  function interaction(i){if(i.type!==2)return null;const sub=i.data?.options?.find(o=>o.type===1),name=i.data?.name;const answer=(embed,privateReply=false)=>({type:4,data:{embeds:[embed],flags:privateReply?64:0}});
    if(name==='myticket'){
      const uid=String(i.member?.user?.id||i.user?.id||'');
      const requested=String(i.data?.options?.find(x=>x.name==='pnr')?.value||'').trim().toUpperCase();
      const privateReply=!!i.guild_id||!!i.member||i.context===0;
      const notFound=()=>answer({title:'🎫 No matching ticket',description:'No matching reservation belongs to your Discord account. Check your PNR or sign in to Swift Rail.',color:0xE89A36},privateReply);
      if(!snowflake(uid)||(requested&&!PNR.test(requested)))return notFound();
      const row=requested?db.prepare('SELECT pnr FROM bookings WHERE pnr=? AND user_id=?').get(requested,uid):db.prepare('SELECT pnr FROM bookings WHERE user_id=? ORDER BY rowid DESC LIMIT 1').get(uid);
      const b=row?dmRead(row.pnr):null;
      if(!b||String(b.userId)!==uid)return notFound();
      const embed=dmEmbed(b,{lookup:true},false,dmSchedule(b));
      const reply=answer(embed,privateReply);
      reply.data.allowed_mentions={parse:[]};
      return reply;
    }
    if((name==='swift'&&sub?.name==='status')||name==='ticket-status'){const open=isOpen();return answer({title:open?'🟢 Swift Rail Bookings Open':'🔴 Swift Rail Bookings Closed',description:open?'Available tickets are instantly confirmed. RAC and waiting list are processed two hours before departure.':'General bookings are closed. Authorized staff may still reserve Duty Pass tickets, subject to availability.',color:open?0x16a34a:0xdc2626});}
    if((name==='swift'&&sub?.name==='pnr')||name==='pnr'){const options=name==='swift'?sub.options:i.data.options;const pnr=String(options?.find(x=>x.name==='number'||x.name==='pnr')?.value||'').toUpperCase().trim();const uid=i.member?.user?.id||i.user?.id;const b=PNR.test(pnr)?getTicket(pnr):null;return b?.userId===uid?answer(buildEmbed(b),true):answer({title:'PNR not found',description:'No matching ticket belongs to your Discord account.',color:0xdc2626},true);}
    return null;
  }
  // A rejection document is a record of the decision, NOT a boarding pass.
  // Existing confirmed-ticket PDF rendering below is deliberately untouched.
  async function rejectedPdf(res, b) {
    const {default: PDFDocument} = await import('pdfkit');
    const doc = new PDFDocument({
      size:'A4',margin:0,compress:true,
      info:{Title:`Swift Rail • Rejected Booking • ${b.pnr}`,Author:'Swift Rail',Subject:'Rejected virtual railway booking record'}
    });
    const chunks=[];
    const done=new Promise((resolve,reject)=>{
      doc.on('data',c=>chunks.push(c));
      doc.once('end',()=>resolve(Buffer.concat(chunks)));
      doc.once('error',reject);
    });

    const navy='#122F55',orange='#EF792D',ink='#172F4B',muted='#59708B',red='#A92F38';
    const cleanPdf=(value,max=190)=>String(value ?? 'Not recorded').replace(/[\x00-\x1F\x7F]/g,' ').trim().slice(0,max)||'Not recorded';
    const label=(name,x,y,w=225)=>doc.font('Helvetica-Bold').fontSize(9).fillColor(muted).text(name.toUpperCase(),x,y,{width:w});
    const value=(data,x,y,w=225,size=13)=>doc.font('Helvetica-Bold').fontSize(size).fillColor(ink)
      .text(cleanPdf(data),x,y,{width:w,ellipsis:true,height:28});
    const item=(name,data,x,y,w=225)=>{label(name,x,y,w);value(data,x,y+16,w);};

    doc.rect(0,0,595.28,185).fill(navy);
    doc.rect(0,0,595.28,8).fill(orange);
    doc.circle(555,12,95).fill('#1C3E6A');
    doc.font('Helvetica-Bold').fontSize(31).fillColor('white').text('SWIFT RAIL',35,40);
    doc.font('Helvetica').fontSize(10).fillColor('#C5D9F0').text('VIRTUAL RAILWAY  /  BOOKING DECISION',37,86);
    doc.roundedRect(35,120,525,46,9).fill('#274A75');
    doc.font('Helvetica-Bold').fontSize(17).fillColor('white').text(cleanPdf(b.pnr),51,132,{width:290});
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#FFB1B1').text('REJECTED',405,136,{width:137,align:'right'});

    doc.roundedRect(34,203,527,104,12).fill('#FFF0F0');
    doc.font('Helvetica-Bold').fontSize(17).fillColor(red).text('BOOKING REJECTED',53,219);
    doc.font('Helvetica').fontSize(10.5).fillColor('#65434A')
      .text('This booking request was not approved. No coach or seat has been assigned. This document is not valid for travel.',53,249,{width:480,lineGap:4});

    doc.roundedRect(34,324,527,194,12).fill('#F2F6FC');
    doc.font('Helvetica-Bold').fontSize(13).fillColor(navy).text('BOOKING DETAILS',53,341);
    doc.moveTo(53,369).lineTo(543,369).strokeColor('#D8E3F0').stroke();
    item('Passenger',b.passenger,53,386,235);
    item('Roblox username',b.robloxUsername,310,386,232);
    item('Train number / name',`${b.trainId||''} • ${b.trainName||''}`,53,434,235);
    item('Journey date',b.date,310,434,232);
    item('From / To',`${b.from||''} → ${b.to||''}`,53,480,235);
    item('Class / Quota',`${b.coach||''} / ${({GN:'General',DP:'Duty Pass'})[b.quota]||b.quota||'General'}`,310,480,232);

    doc.font('Helvetica').fontSize(9).fillColor(muted)
      .text('VIKALP alternate train option: '+(b.vikalpOpted?'YES':'NO'),53,523,{width:480});
    doc.roundedRect(34,538,527,154,12).fill('#FFF0E7');
    doc.font('Helvetica-Bold').fontSize(13).fillColor('#9B3A20').text('REJECTION REASON',53,554);
    doc.moveTo(53,581).lineTo(542,581).strokeColor('#EDCCBB').stroke();
    const reason=cleanPdf(b.reason||'Reason not recorded',500);
    doc.font('Helvetica').fontSize(13).fillColor('#392D30')
      .text(reason,53,597,{width:475,height:78,ellipsis:true,lineGap:5});

    doc.roundedRect(34,708,527,60,12).fill('#EAF1FA');
    doc.font('Helvetica-Bold').fontSize(9.5).fillColor(navy)
      .text('STATUS: REJECTED  •  SEAT NOT ALLOCATED',51,724,{width:489});
    doc.font('Helvetica').fontSize(9).fillColor(muted)
      .text('You may view the booking decision in My Tickets using your Discord account.',51,744,{width:487});
    doc.font('Helvetica').fontSize(8.5).fillColor(muted)
      .text('SWIFT RAIL • ROBLOX ROLEPLAY ONLY • NOT A VALID INDIAN RAILWAYS TICKET',35,800,{width:525,align:'center'});
    doc.end();
    const pdfBytes=await done;
    res.writeHead(200,{
      'Content-Type':'application/pdf',
      'Content-Disposition':`attachment; filename="SwiftRail-${b.pnr}-Rejected.pdf"`,
      'Content-Length':pdfBytes.byteLength,
      'Cache-Control':'private, no-store',
      'X-Content-Type-Options':'nosniff'
    });
    res.end(pdfBytes);
  }

  async function pdf(res,b) {
    const {default:PDFDocument}=await import('pdfkit');
    const {default:QRCode}=await import('qrcode');
    const url=publicPDFLink(b);
    let qr=null;
    try{
      qr=await QRCode.toBuffer(url,{type:'png',width:300,margin:2,errorCorrectionLevel:'M'});
    }catch(e){console.warn('Swift Rail ERS QR fallback:',e?.message||e);}
    const doc=new PDFDocument({size:'A4',margin:0,
      info:{Title:'Swift Rail Electronic Reservation Slip • '+b.pnr,
        Author:'Swift Rail',Subject:'Virtual railway reservation • roleplay only'}});
    const chunks=[];
    const done=new Promise((resolve,reject)=>{
      doc.on('data',c=>chunks.push(c));
      doc.once('end',()=>resolve(Buffer.concat(chunks)));
      doc.once('error',reject);
    });
    const NAVY='#16395F',BLUE='#2470A4',ORANGE='#F2762F',INK='#182C41',GRAY='#536476';
    const LINE='#CBD4DC',LIGHT='#F4F8FB',WHITE='#FFFFFF',GREEN='#137851';
    const label=(value,x,y,w,align='left')=>doc.font('Helvetica-Bold').fontSize(8.1)
      .fillColor(GRAY).text(String(value).toUpperCase(),x,y,{width:w,align,height:14,ellipsis:true});
    const val=(value,x,y,w,size=11,align='left')=>doc.font('Helvetica-Bold').fontSize(size)
      .fillColor(INK).text(String(value??'—').replace(/[\x00-\x1F]/g,' ').slice(0,130),x,y,
        {width:w,align,height:29,ellipsis:true});
    const line=(y,x=34,width=527,color=LINE)=>doc.moveTo(x,y).lineTo(x+width,y)
      .lineWidth(.85).strokeColor(color).stroke();
    const block=(title,y,height)=>{
      doc.rect(34,y,527,height).lineWidth(.8).strokeColor(LINE).stroke();
      doc.rect(34,y,527,25).fill('#EAF3FA');
      doc.font('Helvetica-Bold').fontSize(11).fillColor(NAVY).text(title,43,y+7,{width:505});
    };
    const box=(caption,value,x,y,width,sz=10)=>{label(caption,x,y,width);val(value,x,y+15,width,sz);};
    const drawBadge=(x,y)=>{
      try{
        const badge=Buffer.from(SWIFT_RAIL_BADGE_PNG,'base64');
        doc.image(badge,x,y,{fit:[78,78],align:'center',valign:'center'});
      }catch(e){
        doc.save().roundedRect(x+4,y+4,70,70,12).fill(ORANGE).restore();
        doc.font('Helvetica-Bold').fontSize(26).fillColor(WHITE).text('SR',x+4,y+25,{width:70,align:'center'});
      }
    };
    doc.rect(19,20,557,801).lineWidth(1.5).strokeColor(NAVY).stroke();
    doc.font('Helvetica-Bold').fontSize(18).fillColor(NAVY)
      .text('Electronic Reservation Slip (ERS)',91,31,{width:413,align:'center'});
    doc.font('Helvetica-Bold').fontSize(11).fillColor(ORANGE)
      .text('SWIFT RAIL  •  VIRTUAL RAILWAY',91,54,{width:413,align:'center'});
    drawBadge(42,69);
    drawBadge(475,69);
    doc.font('Helvetica').fontSize(9).fillColor(GRAY)
      .text('SWIFT RAIL RESERVATION',143,103,{width:308,align:'center'});
    doc.font('Helvetica-Bold').fontSize(11).fillColor(NAVY)
      .text('Journey Booking Confirmation',142,118,{width:310,align:'center'});
    line(160);
    // IRCTC-like three-stage journey summary but with Swift Rail branding.
    const from=b.from||b.trainOrigin;
    box('BOOKED FROM',b.from||from,42,171,153,11);
    doc.save().fillColor(BLUE).moveTo(214,166).lineTo(371,166)
      .lineTo(387,177).lineTo(371,188).lineTo(214,188).closePath().fill().restore();
    doc.font('Helvetica-Bold').fontSize(9.3).fillColor(WHITE)
      .text('BOARDING AT',230,172,{width:139,align:'center'});
    val(b.boardingAt||b.from||from,218,192,163,10);
    box('TO',b.to,413,171,142,11);
    doc.moveTo(388,204).lineTo(406,204).lineWidth(2.3).strokeColor(ORANGE).stroke();
    doc.moveTo(400,199).lineTo(406,204).lineTo(400,209).strokeColor(ORANGE).stroke();
    const when=value=>{
      const d=new Date(value||'');
      return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('en-IN',{
        timeZone:'Asia/Kolkata',day:'2-digit',month:'short',year:'numeric',
        hour:'2-digit',minute:'2-digit',hour12:true}).format(d)+' IST':'—';
    };
    label('Train departure',42,223,153);val(b.departure||'—',42,235,150,10);
    label('Journey date',219,223,165);val(b.date,219,235,164,10);
    const arrivalMinutes=Number(b.minutes)||0;
    const pieces=String(b.departure||'').split(':').map(Number);
    const total=Number.isInteger(pieces[0])&&Number.isInteger(pieces[1])?
      pieces[0]*60+pieces[1]+arrivalMinutes:null;
    const arrival=total===null?'—':String(Math.floor(total/60)%24).padStart(2,'0')+':'+String(total%60).padStart(2,'0')+(total>=1440?' (+1 day)':'');
    label('Arrival',413,223,140);val(arrival,413,235,140,10);
    line(261);
    block('TRAIN & BOOKING DETAILS',270,113);
    box('PNR',b.pnr,43,300,167,13);
    box('TRAIN NO. / NAME',b.trainId+' / '+b.trainName,220,300,230,11);
    box('CLASS',b.coach,460,300,85,12);
    line(343,42,509);
    box('QUOTA',b.quota==='DP'?'DUTY PASS (DP)':'GENERAL (GN)',43,350,158,10);
    box('BOOKING DATE / TIME',when(b.createdAt),220,350,220,9);
    box('STATUS','CONFIRMED',460,350,87,10);
    block('PASSENGER DETAILS',391,103);
    label('#',43,423,30);label('NAME',76,423,151);label('ROBLOX USERNAME',237,423,133);
    label('COACH / SEAT / BERTH',380,423,165);
    line(441,42,511);
    val('1',43,452,27,10);
    val(b.passenger,76,452,151,10);
    val(b.robloxUsername||'—',237,452,133,9.2);
    val((b.coachId||'—')+' / '+(b.seat||'—')+' / '+(b.berthType||'—'),380,452,167,9.2);
    block('MEAL & PASSENGER PREFERENCES',503,111);
    box('FOOD PREFERENCE',b.foodPreference||'Not specified',43,535,235,10.5);
    box('SEAT PREFERENCE',b.preference||'No preference',295,535,249,10.5);
    line(575,42,508);
    const vikalp=b.vikalpOpted?'YES — ALTERNATE TRAIN REQUESTED':'NO — NOT SELECTED';
    box('VIKALP OPT-IN',vikalp,43,584,245,9.2);
    const moved=b.vikalpTransferredAt&&b.vikalpOriginalTrainId;
    box('VIKALP TRANSFER',moved?'FROM '+b.vikalpOriginalTrainId+' TO '+b.trainId:'NOT TRANSFERRED',300,584,245,9.1);
    block('VIRTUAL PAYMENT DETAILS',623,121);
    label('DESCRIPTION',43,652,235);
    label('AMOUNT',278,652,88,'right');
    doc.font('Helvetica').fontSize(9).fillColor(INK)
      .text('Virtual ticket fare',43,671,{width:220});
    doc.text('INR 0.00',281,671,{width:86,align:'right'});
    doc.text('Demo booking fee',43,690,{width:220});
    doc.text('INR 0.00',281,690,{width:86,align:'right'});
    doc.moveTo(43,708).lineTo(365,708).strokeColor(LINE).stroke();
    doc.font('Helvetica-Bold').fontSize(10).fillColor(NAVY)
      .text('TOTAL (VIRTUAL)',43,717,{width:220})
      .text('INR 0.00',276,717,{width:91,align:'right'});
    if(qr){
      doc.font('Helvetica-Bold').fontSize(7.8).fillColor(NAVY)
        .text('SCAN TO DOWNLOAD PDF',385,635,{width:164,align:'center'});
      try{doc.image(qr,419,647,{fit:[100,90]});}catch(e){console.warn('Swift Rail ERS QR draw:',e?.message||e);}
    }
    doc.roundedRect(35,751,525,38,6).fill('#E9F3FC');
    doc.roundedRect(35,751,5,38,2).fill(ORANGE);
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor(NAVY)
      .text('YOUR NEXT SHIFT. YOUR NEXT ADVENTURE.',48,757,{width:485,align:'center'});
    doc.font('Helvetica').fontSize(8).fillColor(GRAY)
      .text('Explore Swift Rail Roblox stations, join crew duties and enjoy virtual journeys.',48,772,{width:485,align:'center'});
    line(795);
    doc.font('Helvetica-Bold').fontSize(8.1).fillColor(NAVY)
      .text('SWIFT RAIL • ROBLOX ROLEPLAY ONLY • NOT VALID FOR REAL TRAIN TRAVEL',31,801,
        {width:533,align:'center'});
    doc.end();
    const pdfBytes=await done;
    res.writeHead(200,{'Content-Type':'application/pdf',
      'Content-Disposition':'attachment; filename="SwiftRail-'+b.pnr+'-ERS.pdf"',
      'Content-Length':pdfBytes.byteLength,
      'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
    res.end(pdfBytes);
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
  // Audit log username resolution is read-only. Existing database actor IDs
  // remain unchanged; only the admin-facing response replaces IDs with names.
  // Short caching and shared in-flight requests avoid repeated Discord calls.
  const auditActorCache = new Map();
  const auditActorInFlight = new Map();
  // Audit display is optional. Never burst Discord /users lookups when
  // administrators open/reload the Audit Log during a busy public event.
  const AUDIT_LOOKUP_SPACING_MS = 600;
  const AUDIT_LOOKUP_PER_PAGE = 8;
  let auditLookupNextTime = 0;
  let auditLookupBlockedUntil = 0;
  async function auditActorUsername(actorId) {
    const id = String(actorId ?? '').trim();
    if (!/^\d{16,22}$/.test(id)) return id || 'Unknown';
    const cached = auditActorCache.get(id);
    if (cached && cached.until > Date.now()) return cached.name;
    if (auditActorInFlight.has(id)) return auditActorInFlight.get(id);
    const promise = (async () => {
      let name = id;
      // Cache unsuccessful lookups too, avoiding repeated invalid requests.
      let ttl = 10 * 60 * 1000;
      if (env.DISCORD_BOT_TOKEN && Date.now() >= auditLookupBlockedUntil) {
        // Reserve each lookup slot synchronously to prevent a Promise.all burst.
        const now = Date.now();
        const delay = Math.max(0, auditLookupNextTime - now);
        auditLookupNextTime = Math.max(now, auditLookupNextTime) + AUDIT_LOOKUP_SPACING_MS;
        if (delay) await new Promise(resolve => setTimeout(resolve, delay));
        if (Date.now() >= auditLookupBlockedUntil) {
          try {
            const response = await fetch(`${API}/users/${encodeURIComponent(id)}`, {
              headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
              signal: AbortSignal.timeout(3500)
            });
            if (response.status === 429) {
              const seconds = Number(response.headers.get('retry-after'));
              const wait = Number.isFinite(seconds) && seconds > 0
                ? Math.min(300_000, Math.max(30_000, seconds * 1000))
                : 60_000;
              auditLookupBlockedUntil = Date.now() + wait;
            } else if (response.ok) {
              const user = await response.json();
              if (user && user.id === id && typeof user.username === 'string' && user.username.trim()) {
                name = `@${user.username.trim()}`;
                ttl = 24 * 60 * 60 * 1000;
              }
            }
          } catch (_error) {
            // Discord being temporarily unreachable must never block Audit Log.
          }
        }
      }
      if (auditActorCache.size >= 250) auditActorCache.clear();
      auditActorCache.set(id, { name, until: Date.now() + ttl });
      return name;
    })();
    auditActorInFlight.set(id, promise);
    try { return await promise; }
    finally { auditActorInFlight.delete(id); }
  }

  async function handle(req,res,p,url){
    // This route runs before server.mjs's original audit route. It preserves
    // the existing response shape, authorization and audit history, while
    // returning a readable username for the existing Admin Portal UI.
    if (p === '/api/admin/audit' && req.method === 'GET') {
      await auth(req, true);
      const rows = db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 100').all();
      const actors = [...new Set(rows.map(r => String(r.actor ?? '')))];
      let auditRequestBudget = AUDIT_LOOKUP_PER_PAGE;
      const resolved = await Promise.all(actors.map(async id => {
        const cached = auditActorCache.get(id);
        if (cached && cached.until > Date.now()) return [id, cached.name];
        if (auditActorInFlight.has(id)) return [id, await auditActorUsername(id)];
        // Return IDs for remaining actors instead of issuing a large API burst.
        // A later refresh may resolve more while existing names stay cached.
        if (auditRequestBudget <= 0 || Date.now() < auditLookupBlockedUntil) return [id, id];
        auditRequestBudget--;
        return [id, await auditActorUsername(id)];
      }));
      const names = new Map(resolved);
      return send(res, 200, rows.map(row => {
        const action=String(row.action||'');
        const olderRejection=/^Rejected:\s*(SR[A-F0-9]{8})$/.exec(action);
        const recorded=olderRejection?getTicket(olderRejection[1]):null;
        const displayAction=olderRejection && recorded?.reason
          ? action+' | Reason: '+String(recorded.reason).replace(/\s+/g,' ').trim().slice(0,160)
          : action;
        return {
          ...row,action:displayAction,
          actorId:row.actor,
          actor:names.get(String(row.actor??'')) || String(row.actor??'Unknown')
        };
      }));
    }
    const coverMatch=p.match(/^\/api\/destination-cover\/([a-f0-9]{64})$/);
    if(coverMatch && (req.method==='GET'||req.method==='HEAD')) {
      const photo=db.prepare('SELECT mime,content FROM swift_destination_photos WHERE digest=?').get(coverMatch[1]);
      if(!photo) fail(404,'Destination cover not found.');
      res.writeHead(200,{
        'Content-Type':photo.mime,
        'Cache-Control':'public, max-age=31536000, immutable',
        'X-Content-Type-Options':'nosniff',
        'Content-Length':photo.content.byteLength
      });
      res.end(req.method==='HEAD' ? undefined : photo.content);
      return true;
    }
    // FAQ-only updates must not revalidate unrelated legacy destination cards.
    // Admin authentication, CSRF and catalog revision checks stay mandatory.
    if(p==='/api/admin/faq' && (req.method==='PUT'||req.method==='DELETE')) {
      const admin=await auth(req,true);csrf(req,admin);
      const data=await body(req),current=getCatalog();
      if(Number(data.revision)!==Number(current.revision))
        fail(409,'Catalog changed. Reload Admin Portal before saving FAQ.');
      const entries=Array.isArray(current.faqs)?current.faqs:[];
      const index=Number(data.index);
      if(!Number.isInteger(index)||index < (req.method==='PUT'?-1:0)||index>=entries.length)
        fail(404,'FAQ not found. Reload Admin Portal.');
      let nextFaqs,action;
      if(req.method==='DELETE') {
        nextFaqs=entries.filter((_,i)=>i!==index);
        action='FAQ removed';
      } else {
        const question=String(data.question??'').trim();
        const answer=String(data.answer??'').trim();
        if(!question||question.length>200)fail(400,'FAQ question must be 1–200 characters.');
        if(!answer||answer.length>2000)fail(400,'FAQ answer must be 1–2000 characters.');
        if(index===-1&&entries.length>=25)fail(400,'Maximum 25 FAQs.');
        const updated={question,answer};
        nextFaqs=index===-1?[...entries,updated]:entries.map((f,i)=>i===index?updated:f);
        action=index===-1?'FAQ added':'FAQ updated';
      }
      // Only FAQ data changes. Other catalog fields are kept verbatim.
      const next={...current,faqs:nextFaqs};
      const result=db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1 AND revision=?')
        .run(JSON.stringify(next),current.revision);
      if(result.changes!==1)fail(409,'Another admin saved changes. Reload before editing.');
      audit(admin,action);
      return send(res,200,{ok:true,catalog:getCatalog()});
    }
    // V10: Manage individual stations without the legacy catalog-wide minimum
    // of two stations. Editing keeps train and destination references coherent.
    if(p==='/api/admin/station' && (req.method==='PUT'||req.method==='DELETE')) {
      const admin=await auth(req,true);csrf(req,admin);
      const payload=await body(req),current=getCatalog();
      if(Number(payload.revision)!==Number(current.revision)) fail(409,'Catalog changed. Reload Admin Portal before saving.');
      const stations=Array.isArray(current.stations)?current.stations:[];
      if(req.method==='DELETE') {
        const code=String(payload.code||'').trim().toUpperCase();
        const removing=stations.find(st=>String(st.code||'').toUpperCase()===code);
        if(removing&&calendarUsesStation(removing))fail(409,'Station is used in a current or future dated timetable. Preserve the station until those services have ended.');
        if(!stations.some(st=>String(st.code||'').toUpperCase()===code))fail(404,'Station not found.');
        const next={...current,stations:stations.filter(st=>String(st.code||'').toUpperCase()!==code)};
        db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1').run(JSON.stringify(next));
        audit(admin,`Removed station ${code}`);
        return send(res,200,{ok:true,catalog:getCatalog()});
      }
      const fullName=String(payload.fullName||'').trim().replace(/\s+/g,' ');
      const code=String(payload.code||'').trim().toUpperCase();
      const originalCode=String(payload.originalCode||'').trim().toUpperCase();
      if(fullName.length<2 || fullName.length>100 || !/^[\p{L}\p{M}\p{N} .()'&\-/]+$/u.test(fullName))
        fail(400,'Enter a valid station full name (2–100 characters).');
      if(!/^[A-Z0-9]{2,8}$/.test(code))fail(400,'Station code must be 2–8 letters or digits.');
      const old=originalCode?stations.find(st=>String(st.code||'').toUpperCase()===originalCode):null;
      if(originalCode&&!old)fail(404,'Station to edit was not found.');
      if(old&&(String(old.code)!==code||String(old.name)!==fullName)&&calendarUsesStation(old))fail(409,'Station is used in a current or future dated timetable. Keep its existing name and code.');
      if(stations.some(st=>String(st.code||'').toUpperCase()===code && st!==old))fail(409,'That station code is already in use.');
      if(stations.some(st=>String(st.name||st.fullName||'').toLowerCase()===fullName.toLowerCase() && st!==old))fail(409,'That station name is already in use.');
      // Legacy app.js uses .name as the station selector value. Do not ask the
      // admin for an extra Name field; derive it from the Full Name.
      const station={...(old||{}),name:fullName,fullName,code};
      const next={...current,stations:old?stations.map(st=>st===old?station:st):[...stations,station]};
      // With one station a legacy destination can temporarily have the same
      // origin and destination. Repair that hidden compatibility route once a
      // second station exists, so future catalog validation remains possible.
      if(!old && next.stations.length>=2){
        next.destinations=(current.destinations||[]).map(d=>{
          if(d.from!==d.to)return d;
          const alternative=next.stations.find(st=>st.name!==(d.station||d.to));
          return alternative?{...d,from:alternative.name}:d;
        });
      }
      if(old && String(old.name)!==fullName){
        const previous=String(old.name||old.fullName||'');
        next.trains=(current.trains||[]).map(t=>({...t,from:t.from===previous?fullName:t.from,to:t.to===previous?fullName:t.to}));
        next.destinations=(current.destinations||[]).map(d=>({...d,
          station:d.station===previous?fullName:d.station,
          from:d.from===previous?fullName:d.from,
          to:d.to===previous?fullName:d.to
        }));
      }
      db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1').run(JSON.stringify(next));
      audit(admin,`${old?'Updated':'Added'} station ${code}`);
      return send(res,200,{ok:true,station,catalog:getCatalog()});
    }

    // Destination cards have a single selected station. Keep old route-shaped
    // fields for compatibility with older app.js versions, but render a single
    // station + description in the V10 frontend.
    if(p==='/api/admin/destination' && (req.method==='PUT'||req.method==='DELETE')) {
      const admin=await auth(req,true);csrf(req,admin);
      const data=await body(req),current=getCatalog(),entries=current.destinations||[];
      if(Number(data.revision)!==Number(current.revision))fail(409,'Catalog changed. Reload Admin Portal before saving.');
      const index=Number(data.index);
      if(!Number.isInteger(index)||index< -1||index>=entries.length)fail(404,'Destination not found.');
      if(req.method==='DELETE'){
        if(index<0)fail(400,'Select a destination to remove.');
        const next={...current,destinations:entries.filter((_,i)=>i!==index)};
        db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1').run(JSON.stringify(next));
        audit(admin,'Destination removed');
        return send(res,200,{ok:true,catalog:getCatalog()});
      }
      const title=String(data.title||'').trim(),station=String(data.station||'').trim(),
        description=String(data.description||'').trim();
      if(title.length<2||title.length>80)fail(400,'Enter a destination title (2–80 characters).');
      if(!current.stations.some(x=>x.name===station))fail(400,'Choose a station from the saved station list.');
      if(description.length>400)fail(400,'Destination description must be 400 characters or less.');
      if(entries.some((d,i)=>d.title.toLowerCase()===title.toLowerCase() && i!==index))fail(409,'A destination with this title already exists.');
      const rawImage=String(data.image||'').trim();
      let image=rawImage;
      if(rawImage.startsWith('data:image/')) {
        try {const photo=photoFromDataURL(rawImage);image=storePhoto(photo.data,photo.mime);}
        catch(e){fail(400,e.message);}
      }else if(rawImage && !/^https:\/\/[^\s<>"']{1,2000}$/.test(rawImage) && !/^\/api\/destination-cover\/[a-f0-9]{64}$/.test(rawImage)){
        fail(400,'Use a secure HTTPS image URL or upload a PNG/JPEG/WebP image.');
      }
      const old=index>=0?entries[index]:{};
      const alternate=current.stations.find(st=>st.name!==station)?.name || station;
      const updated={...old,title,station,description,image,
        from:alternate,to:station,subtitle:description,tag:'',style:'coast'};
      const next={...current,destinations:index===-1?[...entries,updated]:entries.map((x,i)=>i===index?updated:x)};
      db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1').run(JSON.stringify(next));
      audit(admin,`Destination ${index<0?'added':'updated'}: ${title}`);
      return send(res,200,{ok:true,destination:updated,catalog:getCatalog()});
    }

    // A blank URL deliberately shows no homepage illustration.
    if(p==='/api/hero-image' && req.method==='GET'){
      const value=db.prepare("SELECT value FROM swift_settings WHERE key='hero_image_url'").get()?.value||'';
      return send(res,200,{url:value});
    }
    if(p==='/api/admin/hero-image' && req.method==='GET'){
      await auth(req,true);
      const value=db.prepare("SELECT value FROM swift_settings WHERE key='hero_image_url'").get()?.value||'';
      return send(res,200,{url:value});
    }
    if(p==='/api/admin/hero-image' && req.method==='PUT'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),value=String(input.url??'').trim();
      if(value && !/^https:\/\/[^\s<>"']{1,2000}$/.test(value))fail(400,'Enter an HTTPS image URL or leave blank to hide the image.');
      db.prepare("INSERT INTO swift_settings(key,value) VALUES('hero_image_url',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(value);
      audit(admin,value?'Homepage image URL changed':'Homepage image cleared');
      return send(res,200,{ok:true,url:value});
    }

    if(p==='/api/duty-pass-eligibility' && req.method==='GET') {
      const session=await auth(req);
      const result=await dutyEligibility(session.user.id);
      return send(res,200,{eligible:result.eligible,configured:result.configured,message:result.message});
    }
    if(p==='/api/admin/duty-pass-role/test' && req.method==='GET'){
      const session=await auth(req,true);
      const result=await dutyEligibility(session.user.id);
      return send(res,200,{...result,account:session.user.username});
    }
    if(p==='/api/admin/duty-pass-role' && req.method==='GET') {
      await auth(req,true);
      const roleIds=dutyRoles(),configured={roleIds,roleId:roleIds[0]||'',configured:roleIds.length>0,revision:dutyRevision(),guildId:String(env.DISCORD_GUILD_ID||'')};
      try{
        const roles=await discordRequest('/guilds/'+encodeURIComponent(env.DISCORD_GUILD_ID||'')+'/roles');
        if(!Array.isArray(roles))throw Error('Discord role list unavailable.');
        return send(res,200,{...configured,roles:roles.filter(role=>role.id!==env.DISCORD_GUILD_ID).map(role=>({id:role.id,name:role.name})).sort((a,b)=>a.name.localeCompare(b.name))});
      }catch(error){return send(res,200,{...configured,roles:[],error:error.message});}
    }
    if(p==='/api/admin/duty-pass-role' && req.method==='PUT') {
      const session=await auth(req,true);csrf(req,session);
      const data=await body(req);
      if(!Array.isArray(data.roleIds)||typeof data.revision!=='string')fail(400,'Refresh Settings and select Duty Pass roles.');
      if(data.revision!==dutyRevision())fail(409,'Duty Pass roles changed. Refresh Settings before saving.');
      const roleIds=[...new Set(data.roleIds)].sort();
      if(roleIds.length>250||roleIds.some(id=>typeof id!=='string'||!snowflake(id)||id===env.DISCORD_GUILD_ID))fail(400,'Choose valid staff roles, not @everyone.');
      if(roleIds.length){
        const roles=await discordRequest('/guilds/'+encodeURIComponent(env.DISCORD_GUILD_ID||'')+'/roles');
        if(!Array.isArray(roles)||roleIds.some(id=>!roles.some(role=>role.id===id)))fail(400,'A selected role is no longer available in the configured Discord server.');
      }
      if(data.revision!==dutyRevision())fail(409,'Duty Pass roles changed. Refresh Settings before saving.');
      db.exec('BEGIN IMMEDIATE');
      try{
        setSetting('duty_pass_role_ids',JSON.stringify(roleIds));
        // Maintain single-role compatibility without granting additional access.
        setSetting('duty_pass_role_id',roleIds[0]||'');
        audit(session,roleIds.length?'Duty Pass roles configured: '+roleIds.length:'Duty Pass disabled');
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true,roleIds,roleId:roleIds[0]||'',configured:!!roleIds.length,revision:dutyRevision()});
    }
    // Public readonly list used by the booking wizard.
    if(p==='/api/food-options' && req.method==='GET'){
      return send(res,200,{options:storedFoodOptions()});
    }
    if(p==='/api/admin/food-options' && req.method==='GET'){
      await auth(req,true);
      const options=storedFoodOptions();
      return send(res,200,{options,revision:currentFoodRevision(options)});
    }
    if(p==='/api/admin/food-options' && req.method==='PUT'){
      const admin=await auth(req,true);csrf(req,admin);
      const data=await body(req);
      const options=normalizedFoodOptions(data.options);
      const current=db.prepare("SELECT value FROM swift_settings WHERE key='food_options'").get()?.value;
      const previous=storedFoodOptions();
      if(data.revision!==currentFoodRevision(previous))
        fail(409,'Meal list changed in another Admin Portal session. Reload food options before saving.');
      const next=JSON.stringify(options);
      const result=db.prepare("UPDATE swift_settings SET value=? WHERE key='food_options' AND value=?")
        .run(next,current);
      if(result.changes!==1)
        fail(409,'Meal options changed while saving. Reload the list.');
      audit(admin,'Food options updated: '+options.length+' active');
      return send(res,200,{ok:true,options,revision:currentFoodRevision(options)});
    }
    if (p === '/api/booking-captcha'  && req.method === 'GET') {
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
    // Retain legacy diagnostic paths as harmless, disabled responses.
    if ((p === '/api/admin/test-dm' && req.method === 'POST') ||
        (p === '/api/admin/dm-diagnostics' && req.method === 'GET')) {
      await auth(req, true);
      return send(res, 410, { error: 'Discord DM notifications are disabled.' });
    }

    // Dedicated photo update: deliberately bypasses generic catalog schema
    // validation, which can reject uploaded base64 image fields. It modifies
    // only one destination image and keeps the rest of the catalog intact.
    if (p === '/api/admin/destination-image' && req.method === 'PUT') {
      const s = await auth(req, true);
      csrf(req, s);
      const data = await body(req);
      const index = Number(data.index);
      if (!Number.isInteger(index) || index < 0) fail(400, 'Invalid destination.');
      const current = getCatalog();
      if (!current.destinations[index]) fail(404, 'Destination not found. Reload Settings.');
      if (data.expectedTitle !== current.destinations[index].title) {
        fail(409, 'Destination changed. Reload Settings before saving.');
      }
      const value = String(data.image ?? '');
      const httpsImage = /^https:\/\/[^\s<>"']{1,2000}$/.test(value);
      if(value && !httpsImage && !value.startsWith('data:image/'))
        fail(400,'Use an HTTPS image URL or PNG/JPEG/WebP photo under 750 KB.');
      let stored=value;
      if(value.startsWith('data:image/')) {
        try {
          const photo=photoFromDataURL(value);
          stored=storePhoto(photo.data,photo.mime);
        } catch(error) { fail(400,error.message); }
      }
      const next = structuredClone(current);
      next.destinations[index].image = stored;
      db.prepare('UPDATE catalog SET body=?, revision=revision+1 WHERE id=1')
        .run(JSON.stringify(next));
      audit(s, `Destination photo ${value ? 'saved' : 'removed'}: ${next.destinations[index].title}`);
      return send(res, 200, { ok: true, catalog: getCatalog() });
    }

    if(p==='/api/admin/train-stops'&&req.method==='GET'){
      await auth(req,true);
      const rows=db.prepare('SELECT train_id,stops_json FROM swift_train_stops').all();
      return send(res,200,{plans:Object.fromEntries(rows.map(row=>[row.train_id,JSON.parse(row.stops_json)]))});
    }
    if(p==='/api/admin/queue-limits'&&req.method==='GET'){
      await auth(req,true);
      return send(res,200,{automatic:true,scope:'train/date',racPerTrain:RAC_SLOTS_PER_TRAIN,
        waitingListPerTrain:WAITING_SLOTS_PER_TRAIN,
        limits:Object.fromEntries(getCatalog().trains.map(t=>
          [t.id,Object.fromEntries(plan(t).map(item=>[item.code,queueLimits(t,item.code)]))]))});
    }
    if(p==='/api/admin/manual-regret'&&req.method==='GET'){
      await auth(req,true);
      const trains=getCatalog().trains.map(t=>{
        const row=db.prepare('SELECT activated_at,activated_by FROM swift_manual_regret WHERE train_id=?').get(t.id);
        return {id:t.id,name:t.name,from:t.from,to:t.to,journeyDate:journeyDate(t),
          active:!!t.active,manualRegret:!!row,activatedAt:row?.activated_at||null,
          bookingLimit:limit(t.id)};
      });
      return send(res,200,{trains});
    }
    if(p==='/api/admin/manual-regret'&&req.method==='PUT'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const trainId=String(input.trainId||'').trim();
      if(!trainId||trainId.length>50||typeof input.enabled!=='boolean')
        fail(400,'Select a valid train and choose Activate REGRET or Remove REGRET.');
      const selected=train(trainId);
      if(!selected)fail(404,'Train not found. Refresh the list.');
      const previous=manualRegret(trainId);
      if(previous!==input.enabled){
        db.exec('BEGIN IMMEDIATE');
        try{
          if(input.enabled){
            db.prepare('INSERT INTO swift_manual_regret(train_id,activated_at,activated_by) VALUES(?,?,?) ON CONFLICT(train_id) DO UPDATE SET activated_at=excluded.activated_at,activated_by=excluded.activated_by')
              .run(trainId,new Date().toISOString(),String(admin.user?.id||'admin'));
          }else db.prepare('DELETE FROM swift_manual_regret WHERE train_id=?').run(trainId);
          db.exec('COMMIT');
        }catch(err){db.exec('ROLLBACK');throw err;}
        audit(admin,(input.enabled?'MANUAL REGRET ON':'MANUAL REGRET REMOVED')+' • '+selected.name+' ('+trainId+')');
      }
      return send(res,200,{ok:true,id:trainId,enabled:manualRegret(trainId),changed:previous!==input.enabled,
        message:input.enabled
          ?'Manual REGRET is ON. No new tickets can be booked for this train; existing bookings remain untouched.'
          :'Manual REGRET removed. The train is back to automatic availability, RAC, WL and REGRET quotas.'});
    }
    if(p==='/api/route-search'&&req.method==='GET'){
      const from=String(url.searchParams.get('from')||''),to=String(url.searchParams.get('to')||'');
      const date=String(url.searchParams.get('date')||'');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date))fail(400,'Select a valid journey date.');
      const matches=publicTrainsForDate(date).map(t=>({train:t,leg:routeAvailability(t,date,from,to)})).filter(x=>x.leg);
      return send(res,200,{serverNow:Date.now(),trains:matches.map(({train:t,leg})=>({
        id:t.id,name:t.name,trainFrom:t.from,trainTo:t.to,
        from:leg.from,to:leg.to,departure:leg.departure,arrival:leg.arrival,minutes:leg.minutes,
        stops:leg.stops,route:leg.route,classes:leg.classes,capacityRemaining:leg.remaining,
        journeyDate:date,active:t.active,departureAt:leg.departureAt,stationStatus:leg.stationStatus,chartPrepared:leg.chartPrepared
      }))});
    }
    if(p==='/api/coach-types'&&req.method==='GET')return send(res,200,{types:{'3A':TYPES['3A'],...SERVICE_TYPES,...TYPES}});
    if(p==='/api/public/coach-positions'&&req.method==='GET'){
      const trains=getCatalog().trains.filter(t=>t.active).map(t=>({
        id:t.id,name:t.name,from:t.from,to:t.to,departure:t.departure,pushPull:t.pushPull===true,
        coaches:formationCoaches(plan(t),t.serviceCoaches,t.coachOrder)
      })).sort((a,b)=>String(a.id).localeCompare(String(b.id),undefined,{numeric:true}));
      return send(res,200,{trains,updatedAt:new Date().toISOString(),notice:'Coach positions reflect the latest configured rake, not GPS. Actual coach positions may differ or be reversed. Please check the coach-position display at the station before boarding.'});
    }
    if(p==='/api/catalog'&&req.method==='GET'){
      const source=getCatalog();const trains=source.trains.map(t=>({...t,journeyDate:journeyDate(t),classes:plan(t).map(p=>p.code),stops:routePoints(t).slice(1,-1).map(p=>p.station)}));
      return send(res,200,{...source,trains});
    }
    if(p==='/api/admin/discord-announcements'&&req.method==='GET'){
      await auth(req,true);
      const configured={channelId:announceSetting('announce_channel_id'),roleId:announceSetting('announce_role_id')};
      // Return selected IDs even if Discord is temporarily unreachable.
      try { return send(res,200,{...configured,...await announcementChoices()}); }
      catch(error){return send(res,200,{...configured,channels:[],roles:[],error:error.message});}
    }
    if(p==='/api/admin/discord-announcements'&&req.method==='PUT'){
      const s=await auth(req,true);csrf(req,s);
      const input=await body(req);
      const channelId=String(input.channelId||'').trim(),roleId=String(input.roleId||'').trim();
      if(Boolean(channelId)!==Boolean(roleId))fail(400,'Choose both a channel and a role, or disable announcements by clearing both.');
      if(channelId){
        if(!snowflake(channelId)||!snowflake(roleId))fail(400,'Choose a valid Discord channel and role.');
        const choices=await announcementChoices();
        if(!choices.channels.some(x=>x.id===channelId))fail(400,'Selected channel does not belong to this Discord server.');
        if(!choices.roles.some(x=>x.id===roleId))fail(400,'Selected role does not belong to this Discord server.');
      }
      db.exec('BEGIN IMMEDIATE');
      try {
        for(const [key,value] of [['announce_channel_id',channelId],['announce_role_id',roleId]]){
          db.prepare('INSERT INTO swift_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key,value);
        }
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      audit(s,channelId?'Discord booking announcement settings updated':'Discord booking announcements disabled');
      return send(res,200,{ok:true,channelId,roleId});
    }
    if(p==='/api/booking-status'&&req.method==='GET')return send(res,200,{open:isOpen(),scheduled:scheduledClosure()});
    if(p==='/api/admin/automation'&&req.method==='GET'){
      await auth(req,true);
      return send(res,200,{open:isOpen(),schedule:bookingSchedule(),schedules:bookingSchedules().map(row=>({...row,status:scheduleState(row)})),scheduleMode:scheduleMode(),timezone:'Asia/Kolkata',chartMinutes:120,revision:getCatalog().revision,trains:automationTrains().map(journeyAutomationState)});
    }
    if(p==='/api/admin/booking-announcement-preview'){
      if(req.method!=='POST')fail(405,'POST required.');
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);let schedule=null;
      const range=parseJourneyRange(input?.journeyDate,input?.journeyEndDate,false);
      if(input?.mode==='scheduled'){
        const openAt=parseISTDateTime(input.opens),closeAt=parseISTDateTime(input.closes);
        if(!Number.isFinite(openAt)||!Number.isFinite(closeAt)||closeAt<=openAt)fail(400,'Choose valid opening and closing times (IST).');
        schedule={openAt,closeAt,...range};
      }else if(input?.mode!=='manual')fail(400,'Choose manual or scheduled preview.');
      else if(range.journeyDate){schedule=range;}
      // No setting changes, audit writes or Discord calls.
      return send(res,200,{opening:buildBookingAnnouncement(true,schedule),closing:buildBookingAnnouncement(false,schedule),roleId:announceSetting('announce_role_id'),channelId:announceSetting('announce_channel_id')});
    }
    if(p==='/api/admin/booking-schedule'&&req.method==='PUT'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),openAt=parseISTDateTime(input.opens),closeAt=parseISTDateTime(input.closes);
      if(!Number.isFinite(openAt)||!Number.isFinite(closeAt)||closeAt<=openAt)fail(400,'Choose valid IST opening and closing times.');
      const {journeyDate,journeyEndDate}=parseJourneyRange(input.journeyDate,input.journeyEndDate,true);
      if(scheduleAnnouncing)fail(409,'A scheduled announcement is being processed. Please retry.');
      const rows=bookingSchedules(),existing=input.id?rows.find(row=>row.id===input.id):null,now=Date.now();
      if(input.id&&!existing)fail(404,'Schedule not found.');
      if(!existing&&closeAt<=now)fail(400,'New schedules must close in the future.');
      if(existing&&(existing.cancelledAt||existing.closeAt<=now)&&(openAt!==existing.openAt||closeAt!==existing.closeAt))fail(400,'Past or cancelled schedule times cannot be changed.');
      if(existing&&existing.openAttempted&&openAt>now)fail(400,'An already announced opening cannot be moved into the future.');
      if(existing&&existing.closeAt>now&&closeAt<=now)fail(400,'Use Cancel schedule to stop an active window.');
      if(!existing?.cancelledAt&&rows.some(row=>row.id!==existing?.id&&!row.cancelledAt&&openAt<row.closeAt&&closeAt>row.openAt))fail(409,'Booking schedules cannot overlap.');
      const schedule={...existing,id:existing?.id||crypto.randomUUID(),opens:String(input.opens),closes:String(input.closes),openAt,closeAt,journeyDate,journeyEndDate};
      db.exec('BEGIN IMMEDIATE');
      try{
        saveBookingSchedules(existing?rows.map(row=>row.id===existing.id?schedule:row):[...rows,schedule]);
        if(!existing||(!existing.cancelledAt&&existing.closeAt>now))setSetting('booking_schedule_mode','scheduled');
        audit(admin,(existing?'Updated':'Created')+' scheduled booking window (IST): '+schedule.opens+' to '+schedule.closes);
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true,schedule,open:isOpen()});
    }
    if(p==='/api/admin/booking-schedule'&&req.method==='DELETE'){
      const admin=await auth(req,true);csrf(req,admin);const input=await body(req);
      if(scheduleAnnouncing)fail(409,'A scheduled announcement is being processed. Please retry.');
      const rows=bookingSchedules(),schedule=rows.find(row=>row.id===input.id);
      if(!schedule)fail(404,'Schedule not found.');
      if(input.action==='cancel'){
        if(schedule.cancelledAt||schedule.closeAt<=Date.now())fail(400,'Only upcoming or active schedules can be cancelled.');
        updateScheduleRecord(schedule.id,{cancelledAt:Date.now()});
      }else if(input.action==='delete'){
        if(scheduleState(schedule)==='Active')fail(400,'Cancel the active schedule before deleting it.');
        saveBookingSchedules(rows.filter(row=>row.id!==schedule.id));
      }else fail(400,'Choose cancel or delete.');
      // Never reopen bookings through a stale manual flag. Existing tickets are untouched.
      if(scheduleMode()==='scheduled')setSetting('booking_schedule_mode','scheduled');
      audit(admin,'Booking schedule '+input.action+': '+schedule.id);
      return send(res,200,{ok:true,open:isOpen()});
    }
    if(p==='/api/admin/booking-schedule-message'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);const input=await body(req);
      if(scheduleAnnouncing)fail(409,'Another announcement is being processed. Please retry.');
      scheduleAnnouncing=true;
      try{
        if(input.legacy){
          const range=parseJourneyRange(input.journeyDate,input.journeyEndDate,true);
          const match=/^https:\/\/(?:www\.|canary\.|ptb\.)?discord(?:app)?\.com\/channels\/(\d{16,22})\/(\d{16,22})\/(\d{16,22})\/?$/.exec(String(input.link||'').trim());
          if(!match||match[1]!==String(env.DISCORD_GUILD_ID))fail(400,'Paste a Discord message link from the Swift Rail server.');
          await editBookingEmbed(match[2],match[3],null,range,true);
          audit(admin,'Edited existing legacy booking announcement '+match[3]);
          return send(res,200,{ok:true,edited:1});
        }
        const schedule=bookingSchedules().find(row=>row.id===input.id);
        if(!schedule)fail(404,'Schedule not found.');
        if(!validDay(schedule.journeyDate))fail(400,'Save the journey date first.');
        if(schedule.cancelledAt)fail(400,'Cancelled schedules cannot refresh open/close announcements.');
        let edited=0;const errors=[];
        for(const kind of ['open','close']){
          const message=schedule[kind+'Message'];if(!message)continue;
          try{await editBookingEmbed(message.channelId,message.messageId,kind==='open',schedule);edited++;}
          catch(error){errors.push(kind+': '+String(error.message||error));}
        }
        audit(admin,'Edited '+edited+' existing booking announcements for '+schedule.id);
        return send(res,200,{ok:errors.length===0&&edited>0,edited,errors});
      }finally{scheduleAnnouncing=false;}
    }

    if(p==='/api/admin/booking-status'&&req.method==='PUT'){
      const s=await auth(req,true);csrf(req,s);
      const b=await body(req);
      if(typeof b.open!=='boolean')fail(400,'Expected boolean open.');
      const changed=isOpen()!==b.open;
      const wasScheduled=scheduledClosure();
      if(scheduleAnnouncing)fail(409,'A scheduled announcement is being processed. Please retry.');
      const range=parseJourneyRange(b.journeyDate,b.journeyEndDate,false);
      db.exec('BEGIN IMMEDIATE');
      try{
        setSetting('booking_open',b.open?'1':'0');
        saveBookingSchedules(bookingSchedules().map(row=>!row.cancelledAt&&row.closeAt>Date.now()?{...row,cancelledAt:Date.now()}:row));
        setSetting('booking_schedule_mode','manual');
        setSetting('booking_schedule','null');
        setSetting('booking_schedule_observed','');
        if(changed||wasScheduled)audit(s,(b.open?'Bookings opened':'Bookings closed')+' • manual mode');
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      if(!changed)return send(res,200,{open:b.open,announcement:'unchanged',message:'Manual booking mode saved. Any scheduled window has been disabled.'});

      const channel=announceSetting('announce_channel_id'),role=announceSetting('announce_role_id');
      if(!snowflake(channel)||!snowflake(role))
        return send(res,200,{open:b.open,announcement:'not_configured',message:'Booking status updated. Set an announcement channel and role in Settings to notify Discord.'});
      try{
        const posted=await postBookingAnnouncement(b.open,channel,role,range);
        audit(s,`Discord ${b.open?'open':'close'} announcement posted to ${channel}`);
        return send(res,200,{open:b.open,announcement:'sent',messageId:posted.id||null});
      }catch(error){
        console.warn('Swift Rail booking announcement failed:',error.message);
        return send(res,200,{open:b.open,announcement:'failed',message:`Booking status updated, but Discord could not publish the announcement: ${error.message}`});
      }
    }

    // Public, non-sensitive deployment version: makes it easy to prove
    // which backend build InjectCloud actually serves after a redeploy.
    // Never expose token, session, user, passenger or PNR information.
    // Explicit, rate-limited passenger connectivity check. No booking changes.
    if(p==='/api/me/dm-test'&&req.method==='POST'){
      const session=await auth(req);csrf(req,session);
      const uid=String(session.user.id);
      if(!snowflake(uid))fail(400,'Invalid Discord account.');
      if(!dmEnabled())return send(res,200,{ok:false,message:'Automatic Discord delivery is currently unavailable. Your ticket remains valid.'});
      const prior=db.prepare("SELECT at FROM swift_dm_logs WHERE user_id=? AND kind='CONNECTIVITY_TEST' ORDER BY id DESC LIMIT 1").get(uid);
      if(prior&&Date.now()-Date.parse(prior.at)<30000)fail(429,'Wait 30 seconds before testing again.');
      const id=db.prepare("INSERT INTO swift_dm_logs(pnr,user_id,kind,delivered,detail,at) VALUES(?,?,?,?,?,?)").run('TEST',uid,'CONNECTIVITY_TEST',0,'Testing',new Date().toISOString()).lastInsertRowid;
      try{
        const channel=await dmRequest('/users/@me/channels',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({recipient_id:uid})});
        if(!snowflake(channel.id))throw Error('Invalid DM channel');
        await dmRequest('/channels/'+channel.id+'/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({embeds:[{title:'✅ SWIFT RAIL • NOTIFICATIONS CONNECTED',description:'Your Discord DM test succeeded. Keep Direct Messages enabled for ticket status updates, PDF tickets and 2-hour, 1-hour and 30-minute journey reminders.\n\nUse **/myticket** for your latest reservation.',color:0x35b978}],allowed_mentions:{parse:[]}})});
        db.prepare('UPDATE swift_dm_logs SET delivered=1,detail=? WHERE id=?').run('Delivered',id);
        return send(res,200,{ok:true,message:'Test DM delivered! Check Discord (including Message Requests).'});
      }catch(error){
        db.prepare('UPDATE swift_dm_logs SET detail=? WHERE id=?').run('Discord HTTP '+(error.status||'network')+(error.discordCode?' / '+error.discordCode:''),id);
        return send(res,200,{ok:false,message:error.status===403?'Discord blocked the DM. Enable Direct Messages in the Swift Rail server Privacy Settings, ensure the bot is not blocked, then retry.':'Discord delivery is temporarily unavailable. Try again later. Your booking is unchanged.'});
      }
    }
    if(p==='/api/public/build-version'&&req.method==='GET'){
      return send(res,200,{
        product:'Swift Rail',
        backendVersion:'24.3-exact-date-timetable-reschedule',dateTimetableReplacement:true,
        manualSeatAllotment:'physical-vacancy-only',
        publicBookingLimit:'confirmed-cap-plus-4-RAC-plus-6-WL',
        publicVikalp:'RAC-and-Waitlist-only',
        regretDisplay:'REGRET'
      });
    }

    // Public route + coach seat-map viewer. No passenger names or PNRs
    // are returned; data is derived from current confirmed bookings.
    if(p==='/api/public/seat-map' && req.method==='GET'){
      const id=String(url.searchParams.get('trainId')||'').trim();
      const date=String(url.searchParams.get('date')||'').trim();
      const from=String(url.searchParams.get('from')||'').trim();
      const to=String(url.searchParams.get('to')||'').trim();
      if(!id||id.length>50||!/^\d{4}-\d{2}-\d{2}$/.test(date)||from.length>90||to.length>90)
        fail(400,'Choose a train, journey date and stations.');
      const t=train(id,date);
      if(!isPublicService(t,date))
        fail(404,'Train or journey date is unavailable.');
      const leg=routeLeg(t,from||t.from,to||t.to);
      if(!leg)fail(400,'These stations are not in travel order on this train.');
      const groups=plan(t).map(group=>{
        const coaches=classCoaches(t,group.code);
        const taken=occupied(t,date,group.code,leg.from,leg.to);
        return {code:group.code,name:TYPES[group.code].name,
          design:variant(group.code,group.variant)[0],layout:variant(group.code,group.variant)[2],
          coaches:coaches.map(coach=>{
            const used=taken.get(coach.id)||new Set();
            return {id:coach.id,capacity:coach.seats,booked:used.size,
              seats:Array.from({length:coach.seats},(_,index)=>{
                const number=index+1;
                const place=seatPosition(coach,number);
                return {number,booked:used.has(number),code:place.code,
                  label:place.label,bay:place.bay};
              })
            };
          })
        };
      });
      return send(res,200,{trainId:t.id,trainName:t.name,date,from:leg.from,to:leg.to,
        coachTypes:groups,updatedAt:new Date().toISOString(),
        notice:'Live confirmed seat status for selected route segment. Seats and availability may change.'});
    }
    // Public boarding choices: real stops within the booked leg only.
    if(p==='/api/public/boarding-stations'&&req.method==='GET'){
      const id=String(url.searchParams.get('trainId')||'').trim();
      const from=String(url.searchParams.get('from')||'').trim();
      const to=String(url.searchParams.get('to')||'').trim();
      if(!id||id.length>50||from.length>90||to.length>90)
        fail(400,'Train and booked route are required.');
      const date=String(url.searchParams.get('date')||'');
      const t=train(id,date);
      if(!t||!t.active||(date&&!isPublicService(t,date)))fail(404,'Train unavailable.');
      const stops=boardableStops(t,from,to);
      if(!stops.length)fail(400,'No valid boarding stations on this route.');
      return send(res,200,{trainId:t.id,from,to,stops});
    }
    if(p==='/api/availability'&&req.method==='GET'){const date=url.searchParams.get('date');if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))fail(400,'Invalid date.');return send(res,200,{date,trains:publicTrainsForDate(date).map(t=>({trainId:t.id,coaches:Object.fromEntries(plan(t).map(x=>[x.code,publicSeats(t,date,x.code)])),remainingTrainBookings:publicRegret(t,date)?0:Math.max(0,limit(t.id)-count(t.id,date))}))});}
    if(p==='/api/bookings'&&req.method==='POST'){
      const s=await auth(req);csrf(req,s);const data=await body(req),t=train(data.trainId,data.date);
      if(!bookingWindowAllows(data.quota))fail(423,'Bookings are closed. Please wait for the next booking window.');
      if(!t||!t.active||!plan(t).some(x=>x.code===data.coach))fail(400,'Choose an active train and valid travel class.');
      if(manualRegret(t.id)||(validDay(data.date)&&journeyLocked(t,data.date)))
        fail(409,'REGRET: New booking is unavailable for this train. No ticket or PNR was issued.');
      const selectedLeg=routeLeg(t,data.from||t.from,data.to||t.to);
      if(!selectedLeg)fail(400,'Select two different stations in the correct order on this train route.');
      if(legDeparted(t,data.date,selectedLeg))fail(409,'TRAIN DEPARTED: This train has left the selected departure station.');
      const boardingStops=boardableStops(t,selectedLeg.from,selectedLeg.to);
      const desiredBoarding=String(data.boardingAt||selectedLeg.from).trim();
      const selectedBoarding=boardingStops.find(x=>x.name===desiredBoarding);
      if(!selectedBoarding)
        fail(400,'Boarding station must be the booked-from station or a later scheduled stop before destination.');
      if(!validDay(data.date)||data.date<new Date(Date.now()-86400000).toISOString().slice(0,10))fail(400,'Invalid journey date.');
      if(!isPublicService(t,data.date))fail(409,'This train is not scheduled for the selected journey date. Search again for an available service.');
      if(data.quota==='TQ')fail(400,'Tatkal quota has been removed from Swift Rail. Please use General quota.');
      if(!['GN','DP'].includes(data.quota))fail(400,'Invalid booking quota.');
      if(!/^[\s\S]{2,40}$/.test(String(data.passenger||'').trim())||!/^[A-Za-z0-9_]{3,20}$/.test(String(data.robloxUsername||'')))fail(400,'Invalid passenger or Roblox username.');
      if(data.discordUsername!==s.user.username)fail(400,'Use your signed-in Discord username.');
      const requestedVikalp = data.vikalpOpted === true;
      const foodPreference = data.foodPreference == null ? 'Not specified' : String(data.foodPreference);
      if(foodPreference!=='Not specified' && !storedFoodOptions().includes(foodPreference))
        fail(400,'Choose a valid food preference.');
      const demoCardBrand = String(data.demoCardBrand || 'Swift Demo Card').trim();
      if (!['Swift Demo Card','Velo','RupeRail','MasterTrack'].includes(demoCardBrand))
        fail(400, 'Invalid fictional card design.');
      if (!/^[a-f0-9]{64}$/.test(String(data.paymentToken || ''))) fail(400,'Complete the demo payment step first.');
      const initialTrainSignature=trainSignature(t);
      const dutyPermission=data.quota==='DP'?await dutyEligibility(s.user.id):null;
      if(dutyPermission&&!dutyPermission.eligible)fail(403,dutyPermission.message);
      let b;db.exec('BEGIN IMMEDIATE');try{
        const paymentHash = crypto.createHash('sha256').update(data.paymentToken).digest('hex');
        const demoPayment = db.prepare('SELECT token_hash FROM swift_demo_payments WHERE token_hash=? AND user_id=? AND expires_at>? AND used_at IS NULL')
          .get(paymentHash, s.user.id, Date.now());
        if (!demoPayment) fail(409,'Demo payment verification expired or already used. Restart the booking flow.');
        // Under BEGIN IMMEDIATE, re-check admin override against concurrent
        // changes; a newly locked train must never issue a new PNR.
        const currentTrain=train(t.id,data.date);
        if(!isPublicService(currentTrain,data.date)||trainSignature(currentTrain)!==initialTrainSignature)fail(409,'Train details changed. Search again before booking.');
        if(!bookingWindowAllows(data.quota))fail(423,'Bookings are closed. Please wait for the next booking window.');
        if(dutyPermission&&dutyPermission.revision!==dutyRevision())fail(403,'Duty Pass permissions changed. Please try again.');
        if(publicRegret(t,data.date))
          fail(409,'REGRET: New booking is unavailable for this train. No ticket or PNR was issued.');
        if(legDeparted(t,data.date,selectedLeg))fail(409,'TRAIN DEPARTED: This train has left the selected departure station.');
        // Persistent, transactional duplicate protection. The same signed-in
        // Discord user cannot book the same Roblox passenger twice on the same
        // train/date, including different route segments or coach classes.
        const requestedRoblox=String(data.robloxUsername).trim().toLocaleLowerCase('en');
        const ownedTickets=db.prepare('SELECT body FROM bookings WHERE user_id=? AND train_id=? AND date=?')
          .all(s.user.id,t.id,data.date).map(row=>JSON.parse(row.body));
        if(ownedTickets.some(old=>
          ['Pending','Confirmed','RAC','Waitlisted'].includes(old.status) &&
          String(old.robloxUsername||'').trim().toLocaleLowerCase('en')===requestedRoblox))
          fail(409,'This Roblox username already has an active booking for this train and date. Use a different passenger username or cancel the existing booking.');
        // Slow rapid-fire spam but continue allowing reservations for genuinely
        // different Roblox passengers after a short cooldown.
        const latest=db.prepare('SELECT body FROM bookings WHERE user_id=? ORDER BY rowid DESC LIMIT 1').get(s.user.id);
        if(latest){
          const previous=JSON.parse(latest.body);
          const age=Date.now()-Date.parse(previous.createdAt||'');
          if(Number.isFinite(age) && age>=0 && age<15000)
            fail(429,`Please wait ${Math.ceil((15000-age)/1000)} seconds before making another booking.`);
        }
        const seatOpen=publicSeats(t,data.date,data.coach,selectedLeg.from,selectedLeg.to)>0;
        const queues=queueLimits(t,data.coach);
        let assignedStatus='Pending',queueNumber=null,waitlistType=null;
        if(data.quota==='DP' && !seatOpen){
          fail(409,'Duty Pass auto-confirmation requires an available berth and train capacity. No ticket was booked.');
        }
        if(!seatOpen){
          if(chartQueueClosed(t,data.date))fail(409,'REGRET: Final chart cutoff reached; only available confirmed berths can be booked.');
          if(RAC_CLASSES.has(data.coach) && queueCount(t,data.date,selectedLeg,null,'RAC')<queues.racSlots){
            assignedStatus='RAC';queueNumber=newQueueNumber(t,data.date,selectedLeg,data.coach,'RAC');
          }else if(queueCount(t,data.date,selectedLeg,null,'Waitlisted')<queues.waitlistSlots){
            assignedStatus='Waitlisted';queueNumber=newQueueNumber(t,data.date,selectedLeg,data.coach,'Waitlisted');
            waitlistType='WL';
          }else fail(409,'REGRET: All confirmed reservations, RAC places and waiting-list slots are full. No ticket or PNR was issued. Choose another train.');
        }
        // VIKALP is a passenger opt-in ONLY when the live assignment is RAC/WL.
        // AVAILABLE bookings are atomically confirmed, not VIKALP-eligible.
        const vikalpOpted=requestedVikalp && ['RAC','Waitlisted'].includes(assignedStatus);
        b={pnr:'SR'+crypto.randomBytes(4).toString('hex').toUpperCase(),userId:s.user.id,trainId:t.id,trainName:t.name,from:selectedLeg.from,boardingAt:selectedBoarding.name,boardingDeparture:selectedBoarding.departure,to:selectedLeg.to,trainOrigin:t.from,trainDestination:t.to,departure:selectedLeg.departure,minutes:selectedLeg.minutes,stopCount:selectedLeg.stops,date:data.date,coach:data.coach,quota:data.quota,passenger:String(data.passenger).trim(),discordUsername:s.user.username,robloxUsername:data.robloxUsername,preference:String(data.preference||'No preference').slice(0,60),foodPreference,vikalpOpted,boardingNote:String(data.boardingNote||'').slice(0,50),demoCardBrand,paymentType:'DEMO',coachId:null,coachNumber:null,seat:0,status:assignedStatus,queueNumber,waitlistType,createdAt:new Date().toISOString()};
        db.prepare('INSERT INTO bookings VALUES(?,?,?,?,?,?,?,?)').run(b.pnr,s.user.id,t.id,b.date,b.coach,0,b.status,JSON.stringify(b));
        if(assignedStatus==='Pending'){
          // General and verified Duty Pass share the same atomic, overlap-aware
          // seat chooser. Outbox triggers observe only the committed result.
          const suggested=choose(b);
          if(!suggested)fail(409,'No compatible physical berth is available. Refresh and try again.');
          assign(b,suggested.coachId,suggested.seat);
        }
        db.prepare('UPDATE swift_demo_payments SET used_at=? WHERE token_hash=? AND used_at IS NULL').run(Date.now(), paymentHash);
        if(['RAC','Waitlisted'].includes(b.status))renumberQueues(t,data.date);
        if(admittedCount(t,data.date)>=admissionCap(t))sealJourney(t,data.date,'CAPACITY_REACHED');
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      if(b.status==='Confirmed')audit(s,(b.quota==='DP'?'Duty Pass':'General')+' auto-confirmed '+b.pnr+' • '+b.trainId+' / '+b.coachId+' / '+b.seat);
      return send(res,201,getTicket(b.pnr));
    }
  // Per-train revision tokens allow independent admins to edit DIFFERENT trains
  // without triggering false conflicts when an unrelated catalog entry changes.
  // They include the train's schedule, stops, capacity and coach plan.
  function trainSignature(t){
    return crypto.createHash('sha256').update(JSON.stringify({
      train:t,
      limit:limit(t.id),
      journeyDate:journeyDate(t),
      coachPlan:plan(t),
      stops:stopPlan(t)
    })).digest('hex');
  }
  const trainConflict = () =>
    fail(409,'This train was changed by another administrator. Your changes were not overwritten. Reopen Train Editor to review the latest version.');
    // Safe, all-or-nothing date and timetable edits. Existing ticket bodies,
    // coach layouts, quotas, PNRs and the booking window are never overwritten.
    if(p==='/api/admin/bulk-journey-date'&&req.method==='PUT'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),date=String(input.date||'');
      if(!validDay(date)||date<istToday())fail(400,'Choose a valid journey date today or later (IST).');
      db.exec('BEGIN IMMEDIATE');
      try{
        const current=getCatalog();
        if(Number(input.revision)!==current.revision)fail(409,'Catalog changed. Refresh the train list first.');
        const conflicts=[],selected=[];
        for(const t of current.trains){
          const existing=db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE train_id=? AND date<>? AND status IN ('Pending','Confirmed','RAC','Waitlisted')").get(t.id,date).n;
          if(existing)conflicts.push({id:t.id,name:t.name,tickets:existing});
          else selected.push(t);
        }
        if(conflicts.length&&!input.skipConflicts)fail(409,'Existing active tickets conflict with the new date: '+conflicts.slice(0,12).map(x=>x.id+' ('+x.tickets+')').join(', ')+'. No dates changed. You can explicitly skip conflicting trains.');
        const changed=selected.filter(t=>journeyDate(t)!==date);
        for(const t of changed)db.prepare('INSERT INTO swift_train_schedules(train_id,journey_date) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET journey_date=excluded.journey_date').run(t.id,date);
        if(changed.length)db.prepare('UPDATE catalog SET revision=revision+1 WHERE id=1 AND revision=?').run(current.revision);
        audit(admin,'Bulk journey date '+date+' • '+changed.length+' updated, '+conflicts.length+' protected');
        db.exec('COMMIT');
        return send(res,200,{ok:true,changed:changed.length,conflicts,revision:getCatalog().revision});
      }catch(error){db.exec('ROLLBACK');throw error;}
    }
    // Change dwell only; preserve every original running-time interval.
    // Offsets, not wall-clock strings, are authoritative across midnight.
    function adjustStationHalt(candidate,code,minutes){
      const c={...candidate,stops:candidate.stops.map(s=>({...s})),pass:(candidate.pass||[]).map(p=>({...p}))};
      const stop=c.stops.find(s=>s.code===code);
      if(!stop)return {candidate:c,matched:false,delta:0};
      const old=stop.departureOffset-stop.arrivalOffset,delta=minutes-old;
      if(!Number.isInteger(old)||old<0)throw Error('Invalid original halt at '+stop.station);
      if(!delta)return {candidate:c,matched:true,delta:0};
      const boundary=stop.departureOffset;
      stop.departureOffset+=delta;
      for(const s of c.stops){
        if(s===stop)continue;
        if(s.arrivalOffset>=boundary){s.arrivalOffset+=delta;s.departureOffset+=delta;}
      }
      c.minutes+=delta;
      if(!Number.isInteger(c.minutes)||c.minutes<=0||c.minutes>=1440)throw Error('Adjusted journey must be shorter than 24 hours.');
      let prior=0;
      for(const s of c.stops){
        if(!Number.isInteger(s.arrivalOffset)||!Number.isInteger(s.departureOffset)||s.arrivalOffset<=prior||s.departureOffset<s.arrivalOffset||s.departureOffset>=c.minutes)throw Error('Adjusted stops overlap or lie outside the journey.');
        s.arrival=timeAt(c.departure,s.arrivalOffset);s.departure=timeAt(c.departure,s.departureOffset);
        prior=s.departureOffset;
      }
      for(const p of c.pass){
        if(!clock(p.at))continue;
        let off=(timeMinutes(p.at)-timeMinutes(c.departure)+1440)%1440;
        if(off>=boundary)off+=delta;
        if(off<=0||off>=c.minutes)throw Error('Adjusted passing time outside journey.');
        p.at=timeAt(c.departure,off);
      }
      c.arrival=timeAt(c.departure,c.minutes);
      c.haltEdited=true;
      return {candidate:c,matched:true,delta};
    }
    function calendarRange(start,end){
      if(!validDay(start)||!validDay(end)||start<istToday()||end<start)fail(400,'Choose a valid date range starting today or later (IST).');
      const days=Math.round((Date.parse(end+'T00:00:00Z')-Date.parse(start+'T00:00:00Z'))/86400000)+1;
      if(days>366)fail(400,'Maximum 366 days per schedule.');
      return Array.from({length:days},(_,i)=>addDays(start,i));
    }
    function calendarSnapshot(c){
      return {trainId:c.trainId,trainName:c.trainName,from:c.from,to:c.to,departure:c.departure,arrival:c.arrival,minutes:c.minutes,originDay:c.originDay||0,stops:c.stops.map(x=>({...x})),pass:c.pass||[]};
    }
    function sameSchedule(t,c){
      return !!t&&t.from===c.from&&t.to===c.to&&t.departure===c.departure&&Number(t.minutes)===c.minutes&&JSON.stringify(stopPlan(t).map(x=>[x.code,x.arrivalOffset,x.departureOffset]))===JSON.stringify(c.stops.map(x=>[x.code,x.arrivalOffset,x.departureOffset]));
    }
    // Explicit admin time correction: keep every reservation identity and seat.
    // A changed station sequence could change segment overlap, so never permit
    // it for a booked or sealed service through this override.
    function bookedTimeCorrection(c,date,actual){
      const bookings=db.prepare("SELECT body FROM bookings WHERE train_id=? AND date=? AND status IN ('Pending','Confirmed','RAC','Waitlisted') ORDER BY rowid").all(c.trainId,date).map(r=>JSON.parse(r.body));
      const efts=db.prepare('SELECT serial,body FROM swift_onboard_eft_v1 WHERE train_id=? AND journey_date=?').all(c.trainId,date).map(r=>({serial:r.serial,ticket:JSON.parse(r.body)}));
      if(journeyDate(actual)===date&&sameSchedule(actual,c))return {bookings:[],efts:[],changed:false};
      const proposed=calendarOverlay(actual,date,{body:JSON.stringify(c),profile_id:'time-correction-preview'});
      if(bookings.length||efts.length||journeyControl(actual,date)){
        const routeKey=t=>JSON.stringify(routePoints(t).map(p=>[p.code,stationKey(p.station)]));
        if(routeKey(actual)!==routeKey(proposed))return {reason:'Booked or sealed service: retain the exact station order and stops; only timing corrections are allowed.'};
      }
      const correctedBookings=[];
      for(const b of bookings){
        const leg=routeLeg(proposed,b.from,b.to);
        const boarding=leg&&boardableStops(proposed,b.from,b.to).find(s=>stationKey(s.name)===stationKey(b.boardingAt||b.from));
        if(!leg||!boarding)return {reason:'An existing reservation has a booked/boarding station missing from the corrected route.'};
        if(!plan(proposed).some(x=>x.code===b.coach))return {reason:'An existing reservation class no longer exists.'};
        if(b.status==='Confirmed'){
          const co=classCoaches(proposed,b.coach).find(x=>x.id===(b.coachId||`${TYPES[b.coach]?.prefix||'S'}${b.coachNumber||1}`));
          if(!co||!integer(Number(b.seat),1,co.seats))return {reason:'An existing confirmed berth is no longer valid. Resolve it before changing the schedule.'};
        }
        correctedBookings.push({...b,departure:leg.departure,boardingDeparture:boarding.departure,minutes:leg.minutes,stopCount:leg.stops,trainOrigin:proposed.from,trainDestination:proposed.to});
      }
      const correctedEfts=[];
      for(const {serial,ticket} of efts){
        const leg=routeLeg(proposed,ticket.from,ticket.to);
        if(!leg)return {reason:'An existing EFT has a station missing from the corrected route.'};
        correctedEfts.push({serial,ticket:{...ticket,departure:leg.departure}});
      }
      return {bookings:correctedBookings,efts:correctedEfts,changed:true};
    }
    // A new complete timetable can explicitly replace the selected dates,
    // rather than leaving omitted old runs visible in passenger search.
    function replacementPlan(preview,choices){
      if(!preview.replaceDateTimetable||preview.mode!=='calendar')return [];
      const dates=calendarRange(preview.baseDate,preview.endDate);
      const wanted=new Map(dates.map(d=>[d,new Set()]));
      for(const day of dates)for(const c of choices){
        const date=addDays(day,c.originDay||0);
        if(wanted.has(date))wanted.get(date).add(c.trainId);
      }
      const rows=[];
      for(const [date,ids] of wanted){
        // Never clear a date with no imported departures (e.g. overnight-only input).
        if(!ids.size)continue;
        for(const t of trainsForDate(date)){
          if(ids.has(t.id))continue;
          const bookings=count(t.id,date,liveStatuses);
          const efts=db.prepare('SELECT COUNT(*) AS n FROM swift_onboard_eft_v1 WHERE train_id=? AND journey_date=?').get(t.id,date).n;
          rows.push({date,trainId:t.id,trainName:t.name,departure:t.departure,arrival:timeAt(t.departure,Number(t.minutes)),bookings,efts,keep:!!(bookings||efts)});
        }
      }
      return rows.sort((a,b)=>a.date.localeCompare(b.date)||a.trainId.localeCompare(b.trainId));
    }
    function removeOmittedServices(rows){
      for(const row of rows){
        if(row.keep)continue;
        db.prepare('DELETE FROM swift_timetable_calendar_v1 WHERE train_id=? AND journey_date=?').run(row.trainId,row.date);
        db.prepare('DELETE FROM swift_train_schedules WHERE train_id=? AND journey_date=?').run(row.trainId,row.date);
        // Retain chart history, train catalog and configuration. Do not delete tickets.
        if(trainsForDate(row.date).some(t=>t.id===row.trainId))fail(409,'Old timetable service could not be removed: '+row.trainId);
      }
    }
    function rescheduleChanges(preview,choices){
      if(preview.mode!=='calendar')return [];
      const rows=[];
      for(const day of calendarRange(preview.baseDate,preview.endDate))for(const c of choices){
        const date=addDays(day,c.originDay||0),t=train(c.trainId,date);
        if(!t||journeyDate(t)!==date||sameSchedule(t,c))continue;
        rows.push({date,trainId:c.trainId,trainName:t.name,from:c.from,to:c.to,oldDeparture:t.departure,oldArrival:timeAt(t.departure,Number(t.minutes)),departure:c.departure,arrival:c.arrival,stopsChanged:JSON.stringify(stopPlan(t).map(x=>[x.code,x.arrivalOffset,x.departureOffset]))!==JSON.stringify(c.stops.map(x=>[x.code,x.arrivalOffset,x.departureOffset]))});
      }
      return rows;
    }
    function correctionImpact(c,preview){
      if(!preview.preserveBookings||preview.mode!=='calendar')return null;
      let bookings=0,efts=0,sealed=0,pastOriginal=0;
      for(const day of calendarRange(preview.baseDate,preview.endDate)){
        const date=addDays(day,c.originDay||0),actual=train(c.trainId,date);
        if(!actual)continue;
        const result=bookedTimeCorrection(c,date,actual);
        if(result.reason||!result.changed)continue;
        bookings+=result.bookings.length;efts+=result.efts.length;
        if(journeyControl(actual,date))sealed++;
        if(journeyDate(actual)===date&&departureEpoch(actual,date)<=Date.now())pastOriginal++;
      }
      return {bookings,efts,sealed,pastOriginal};
    }
    function calendarConflict(c,date,preserveBookings=false){
      const base=train(c.trainId);
      if(!base)return 'Train no longer exists';
      if(!stationFor(c.from)||!stationFor(c.to)||c.stops.some(x=>!stationFor(x.code)))return 'A station in this schedule no longer exists';
      if(!validDay(date)||date<istToday()||Date.parse(date+'T'+c.departure+':00+05:30')<=Date.now())return 'Journey has already departed';
      const actual=train(c.trainId,date);
      if(journeyDate(actual)===date&&sameSchedule(actual,c))return null;
      if(preserveBookings){
        return bookedTimeCorrection(c,date,actual).reason||null;
      }
      if(count(c.trainId,date,liveStatuses)||eftAllocations(base,date).length)return 'Existing active reservations or EFT berth allocations on '+date;
      if(journeyControl(base,date)?.chart_at)return 'Final chart already prepared on '+date;
      if(journeyControl(base,date))return 'Journey already sealed on '+date;
      return null;
    }
    function saveCalendarAssignments(days,select,profileId,preserveBookings=false,correctionTotals=null){
      const pending=new Map();
      for(let i=0;i<days.length;i++){
        for(const candidate of select(i)){
          const date=addDays(days[i],candidate.originDay||0),c=calendarSnapshot(candidate);
          const key=c.trainId+'|'+date;
          if(pending.has(key))fail(409,'Multiple runs for train '+c.trainId+' on '+date+'. No schedules changed.');
          const conflict=calendarConflict(c,date,preserveBookings);
          if(conflict)fail(409,'Train '+c.trainId+' • '+date+': '+conflict+'. No schedules changed.');
          const correction=preserveBookings?bookedTimeCorrection(c,date,train(c.trainId,date)):null;
          if(correction?.reason)fail(409,correction.reason);
          pending.set(key,{date,c,correction});
        }
      }
      const insert=db.prepare('INSERT INTO swift_timetable_calendar_v1(train_id,journey_date,profile_id,body) VALUES(?,?,?,?) ON CONFLICT(train_id,journey_date) DO UPDATE SET profile_id=excluded.profile_id,body=excluded.body');
      const correctedAt=new Date().toISOString();
      for(const {date,c,correction} of pending.values()){
        insert.run(c.trainId,date,profileId,JSON.stringify(c));
        if(correction?.changed){
          for(const b of correction.bookings){
            update({...b,scheduleUpdatedAt:correctedAt});
            if(correctionTotals)correctionTotals.bookings++;
          }
          for(const {serial,ticket} of correction.efts){
            db.prepare('UPDATE swift_onboard_eft_v1 SET body=? WHERE serial=?').run(JSON.stringify({...ticket,scheduleUpdatedAt:correctedAt}),serial);
            if(correctionTotals)correctionTotals.efts++;
          }
        }
      }
      return pending.size;
    }
    function recordTimetable(admin,id,name,kind,start,end,payload){
      db.prepare('INSERT INTO swift_timetable_history_v1(id,created_at,owner,name,kind,start_date,end_date,body) VALUES(?,?,?,?,?,?,?,?)').run(id,new Date().toISOString(),String(admin.user.id),String(name||'Timetable').slice(0,180),kind,start||null,end||null,JSON.stringify(payload));
    }
    function previewConflict(c,preview,t){
      if(preview.mode==='library')return t?null:'Train no longer exists';
      if(preview.mode==='calendar'){
        if(!t)return 'Train no longer exists';
        for(const day of calendarRange(preview.baseDate,preview.endDate)){
          const conflict=calendarConflict(c,addDays(day,c.originDay||0),preview.preserveBookings===true);
          if(conflict)return day+': '+conflict;
        }
        return null;
      }
      return importConflict(c,preview.baseDate,t);
    }
    function importDate(candidate,baseDate,t){
      if(baseDate)return addDays(baseDate,candidate.originDay||0);
      return candidate.originDay?null:journeyDate(t);
    }
    function importConflict(candidate,baseDate,t){
      if(!t)return 'Train no longer exists';
      const date=importDate(candidate,baseDate,t);
      if(!validDay(date)||date<istToday())return 'Set an event date or valid future journey date';
      if(candidate.haltEdited&&Date.parse(date+'T'+candidate.departure+':00+05:30')<=Date.now())return 'Train has already departed';
      const countActive=db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE train_id=? AND status IN ('Pending','Confirmed','RAC','Waitlisted')").get(t.id).n;
      const existingStops=stopPlan(t).map(x=>[x.code,x.arrivalOffset,x.departureOffset]);
      const nextStops=candidate.stops.map(x=>[x.code,x.arrivalOffset,x.departureOffset]);
      const same=t.from===candidate.from&&t.to===candidate.to&&t.departure===candidate.departure&&Number(t.minutes)===candidate.minutes&&journeyDate(t)===date&&JSON.stringify(existingStops)===JSON.stringify(nextStops);
      if((countActive||eftAllocations(t,date).length)&&!same)return 'Existing active tickets or EFT berth allocations: schedule changes would invalidate reserved journey details';
      if(journeyControl(t,date)?.chart_at&&!same)return 'Final chart already prepared; do not change this journey';
      return null;
    }
    if(p==='/api/admin/timetable/preview'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),requestedMode=String(input.mode||'today'),name=String(input.name||'').slice(0,180),encoded=String(input.data||'');
      if(!['today','range','calendar','library'].includes(requestedMode))fail(400,'Choose One Day or Date Range.');
      // All live imports use the same authoritative dated storage read by passenger search.
      const mode=requestedMode==='library'?'library':'calendar';
      const preserveBookings=mode==='calendar'&&input.preserveBookings===true;
      const replaceDateTimetable=mode==='calendar'&&input.replaceDateTimetable===true;
      const baseDate=requestedMode==='today'?istToday():String(input.eventDate||'').trim();
      const endDate=requestedMode==='today'?baseDate:String(input.endDate||baseDate).trim();
      if(mode==='calendar')calendarRange(baseDate,endDate);
      else if(baseDate&&(!validDay(baseDate)||baseDate<istToday()))fail(400,'Choose an event date today or later (IST).');
      if(!encoded||encoded.length>2800000||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))fail(400,'Upload a valid Excel, PDF or image file up to 2 MB.');
      const bytes=Buffer.from(encoded,'base64');
      if(!bytes.length||bytes.length>2*1024*1024)fail(400,'Maximum upload size is 2 MB.');
      if(timetableImportBusy||publicationDetectBusy||timetableRendering||timetablePosting)fail(429,'Another timetable operation is in progress. Try again shortly.');
      const current=getCatalog(),signatures=Object.fromEntries(current.trains.map(t=>[t.id,trainSignature(t)]));
      let parsed;
      const terminalCodes=Array.isArray(input.terminalCodes)?input.terminalCodes.map(String):[];
      if(terminalCodes.length!==0&&(terminalCodes.length!==2||new Set(terminalCodes).size!==2||terminalCodes.some(code=>!current.stations.some(st=>st.code===code))))fail(400,'Choose two different existing terminal stations or automatic detection.');
      const registered=current.trains.map(t=>({id:t.id,name:t.name,from:t.from,to:t.to}));
      timetableImportBusy=true;
      try{parsed=await detectPublicationFile(name,bytes,current.stations,registered,{terminalCodes});}
      catch(error){fail(400,String(error.message||'Could not read timetable').slice(0,240));}
      finally{timetableImportBusy=false;}
      const after=getCatalog();
      if(after.revision!==current.revision||after.trains.some(t=>signatures[t.id]!==trainSignature(t)))fail(409,'Train details changed during upload. Parse the timetable again.');
      const candidates=parsed.candidates.map(c=>{
        const t=train(c.trainId),date=importDate(c,baseDate,t),live=validDay(date)?train(c.trainId,date):null;
        const previous=live&&journeyDate(live)===date?{date,departure:live.departure,arrival:timeAt(live.departure,Number(live.minutes)),source:live._calendarDate?'Date-wise timetable':'Base timetable',same:sameSchedule(live,c)}:null;
        const context={mode,baseDate,endDate,preserveBookings};
        const blocked=previewConflict(c,context,t);
        return {...c,date,previous,blocked,correction:blocked?null:correctionImpact(c,context)};
      });
      const sourceTrainNumbers=parsed.sourceTrainNumbers||[...new Set(candidates.map(c=>c.trainId))];
      const rejectedCount=parsed.rejectedCount||0,fullImport=mode==='calendar';
      const omitted=replacementPlan({mode,baseDate,endDate,replaceDateTimetable},candidates);
      const token=crypto.randomBytes(24).toString('hex'),owner=String(admin.user.id);
      db.exec('BEGIN IMMEDIATE');
      try{
        db.prepare('DELETE FROM swift_timetable_previews WHERE expires<=? OR owner=?').run(Date.now(),owner);
        db.prepare('INSERT INTO swift_timetable_previews(token,owner,expires,body) VALUES(?,?,?,?)').run(token,owner,Date.now()+900000,JSON.stringify({baseDate,endDate,mode,name,revision:current.revision,signatures,candidates,fullImport,sourceTrainNumbers,rejectedCount,preserveBookings,replaceDateTimetable,omitted}));
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true,token,candidates,mode,baseDate,endDate,name,fullImport,sourceTrainNumbers,rejectedCount,preserveBookings,replaceDateTimetable,omitted,detectedRows:parsed.detectedRows,rejected:parsed.rejected||[],warnings:parsed.warnings,warningCount:parsed.warningCount,ocr:!!parsed.ocr,expiresInMinutes:15});
    }
    if(p==='/api/admin/timetable/halts'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),oldToken=String(input.token||''),code=String(input.stationCode||''),minutes=input.minutes;
      if(!Number.isInteger(minutes)||minutes<0||minutes>120)fail(400,'Enter a whole halt duration from 0 to 120 minutes.');
      const current=getCatalog(),station=current.stations.find(s=>s.code===code);
      if(!station)fail(400,'Choose an existing station.');
      const owner=String(admin.user.id),token=crypto.randomBytes(24).toString('hex');
      db.exec('BEGIN IMMEDIATE');
      try{
        const signatures=Object.fromEntries(current.trains.map(t=>[t.id,trainSignature(t)]));
        let preview;
        if(oldToken){
          if(!/^[a-f0-9]{48}$/.test(oldToken))fail(400,'Invalid timetable preview.');
          const saved=db.prepare('SELECT body FROM swift_timetable_previews WHERE token=? AND owner=? AND expires>?').get(oldToken,owner,Date.now());
          if(!saved)fail(409,'Preview expired or belongs to another administrator. Upload again.');
          preview=JSON.parse(saved.body);
          if(preview.revision!==current.revision||current.trains.some(t=>preview.signatures[t.id]!==signatures[t.id]))fail(409,'Train details changed. Start a fresh preview.');
        }else{
          // A standalone edit uses persisted passenger stops, never PASS,
          // and does not require an Excel upload.
          const candidates=[],selectedDate=String(input.date||'');
          if(selectedDate)calendarRange(selectedDate,selectedDate);
          for(const t of selectedDate?trainsForDate(selectedDate):current.trains){
            const date=journeyDate(t);
            if(!validDay(date)||date<istToday())continue;
            const stops=stopPlan(t);
            if(!stops.some(s=>s.code===code))continue;
            candidates.push({candidateId:String(candidates.length+1),trainId:String(t.id),trainName:t.name,trip:'',source:'Saved timetable',from:t.from,to:t.to,departure:t.departure,arrival:timeAt(t.departure,Number(t.minutes)),originDay:0,minutes:Number(t.minutes),stops:stops.map(s=>({...s,station:current.stations.find(x=>x.code===s.code)?.name||s.code})),pass:[],date});
          }
          preview={baseDate:selectedDate,endDate:selectedDate,mode:selectedDate?'calendar':'legacy',name:'Station halt adjustment',revision:current.revision,signatures,candidates};
        }
        let matched=0,changed=0;
        const changes=[];
        const candidates=preview.candidates.map(original=>{
          let result;
          try{result=adjustStationHalt(original,code,minutes);}
          catch(error){fail(400,'Train '+original.trainId+': '+error.message+' No schedules changed.');}
          if(result.matched)matched++;
          if(result.delta){changed++;changes.push({trainId:original.trainId,oldHalt:minutes-result.delta,newHalt:minutes,delta:result.delta});}
          const c=result.candidate,t=current.trains.find(t=>String(t.id)===c.trainId);
          const blocked=previewConflict(c,preview,t);
          return {...c,date:importDate(c,preview.baseDate,t),blocked,correction:blocked?null:correctionImpact(c,preview)};
        });
        if(!matched)fail(400,'No passenger halts at '+station.name+' in this timetable. Passing trains and terminal stations are not changed.');
        if(!changed)fail(400,'All matching halts already have this duration.');
        // Replace the previous preview token so a stale browser cannot apply
        // pre-edit timings. Apply still checks all live booking protections.
        db.prepare('DELETE FROM swift_timetable_previews WHERE expires<=? OR owner=?').run(Date.now(),owner);
        const omitted=replacementPlan(preview,candidates);
        db.prepare('INSERT INTO swift_timetable_previews(token,owner,expires,body) VALUES(?,?,?,?)').run(token,owner,Date.now()+900000,JSON.stringify({...preview,candidates,omitted}));
        db.exec('COMMIT');
        return send(res,200,{ok:true,token,candidates,mode:preview.mode,baseDate:preview.baseDate,endDate:preview.endDate,name:preview.name,fullImport:!!preview.fullImport,preserveBookings:preview.preserveBookings===true,replaceDateTimetable:preview.replaceDateTimetable===true,omitted,sourceTrainNumbers:preview.sourceTrainNumbers,rejectedCount:preview.rejectedCount,matched,changed,changes,station:station.name,minutes,warnings:[],warningCount:0,expiresInMinutes:15});
      }catch(error){db.exec('ROLLBACK');throw error;}
    }
    if(p==='/api/admin/timetable/apply'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),token=String(input.token||'');
      const ids=Array.isArray(input.candidateIds)?input.candidateIds.map(String):[];
      if(!/^[a-f0-9]{48}$/.test(token)||!ids.length||ids.length>300||new Set(ids).size!==ids.length)fail(400,'Select at least one valid timetable row.');
      db.exec('BEGIN IMMEDIATE');
      try{
        const saved=db.prepare('SELECT body FROM swift_timetable_previews WHERE token=? AND owner=? AND expires>?').get(token,String(admin.user.id),Date.now());
        if(!saved)fail(409,'Preview expired or belongs to another administrator. Upload again.');
        const preview=JSON.parse(saved.body),current=getCatalog();
        if(preview.preserveBookings&&input.confirmCorrection!=='UPDATE BOOKED TRAIN TIMES')fail(400,'Confirm booked train time correction before applying.');
        if(preview.mode==='legacy'&&preview.candidates.some(c=>c.source!=='Saved timetable'))fail(409,'Old import preview detected. Upload the timetable again using the updated importer.');
        if(preview.revision!==current.revision)fail(409,'Catalog changed after preview. Upload again.');
        const choices=ids.map(id=>preview.candidates.find(c=>c.candidateId===id));
        if(choices.some(c=>!c)||new Set(choices.map(c=>c.trainId)).size!==choices.length)fail(400,'Select only one journey for each existing train number.');
        if(preview.fullImport&&(preview.rejectedCount||choices.length!==preview.candidates.length||choices.length!==preview.sourceTrainNumbers.length||preview.sourceTrainNumbers.some(id=>!choices.some(c=>c.trainId===id))))fail(409,'Resolve every imported train row before publishing. No schedules changed.');
        for(const c of choices){
          const t=current.trains.find(x=>x.id===c.trainId);
          if(!t||preview.signatures[t.id]!==trainSignature(t))fail(409,'Train '+c.trainId+' changed after preview. Upload again.');
          const conflict=previewConflict(c,preview,t);
          if(conflict)fail(409,'Train '+c.trainId+': '+conflict+'. No schedules changed.');
          if(preview.preserveBookings&&JSON.stringify(c.correction)!==JSON.stringify(correctionImpact(c,preview)))fail(409,'Affected reservation or journey state changed. Scan the timetable again before applying.');
        }
        const historyId=crypto.randomBytes(16).toString('hex');
        if(preview.mode==='calendar'||preview.mode==='library'){
          const snapshots=choices.map(c=>preview.mode==='calendar'?{...calendarSnapshot(c),serviceDate:addDays(preview.baseDate,c.originDay||0),serviceEndDate:addDays(preview.endDate,c.originDay||0)}:calendarSnapshot(c));
          let services=0;
          const correctionTotals={bookings:0,efts:0};
          const changes=rescheduleChanges(preview,choices);
          const omitted=replacementPlan(preview,choices);
          if(preview.replaceDateTimetable){
            if(input.confirmReplacement!=='REPLACE DATE TIMETABLE')fail(400,'Confirm the selected-date timetable replacement.');
            if(JSON.stringify(omitted)!==JSON.stringify(preview.omitted))fail(409,'Omitted services or their reservations changed. Scan again.');
            removeOmittedServices(omitted);
          }
          if(preview.mode==='calendar'){
            const days=calendarRange(preview.baseDate,preview.endDate);
            services=saveCalendarAssignments(days,()=>snapshots,historyId,preview.preserveBookings===true,correctionTotals);
            if(preview.fullImport)savePublicRoster(days,snapshots);
          }
          recordTimetable(admin,historyId,preview.name,preview.mode==='library'?'saved':'calendar',preview.baseDate,preview.endDate,{candidates:snapshots,services,preserveBookings:preview.preserveBookings===true,correctionTotals,changes,omitted,replaceDateTimetable:preview.replaceDateTimetable===true});
          const verified=[];
          if(preview.mode==='calendar'){
            const idsToActivate=new Set(preview.fullImport?choices.map(c=>c.trainId):[]);
            const next={...current,trains:current.trains.map(t=>idsToActivate.has(t.id)?{...t,active:true}:t)};
            const written=db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1 AND revision=?').run(JSON.stringify(next),current.revision);
            if(written.changes!==1)fail(409,'Catalog changed while publishing.');
            const expected=new Map();
            for(const day of calendarRange(preview.baseDate,preview.endDate))for(const candidate of snapshots){
              const date=addDays(day,candidate.originDay||0);
              if(!expected.has(date))expected.set(date,[]);
              expected.get(date).push(candidate);
            }
            for(const [date,rows] of expected){
              const live=new Map((preview.fullImport?publicTrainsForDate(date):trainsForDate(date)).map(t=>[t.id,t]));
              for(const candidate of rows){
                const actual=live.get(candidate.trainId);
                if(!actual||actual._calendarProfile!==historyId||!sameSchedule(actual,candidate)||(preview.fullImport&&!actual.active))fail(409,'Passenger timetable verification failed for '+candidate.trainId+' on '+date+'. No schedules changed.');
              }
              verified.push({date,total:rows.length,departures:rows.map(c=>({trainId:c.trainId,from:c.from,to:c.to,departure:c.departure,arrival:c.arrival}))});
            }
          }
          db.prepare('DELETE FROM swift_timetable_previews WHERE token=?').run(token);
          audit(admin,'Saved timetable '+preview.name+' • '+choices.length+' trains • '+services+' dated services'+(preview.preserveBookings?' • corrected '+correctionTotals.bookings+' bookings and '+correctionTotals.efts+' EFTs':''));
          db.exec('COMMIT');return send(res,200,{ok:true,updated:choices.length,services,historyId,mode:preview.mode,correctionTotals,changes,omitted,verified:verified.map((day,i)=>i===0||i===verified.length-1?day:{date:day.date,total:day.total}),revision:getCatalog().revision});
        }
        const selected=new Map(choices.map(c=>[c.trainId,c]));
        const next={...current,trains:current.trains.map(t=>{
          const c=selected.get(t.id);if(!c)return t;
          return {...t,from:c.from,to:c.to,departure:c.departure,minutes:c.minutes};
        })};
        const written=db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1 AND revision=?').run(JSON.stringify(next),current.revision);
        if(written.changes!==1)fail(409,'Catalog changed while saving.');
        for(const c of choices){
          const t=train(c.trainId),date=importDate(c,preview.baseDate,t);
          db.prepare('INSERT INTO swift_train_schedules(train_id,journey_date) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET journey_date=excluded.journey_date').run(c.trainId,date);
          const stops=c.stops.map(x=>({code:x.code,arrival:x.arrival,departure:x.departure,arrivalOffset:x.arrivalOffset,departureOffset:x.departureOffset}));
          db.prepare('INSERT INTO swift_train_stops(train_id,stops_json) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET stops_json=excluded.stops_json').run(c.trainId,JSON.stringify(stops));
        }
        db.prepare('DELETE FROM swift_timetable_previews WHERE token=?').run(token);
        recordTimetable(admin,historyId,preview.name||'Timetable / halt adjustment','legacy',preview.baseDate,preview.baseDate,{candidates:choices.map(c=>({...calendarSnapshot(c),serviceDate:importDate(c,preview.baseDate,train(c.trainId))})),services:choices.length});

        audit(admin,'Imported timetable • '+choices.length+' trains updated • '+choices.map(c=>c.trainId).join(', ').slice(0,240));
        db.exec('COMMIT');return send(res,200,{ok:true,updated:choices.length,historyId,revision:getCatalog().revision});
      }catch(error){db.exec('ROLLBACK');throw error;}
    }



    // =========================================================================
    // CYCLE-WISE TIMETABLE IMPORT (Saved UP & DOWN PDFs + Exclude Trains)
    // Existing Timetable Import, bookings, coach plans and TT Tablet untouched.
    // =========================================================================
    const cycleNorm=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
    const cycleStationResolve=code=>{
      const aliases=[
        ['wal','wlt','wltn','waltan','walton'],
        ['mil','mld','milindagar','milindnagar'],
        ['sul','sulivar','suliver'],
        ['lub','lubypass','ludhianabypass','ludhianabyp','ludhiyana']
      ];
      const key=cycleNorm(code);
      if(!key)return null;
      const list=getCatalog().stations||[];
      const exact=list.find(st=>{
        const keys=[st.code,st.name,st.fullName].filter(Boolean).map(cycleNorm);
        for(const g of aliases)if(g.some(x=>keys.includes(x)))keys.push(...g);
        return keys.includes(key);
      });
      if(exact)return exact;
      const loose=list.filter(st=>{
        const sc=cycleNorm(st.code);
        return sc.length>=3&&key.length>=3&&(sc.startsWith(key)||key.startsWith(sc));
      });
      return loose.length===1?loose[0]:null;
    };
    const cycleLevenshtein=(a,b)=>{
      if(a===b)return 0;
      const m=a.length,n=b.length;
      if(!m)return n;if(!n)return m;
      let prev=Array.from({length:n+1},(_,i)=>i);
      for(let i=1;i<=m;i++){
        const cur=[i];
        for(let j=1;j<=n;j++){
          const cost=a[i-1]===b[j-1]?0:1;
          cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+cost);
        }
        prev=cur;
      }
      return prev[n];
    };
    const cycleCoreName=v=>String(v||'').toLowerCase()
      .replace(/\b(waltan|walton|milindagar|milindnagar|wltn|mld|terminus|junction|jn|up|dn|down)\b/g,' ')
      .replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
    const cycleCoreKey=v=>cycleCoreName(v).replace(/\s+/g,'');
    const cycleShortKey=v=>cycleCoreName(v).replace(/\b(express|exp|sf|superfast|special|spl|train)\b/g,' ').replace(/\s+/g,'');

    const cycleDirectionMatches=(t,fromStation,toStation)=>{
      if(!t||!fromStation||!toStation)return false;
      const tf=stationFor(t.from),tt=stationFor(t.to);
      return !!tf&&!!tt&&tf.code===fromStation.code&&tt.code===toStation.code;
    };
    function matchCycleTrain(pdfTrainName,direction,fromStation,toStation,catalogTrains,savedMap){
      const nameKey=cycleNorm(pdfTrainName);
      // 1. Saved verified admin mapping (always trusted first if train still exists)
      const savedId=savedMap.get(direction+'|'+nameKey);
      if(savedId){
        const found=catalogTrains.find(t=>String(t.id)===String(savedId));
        if(found)return {trainId:String(found.id),trainName:found.name,matchedBy:'saved',directionMatch:cycleDirectionMatches(found,fromStation,toStation)};
      }
      // 2. Strict direction lock: NEVER auto-match a train from the opposite direction!
      const pool=catalogTrains.filter(t=>cycleDirectionMatches(t,fromStation,toStation));
      if(!pool.length)return null;
      const targetCore=cycleCoreKey(pdfTrainName);
      const targetShort=cycleShortKey(pdfTrainName);
      const stopWords=new Set(['express','exp','special','spl','train']);
      const getTokens=v=>cycleCoreName(v).split(' ').filter(x=>x.length>=2&&!stopWords.has(x));
      const targetTokens=getTokens(pdfTrainName);
      // 3. Exact normalized core match (unique only)
      const exact=pool.filter(t=>cycleCoreKey(t.name)===targetCore||(targetShort.length>=3&&cycleShortKey(t.name)===targetShort));
      if(exact.length===1)return {trainId:String(exact[0].id),trainName:exact[0].name,matchedBy:'exact',directionMatch:true};
      // 4. Exact token-set match (every distinctive PDF word must match — keeps CR Rajdhani vs Tejas Rajdhani strictly separate)
      if(targetTokens.length){
        const tokExact=pool.filter(t=>{
          const ct=getTokens(t.name);
          return ct.length>=targetTokens.length&&targetTokens.every(tok=>ct.includes(tok));
        });
        if(tokExact.length===1)return {trainId:String(tokExact[0].id),trainName:tokExact[0].name,matchedBy:'exact',directionMatch:true};
        // If multiple trains contain targetTokens, prefer the one with exact same token count
        const tokTight=tokExact.filter(t=>getTokens(t.name).length===targetTokens.length);
        if(tokTight.length===1)return {trainId:String(tokTight[0].id),trainName:tokTight[0].name,matchedBy:'exact',directionMatch:true};
      }
      // 5. Controlled single-character typo tolerance (e.g. Maharami <-> Maharani) ONLY on words >= 6 chars & unique match
      if(targetTokens.length){
        const fuzzy=pool.filter(t=>{
          const ct=getTokens(t.name);
          if(ct.length!==targetTokens.length)return false;
          let typos=0;
          for(const tok of targetTokens){
            if(ct.includes(tok))continue;
            const near=ct.find(w=>w.length>=6&&tok.length>=6&&cycleLevenshtein(w,tok)===1);
            if(near)typos++;else return false;
          }
          return typos===1;
        });
        if(fuzzy.length===1)return {trainId:String(fuzzy[0].id),trainName:fuzzy[0].name,matchedBy:'fuzzy',directionMatch:true};
      }
      // Uncertain or ambiguous -> refuse to guess! Admin picks exact train once and locks it.
      return null;
    }

    async function extractCyclePdf(bytes,requestedDir='AUTO'){
      if(!Buffer.from(bytes).subarray(0,5).equals(Buffer.from('%PDF-')))fail(400,'Upload a real text-based PDF file.');
      const [fsP,osP,pathP,cpP,utilP]=await Promise.all([import('node:fs/promises'),import('node:os'),import('node:path'),import('node:child_process'),import('node:util')]);
      const run=utilP.promisify(cpP.execFile);
      const dir=await fsP.mkdtemp(pathP.join(osP.tmpdir(),'swift-cycle-pdf-'));
      let layout='';
      try{
        const file=pathP.join(dir,'cycle.pdf');
        await fsP.writeFile(file,bytes,{mode:0o600});
        const {stdout:meta}=await run('pdfinfo',[file],{timeout:6000,maxBuffer:128*1024});
        const pages=Number(meta.match(/^Pages:\s+(\d+)/m)?.[1]);
        if(!pages||pages>30)fail(400,'Cycle PDF must contain 1–30 pages.');
        const {stdout}=await run('pdftotext',['-layout','-enc','UTF-8',file,'-'],{timeout:12000,maxBuffer:3*1024*1024});
        layout=stdout||'';
      }finally{await fsP.rm(dir,{recursive:true,force:true});}
      if(!layout.trim())fail(400,'This PDF has no readable text. Export a text-based cycle timetable PDF.');
      const lines=layout.split(/\r?\n/);
      let fromCode='',toCode='',interCodes=[];
      for(const ln of lines.slice(0,30)){
        const mDir=ln.match(/\b([A-Z]{2,8})\s*(?:→|->|to)\s*([A-Z]{2,8})\b/);
        if(mDir&&!fromCode){fromCode=mDir[1].toUpperCase();toCode=mDir[2].toUpperCase();}
        if(/\bCycle\b/i.test(ln)&&/\bdep\b/i.test(ln)&&/\barr\b/i.test(ln)){
          const depM=ln.match(/\b([A-Z]{2,8})\s+dep\b/i);
          const arrMs=[...ln.matchAll(/\b([A-Z]{2,8})\s+arr\b/gi)].map(x=>x[1].toUpperCase());
          if(depM&&arrMs.length){
            fromCode=depM[1].toUpperCase();
            toCode=arrMs[arrMs.length-1];
            interCodes=arrMs.slice(0,-1);
          }
          break;
        }
      }
      if(!fromCode||!toCode)fail(400,'Could not detect origin/destination station codes (e.g. WLTN → MLD) in this PDF.');
      let direction=String(requestedDir||'AUTO').toUpperCase();
      if(direction==='AUTO'){
        const fc=cycleNorm(fromCode),tc=cycleNorm(toCode);
        if(['wltn','wlt','wal','waltan','walton'].includes(fc))direction='UP';
        else if(['mld','mil','milindagar'].includes(fc)||['wltn','wlt','wal','waltan','walton'].includes(tc))direction='DOWN';
        else direction='UP';
      }
      if(direction!=='UP'&&direction!=='DOWN')fail(400,'Direction must be UP or DOWN.');
      const interRe=interCodes.map(()=>'\\s+(Skip|\\d{2}:\\d{2})\\s+(?:[–—-]|(\\d+)\\s*min)').join('');
      const rowRe=new RegExp('^\\s*(\\d+)\\s+(.+?)\\s+(?:(First run|Return run)\\s+)?(\\d{2}:\\d{2})'+interRe+'\\s+(\\d{2}:\\d{2})(?:\\s+(Next day))?\\s*$','i');
      const cycles={};
      let totalRows=0;
      for(const ln of lines){
        const m=ln.match(rowRe);
        if(!m)continue;
        const cyc=Number(m[1]);
        const trainName=m[2].replace(/\s+/g,' ').trim();
        const runType=String(m[3]||'').trim();
        const dep=m[4],depMin=timeMinutes(dep);
        if(!Number.isFinite(depMin))continue;
        const stops=[];
        let gi=5;
        for(const sc of interCodes){
          const stArr=m[gi],stHalt=m[gi+1];gi+=2;
          if(stArr&&!/^skip$/i.test(stArr)){
            const arrMin=timeMinutes(stArr);
            const haltMinutes=stHalt?Number(stHalt):0;
            const arrivalOffset=(arrMin-depMin+1440)%1440;
            const departureOffset=arrivalOffset+haltMinutes;
            stops.push({code:sc,arrival:stArr,departure:timeAt(dep,departureOffset),arrivalOffset,departureOffset,haltMinutes});
          }
        }
        const arr=m[gi],arrMin=timeMinutes(arr);
        if(!Number.isFinite(arrMin))continue;
        let minutes=(arrMin-depMin+1440)%1440;
        if(minutes<=0)minutes=1440;
        if(!cycles[cyc])cycles[cyc]=[];
        cycles[cyc].push({cycle:cyc,trainName,runType,departure:dep,arrival:arr,minutes,stops,originDay:0});
        totalRows++;
      }
      const cycleNumbers=Object.keys(cycles).map(Number).filter(n=>Number.isInteger(n)&&cycles[n].length).sort((a,b)=>a-b);
      if(!cycleNumbers.length||!totalRows)fail(400,'No valid cycle timetable rows were detected in this PDF.');
      for(const cyc of cycleNumbers){
        const rows=cycles[cyc];
        const firstDep=timeMinutes(rows[0].departure);
        for(const r of rows){
          const dmin=timeMinutes(r.departure);
          r.originDay=(firstDep>=720&&dmin<firstDep-360)?1:0;
        }
      }
      return {direction,fromCode,toCode,interCodes,cycleNumbers,cycles,totalRows};
    }

    function loadCycleSources(){
      const rows=db.prepare('SELECT direction,name,from_code,to_code,uploaded_at,body FROM swift_cycle_timetables_v1').all();
      const map={};
      for(const r of rows){
        const parsed=JSON.parse(r.body);
        map[r.direction]={direction:r.direction,name:r.name,fromCode:r.from_code,toCode:r.to_code,uploadedAt:r.uploaded_at,...parsed};
      }
      return map;
    }
    function loadCycleTrainMap(){
      const rows=db.prepare('SELECT direction,pdf_name_key,train_id FROM swift_cycle_train_map_v1').all();
      return new Map(rows.map(r=>[r.direction+'|'+r.pdf_name_key,r.train_id]));
    }
    function buildCyclePlan({sources,directions,upCycle,downCycle,startDate,endDate,preserveBookings,overrides={}}){
      const current=getCatalog(),savedMap=loadCycleTrainMap();
      const days=calendarRange(startDate,endDate);
      const items=[];
      const requestedDirs=directions.filter(d=>d==='UP'||d==='DOWN');
      if(!requestedDirs.length)fail(400,'Select UP, DOWN or both directions.');
      for(const dir of requestedDirs){
        const src=sources[dir];
        if(!src)fail(400,(dir==='UP'?'UP (WLTN → MLD)':'DOWN (MLD → WLTN)')+' cycle PDF is not uploaded yet.');
        const cycNum=Number(dir==='UP'?upCycle:downCycle);
        const rows=src.cycles[String(cycNum)]||src.cycles[cycNum];
        if(!Array.isArray(rows)||!rows.length)fail(400,'Cycle '+cycNum+' was not found in the saved '+dir+' PDF.');
        const fromSt=cycleStationResolve(src.fromCode),toSt=cycleStationResolve(src.toCode);
        if(!fromSt||!toSt)fail(400,'Station code '+src.fromCode+' or '+src.toCode+' does not match a saved station in Stations.');
        for(let idx=0;idx<rows.length;idx++){
          const r=rows[idx];
          const key=dir+':'+cycNum+':'+idx+':'+cycleNorm(r.trainName);
          const resolvedStops=[];
          let missingStop='';
          for(const st of r.stops){
            const catSt=cycleStationResolve(st.code);
            if(!catSt){missingStop=st.code;break;}
            resolvedStops.push({code:catSt.code,station:catSt.name,arrival:st.arrival,departure:st.departure,arrivalOffset:st.arrivalOffset,departureOffset:st.departureOffset,haltMinutes:st.haltMinutes});
          }
          const overrideId=overrides[key]?String(overrides[key]).trim():'';
          let match=null;
          if(overrideId){
            const found=current.trains.find(t=>String(t.id)===overrideId);
            if(found)match={trainId:String(found.id),trainName:found.name,matchedBy:'manual',directionMatch:cycleDirectionMatches(found,fromSt,toSt)};
          }else{
            match=matchCycleTrain(r.trainName,dir,fromSt,toSt,current.trains,savedMap);
          }
          const candidate=match?{
            trainId:match.trainId,trainName:match.trainName,from:fromSt.name,to:toSt.name,
            departure:r.departure,arrival:r.arrival,minutes:r.minutes,originDay:r.originDay||0,
            stops:resolvedStops,pass:[]
          }:null;
          let blocked=null,correction=null;
          if(missingStop)blocked='Intermediate station '+missingStop+' not found in Stations';
          else if(!candidate)blocked='Train not matched in catalog — select a train from the dropdown or exclude it';
          else{
            for(const day of days){
              const date=addDays(day,candidate.originDay||0);
              const c=calendarConflict(candidate,date,preserveBookings===true);
              if(c){blocked=date+': '+c;break;}
            }
            if(!blocked&&preserveBookings===true){
              correction=correctionImpact(candidate,{mode:'calendar',baseDate:startDate,endDate,preserveBookings:true});
            }
          }
          items.push({
            key,direction:dir,cycle:cycNum,orderIndex:idx+1,
            pdfTrainName:r.trainName,runType:r.runType||'',
            trainId:match?.trainId||'',trainName:match?.trainName||'',matchedBy:match?.matchedBy||'',directionMatch:match?match.directionMatch!==false:true,
            from:fromSt.name,to:toSt.name,departure:r.departure,arrival:r.arrival,
            minutes:r.minutes,originDay:r.originDay||0,stops:resolvedStops,
            blocked,correction,candidate
          });
        }
      }
      return {items,days,current};
    }

    if(p==='/api/admin/cycle-timetable/state'&&req.method==='GET'){
      await auth(req,true);
      const sources=loadCycleSources(),current=getCatalog();
      const summary={};
      for(const dir of ['UP','DOWN']){
        const s=sources[dir];
        if(!s){summary[dir]=null;continue;}
        const cycleMeta=s.cycleNumbers.map(n=>{
          const rows=s.cycles[String(n)]||s.cycles[n]||[];
          return {cycle:n,trains:rows.length,firstDeparture:rows[0]?.departure||'',lastDeparture:rows.at(-1)?.departure||''};
        });
        summary[dir]={direction:dir,name:s.name,fromCode:s.fromCode,toCode:s.toCode,interCodes:s.interCodes||[],uploadedAt:s.uploadedAt,totalRows:s.totalRows,cycleNumbers:s.cycleNumbers,cycleMeta};
      }
      return send(res,200,{
        ok:true,sources:summary,revision:current.revision,
        trains:current.trains.map(t=>({id:String(t.id),name:t.name,from:t.from,to:t.to,active:!!t.active})).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}))
      });
    }
    if(p==='/api/admin/cycle-timetable/upload'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const name=String(input.name||'cycle.pdf').slice(0,180),encoded=String(input.data||'');
      if(!encoded||encoded.length>4*1024*1024||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))fail(400,'Upload a valid cycle timetable PDF (max 3 MB).');
      const bytes=Buffer.from(encoded,'base64');
      if(!bytes.length||bytes.length>3*1024*1024)fail(400,'Maximum cycle PDF size is 3 MB.');
      const parsed=await extractCyclePdf(bytes,input.direction||'AUTO');
      if(!cycleStationResolve(parsed.fromCode)||!cycleStationResolve(parsed.toCode))fail(400,'Route stations '+parsed.fromCode+' → '+parsed.toCode+' were not found in Stations. Add them first.');
      const nowIso=new Date().toISOString();
      db.prepare('INSERT INTO swift_cycle_timetables_v1(direction,name,from_code,to_code,uploaded_at,body) VALUES(?,?,?,?,?,?) ON CONFLICT(direction) DO UPDATE SET name=excluded.name,from_code=excluded.from_code,to_code=excluded.to_code,uploaded_at=excluded.uploaded_at,body=excluded.body')
        .run(parsed.direction,name,parsed.fromCode,parsed.toCode,nowIso,JSON.stringify(parsed));
      audit(admin,'Saved '+parsed.direction+' cycle PDF: '+name+' ('+parsed.cycleNumbers.length+' cycles, '+parsed.totalRows+' runs)');
      return send(res,200,{ok:true,direction:parsed.direction,name,fromCode:parsed.fromCode,toCode:parsed.toCode,cycles:parsed.cycleNumbers.length,totalRows:parsed.totalRows});
    }
    if(p==='/api/admin/cycle-timetable/source'&&req.method==='DELETE'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),dir=String(input.direction||'').toUpperCase();
      if(dir!=='UP'&&dir!=='DOWN')fail(400,'Choose UP or DOWN.');
      db.prepare('DELETE FROM swift_cycle_timetables_v1 WHERE direction=?').run(dir);
      audit(admin,'Removed saved '+dir+' cycle PDF');
      return send(res,200,{ok:true,direction:dir});
    }
    if(p==='/api/admin/cycle-timetable/preview'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const sources=loadCycleSources();
      const directions=Array.isArray(input.directions)?input.directions.map(x=>String(x).toUpperCase()):['UP','DOWN'];
      const startDate=String(input.startDate||istToday()).trim();
      const endDate=input.mode==='range'?String(input.endDate||startDate).trim():startDate;
      const upCycle=Number(input.upCycle||input.cycle||1);
      const downCycle=Number(input.downCycle||input.cycle||1);
      const preserveBookings=input.preserveBookings===true;
      const overrides=input.overrides&&typeof input.overrides==='object'?input.overrides:{};
      const {items,days,current}=buildCyclePlan({sources,directions,upCycle,downCycle,startDate,endDate,preserveBookings,overrides});
      return send(res,200,{
        ok:true,directions,upCycle,downCycle,startDate,endDate,daysCount:days.length,revision:current.revision,
        items:items.map(({candidate:_unused,...rest})=>rest)
      });
    }
    if(p==='/api/admin/cycle-timetable/apply'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const sources=loadCycleSources();
      const directions=Array.isArray(input.directions)?input.directions.map(x=>String(x).toUpperCase()):['UP','DOWN'];
      const startDate=String(input.startDate||istToday()).trim();
      const endDate=input.mode==='range'?String(input.endDate||startDate).trim():startDate;
      const upCycle=Number(input.upCycle||input.cycle||1);
      const downCycle=Number(input.downCycle||input.cycle||1);
      const preserveBookings=input.preserveBookings===true;
      const keepOtherDirection=input.keepOtherDirection===true;
      const excluded=new Set(Array.isArray(input.excludedKeys)?input.excludedKeys.map(String):[]);
      const overrides=input.overrides&&typeof input.overrides==='object'?input.overrides:{};
      if(preserveBookings&&input.confirmCorrection!=='UPDATE BOOKED TRAIN TIMES')fail(400,'Confirm booked train time correction before applying.');
      db.exec('BEGIN IMMEDIATE');
      try{
        const {items,days,current}=buildCyclePlan({sources,directions,upCycle,downCycle,startDate,endDate,preserveBookings,overrides});
        const included=items.filter(x=>!excluded.has(x.key));
        const excludedItems=items.filter(x=>excluded.has(x.key));
        if(!included.length)fail(400,'All trains in this cycle are excluded. Keep at least one train to publish.');
        for(const item of included){
          if(!item.candidate)fail(400,'Train "'+item.pdfTrainName+'" ('+item.direction+') is not matched to a catalog train. Map it or exclude it from the cycle.');
          if(item.blocked)fail(409,item.trainId+' ('+item.pdfTrainName+'): '+item.blocked);
        }
        const seenTrainIds=new Set();
        for(const item of included){
          if(seenTrainIds.has(item.trainId))fail(400,'Train '+item.trainId+' is selected twice in the same cycle. Check your train mappings.');
          seenTrainIds.add(item.trainId);
        }
        // Permanently lock verified train mappings for future cycle imports
        const saveMap=db.prepare('INSERT INTO swift_cycle_train_map_v1(direction,pdf_name_key,train_id) VALUES(?,?,?) ON CONFLICT(direction,pdf_name_key) DO UPDATE SET train_id=excluded.train_id');
        for(const item of included){
          saveMap.run(item.direction,cycleNorm(item.pdfTrainName),item.trainId);
        }
        const historyId=crypto.randomBytes(16).toString('hex');
        const snapshots=included.map(item=>({...calendarSnapshot(item.candidate),serviceDate:addDays(startDate,item.originDay||0),serviceEndDate:addDays(endDate,item.originDay||0)}));
        const correctionTotals={bookings:0,efts:0};
        const services=saveCalendarAssignments(days,()=>snapshots,historyId,preserveBookings,correctionTotals);
        // Update public roster per date: excluded trains are intentionally NOT included!
        const excludedTrainIds=new Set(excludedItems.map(x=>x.trainId).filter(Boolean));
        const writeRoster=db.prepare('INSERT INTO swift_public_timetable_dates_v1 VALUES(?,?) ON CONFLICT(journey_date) DO UPDATE SET train_ids=excluded.train_ids');
        const rosterMap=new Map(days.map(d=>[d,new Set()]));
        if(keepOtherDirection){
          for(const d of days){
            const existing=publicRoster(d);
            if(existing)for(const tid of existing)if(!excludedTrainIds.has(tid))rosterMap.get(d).add(tid);
          }
        }
        for(const day of days)for(const c of snapshots){
          const date=addDays(day,c.originDay||0);
          if(!rosterMap.has(date))rosterMap.set(date,new Set());
          rosterMap.get(date).add(c.trainId);
        }
        for(const [date,ids] of rosterMap)writeRoster.run(date,JSON.stringify([...ids]));
        const idsToActivate=new Set(included.map(x=>x.trainId));
        const next={...current,trains:current.trains.map(t=>idsToActivate.has(String(t.id))?{...t,active:true}:t)};
        const written=db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1 AND revision=?').run(JSON.stringify(next),current.revision);
        if(written.changes!==1)fail(409,'Catalog changed while publishing cycle. Please retry.');
        const label='Cycle '+(directions.length===2&&upCycle===downCycle?upCycle:directions.map(d=>d+' C'+(d==='UP'?upCycle:downCycle)).join(' + '))+' ('+directions.join('+')+')'+(excludedItems.length?' · '+excludedItems.length+' excluded':'');
        recordTimetable(admin,historyId,label,'calendar',startDate,endDate,{candidates:snapshots,services,preserveBookings,correctionTotals,cycleImport:true,directions,upCycle,downCycle,excludedCount:excludedItems.length});
        audit(admin,'Published '+label+' for '+startDate+(endDate!==startDate?' → '+endDate:'')+' • '+included.length+' trains • '+services+' services');
        db.exec('COMMIT');
        return send(res,200,{ok:true,historyId,label,publishedTrains:included.length,excludedTrains:excludedItems.length,services,days:days.length,startDate,endDate,correctionTotals,revision:getCatalog().revision});
      }catch(error){db.exec('ROLLBACK');throw error;}
    }


    if(p==='/api/admin/cycle-timetable/save-mapping'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const dir=String(input.direction||'').toUpperCase();
      const pdfTrainName=String(input.pdfTrainName||'').trim();
      const trainId=String(input.trainId||'').trim();
      if((dir!=='UP'&&dir!=='DOWN')||!pdfTrainName)fail(400,'Direction and PDF train name are required.');
      const key=cycleNorm(pdfTrainName);
      if(!trainId){
        db.prepare('DELETE FROM swift_cycle_train_map_v1 WHERE direction=? AND pdf_name_key=?').run(dir,key);
        return send(res,200,{ok:true,cleared:true});
      }
      const found=getCatalog().trains.find(t=>String(t.id)===trainId);
      if(!found)fail(404,'Selected catalog train does not exist.');
      db.prepare('INSERT INTO swift_cycle_train_map_v1(direction,pdf_name_key,train_id) VALUES(?,?,?) ON CONFLICT(direction,pdf_name_key) DO UPDATE SET train_id=excluded.train_id').run(dir,key,trainId);
      audit(admin,'Locked cycle train mapping ('+dir+'): "'+pdfTrainName+'" → '+trainId+' ('+found.name+')');
      return send(res,200,{ok:true,direction:dir,pdfTrainName,trainId,trainName:found.name});
    }
    if(p==='/api/admin/auto-delete-settings'&&(req.method==='GET'||req.method==='PUT')){
      const admin=await auth(req,true);
      if(req.method==='GET'){
        const cfg=autoDeleteConfig(),due=autoDeleteDueCounts(cfg);
        return send(res,200,{ok:true,...cfg,...due});
      }
      csrf(req,admin);
      const input=await body(req);
      if(typeof input.bookingsEnabled!=='boolean'||typeof input.eftEnabled!=='boolean')fail(400,'Toggle states must be boolean.');
      const bHours=Number(input.bookingsHours),eHours=Number(input.eftHours);
      if(!Number.isInteger(bHours)||bHours<1||bHours>720||!Number.isInteger(eHours)||eHours<1||eHours>720)fail(400,'Auto-delete duration must be between 1 and 720 hours.');
      db.exec('BEGIN IMMEDIATE');
      try{
        setSetting('auto_delete_bookings_enabled',input.bookingsEnabled?'1':'0');
        setSetting('auto_delete_bookings_hours',String(bHours));
        setSetting('auto_delete_eft_enabled',input.eftEnabled?'1':'0');
        setSetting('auto_delete_eft_hours',String(eHours));
        audit(admin,'Updated Auto-Delete settings: Bookings='+(input.bookingsEnabled?'ON ('+bHours+'h)':'OFF')+', EFT='+(input.eftEnabled?'ON ('+eHours+'h)':'OFF'));
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      let cleanup=null;
      if(input.runNow===true)cleanup=runAutoDeleteCleanup(true,admin);
      const cfg=autoDeleteConfig(),due=autoDeleteDueCounts(cfg);
      return send(res,200,{ok:true,...cfg,...due,cleanup});
    }
    if(p==='/api/admin/auto-delete-run'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const cleanup=runAutoDeleteCleanup(true,admin);
      const cfg=autoDeleteConfig(),due=autoDeleteDueCounts(cfg);
      return send(res,200,{ok:true,...cfg,...due,cleanup});
    }

    if(p==='/api/admin/timetable/publish-sources'&&req.method==='GET'){
      await auth(req,true);
      const latest=latestPublicationImport();
      const uploads=db.prepare('SELECT id,name,start_date,end_date,created_at,body FROM swift_timetable_publication_sources_v1 ORDER BY created_at DESC LIMIT 50').all();
      const items=[...(latest?[{...latest,source:'latest'}]:[]),...uploads.map(x=>({...x,source:'upload',trainCount:JSON.parse(x.body).candidates.length}))].map(x=>{
        const job=timetableJob(x.id);const {body:unused,...rest}=x;
        return {...rest,discord:job?{status:job.status,detail:job.detail,messageId:job.message_id}:null};
      });
      return send(res,200,{latestId:latest?.id||null,items});
    }
    if(p==='/api/admin/timetable/publish-detect'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      // Only this authorized publication endpoint permits a larger JSON body.
      const input=await body(req,18*1024*1024),date=String(input.date||'');
      if(!validDay(date))fail(400,'Choose the journey date for this publication.');
      const owner=String(admin.user.id);
      db.prepare('DELETE FROM swift_timetable_publication_stages_v1 WHERE created_at<?').run(Date.now()-86400000);
      if(Array.isArray(input.stageIds)){
        const ids=input.stageIds.map(String);
        if(!ids.length||ids.length>40||new Set(ids).size!==ids.length||ids.some(id=>!/^[a-f0-9]{32}$/.test(id)))fail(400,'Invalid staged timetable selection.');
        const stages=ids.map(publicationStage),revision=getCatalog().revision;
        if(stages.some(x=>!x||x.owner!==owner||x.journey_date!==date||x.revision!==revision))fail(409,'A detected file expired or the catalog changed. Detect all files again.');
        const parts=stages.map(x=>JSON.parse(x.body)),candidates=mergePublicationCandidates(parts.map(x=>x.candidates));
        const warnings=parts.flatMap(x=>x.warnings||[]).slice(0,100),ocr=parts.some(x=>x.ocr);
        const id=crypto.randomBytes(16).toString('hex'),name=stages.map(x=>x.name).join(' + ').slice(0,180);
        db.exec('BEGIN IMMEDIATE');
        try{
          db.prepare('INSERT INTO swift_timetable_publication_sources_v1(id,created_at,name,start_date,end_date,body) VALUES(?,?,?,?,?,?)').run(id,new Date().toISOString(),name,date,date,JSON.stringify({candidates,ocr,warnings}));
          for(const sid of ids)db.prepare('DELETE FROM swift_timetable_publication_stages_v1 WHERE id=?').run(sid);
          audit(admin,'Detected publication-only timetable '+id+' • '+candidates.length+' rows');
          db.exec('COMMIT');
        }catch(error){db.exec('ROLLBACK');throw error;}
        return send(res,200,{ok:true,historyId:id,trainCount:candidates.length,ocr,warnings});
      }
      const entries=Array.isArray(input.files)?input.files:[input];
      if(!entries.length||entries.length>12)fail(400,'Select one or more timetable files.');
      let totalBytes=0;
      const files=entries.map(file=>{
        const name=String(file?.name||'').slice(0,180),encoded=String(file?.data||'');
        if(!encoded||encoded.length>16*1024*1024+4||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))fail(400,'Invalid or oversized document upload. Images are resized automatically by the browser.');
        const bytes=Buffer.from(encoded,'base64');totalBytes+=bytes.length;
        if(!bytes.length||totalBytes>12*1024*1024)fail(400,'One detection request may contain up to 12 MB. Send files individually.');
        return {name,bytes};
      });
      const name=files.map(f=>f.name).join(' + ').slice(0,180);
      if(publicationDetectBusy||timetableImportBusy||timetableRendering||timetablePosting)fail(429,'Another timetable operation is in progress. Please retry.');
      publicationDetectBusy=true;
      try{
        const catalog=getCatalog(),registered=catalog.trains.map(t=>({id:t.id,name:t.name})),groups=[],warnings=[];
        let ocr=false;
        for(const file of files){
          let parsed;
          try{parsed=await detectPublicationFile(file.name,file.bytes,catalog.stations,registered);}
          catch(error){console.warn('Publication detection failed:',error.message);fail(400,'Could not detect '+file.name+': '+(error.code==='ENOENT'?'Required OCR software is unavailable. Rebuild using the current Dockerfile.':String(error.message||error).split('\n')[0].slice(0,240)));}
          if(!parsed.candidates?.length||parsed.rejectedCount||parsed.rejected?.length)fail(400,'Detection incomplete for '+file.name+': '+(parsed.rejected||[]).slice(0,5).map(x=>x.trainId+': '+x.reason).join('; ')+'. Review the original or use a clearer file.');
          ocr ||= !!parsed.ocr;warnings.push(...(parsed.warnings||[]));
          groups.push(parsed.candidates.map(row=>{const d=addDays(date,row.originDay||0);return {...row,serviceDate:d,serviceEndDate:d};}));
        }
        if(getCatalog().revision!==catalog.revision)fail(409,'Catalog changed during recognition; detect again.');
        const candidates=mergePublicationCandidates(groups),id=crypto.randomBytes(16).toString('hex'),payload=JSON.stringify({candidates,ocr,warnings:warnings.slice(0,100)});
        if(input.staged===true){
          db.prepare('INSERT INTO swift_timetable_publication_stages_v1(id,owner,created_at,name,journey_date,revision,body) VALUES(?,?,?,?,?,?,?)').run(id,owner,Date.now(),name,date,catalog.revision,payload);
          return send(res,200,{ok:true,stageId:id,trainCount:candidates.length,ocr});
        }
        db.prepare('INSERT INTO swift_timetable_publication_sources_v1(id,created_at,name,start_date,end_date,body) VALUES(?,?,?,?,?,?)').run(id,new Date().toISOString(),name,date,date,payload);
        audit(admin,'Detected publication-only timetable '+id+' • '+candidates.length+' rows');
        return send(res,200,{ok:true,historyId:id,trainCount:candidates.length,ocr,warnings:warnings.slice(0,100)});
      }catch(error){if(error.status)throw error;console.error('Timetable detection:',error);fail(400,'Detection failed: '+String(error.message||error).split('\n')[0].slice(0,240));}
      finally{publicationDetectBusy=false;}
    }

    // Notice uses only committed timetable changes; never announce an unapplied preview.
    if((p==='/api/admin/timetable/reschedule-preview'||p==='/api/admin/timetable/reschedule-send')&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),id=String(input.historyId||'');
      const history=db.prepare('SELECT * FROM swift_timetable_history_v1 WHERE id=?').get(id);
      if(!history||history.kind!=='calendar')fail(404,'Applied dated timetable not found.');
      const data=JSON.parse(history.body),changes=data.changes||[],omitted=(data.omitted||[]).filter(x=>!x.keep);
      if(!changes.length&&!omitted.length)fail(400,'No rescheduled or removed services in this import.');
      // Avoid posting old notices after another correction.
      for(const c of data.candidates||[]){
        const start=c.serviceDate,end=c.serviceEndDate||start;
        if(!validDay(start)||!validDay(end)||end<start)fail(409,'Invalid saved dates.');
        for(let date=start;date<=end;date=addDays(date,1)){
          const actual=train(c.trainId,date);
          if(!actual||journeyDate(actual)!==date||!sameSchedule(actual,c))fail(409,'Timetable changed after this import. Use the latest applied timetable.');
        }
      }
      for(const row of omitted)if(trainsForDate(row.date).some(t=>t.id===row.trainId))fail(409,'An omitted service has since been restored. Use the latest timetable.');
      const safe=x=>String(x??'').replace(/([\\*_~\x60>|])/g,'\\$1').replace(/@/g,'＠').replace(/[\r\n]/g,' ').slice(0,100);
      const lines=changes.map(x=>'**'+safe(x.trainId)+' • '+safe(x.trainName)+'** · '+x.date+'\n'+x.oldDeparture+'–'+x.oldArrival+' → **'+x.departure+'–'+x.arrival+'**'+(x.stopsChanged?' · intermediate times revised':''));
      for(const x of omitted)lines.push('**'+safe(x.trainId)+' • '+safe(x.trainName)+'** · '+x.date+' · old service removed (no active reservations)');
      const intro='**Important: revised train timings are now in effect.**\nExisting valid reservations retain their PNR, status and berth. No rebooking is required for rescheduled services. Please check My Tickets / PNR and download the latest ticket before boarding. All times are 24-hour IST.\n\n';
      const footer='\n\n**Current timetable and tickets:** '+publicBase;
      let description=intro,shown=0;
      for(const line of lines){if(description.length+line.length+footer.length+100>3900)break;description+=line+'\n\n';shown++;}
      if(shown<lines.length)description+='… '+(lines.length-shown)+' further service changes. See the live timetable.';
      description+=footer;
      const embed={title:'⚠️ SWIFT RAIL | TRAIN RESCHEDULE NOTICE',description,color:0xe85d04,footer:{text:'Swift Rail • Official Operations Update'}};
      const config=timetableDiscordConfig();
      const job=db.prepare('SELECT * FROM swift_reschedule_notice_v1 WHERE history_id=?').get(id);
      const channelId=String(input.channelId||''),roles=Array.isArray(input.roleIds)?input.roleIds.map(String):[];
      if(p.endsWith('/reschedule-preview'))return send(res,200,{ok:true,embed,config,revision:getCatalog().revision,status:job?.status||null,messageId:job?.message_id||null,changes:changes.length,removed:omitted.length});
      if(input.reviewed!==true||!snowflake(channelId)||roles.length>10||new Set(roles).size!==roles.length||roles.some(x=>!snowflake(x)))fail(400,'Review the notice and select a valid channel and optional roles.');
      if(job)return send(res,200,{ok:true,status:job.status,messageId:job.message_id||null});
      const available=await announcementChoices();
      if(!available.channels.some(x=>x.id===channelId)||roles.some(x=>!available.roles.some(y=>y.id===x)))fail(400,'Select a channel and roles from the configured server.');
      // Recheck live schedule after the asynchronous Discord permission lookup.
      if(getCatalog().revision!==Number(input.revision))fail(409,'Timetable or catalog changed. Preview the notice again.');
      const inserted=db.prepare("INSERT OR IGNORE INTO swift_reschedule_notice_v1 VALUES(?,?,?,'sending',NULL,?)").run(id,channelId,roles.join(','),Date.now());
      if(!inserted.changes)fail(409,'This notice has already been submitted.');
      try{
        const result=await discordRequest('/channels/'+channelId+'/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:roles.map(x=>'<@&'+x+'>').join(' '),embeds:[embed],allowed_mentions:{parse:[],roles,users:[],replied_user:false},nonce:crypto.createHash('sha256').update('reschedule:'+id).digest('hex').slice(0,24),enforce_nonce:true})});
        if(!snowflake(result.id))throw Error('Discord returned no message ID.');
        db.prepare("UPDATE swift_reschedule_notice_v1 SET status='sent',message_id=?,updated_at=? WHERE history_id=?").run(result.id,Date.now(),id);
        audit(admin,'Sent reschedule notice '+id+' to '+channelId);
        return send(res,200,{ok:true,status:'sent',messageId:result.id});
      }catch(error){
        db.prepare("UPDATE swift_reschedule_notice_v1 SET status='uncertain',updated_at=? WHERE history_id=?").run(Date.now(),id);
        fail(502,'Discord delivery could not be confirmed. Check the selected channel before posting another notice. '+String(error.message||error).slice(0,160));
      }
    }

    // Standalone advisory: never closes bookings or modifies reservations.
    if(p==='/api/admin/train-booking-notice/options'&&req.method==='GET'){
      await auth(req,true);
      const date=String(url.searchParams.get('date')||'');
      if(!validDay(date)||date<istToday())fail(400,'Select a journey date today or later (IST).');
      const scheduled=new Map(trainsForDate(date).map(t=>[t.id,t]));
      const trains=getCatalog().trains.map(t=>{
        const dated=scheduled.get(t.id);
        return {id:t.id,name:t.name,scheduled:!!dated?.active,departure:dated?.departure||null,activeBookings:count(t.id,date,liveStatuses)};
      }).sort((a,b)=>String(a.id).localeCompare(String(b.id),undefined,{numeric:true}));
      const choices=await announcementChoices();
      return send(res,200,{date,trains,...choices,channelId:timetableDiscordConfig().channelId});
    }
    if(p==='/api/admin/train-booking-notice/preview'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),date=String(input.date||''),ids=Array.isArray(input.trainIds)?input.trainIds.map(String):[];
      const channelId=String(input.channelId||''),roles=Array.isArray(input.roleIds)?input.roleIds.map(String):[];
      if(!validDay(date)||date<istToday())fail(400,'Select a journey date today or later (IST).');
      if(!ids.length||ids.length>100||new Set(ids).size!==ids.length)fail(400,'Select 1–100 distinct trains.');
      if(!snowflake(channelId)||roles.length>10||new Set(roles).size!==roles.length||roles.some(x=>!snowflake(x)))fail(400,'Select a valid channel and up to ten roles.');
      const available=await announcementChoices();
      const channel=available.channels.find(x=>x.id===channelId);
      if(!channel||roles.some(id=>!available.roles.some(x=>x.id===id)))fail(400,'Select a channel and roles from the configured Discord server.');
      if(date<istToday())fail(409,'Journey date changed. Select the date again.');
      const selected=ids.map(id=>train(id,date));
      if(selected.some(t=>!t))fail(404,'A selected train no longer exists. Refresh the list.');
      const safe=x=>String(x??'').replace(/([\\*_~\x60>|])/g,'\\$1').replace(/@/g,'＠').replace(/[\r\n]/g,' ').slice(0,120);
      const lines=selected.map(t=>'• **'+safe(t.id)+' | '+safe(t.name)+'**');
      const description=['**Journey date:** '+formatJourneyDate(date)+' (IST)','','Ticket booking will not be available for the following train services on the above date. Passengers are requested **not to book tickets for these trains**.','',...lines,'','If you already have a reservation, please contact Swift Rail staff or follow further official instructions. This notice does not cancel existing tickets.','Thank you for your cooperation.','**Booking website:** '+publicBase].join('\n');
      if(description.length>4096)fail(400,'The notice is too long for Discord. Select fewer trains.');
      const embed={title:'🚫 SWIFT RAIL | BOOKING NOT AVAILABLE',description,color:0xdc2626,footer:{text:'Swift Rail • Reservation Services'}};
      const token=crypto.randomBytes(24).toString('hex'),owner=String(admin.user.id),now=Date.now();
      const payload={date,ids,channelId,roles,embed,content:roles.map(id=>'<@&'+id+'>').join(' ')};
      db.prepare("DELETE FROM swift_train_booking_notice_v1 WHERE status='preview' AND expires<=?").run(now);
      db.prepare("INSERT INTO swift_train_booking_notice_v1 VALUES(?,?,?,?,?,'preview',NULL)").run(token,owner,now,now+900000,JSON.stringify(payload));
      return send(res,200,{token,embed,channelName:channel.name,roleNames:roles.map(id=>available.roles.find(x=>x.id===id).name),expiresInMinutes:15});
    }
    if(p==='/api/admin/train-booking-notice/send'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),token=String(input.token||'');
      if(input.reviewed!==true||!/^[a-f0-9]{48}$/.test(token))fail(400,'Preview and confirm the notice first.');
      const record=db.prepare('SELECT * FROM swift_train_booking_notice_v1 WHERE token=? AND owner=?').get(token,String(admin.user.id));
      if(!record)fail(404,'Notice preview not found.');
      if(record.status!=='preview')return send(res,200,{status:record.status==='sending'?'uncertain':record.status,messageId:record.message_id||null});
      if(record.expires<=Date.now())fail(409,'Preview expired. Generate a new preview.');
      const data=JSON.parse(record.body);
      const available=await announcementChoices();
      if(!available.channels.some(x=>x.id===data.channelId)||data.roles.some(id=>!available.roles.some(x=>x.id===id)))fail(409,'Discord channel or roles changed. Preview again.');
      if(data.date<istToday()||data.ids.some(id=>!train(id,data.date)))fail(409,'Journey date or trains changed. Preview again.');
      const claimed=db.prepare("UPDATE swift_train_booking_notice_v1 SET status='sending' WHERE token=? AND status='preview' AND expires>?").run(token,Date.now());
      if(!claimed.changes)fail(409,'Notice already submitted or expired. Check delivery before retrying.');
      try{
        const result=await discordRequest('/channels/'+data.channelId+'/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:data.content,embeds:[data.embed],allowed_mentions:{parse:[],roles:data.roles,users:[],replied_user:false},nonce:token.slice(0,24),enforce_nonce:true})});
        if(!snowflake(result.id))throw Error('Discord returned no message ID.');
        db.prepare("UPDATE swift_train_booking_notice_v1 SET status='sent',message_id=? WHERE token=?").run(result.id,token);
        audit(admin,'Sent booking restriction notice for '+data.date+' • '+data.ids.join(', ').slice(0,240)+' • channel '+data.channelId);
        return send(res,200,{status:'sent',messageId:result.id});
      }catch(error){
        db.prepare("UPDATE swift_train_booking_notice_v1 SET status='uncertain' WHERE token=?").run(token);
        fail(502,'Discord delivery could not be confirmed. Check the selected channel before creating another notice. '+String(error.message||error).slice(0,160));
      }
    }

    // =========================================================================
    // WHAT'S NEW UPDATE — Auto-Formatted Passenger Release Notes to Discord
    // Detects live passenger-facing features, tracks what's already announced,
    // writes clear "What's new + Where to find it" copy, and posts to Discord.
    // =========================================================================
    const whatsNewSafe=v=>String(v??'').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g,'').replace(/@/g,'＠').trim();
    const whatsNewInline=v=>whatsNewSafe(v).replace(/[\r\n]+/g,' ').replace(/([\\*_~\x60>|])/g,'\\$1');
    function buildWhatsNewFeatures(){
      const current=getCatalog();
      const activeTrains=(current.trains||[]).filter(t=>t.active);
      const coachPosCount=activeTrains.filter(t=>plan(t).length>0).length;
      const eogCount=activeTrains.filter(t=>(Number(t.serviceCoaches?.EOG)||0)>0).length;
      const meals=storedFoodOptions();
      const mealPreview=meals.slice(0,5).join(', ')+(meals.length>5?' & more':'');
      const sentRows=db.prepare("SELECT feature_ids,created_at FROM swift_whats_new_v1 WHERE status='sent' ORDER BY created_at DESC").all();
      const announcedAt=new Map();
      for(const r of sentRows){
        try{
          for(const fid of JSON.parse(r.feature_ids||'[]')){
            if(!announcedAt.has(fid))announcedAt.set(fid,r.created_at);
          }
        }catch{}
      }
      const catalog=[
        {
          id:'coach-positions',
          icon:'🚆',
          category:'New Feature',
          title:'Coach Positions Viewer',
          summary:'Check the complete engine-to-engine coach arrangement for active trains before reaching the platform — featuring authentic Indian Railways coach liveries (LHB, ICF, Garib Rath), push-pull engines, and end-to-end EOG power cars'+(coachPosCount?' across '+coachPosCount+' active train(s)':'')+(eogCount?' ('+eogCount+' with EOG formation)':'')+'.',
          whereToFind:'Home Page → Search Bar → click the **Coach positions** tab'
        },
        {
          id:'ers-pdf-qr',
          icon:'📄',
          category:'Improvement',
          title:'Instant ERS Ticket PDF & QR Code Download',
          summary:'Download your Electronic Reservation Slip (ERS) PDF directly from your ticket card with the Swift Rail crest, full passenger & berth details, and a scannable QR code so you can grab your ticket on any device.',
          whereToFind:'Top Menu → **My tickets** → click **View ↗** on a confirmed ticket → **Download PDF ↓**'
        },
        {
          id:'live-chart-status',
          icon:'📋',
          category:'Improvement',
          title:'Live Final Reservation Chart Status on Tickets',
          summary:'Track whether the Final Reservation Chart is prepared or pending directly inside your ticket, along with the chart preparation deadline (1 hour before origin departure) and a one-click refresh button.',
          whereToFind:'**My tickets** or **PNR status** → open your ticket → check **Final Reservation Chart** & click **Refresh PNR / Chart Status**'
        },
        {
          id:'live-seat-map',
          icon:'🗺️',
          category:'Passenger Feature',
          title:'Live Interactive Train Seat Map',
          summary:'Inspect cabin-by-cabin live seat and berth availability (Green = Available, Red = Booked) for every coach and travel class before booking your ticket.',
          whereToFind:'Search any route in **Find a train** → click **◉ View Seat Map** right below any coach class tile'
        },
        {
          id:'boarding-station',
          icon:'🚉',
          category:'Passenger Feature',
          title:'Flexible Boarding Station Selection',
          summary:'Book from an earlier station and choose to board from any later scheduled stop along your train route without losing your reserved berth.',
          whereToFind:'Book Now → Step 1 (**Passenger Details**) → **Boarding At / Boarding Station** dropdown'
        },
        {
          id:'meal-preferences',
          icon:'🍽️',
          category:'Passenger Feature',
          title:'Meal / Food Preference on Tickets',
          summary:'Pick your preferred onboard meal ('+mealPreview+') during booking. Your choice is saved directly on your ticket card and printed on your ERS PDF.',
          whereToFind:'Book Now → Step 1 (**Passenger Details**) → **Food Preference** dropdown'
        },
        {
          id:'vikalp-alternate',
          icon:'🔄',
          category:'Passenger Feature',
          title:'VIKALP Alternate Train Option (RAC / WL)',
          summary:'When your booking enters RAC or Waiting List, you can opt in to VIKALP so Swift Rail staff can consider transferring you to an eligible alternate train on the same date, route, and class.',
          whereToFind:'Book Now → Step 1 (**Passenger Details**) → tick **VIKALP • Alternate Train Option** (shown automatically for RAC / WL)'
        },
        {
          id:'discord-dm-myticket',
          icon:'🔔',
          category:'Passenger Feature',
          title:'Automatic Discord DM Alerts & /myticket Command',
          summary:'Receive instant private Discord DMs when your ticket is booked, confirmed, promoted, or updated — plus automatic boarding reminders 2 hours, 1 hour, and 30 minutes before departure.',
          whereToFind:'Enable Server DMs in Discord Privacy Settings, or run **/myticket** in Discord anytime'
        },
        {
          id:'live-ist-clock',
          icon:'🕒',
          category:'Passenger Feature',
          title:'Live Synchronized IST Clock & Station Departure Cutoff',
          summary:'See the exact server-synchronized Indian Standard Time (IST) clock in the header. Trains automatically mark themselves as departed once they leave your selected boarding station.',
          whereToFind:'Top navigation bar (**INDIAN STANDARD TIME** live clock) & live train cards after searching'
        },
        {
          id:'mobile-dock-themes',
          icon:'📱',
          category:'Experience',
          title:'Mobile Quick Navigation Dock & Dark / Light Mode',
          summary:'Navigate faster on phones with the floating bottom dock (Find Train, Track PNR, My Tickets) and switch smoothly between Dark and Light themes anytime.',
          whereToFind:'Bottom quick dock on mobile screens & the **☀ / ☾** theme button in the top-right header'
        }
      ];
      return catalog.map(f=>({
        ...f,
        announced:announcedAt.has(f.id),
        announcedAt:announcedAt.get(f.id)||null
      }));
    }
    function buildWhatsNewEmbed(input,features){
      const rawTitle=whatsNewSafe(input.title||'').replace(/[\r\n]+/g,' ').slice(0,220);
      const title=rawTitle||"✨ SWIFT RAIL | WHAT'S NEW UPDATE";
      const colors={orange:0xe85d04,blue:0x2563eb,green:0x16a34a,purple:0x7c3aed};
      const color=colors[String(input.color||'orange')]??0xe85d04;
      const selectedIds=Array.isArray(input.featureIds)?[...new Set(input.featureIds.map(String))]:[];
      const chosenFeatures=selectedIds.map(id=>features.find(f=>f.id===id)).filter(Boolean);
      const rawCustom=Array.isArray(input.customItems)?input.customItems.slice(0,12):[];
      const customItems=rawCustom.map(item=>({
        title:whatsNewInline(item?.title||'').slice(0,100),
        whereToFind:whatsNewSafe(item?.whereToFind||'').replace(/[\r\n]+/g,' ').slice(0,220),
        details:whatsNewSafe(item?.details||'').replace(/[\r\n]+/g,' ').slice(0,420)
      })).filter(x=>x.title&&x.details);
      const introText=whatsNewSafe(input.intro||'').slice(0,400);
      const totalItems=chosenFeatures.length+customItems.length;
      const autoLines=[];
      if(introText){
        autoLines.push(introText);
      }else{
        autoLines.push(
          '**Hello Swift Rail Passengers!** 🚆\n'+
          (totalItems===1
            ? 'We have added a new passenger update on the Swift Rail website! Here is what changed and where you can find it:'
            : 'We have rolled out new passenger updates on the Swift Rail website to make your booking and travel experience even smoother. Here is what is new and where to find each feature:')
        );
      }
      for(const f of chosenFeatures){
        autoLines.push(
          f.icon+' **'+f.title+'**\n'+
          f.summary+'\n'+
          '📍 **Where to find it:** '+f.whereToFind
        );
      }
      for(const c of customItems){
        const block=['✨ **'+c.title+'**',c.details];
        if(c.whereToFind)block.push('📍 **Where to find it:** '+c.whereToFind);
        autoLines.push(block.join('\n'));
      }
      autoLines.push('🌐 **Explore the updated website:** '+publicBase);
      autoLines.push('*Check it out on Swift Rail today! Need help finding anything? Ask our staff team in Discord. (Roblox roleplay railway — no real tickets or payments.)*');
      const autoDescription=autoLines.join('\n\n');
      const customDesc=typeof input.customDescription==='string'&&input.customDescription.trim()
        ? whatsNewSafe(input.customDescription)
        : '';
      const description=customDesc||autoDescription;
      if(!totalItems&&!customDesc)fail(400,'Select at least one passenger update or add a custom update.');
      if(description.length>4096)fail(400,'Message is '+description.length+' characters (Discord embed limit is 4096). Select fewer items or shorten the text.');
      return {
        embed:{title,description,color,footer:{text:'Swift Rail • Passenger Website Updates'},url:publicBase},
        autoDescription,
        featureIds:chosenFeatures.map(f=>f.id),
        itemCount:totalItems
      };
    }

    const whatsNewColorName=num=>{
      const n=Number(num);
      if(n===0x2563eb)return 'blue';
      if(n===0x16a34a)return 'green';
      if(n===0x7c3aed)return 'purple';
      return 'orange';
    };
    const parseDiscordMessageLink=raw=>{
      const m=/^https:\/\/(?:www\.|canary\.|ptb\.)?discord(?:app)?\.com\/channels\/(\d{16,22})\/(\d{16,22})\/(\d{16,22})\/?$/.exec(String(raw||'').trim());
      if(!m||m[1]!==String(env.DISCORD_GUILD_ID))fail(400,'Paste a valid Discord message link from the Swift Rail server.');
      return {channelId:m[2],messageId:m[3]};
    };
    const extractRoleMentions=content=>[...new Set([...String(content||'').matchAll(/<@&(\d{16,22})>/g)].map(m=>m[1]))].slice(0,10);

    if(p==='/api/admin/whats-new/options'&&req.method==='GET'){
      await auth(req,true);
      const features=buildWhatsNewFeatures();
      const history=db.prepare('SELECT id,created_at,updated_at,actor,title,feature_ids,channel_id,role_ids,description,color,status,message_id FROM swift_whats_new_v1 ORDER BY created_at DESC LIMIT 20').all().map(r=>({
        id:r.id,createdAt:r.created_at,updatedAt:r.updated_at||null,actor:r.actor,title:r.title,
        description:r.description||'',color:r.color||'orange',
        featureIds:JSON.parse(r.feature_ids||'[]'),channelId:r.channel_id,
        roleIds:timetableRoleIds(r.role_ids),status:r.status,messageId:r.message_id||null
      }));
      const savedChannel=announceSetting('whats_new_channel_id')||announceSetting('announce_channel_id')||'';
      const savedRoles=timetableRoleIds(announceSetting('whats_new_role_ids'));
      const current=getCatalog();
      const summary={
        activeTrains:(current.trains||[]).filter(t=>t.active).length,
        stations:(current.stations||[]).length,
        destinations:(current.destinations||[]).length,
        unannouncedCount:features.filter(f=>!f.announced).length
      };
      try{
        const choices=await announcementChoices();
        return send(res,200,{ok:true,features,history,summary,channelId:savedChannel,roleIds:savedRoles,...choices});
      }catch(error){
        return send(res,200,{ok:true,features,history,summary,channelId:savedChannel,roleIds:savedRoles,channels:[],roles:[],error:error.message});
      }
    }
    if(p==='/api/admin/whats-new/preview'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const features=buildWhatsNewFeatures();
      const built=buildWhatsNewEmbed(input,features);
      return send(res,200,{ok:true,...built,characterCount:built.embed.description.length});
    }
    if(p==='/api/admin/whats-new/fetch'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const {channelId,messageId}=parseDiscordMessageLink(input.link);
      const channel=await discordRequest('/channels/'+channelId);
      if(String(channel.guild_id)!==String(env.DISCORD_GUILD_ID))fail(400,'Choose a message from the configured Swift Rail server.');
      const [msg,bot]=await Promise.all([
        discordRequest('/channels/'+channelId+'/messages/'+messageId),
        discordRequest('/users/@me')
      ]);
      if(String(msg.author?.id)!==String(bot.id))fail(400,'Only messages sent by this Swift Rail bot can be edited.');
      const prior=msg.embeds?.[0];
      if(!prior)fail(400,'The linked Discord message does not contain an embed.');
      const existing=db.prepare('SELECT id,feature_ids,color FROM swift_whats_new_v1 WHERE channel_id=? AND message_id=?').get(channelId,messageId);
      return send(res,200,{
        ok:true,
        id:existing?.id||null,
        channelId,messageId,
        channelName:channel.name||channelId,
        title:String(prior.title||"✨ SWIFT RAIL | WHAT'S NEW UPDATE"),
        description:String(prior.description||''),
        color:existing?.color||whatsNewColorName(prior.color),
        roleIds:extractRoleMentions(msg.content),
        featureIds:existing?JSON.parse(existing.feature_ids||'[]'):[]
      });
    }
    if(p==='/api/admin/whats-new/send'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const channelId=String(input.channelId||'').trim();
      const roles=Array.isArray(input.roleIds)?[...new Set(input.roleIds.map(String))]:[];
      if(!snowflake(channelId))fail(400,'Select a valid Discord channel.');
      if(roles.length>10||roles.some(id=>!snowflake(id)||id===env.DISCORD_GUILD_ID))fail(400,'Select up to 10 valid server roles (cannot ping @everyone).');
      const features=buildWhatsNewFeatures();
      const built=buildWhatsNewEmbed(input,features);
      const available=await announcementChoices();
      const channel=available.channels.find(c=>c.id===channelId);
      if(!channel||roles.some(id=>!available.roles.some(r=>r.id===id)))fail(400,'Selected Discord channel or role is not in the configured server.');
      const id=crypto.randomBytes(16).toString('hex');
      const nowIso=new Date().toISOString();
      const colorName=['orange','blue','green','purple'].includes(String(input.color||''))?String(input.color):'orange';
      const embed={...built.embed,timestamp:nowIso};
      const content=roles.map(r=>'<@&'+r+'>').join(' ');
      const posted=await discordRequest('/channels/'+encodeURIComponent(channelId)+'/messages',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          content,embeds:[embed],
          allowed_mentions:{parse:[],roles,users:[],replied_user:false},
          nonce:id.slice(0,24),enforce_nonce:true
        })
      });
      if(!snowflake(posted.id))fail(502,'Discord did not return a message ID. Check the channel before retrying.');
      db.exec('BEGIN IMMEDIATE');
      try{
        setSetting('whats_new_channel_id',channelId);
        setSetting('whats_new_role_ids',roles.join(','));
        db.prepare("INSERT INTO swift_whats_new_v1(id,created_at,updated_at,actor,title,feature_ids,channel_id,role_ids,description,color,status,message_id) VALUES(?,?,?,?,?,?,?,?,?,?,'sent',?)")
          .run(id,nowIso,null,String(admin.user.id),embed.title,JSON.stringify(built.featureIds),channelId,roles.join(','),embed.description,colorName,posted.id);
        audit(admin,'Published What\'s New update to #'+channel.name+' ('+built.itemCount+' items) • msg '+posted.id);
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true,id,status:'sent',messageId:posted.id,channelName:channel.name});
    }
    if(p==='/api/admin/whats-new/edit'&&req.method==='PUT'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      let channelId=String(input.channelId||'').trim();
      let messageId=String(input.messageId||'').trim();
      let existing=input.id?db.prepare('SELECT * FROM swift_whats_new_v1 WHERE id=?').get(String(input.id)):null;
      if(existing){
        if(existing.status==='deleted')fail(409,'This message was already deleted from Discord.');
        channelId=existing.channel_id;
        messageId=existing.message_id;
      }else if(input.link){
        const parsed=parseDiscordMessageLink(input.link);
        channelId=parsed.channelId;messageId=parsed.messageId;
        existing=db.prepare('SELECT * FROM swift_whats_new_v1 WHERE channel_id=? AND message_id=?').get(channelId,messageId);
      }else if(snowflake(channelId)&&snowflake(messageId)){
        existing=db.prepare('SELECT * FROM swift_whats_new_v1 WHERE channel_id=? AND message_id=?').get(channelId,messageId);
      }
      if(!snowflake(channelId)||!snowflake(messageId))fail(400,'Select a sent What\'s New message or paste a valid Discord message link.');
      const roles=Array.isArray(input.roleIds)?[...new Set(input.roleIds.map(String))]:[];
      if(roles.length>10||roles.some(id=>!snowflake(id)||id===env.DISCORD_GUILD_ID))fail(400,'Select up to 10 valid server roles (cannot ping @everyone).');
      const features=buildWhatsNewFeatures();
      const built=buildWhatsNewEmbed(input,features);
      const available=await announcementChoices();
      if(roles.some(id=>!available.roles.some(r=>r.id===id)))fail(400,'One or more selected roles are not in the configured server.');
      const channel=await discordRequest('/channels/'+channelId);
      if(String(channel.guild_id)!==String(env.DISCORD_GUILD_ID))fail(400,'Choose a message from the configured Swift Rail server.');
      const route='/channels/'+channelId+'/messages/'+messageId;
      const [oldMsg,bot]=await Promise.all([discordRequest(route),discordRequest('/users/@me')]);
      if(String(oldMsg.author?.id)!==String(bot.id))fail(400,'Only messages sent by this Swift Rail bot can be edited.');
      const embed={...built.embed};
      if(oldMsg.embeds?.[0]?.timestamp)embed.timestamp=oldMsg.embeds[0].timestamp;
      else embed.timestamp=new Date().toISOString();
      const content=roles.map(r=>'<@&'+r+'>').join(' ');
      await discordRequest(route,{
        method:'PATCH',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          content,embeds:[embed],
          allowed_mentions:{parse:[],roles,users:[],replied_user:false}
        })
      });
      const nowIso=new Date().toISOString();
      const colorName=['orange','blue','green','purple'].includes(String(input.color||''))?String(input.color):'orange';
      const savedId=existing?.id||crypto.randomBytes(16).toString('hex');
      db.exec('BEGIN IMMEDIATE');
      try{
        if(existing){
          db.prepare("UPDATE swift_whats_new_v1 SET title=?,feature_ids=?,role_ids=?,description=?,color=?,updated_at=?,status='sent' WHERE id=?")
            .run(embed.title,JSON.stringify(built.featureIds),roles.join(','),embed.description,colorName,nowIso,existing.id);
        }else{
          db.prepare("INSERT INTO swift_whats_new_v1(id,created_at,updated_at,actor,title,feature_ids,channel_id,role_ids,description,color,status,message_id) VALUES(?,?,?,?,?,?,?,?,?,?,'sent',?)")
            .run(savedId,nowIso,nowIso,String(admin.user.id),embed.title,JSON.stringify(built.featureIds),channelId,roles.join(','),embed.description,colorName,messageId);
        }
        audit(admin,'Edited What\'s New update in #'+(channel.name||channelId)+' • msg '+messageId);
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true,id:savedId,status:'edited',channelId,messageId,channelName:channel.name||channelId});
    }
    if(p==='/api/admin/whats-new/message'&&req.method==='DELETE'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      let existing=input.id?db.prepare('SELECT * FROM swift_whats_new_v1 WHERE id=?').get(String(input.id)):null;
      let channelId=existing?.channel_id||String(input.channelId||'').trim();
      let messageId=existing?.message_id||String(input.messageId||'').trim();
      if(!snowflake(channelId)||!snowflake(messageId))fail(400,'Invalid Discord message reference.');
      const channel=await discordRequest('/channels/'+channelId);
      if(String(channel.guild_id)!==String(env.DISCORD_GUILD_ID))fail(400,'Message must belong to the configured Swift Rail server.');
      const route='/channels/'+channelId+'/messages/'+messageId;
      try{
        const [oldMsg,bot]=await Promise.all([discordRequest(route),discordRequest('/users/@me')]);
        if(String(oldMsg.author?.id)!==String(bot.id))fail(400,'Only messages sent by this Swift Rail bot can be deleted here.');
        await discordRequest(route,{method:'DELETE'});
      }catch(err){
        if(!/HTTP 404/i.test(String(err?.message||'')))throw err;
      }
      db.exec('BEGIN IMMEDIATE');
      try{
        if(existing){
          db.prepare("UPDATE swift_whats_new_v1 SET status='deleted',updated_at=? WHERE id=?").run(new Date().toISOString(),existing.id);
        }
        audit(admin,'Deleted What\'s New Discord message in #'+(channel.name||channelId)+' • msg '+messageId);
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true,status:'deleted',channelId,messageId,channelName:channel.name||channelId});
    }

    if(p==='/api/admin/timetable/discord-config'&&req.method==='GET'){
      await auth(req,true);const config=timetableDiscordConfig();
      try{return send(res,200,{...config,...await announcementChoices()});}
      catch(error){return send(res,200,{...config,channels:[],roles:[],error:error.message});}
    }
    if(p==='/api/admin/timetable/discord-config'&&req.method==='PUT'){
      const admin=await auth(req,true);csrf(req,admin);const input=await body(req);
      const channelId=String(input.channelId||''),roles=Array.isArray(input.roleIds)?input.roleIds.map(String):[];
      if(roles.length>10||roles.some(id=>!snowflake(id))||new Set(roles).size!==roles.length)fail(400,'Select up to ten distinct valid roles.');
      const roleId=roles.join(',');
      if(roleId&&!channelId)fail(400,'Select a timetable channel.');
      if(channelId){
        const choices=await announcementChoices();
        if(!choices.channels.some(x=>x.id===channelId)||roles.some(id=>!choices.roles.some(x=>x.id===id)))fail(400,'Select a valid channel and optional roles from the Swift Rail server.');
      }
      db.exec('BEGIN IMMEDIATE');
      try{setSetting('timetable_channel_id',channelId);setSetting('timetable_role_id',roleId);setSetting('timetable_auto_publish','0');audit(admin,'Timetable Discord publication settings updated');db.exec('COMMIT');}
      catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true});
    }
    if(p==='/api/admin/timetable/discord-preview'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);const input=await body(req);
      try{
        const publication=timetablePublication(String(input.historyId||''));
        let images=null,imageWarning='';
        if(input.images===true){
          try{images=(await renderTimetableImages(publication)).map(f=>({name:f.name,route:f.route,data:f.bytes.toString('base64')}));}
          catch(error){console.error('Timetable image preview:',error);imageWarning='PNG preview unavailable: '+String(error.message||error).split('\n')[0].slice(0,200);}
        }
        return send(res,200,{...publication,images,imageWarning,config:timetableDiscordConfig()});
      }catch(error){if(error.status)throw error;console.error('Timetable text preview:',error);fail(400,'Timetable preview failed: '+String(error.message||error).split('\n')[0].slice(0,240));}
    }
    if(p==='/api/admin/timetable/discord-publish'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);const input=await body(req),id=String(input.historyId||'');
      if(input.reviewed!==true)fail(400,'Review the detected timings and confirm before publishing.');
      timetablePublication(id);
      const config=timetableDiscordConfig();
      if(!snowflake(config.channelId))fail(400,'Save a timetable Discord channel first.');
      const job=timetableJob(id);
      if(input.republish===true){
        if(!job||job.status!=='sent'||String(input.expectedMessageId||'')!==String(job.message_id||'')||!job.message_id)fail(409,'Publication status changed. Refresh history before publishing again.');
        const requestId=String(input.requestId||'');
        if(!/^[a-f0-9-]{36}$/i.test(requestId))fail(400,'Invalid repeat publication request.');
        const repeatId=crypto.createHash('sha256').update('repeat:'+id+':'+requestId).digest('hex').slice(0,32);
        const existing=timetableJob(repeatId);
        if(existing)return send(res,200,{ok:true,status:existing.status,messageId:existing.message_id||null,historyId:repeatId});
        const uploaded=publicationSource(id);
        const original=uploaded?{...uploaded,kind:'publication'}:db.prepare('SELECT * FROM swift_timetable_history_v1 WHERE id=?').get(id);
        const data=JSON.parse(original.body);
        const candidates=data.candidates.map(row=>{
          const date=row.serviceDate||(validDay(original.start_date)?addDays(original.start_date,row.originDay||0):null);
          const end=row.serviceEndDate||(original.kind==='calendar'&&validDay(original.end_date)?addDays(original.end_date,row.originDay||0):date);
          return {...row,serviceDate:date,serviceEndDate:end};
        });
        db.exec('BEGIN IMMEDIATE');
        try{
          db.prepare('INSERT INTO swift_timetable_publication_sources_v1(id,created_at,name,start_date,end_date,body) VALUES(?,?,?,?,?,?)').run(repeatId,new Date().toISOString(),String(original.name||'Timetable').slice(0,145)+' (Republished)',original.start_date||candidates[0].serviceDate,original.end_date||candidates[0].serviceEndDate,JSON.stringify({...data,candidates}));
          timetableEnqueue(repeatId,config);
          audit(admin,'Queued new copy of passenger timetable '+id+' as '+repeatId);
          db.exec('COMMIT');
        }catch(error){db.exec('ROLLBACK');throw error;}
        return send(res,200,{ok:true,status:'pending',historyId:repeatId});
      }
      if(job&&job.status!=='failed')return send(res,200,{ok:true,status:job.status,messageId:job.message_id||null});
      if(job)db.prepare("UPDATE swift_timetable_discord_v1 SET channel_id=?,role_id=?,status='pending',detail='',message_id=NULL,updated_at=? WHERE history_id=?").run(config.channelId,config.roleId,Date.now(),id);
      else timetableEnqueue(id,config);
      audit(admin,'Queued Discord passenger timetable '+id);
      return send(res,200,{ok:true,status:'pending'});
    }

    if(p==='/api/admin/timetable/history'&&req.method==='GET'){
      await auth(req,true);
      const rows=db.prepare('SELECT id,created_at,owner,name,kind,start_date,end_date,body FROM swift_timetable_history_v1 ORDER BY created_at DESC LIMIT 200').all();
      return send(res,200,{history:rows.map(x=>{
        const data=JSON.parse(x.body);
        const job=timetableJob(x.id);return {discord:job?{status:job.status,detail:job.detail,messageId:job.message_id,channelId:job.channel_id}:null,id:x.id,createdAt:x.created_at,owner:x.owner,name:x.name,kind:x.kind,startDate:x.start_date,endDate:x.end_date,trainCount:data.candidates?.length||0,services:data.services||0,profileIds:data.profileIds||[],activeDays:db.prepare('SELECT COUNT(DISTINCT journey_date) AS n FROM swift_timetable_calendar_v1 WHERE profile_id=? AND journey_date>=?').get(x.id,istToday()).n};
      })});
    }
    if(p==='/api/admin/timetable/rotation'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),ids=Array.isArray(input.profileIds)?input.profileIds.map(String):[];
      if(ids.length!==2||ids[0]===ids[1]||ids.some(id=>!/^[a-f0-9]{32}$/.test(id)))fail(400,'Choose two different saved timetable profiles.');
      const days=calendarRange(String(input.startDate||''),String(input.endDate||''));
      db.exec('BEGIN IMMEDIATE');
      try{
        const rows=ids.map(id=>db.prepare("SELECT id,name,body FROM swift_timetable_history_v1 WHERE id=? AND kind IN ('saved','calendar','legacy')").get(id));
        if(rows.some(x=>!x))fail(404,'A saved timetable no longer exists.');
        const profiles=rows.map(x=>JSON.parse(x.body).candidates||[]);
        const keys=profile=>profile.map(c=>c.trainId+'|'+(c.originDay||0)).sort().join(',');
        if(!profiles[0].length||keys(profiles[0])!==keys(profiles[1]))fail(409,'Both schedules must cover the same train numbers and departure-day offsets. Import the missing trains first.');
        const id=crypto.randomBytes(16).toString('hex');
        const services=saveCalendarAssignments(days,i=>profiles[Math.floor(i/7)%2],id);
        recordTimetable(admin,id,rows[0].name+' / '+rows[1].name,'rotation',days[0],days.at(-1),{profileIds:ids,services,blockDays:7});
        db.prepare('UPDATE catalog SET revision=revision+1 WHERE id=1').run();
        audit(admin,'Weekly timetable rotation '+days[0]+' to '+days.at(-1)+' • '+services+' dated services');
        db.exec('COMMIT');return send(res,200,{ok:true,services,days:days.length,id});
      }catch(error){db.exec('ROLLBACK');throw error;}
    }
    if(p==='/api/admin/train-dates'&&req.method==='GET'){await auth(req,true);return send(res,200,{dates:Object.fromEntries(db.prepare('SELECT train_id,journey_date FROM swift_train_schedules').all().map(r=>[r.train_id,r.journey_date]))});}
    if(p==='/api/admin/train-visibility'&&req.method==='GET'){
      await auth(req,true);
      const date=String(url.searchParams.get('date')||'');
      if(!validDay(date))fail(400,'Choose a valid journey date.');
      const current=getCatalog(),dated=new Map(trainsForDate(date).map(t=>[t.id,t]));
      return send(res,200,{date,revision:current.revision,importControlled:!!publicRoster(date),trains:current.trains.map(base=>{
        const t=dated.get(base.id),schedule=t||base;
        const routeValid=!!routeLeg(schedule,schedule.from,schedule.to);
        const visible=isPublicService(t,date)&&routeValid;
        return {id:base.id,name:base.name,active:!!base.active,scheduled:!!t,visible,source:t?._calendarDate?'Calendar timetable':t?'Base timetable':'Not scheduled',baseDate:journeyDate(base),from:schedule.from,to:schedule.to,departure:schedule.departure,arrival:timeAt(schedule.departure,Number(schedule.minutes)),reason:!t?'No published journey for this date':publicRoster(date)&&!publicRoster(date).has(base.id)?'Hidden — omitted from imported timetable':!base.active?'Train is inactive':!routeValid?'Invalid station route':publicRegret(t,date)?'Visible — REGRET / booking sealed':'Visible in passenger search'};
      })});
    }
    if(p==='/api/admin/train-visibility/publish'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),id=String(input.trainId||''),date=String(input.date||'');
      calendarRange(date,date);
      db.exec('BEGIN IMMEDIATE');
      try{
        const current=getCatalog();
        if(input.revision!==current.revision)fail(409,'Train details changed. Check visibility again.');
        if(publicRoster(date))fail(409,'This date is controlled by the imported timetable. Import a complete timetable to add a service.');
        const t=current.trains.find(x=>x.id===id);
        if(!t||!t.active)fail(409,'Train missing or inactive. Use Train Editor first.');
        if(journeyDate(train(id,date))===date)fail(409,'This train already has a journey for this date. Refresh visibility.');
        if(!routeLeg(t,t.from,t.to))fail(409,'Invalid station route. Correct the train first.');
        const c={trainId:t.id,trainName:t.name,from:t.from,to:t.to,departure:t.departure,arrival:timeAt(t.departure,Number(t.minutes)),minutes:Number(t.minutes),originDay:0,stops:stopPlan(t),pass:[]};
        const profileId=crypto.randomBytes(16).toString('hex');
        const services=saveCalendarAssignments([date],()=>[c],profileId);
        recordTimetable(admin,profileId,'Manual date repair — '+t.id,'calendar',date,date,{candidates:[calendarSnapshot(c)],services});
        db.prepare('UPDATE catalog SET revision=revision+1 WHERE id=1').run();
        audit(admin,'Published missing dated service '+id+' • '+date);
        db.exec('COMMIT');
        return send(res,200,{ok:true,trainId:id,date});
      }catch(error){db.exec('ROLLBACK');throw error;}
    }
    if(p==='/api/admin/train-editor-state'&&req.method==='GET'){
      await auth(req,true);
      // Synchronous snapshot: prevents mismatched catalog revisions, train
      // signatures and coach/stop metadata under concurrent administrator edits.
      const current=getCatalog();
      return send(res,200,{
        catalog:current,
        limits:Object.fromEntries(current.trains.map(t=>[t.id,limit(t.id)])),
        signatures:Object.fromEntries(current.trains.map(t=>[t.id,trainSignature(t)])),
        plans:Object.fromEntries(current.trains.map(t=>[t.id,plan(t)])),
        stops:Object.fromEntries(current.trains.map(t=>[t.id,stopPlan(t)])),
        dates:Object.fromEntries(current.trains.map(t=>[t.id,journeyDate(t)]))
      });
    }
    // Set the configured initial booking quota for all catalog trains in one
    // transaction. Physical coach capacity, PNRs, RAC/WL and durable seals stay intact.
    if(p==='/api/admin/bulk-train-limits'&&req.method==='PUT'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req),cap=input.maxBookings;
      if(!Number.isInteger(cap)||cap<1||cap>10000)fail(400,'Enter a whole booking limit from 1 to 10,000.');
      db.exec('BEGIN IMMEDIATE');
      try{
        const current=getCatalog();
        if(input.revision!==current.revision)fail(409,'Train list changed. Reload Manage Trains and try again.');
        if(!current.trains.length)fail(400,'No trains to update.');
        const changed=current.trains.filter(t=>limit(t.id)!==cap);
        const conflicts=[];
        const usage=db.prepare("SELECT MAX(n) AS n FROM (SELECT COUNT(*) AS n FROM bookings WHERE train_id=? AND status IN ('Pending','Confirmed','RAC','Waitlisted') GROUP BY date)");
        for(const t of changed){
          const maxUsed=Number(usage.get(t.id)?.n||0);
          if(maxUsed>cap+RAC_SLOTS_PER_TRAIN+WAITING_SLOTS_PER_TRAIN)conflicts.push(t.id+' ('+maxUsed+' active reservations)');
        }
        if(conflicts.length)fail(409,'New limit plus RAC/WL cannot accommodate: '+conflicts.slice(0,15).join(', ')+(conflicts.length>15?' and '+(conflicts.length-15)+' more':'')+'. No train limits changed.');
        if(changed.length){
          const save=db.prepare('INSERT INTO swift_train_limits(train_id,max_bookings) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET max_bookings=excluded.max_bookings');
          for(const t of changed)save.run(t.id,cap);
          const written=db.prepare('UPDATE catalog SET revision=revision+1 WHERE id=1 AND revision=?').run(current.revision);
          if(written.changes!==1)fail(409,'Catalog changed while saving. No train limits changed.');
          // A lowered limit can newly fill the admission pool. Seal it now,
          // preserving the existing irreversible REGRET/chart rules.
          for(const t of changed){
            const date=journeyDate(t),now=Date.now();
            if(t.active&&validDay(date)&&now<departureEpoch(t,date)&&admittedCount(t,date)>=admissionCap(t))sealJourney(t,date,'CAPACITY_REACHED',now);
          }
          audit(admin,'Bulk booking limit '+cap+' • '+changed.length+' of '+current.trains.length+' trains updated');
        }
        db.exec('COMMIT');
        return send(res,200,{ok:true,total:current.trains.length,changed:changed.length,unchanged:current.trains.length-changed.length,maxBookings:cap,revision:getCatalog().revision});
      }catch(error){db.exec('ROLLBACK');throw error;}
    }
    if(p==='/api/admin/train-limits'&&req.method==='GET'){
      await auth(req,true);
      const current=getCatalog();
      return send(res,200,{
        revision:current.revision,
        limits:Object.fromEntries(current.trains.map(t=>[t.id,limit(t.id)])),
        signatures:Object.fromEntries(current.trains.map(t=>[t.id,trainSignature(t)]))
      });
    }
    if(p==='/api/admin/coach-plans'&&req.method==='GET'){await auth(req,true);return send(res,200,{plans:Object.fromEntries(getCatalog().trains.map(t=>[t.id,plan(t)]))});}
    // Remove ONE train independently of destinations/FAQ validation.
    // Historical ticket records and their PNRs remain intact.
    if(p==='/api/admin/train' && req.method==='DELETE'){
      const s=await auth(req,true);csrf(req,s);
      const data=await body(req), id=String(data.id||'').trim();
      db.exec('BEGIN IMMEDIATE');
      try {
        const current=getCatalog();
        const selected=current.trains.find(t=>t.id===id);
        if(!selected)fail(404,'Train not found. Refresh the train list.');
        if(hasCurrentEftAllocations(id))fail(409,'Current EFT berth allocations exist on this train. Keep the service until these journeys finish.');
        if(data.expectedSignature!==undefined){
          if(data.expectedSignature!==trainSignature(selected))trainConflict();
        }else if(Number(data.revision)!==current.revision){
          fail(409,'Catalog changed. Refresh the train list before deleting.');
        }
        const next={...current,trains:current.trains.filter(t=>t.id!==id)};
        const saved=db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1 AND revision=?')
          .run(JSON.stringify(next),current.revision);
        if(saved.changes!==1)fail(409,'Catalog changed. Refresh the train list before deleting.');
        db.prepare('DELETE FROM swift_timetable_calendar_v1 WHERE train_id=?').run(id);
        for(const table of [
          'swift_train_limits','swift_train_schedules','swift_train_coach_plans',
          'swift_train_stops','swift_train_queues','swift_coaches',
          'swift_manual_regret'
        ]) db.prepare(`DELETE FROM ${table} WHERE train_id=?`).run(id);
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      audit(s,`Removed train ${id}; historical tickets retained`);
      return send(res,200,{ok:true,id,historyPreserved:true});
    }
    if(p==='/api/admin/train-with-limit'&&req.method==='PUT'){
      const s=await auth(req,true);csrf(req,s);const data=await body(req);const cap=Number(data.maxBookings);
      if(!integer(cap,1,10000))fail(400,'Total Bookings must be 1–10,000.');
      const current=getCatalog();
      const incoming=data.train;if(!incoming||typeof incoming!=='object')fail(400,'Train details required.');
      const selectedDate=String(data.journeyDate||'').trim();
      if(selectedDate&&!validDay(selectedDate))fail(400,'Choose a valid journey date or leave it blank.');
      const orig=String(data.originalId||''),old=orig?current.trains.find(t=>t.id===orig):null;
      if(orig&&!old)fail(404,'Train not found. Reopen the train list.');
      if(data.expectedSignature!==undefined){
        if(orig && data.expectedSignature!==trainSignature(old))trainConflict();
      }else if(Number(data.revision)!==current.revision){
        fail(409,'Catalog changed. Reopen Train Editor before saving.');
      }
      if(current.trains.some(t=>t.id===incoming.id && t.id!==orig))
        fail(409,'That train number already belongs to another train.');
      const coachPlan=validatePlan(data.coachPlan);
      const serviceCoaches={};
      for(const code of Object.keys(SERVICE_TYPES)){
        const count=data.serviceCoaches?.[code]??(code==='HCPV'?data.serviceCoaches?.SCBP:undefined)??old?.serviceCoaches?.[code]??(code==='HCPV'?old?.serviceCoaches?.SCBP:undefined)??0;
        if(!integer(count,0,30))fail(400,'Invalid non-passenger coach count.');
        serviceCoaches[code]=Number(count);
      }
      if(coachPlan.reduce((n,c)=>n+c.count,0)+Object.values(serviceCoaches).reduce((a,b)=>a+b,0)>100)fail(400,'Maximum 100 coaches per train.');
      const rawOrder=data.coachOrder??old?.coachOrder??[];
      const coachOrder=Array.isArray(rawOrder)?rawOrder.map(normalizeFormationId):rawOrder;
      const actualIds=formationCoaches(coachPlan,serviceCoaches).map(c=>c.id);
      if(!Array.isArray(coachOrder)||coachOrder.length>100||new Set(coachOrder).size!==coachOrder.length||(data.coachOrder!==undefined&&coachOrder.some(id=>!actualIds.includes(id))))fail(400,'Invalid coach order.');
      const pushPull=incoming.pushPull??old?.pushPull??false;
      if(typeof pushPull!=='boolean')fail(400,'Invalid push-pull flag.');
      const incomingStops=Array.isArray(data.stops)?data.stops:[];
      if(incomingStops.length>60)fail(400,'Maximum 60 intermediate stops per train.');
      // Timings are optional when registering a train (real times come from Timetable / Cycle Import)
      const baseDeparture=clock(incoming.departure)?String(incoming.departure):(old?.departure&&clock(old.departure)?old.departure:'09:00');
      const minNeeded=Math.max(120,(incomingStops.length+2)*5);
      const baseArrival=clock(data.arrival)&&data.arrival!==baseDeparture
        ? String(data.arrival)
        : (old&&!data.arrival&&Number(old.minutes)>0?timeAt(baseDeparture,Number(old.minutes)):timeAt(baseDeparture,Math.min(1380,minNeeded)));
      const endTime=duration(baseDeparture,baseArrival);
      const buildStopsFor=(stopList,fromName,toName,depTime,totalMin)=>{
        const usedNames=new Set([stationKey(fromName),stationKey(toName)]);
        const out=[];let prevDep=0;
        const originMinutes=timeMinutes(depTime);
        const step=Math.max(2,Math.floor(totalMin/(stopList.length+1)));
        stopList.forEach((item,idx)=>{
          const station=stationFor(item.code||item.station);
          if(!station)fail(400,'Choose an intermediate stop from saved stations.');
          const sName=stationKey(station.name);
          if(usedNames.has(sName))fail(400,`Duplicate route station: ${station.name}`);
          usedNames.add(sName);
          let arrivalOffset,departureOffset,arrStr,depStr;
          if(clock(item.arrival)&&clock(item.departure)){
            arrivalOffset=(timeMinutes(item.arrival)-originMinutes+1440)%1440;
            departureOffset=(timeMinutes(item.departure)-originMinutes+1440)%1440;
            arrStr=item.arrival;depStr=item.departure;
          }else{
            arrivalOffset=Math.min(totalMin-2,Math.max(prevDep+1,(idx+1)*step));
            departureOffset=Math.min(totalMin-1,arrivalOffset+1);
            arrStr=timeAt(depTime,arrivalOffset);depStr=timeAt(depTime,departureOffset);
          }
          if(arrivalOffset<=prevDep||departureOffset<arrivalOffset||departureOffset>=totalMin)
            fail(400,`Invalid stop timing at ${station.name}; check the route order and arrival/departure times.`);
          out.push({code:station.code,arrival:arrStr,departure:depStr,arrivalOffset,departureOffset});
          prevDep=departureOffset;
        });
        return out;
      };
      const preparedStops=buildStopsFor(incomingStops,incoming.from,incoming.to,baseDeparture,endTime);
      const allowedCore=coachPlan.filter(x=>CORE.has(x.code)).map(x=>x.code);
      // Core domain validation only knows the original seven classes. Keep that
      // schema valid and store extended class types in our separate coach plan.
      const legacyClasses=allowedCore.length?allowedCore:['SL'];
      // Validate ONLY the train being edited. The legacy catalog validator also
      // validates every destination, including old / deleted-station references.
      // Those unrelated destination records must not block a legitimate train edit.
      const trainNumber=String(incoming.id||'').trim();
      const trainName=String(incoming.name||'').trim();
      if(!/^[A-Za-z0-9-]{2,20}$/.test(trainNumber))
        fail(400,'Train number must contain 2–20 letters, digits or hyphens.');
      if(trainName.length<2||trainName.length>100||/[<>\x00-\x1F]/.test(trainName))
        fail(400,'Enter a valid train name (2–100 characters).');
      const origin=current.stations.find(st=>stationKey(st.name)===stationKey(incoming.from));
      const destination=current.stations.find(st=>stationKey(st.name)===stationKey(incoming.to));
      if(!origin||!destination)fail(400,'Choose departure and arrival stations from saved stations.');
      if(origin.code===destination.code)fail(400,'Departure and arrival must be different stations.');
      if(typeof incoming.active!=='boolean')fail(400,'Choose whether this service is active.');
      const finalOrder=formationCoaches(coachPlan,serviceCoaches,coachOrder).map(c=>c.id);
      const merged={...old,...incoming,id:trainNumber,name:trainName,from:origin.name,to:destination.name,
        departure:baseDeparture,minutes:endTime,classes:legacyClasses,capacity:Number(old?.capacity||72),pushPull,serviceCoaches,coachOrder:finalOrder};
      // Optional atomic return-pair train (UP <-> DOWN) when creating a new train
      let returnMerged=null,preparedReturnStops=[];
      if(!orig&&data.returnPair&&typeof data.returnPair==='object'){
        const retId=String(data.returnPair.id||'').trim();
        const retName=String(data.returnPair.name||'').trim();
        if(!/^[A-Za-z0-9-]{2,20}$/.test(retId))fail(400,'Return train number must contain 2–20 letters, digits or hyphens.');
        if(retId===trainNumber)fail(400,'Return train number must be different from the primary train number.');
        if(current.trains.some(t=>t.id===retId))fail(409,`Return train number ${retId} already exists in Trains.`);
        if(retName.length<2||retName.length>100||/[<>\x00-\x1F]/.test(retName))fail(400,'Enter a valid return train name (2–100 characters).');
        const reversedStopInputs=[...incomingStops].reverse().map(st=>({code:st.code||st.station}));
        preparedReturnStops=buildStopsFor(reversedStopInputs,destination.name,origin.name,baseDeparture,endTime);
        returnMerged={id:retId,name:retName,from:destination.name,to:origin.name,
          departure:baseDeparture,minutes:endTime,classes:legacyClasses,capacity:72,active:incoming.active,pushPull,serviceCoaches,coachOrder:finalOrder};
      }
      const nextTrains=orig
        ? current.trains.map(x=>x.id===orig?merged:x)
        : (returnMerged?[...current.trains,merged,returnMerged]:[...current.trains,merged]);
      const next={...current,trains:nextTrains};
      // Preserve existing destinations and all other catalog sections verbatim.
      // Station/coach/route constraints are independently enforced above.
      const checked=next;
      const priorId=old?orig:merged.id;
       if(old&&hasCurrentEftAllocations(priorId)){
         const planKey=p=>JSON.stringify(p.map(x=>[x.code,x.count,x.variant,x.seats]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));
         if(orig!==merged.id||old.from!==merged.from||old.to!==merged.to||old.departure!==merged.departure||Number(old.minutes)!==Number(merged.minutes)||journeyDate(old)!==selectedDate||JSON.stringify(stopPlan(old).map(x=>[x.code,x.arrivalOffset,x.departureOffset]))!==JSON.stringify(preparedStops.map(x=>[x.code,x.arrivalOffset,x.departureOffset]))||planKey(plan(old))!==planKey(coachPlan))fail(409,'Current EFT berth allocations exist. Keep the train number, schedule and coach layout unchanged until the journeys finish.');
       }
      const journeyDates=db.prepare("SELECT DISTINCT date FROM bookings WHERE train_id=? AND status IN ('Pending','Confirmed','RAC','Waitlisted')").all(priorId).map(r=>r.date);
      const maxUsed=journeyDates.reduce((largest,date)=>Math.max(largest,count(priorId,date,['Pending','Confirmed','RAC','Waitlisted'])),0);
      // Final chart confirmations may exceed the initial confirmed quota.
      // The initial quota can remain unchanged after chart preparation.
      if(cap!==limit(priorId)&&maxUsed>cap+RAC_SLOTS_PER_TRAIN+WAITING_SLOTS_PER_TRAIN)
        fail(409,`Already ${maxUsed} active reservations; the new confirmed quota plus RAC/WL must accommodate them.`);
      const bookings=db.prepare("SELECT body FROM bookings WHERE train_id=? AND status IN ('Pending','Confirmed','RAC','Waitlisted')").all(priorId).map(x=>JSON.parse(x.body));
      if(old&&selectedDate!==journeyDate(old)&&bookings.some(ticket=>ticket.date===journeyDate(old)&&!train(old.id,ticket.date)?._calendarDate))
        fail(409,'Active tickets rely on the existing base date. Resolve those bookings before changing it.');
      if(old && bookings.length){
        const oldStops=stopPlan(old).map(x=>x.code).join('|');
        const newStops=preparedStops.map(x=>x.code).join('|');
        if(oldStops!==newStops||old.from!==merged.from||old.to!==merged.to)
          fail(409,'Active booking records exist on this train. Clear or resolve them before changing the station order.');
      }
      for(const b of bookings){const group=coachPlan.find(x=>x.code===b.coach);
        if(!group)fail(409,`Existing ticket ${b.pnr} requires ${b.coach}. Restore that coach type.`);
        if(b.status==='Confirmed'){
          const expectedId=`${TYPES[b.coach].prefix}${b.coachNumber||1}`;
          if((b.coachId&&b.coachId!==expectedId)||(b.coachNumber||1)>group.count||Number(b.seat)>group.seats)fail(409,`Coach configuration conflicts with confirmed ticket ${b.pnr}.`);
        }
      }
      db.exec('BEGIN IMMEDIATE');try{
        // Train renumbering moves only its own linked records. PNR, seats and
        // booking statuses are preserved; the complete change is atomic.
        if(old && orig!==merged.id){
          if(db.prepare('SELECT 1 FROM swift_timetable_calendar_v1 WHERE train_id=? LIMIT 1').get(orig))fail(409,'Train has dated timetable entries. Keep its existing train number.');
          const linked=[
            'swift_train_limits','swift_train_schedules','swift_train_coach_plans',
            'swift_train_stops','swift_train_queues','swift_coaches',
            'swift_manual_regret','swift_journey_automation'
          ];
          for(const table of linked){
            if(db.prepare(`SELECT train_id FROM ${table} WHERE train_id=? LIMIT 1`).get(merged.id))
              fail(409,'The new train number has old saved configuration. Choose a different number.');
          }
          for(const row of db.prepare('SELECT pnr,body FROM bookings WHERE train_id=?').all(orig)){
            const ticket=JSON.parse(row.body);
            ticket.trainId=merged.id;
            db.prepare('UPDATE bookings SET train_id=?,body=? WHERE pnr=?')
              .run(merged.id,JSON.stringify(ticket),row.pnr);
          }
          for(const table of linked)
            db.prepare(`UPDATE ${table} SET train_id=? WHERE train_id=?`).run(merged.id,orig);
        }
        const saved=db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1 AND revision=?')
          .run(JSON.stringify(checked),current.revision);
        if(saved.changes!==1)fail(409,'Catalog changed while saving. Reopen Train Editor and try again.');
        const writeMeta=(tid,stopsList)=>{
          db.prepare('INSERT INTO swift_train_limits(train_id,max_bookings) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET max_bookings=excluded.max_bookings').run(tid,cap);
          db.prepare('INSERT INTO swift_train_schedules(train_id,journey_date) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET journey_date=excluded.journey_date').run(tid,selectedDate);
          db.prepare('INSERT INTO swift_train_coach_plans(train_id,plan_json) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET plan_json=excluded.plan_json').run(tid,JSON.stringify(coachPlan));
          db.prepare('INSERT INTO swift_train_stops(train_id,stops_json) VALUES(?,?) ON CONFLICT(train_id) DO UPDATE SET stops_json=excluded.stops_json').run(tid,JSON.stringify(stopsList));
        };
        writeMeta(merged.id,preparedStops);
        if(returnMerged)writeMeta(returnMerged.id,preparedReturnStops);
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      audit(s,returnMerged
        ? `Train pair ${merged.id} & ${returnMerged.id} saved: ${cap} bookings; ${coachPlan.reduce((n,x)=>n+x.count,0)} coaches`
        : `Train ${merged.id} saved: ${cap} bookings; ${coachPlan.reduce((n,x)=>n+x.count,0)} coaches`);
      return send(res,200,{ok:true,train:merged,returnTrain:returnMerged,catalog:getCatalog(),coachPlan,maxBookings:cap,journeyDate:selectedDate});
    }
    // Intercept customer cancellation before the legacy router so freeing a
    // berth/queue slot also advances RAC and Waiting List requests.
    const customerCancel=p.match(/^\/api\/bookings\/(SR[A-F0-9]{8})\/cancel$/);
    if(customerCancel && req.method==='POST'){
      const member=await auth(req);csrf(req,member);
      const ticket=getTicket(customerCancel[1]);
      if(!ticket||ticket.userId!==member.user.id)fail(404,'No matching ticket for your Discord account.');
      if(['Cancelled','Rejected'].includes(ticket.status))fail(409,'This ticket is already closed.');
      db.exec('BEGIN IMMEDIATE');
      try{
        const bookedTrain=train(ticket.trainId,ticket.date);
        if(bookedTrain&&admittedCount(bookedTrain,ticket.date)>=admissionCap(bookedTrain))sealJourney(bookedTrain,ticket.date,'CAPACITY_REACHED');
        ticket.status='Cancelled';ticket.reason='Cancelled by passenger';
        ticket.cancelledAt=new Date().toISOString();update(ticket);
        promoteQueues(train(ticket.trainId,ticket.date),ticket.date);
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      audit(member,`Cancelled ticket ${ticket.pnr}`);
      return send(res,200,ticket);
    }
    if(p==='/api/admin/reservation-queue'&&req.method==='GET'){
      await auth(req,true);
      const items=db.prepare("SELECT body FROM bookings WHERE status IN ('RAC','Waitlisted') ORDER BY rowid ASC").all().map(r=>JSON.parse(r.body));
      return send(res,200,items.map(b=>({...b,displayStatus:queueLabel(b,train(b.trainId,b.date))})));
    }
    if(p==='/api/admin/process-queue'&&req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const requests=db.prepare("SELECT body FROM bookings WHERE status IN ('RAC','Waitlisted') ORDER BY rowid ASC").all().map(r=>JSON.parse(r.body));
      const groups=new Map(requests.map(b=>[`${b.trainId}|${b.date}`,{trainId:b.trainId,date:b.date}]));
      db.exec('BEGIN IMMEDIATE');let changed=0;
      try {for(const group of groups.values())changed+=promoteQueues(train(group.trainId,group.date),group.date).promoted;db.exec('COMMIT');}
      catch(e){db.exec('ROLLBACK');throw e;}
      audit(admin,`Processed reservation queue (${changed} upgrades)`);
      return send(res,200,{ok:true,upgraded:changed});
    }
    if(p==='/api/admin/pending'&&req.method==='GET'){await auth(req,true);return send(res,200,db.prepare("SELECT body FROM bookings WHERE status='Pending' ORDER BY rowid ASC").all().map(x=>JSON.parse(x.body)));}
    // VIKALP recommendations are live and require administrator access.
    const vikalpOptionsURL='/api/admin/vikalp/options';
    if(p===vikalpOptionsURL && req.method==='GET'){
      await auth(req,true);
      const pnr=String(url.searchParams.get('pnr')||'');
      if(!PNR.test(pnr))fail(400,'Invalid PNR.');
      const ticket=getTicket(pnr);
      if(!ticket)fail(404,'Booking not found.');
      if(!ticket.vikalpOpted)fail(409,'This passenger did not opt into VIKALP at booking.');
      if(!['Pending','RAC','Waitlisted'].includes(ticket.status))
        fail(409,'VIKALP is only available for pending, RAC or waitlisted bookings.');
      const originalTrain=train(ticket.trainId,ticket.date);
      const canStaffAllotOriginal=!!originalTrain && !!choose(ticket);
      return send(res,200,{ok:true,pnr,trainId:ticket.trainId,status:ticket.status,canConfirmOriginal:originalCanConfirm(ticket),canStaffAllotOriginal,
        from:ticket.from,to:ticket.to,date:ticket.date,className:ticket.coach,alternatives:vikalpChoices(ticket)});
    }
    const vikalpTransfer=p.match(/^\/api\/admin\/tickets\/(SR[A-F0-9]{8})\/vikalp-transfer$/);
    if(vikalpTransfer && req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const input=await body(req);
      const requestedTrainId=String(input.trainId||'').trim();
      if(!requestedTrainId || requestedTrainId.length>50)fail(400,'Choose a listed alternate train.');
      const pnr=vikalpTransfer[1];let result;
      db.exec('BEGIN IMMEDIATE');
      try{
        const old=getTicket(pnr);
        if(!old)fail(404,'Booking not found.');
        if(!old.vikalpOpted || !['Pending','RAC','Waitlisted'].includes(old.status))
          fail(409,'VIKALP requires passenger opt-in and an unconfirmed booking.');
        if(input.expectedTrainId!==old.trainId || input.expectedStatus!==old.status)
          fail(409,'Booking was updated by another admin. Refresh VIKALP options.');
        const source=train(old.trainId,old.date),target=train(requestedTrainId,old.date);
        if(!source||!target||source.id===target.id)
          fail(409,'Selected alternate train is not available.');
        // When the original train has space, standard confirmation takes priority.
        if(originalCanConfirm(old))
          fail(409,'The original train has free seats. Confirm the original booking instead.');
        const candidates=vikalpChoices(old);
        if(!candidates.some(item=>item.id===requestedTrainId))
          fail(409,'Selected alternative no longer has a compatible free berth. Refresh alternatives.');
        // Prevent a duplicate Roblox passenger reservation on the target service.
        const targetTickets=db.prepare('SELECT body FROM bookings WHERE user_id=? AND train_id=? AND date=?')
          .all(old.userId,target.id,old.date).map(record=>JSON.parse(record.body));
        if(targetTickets.some(x=>x.pnr!==old.pnr&&['Pending','Confirmed','RAC','Waitlisted'].includes(x.status)&&
           String(x.robloxUsername||'').toLowerCase()===String(old.robloxUsername||'').toLowerCase()))
          fail(409,'Passenger already has a booking on the selected alternate train.');
        const leg=routeLeg(target,old.from,old.to);
        const targetBoarding=boardableStops(target,old.from,old.to)
          .some(stop=>stop.name===(old.boardingAt||old.from));
        if(!targetBoarding)fail(409,'Alternative train does not stop at the selected boarding station.');
        if(!leg || vikalpTransferSeats(target,old.date,old.coach,leg.from,leg.to)<=0)
          fail(409,'Alternate train has no eligible free seats now.');
        const selected=choose({...old,trainId:target.id});
        const chosenCoach=selected&&classCoaches(target,old.coach).find(c=>c.id===selected.coachId);
        if(!chosenCoach || occupied(target,old.date,old.coach,old.from,old.to).get(selected.coachId)?.has(selected.seat))
          fail(409,'Suggested seat was just occupied. Refresh alternatives.');
        const now=new Date().toISOString();
        const moved={...old,
          vikalpOriginalTrainId:old.trainId,vikalpOriginalTrainName:old.trainName,
          vikalpOriginalStatus:old.status,vikalpTransferredAt:now,
          trainId:target.id,trainName:target.name,trainOrigin:target.from,trainDestination:target.to,
          from:leg.from,to:leg.to,departure:leg.departure,
          boardingDeparture:boardableStops(target,leg.from,leg.to).find(stop=>stop.name===(old.boardingAt||old.from))?.departure||leg.departure,
          minutes:leg.minutes,stopCount:leg.stops,
          coachId:chosenCoach.id,coachNumber:chosenCoach.number,seat:selected.seat,
          berthType:selected.pos.label,berthCode:selected.pos.code,
          status:'Confirmed',queueNumber:null,waitlistType:null,confirmedAt:now};
        delete moved.reason;
        const updated=db.prepare('UPDATE bookings SET train_id=?,coach=?,seat=?,status=?,body=? WHERE pnr=? AND status=?')
          .run(target.id,moved.coach,moved.seat,moved.status,JSON.stringify(moved),pnr,old.status);
        if(updated.changes!==1)fail(409,'Booking was changed during transfer. No change was applied.');
        // A released original booking/queue slot should advance existing RAC/WL.
        promoteQueues(source,old.date);
        if(admittedCount(target,old.date)>=admissionCap(target))sealJourney(target,old.date,'CAPACITY_REACHED');
        db.exec('COMMIT');result=moved;
      }catch(error){db.exec('ROLLBACK');throw error;}
      audit(admin,'VIKALP confirmed '+pnr+': '+result.vikalpOriginalTrainId+' -> '+result.trainId+
        ' | '+result.coachId+'/'+result.seat);
      return send(res,200,{ok:true,booking:result});
    }
    if(p==='/api/admin/seat-map'&&req.method==='GET'){
      await auth(req,true);const pnr=url.searchParams.get('pnr');if(!PNR.test(pnr||''))fail(400,'Invalid PNR.');const b=getTicket(pnr);if(!b)fail(404,'Ticket not found.');const t=train(b.trainId,b.date);if(!t)fail(409,'Train no longer exists.');
      const used=occupied(t,b.date,b.coach,b.from,b.to),coaches=classCoaches(t,b.coach).map(c=>({id:c.id,number:c.number,capacity:c.seats,seats:Array.from({length:c.seats},(_,i)=>({number:i+1,taken:!!used.get(c.id)?.has(i+1),...seatPosition(c,i+1)}))}));
      const physicallyOpen=coaches.reduce((n,coach)=>n+coach.seats.filter(seat=>!seat.taken).length,0);
      const confirmedUsed=count(t.id,b.date,['Confirmed']); // informational only, not a staff seat-allotment cap
      return send(res,200,{pnr,className:b.coach,coaches,vikalpOpted:!!b.vikalpOpted,status:b.status,
        seatsCurrentlyAvailable:physicallyOpen,canConfirmOriginal:originalCanConfirm(b),
        canAllotSeat:physicallyOpen>0,
        staffSeatPolicy:'physical-vacancy-only',
        confirmedUsed,confirmedLimit:limit(t.id),
        remainingTrainBookings:Math.max(0,limit(t.id)-count(t.id,b.date))});
    }
    if(p==='/api/admin/seat-config'&&req.method==='GET'){await auth(req,true);const t=train(url.searchParams.get('trainId'));if(!t)fail(404,'Train not found.');return send(res,200,{trainId:t.id,classes:plan(t).map(x=>({name:x.code,seats:x.seats,coaches:x.count}))});}
    const action=p.match(/^\/api\/admin\/tickets\/(SR[A-F0-9]{8})\/(confirm|reject)$/);
    if(action&&req.method==='POST'){
      const s=await auth(req,true);csrf(req,s);const data=await body(req);
      db.exec('BEGIN IMMEDIATE');let b;try{
        b=getTicket(action[1]);if(!b)fail(404,'Ticket not found.');
        if(!['Pending','RAC','Waitlisted'].includes(b.status))
          fail(409,'Only pending, RAC or waiting-list requests can receive a seat.');
        if(action[2]==='confirm'){
          const t=train(b.trainId,b.date);
          const wasQueued=['RAC','Waitlisted'].includes(b.status);
          const coachId=String(data.coachId||`${TYPES[b.coach]?.prefix||'S'}${data.coachNumber||1}`);
          // Reuse the same atomic seat/route-cap checks as ordinary confirmations.
          // RAC/WL tickets keep their existing PNR and can be confirmed by staff
          // only when an actual unoccupied berth and confirmed quota are free.
          assign(b,coachId,data.seat);
          if(wasQueued){
            // Reclaim its queue slot and advance other queue members safely.
            renumberQueues(t,b.date);
            promoteQueues(t,b.date);
          }
        }else{
          if(b.status!=='Pending')fail(409,'Only pending requests can be rejected here.');
          b.status='Rejected';b.seat=0;b.reason=String(data.reason||'Rejected by staff').slice(0,160);
          update(b);promoteQueues(train(b.trainId,b.date),b.date);
        }
        db.exec('COMMIT');
      }catch(e){db.exec('ROLLBACK');throw e;}
      audit(s,`${b.status}: ${b.pnr}${b.status==='Rejected' ? ` | Reason: ${String(b.reason||'Rejected by staff').replace(/\s+/g,' ').trim().slice(0,160)}` : ''}`);return send(res,200,b);
    }
    if(p==='/api/admin/auto-confirm'&&req.method==='POST'){
      const s=await auth(req,true);csrf(req,s);const data=await body(req);if(data.confirm!=='AUTO CONFIRM PENDING')fail(400,'Type AUTO CONFIRM PENDING.');
      const rows=db.prepare("SELECT body FROM bookings WHERE status='Pending' ORDER BY rowid ASC").all();const confirmed=[],skipped=[];
      db.exec('BEGIN IMMEDIATE');try{for(const row of rows){const b=JSON.parse(row.body);const t=train(b.trainId,b.date);if(!t||count(t.id,b.date,['Confirmed'])>=limit(t.id)){skipped.push(b.pnr);continue;}const chosen=choose(b);if(!chosen){skipped.push(b.pnr);continue;}assign(b,chosen.coachId,chosen.seat);confirmed.push(b);}db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
      audit(s,`Auto-confirmed ${confirmed.length}`);return send(res,200,{confirmed:confirmed.length,skipped:skipped.length,skippedPnrs:skipped});
    }
    // Admin-only booking archive. These routes intentionally run before the
    // legacy admin router, so confirmed-only exports are not limited to 500 rows.
    // Read-only Admin booking browser. Existing booking/approval routes are untouched.
    if(p==='/api/admin/bookings/search' && req.method==='GET'){
      await auth(req,true);
      const trainId=String(url.searchParams.get('trainId')||'').trim();
      const query=String(url.searchParams.get('q')||'').trim().toLowerCase();
      const dateFilter=String(url.searchParams.get('date')||'').trim();
      if(dateFilter&&!validDay(dateFilter))fail(400,'Invalid journey date.');
      const rawPage=Number(url.searchParams.get('page')||'1');
      if(trainId.length>50 || query.length>120 || !Number.isSafeInteger(rawPage) || rawPage<1)
        fail(400,'Invalid booking search filters.');
      const tickets=[];
      for(const record of db.prepare('SELECT body FROM bookings ORDER BY rowid DESC').all()){
        try{const b=JSON.parse(record.body);if(b&&typeof b==='object')tickets.push(b);}catch{}
      }
      const trainChoices=new Map();
      for(const b of tickets){
        const id=String(b.trainId||'').trim();
        if(id&&!trainChoices.has(id))trainChoices.set(id,{id,name:String(b.trainName||id)});
      }
      const terms=query.split(/\s+/).filter(Boolean);
      const matches=tickets.filter(b=>{
        if(trainId&&String(b.trainId||'')!==trainId)return false;
        if(dateFilter&&b.date!==dateFilter)return false;
        if(!terms.length)return true;
        const searchable=[b.pnr,b.passenger,b.robloxUsername,b.discordUsername,b.trainName,
          b.trainId,b.from,b.to,b.date,b.status,b.coach,b.coachId,b.coachNumber,
          b.seat,b.preference,b.boardingNote,b.quota,b.berthType,b.reason]
          .map(value=>String(value??'')).join(' ').toLowerCase();
        return terms.every(term=>searchable.includes(term));
      });
      const pageSize=75,total=matches.length;
      const totalPages=Math.max(1,Math.ceil(total/pageSize));
      const page=Math.min(rawPage,totalPages);
      return send(res,200,{ok:true,total,page,totalPages,pageSize,
        rows:matches.slice((page-1)*pageSize,page*pageSize),
        trains:[...trainChoices.values()].sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}))});
    }
    if(p==='/api/admin/booking-count' && req.method==='GET'){
      await auth(req,true);
      const total=db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n;
      const statuses=db.prepare('SELECT status,COUNT(*) AS n FROM bookings GROUP BY status').all();
      return send(res,200,{total,byStatus:Object.fromEntries(statuses.map(x=>[x.status,x.n]))});
    }
    // Permanently delete ONLY the explicitly confirmed PNR. Admin-only + CSRF.
    const singleBookingDelete=p.match(/^\/api\/admin\/tickets\/(SR[A-F0-9]{8})\/delete$/);
    if(singleBookingDelete && req.method==='POST'){
      const admin=await auth(req,true);csrf(req,admin);
      const pnr=singleBookingDelete[1],input=await body(req);
      if(input.confirm!==('DELETE '+pnr))fail(400,'Type the exact PNR to confirm this permanent deletion.');
      const reason=String(input.reason||'').replace(/[\x00-\x1F\x7F]/g,' ').trim();
      if(reason.length<3||reason.length>160)fail(400,'Provide a deletion reason (3-160 characters).');
      const expectedStatus=String(input.expectedStatus||'');
      if(!expectedStatus || expectedStatus.length>40)fail(400,'Booking status is missing. Refresh All Bookings.');
      let previousStatus;
      db.exec('BEGIN IMMEDIATE');
      try{
        const booking=getTicket(pnr);
        if(!booking)fail(404,'This booking was already deleted. Refresh All Bookings.');
        if(booking.status!==expectedStatus)fail(409,'This booking changed since the page loaded. Refresh All Bookings before deleting.');
        const removed=db.prepare('DELETE FROM bookings WHERE pnr=? AND status=?').run(pnr,expectedStatus).changes;
        if(removed!==1)fail(409,'Booking changed. No booking was deleted.');
        previousStatus=booking.status;
        // Keep the normal seat release and RAC/WL numbering rules.
        const currentTrain=train(booking.trainId,booking.date);
        if(booking.status==='Confirmed')promoteQueues(currentTrain,booking.date);
        else if(['RAC','Waitlisted'].includes(booking.status))renumberQueues(currentTrain,booking.date);
        audit(admin,'ADMIN DELETE SINGLE BOOKING: '+pnr+' ('+previousStatus+') | Reason: '+reason);
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true,deleted:1,pnr,previousStatus});
    }
    // Separate destructive admin tools. Never delete public bookings implicitly.
    const cleanupMatch=p.match(/^\/api\/admin\/clear-all-(timetable|eft)$/);
    if(cleanupMatch&&(req.method==='GET'||req.method==='POST')){
      const admin=await auth(req,true);
      const isTimetable=cleanupMatch[1]==='timetable';
      const tables=isTimetable?[
        'swift_timetable_calendar_v1','swift_train_schedules','swift_public_timetable_dates_v1',
        'swift_timetable_previews','swift_timetable_history_v1',
        'swift_timetable_publication_stages_v1','swift_timetable_publication_sources_v1',
        'swift_timetable_discord_v1'
      ]:['swift_onboard_eft_v1'];
      const snapshot=()=>{
        const counts=Object.fromEntries(tables.map(table=>[table,db.prepare('SELECT COUNT(*) AS n FROM '+table).get().n]));
        const activeBookings=db.prepare("SELECT COUNT(*) AS n FROM bookings WHERE date>=? AND status IN ('Pending','Confirmed','RAC','Waitlisted')").get(istToday()).n;
        const activeEfts=db.prepare('SELECT COUNT(*) AS n FROM swift_onboard_eft_v1 WHERE journey_date>=?').get(istToday()).n;
        const locks=isTimetable?db.prepare('SELECT COUNT(*) AS n FROM swift_journey_automation WHERE journey_date>=?').get(istToday()).n:0;
        return {total:Object.values(counts).reduce((a,b)=>a+b,0)+locks,counts,locks,activeBookings,activeEfts,revision:getCatalog().revision};
      };
      if(req.method==='GET')return send(res,200,snapshot());
      csrf(req,admin);
      const input=await body(req),phrase=isTimetable?'DELETE ALL TIMETABLE DATA':'DELETE ALL EFT';
      if(input.confirm!==phrase)fail(400,'Type '+phrase+' to confirm.');
      if(!Number.isSafeInteger(input.expectedCount)||input.expectedCount<0)fail(400,'Invalid cleanup count.');
      if(isTimetable&&(timetablePosting||timetableRendering||publicationDetectBusy||timetableImportBusy))fail(409,'Another timetable operation is running. Retry when it finishes.');
      let deleted=0;
      db.exec('BEGIN IMMEDIATE');
      try{
        const current=snapshot();
        if(input.expectedCount!==current.total||(isTimetable&&input.revision!==current.revision))fail(409,'Data changed. Open the cleanup confirmation again.');
        if(isTimetable&&(current.activeBookings||current.activeEfts))fail(409,'Resolve current/future bookings and EFT records first. No timetable data was deleted.');
        for(const table of tables)deleted+=db.prepare('DELETE FROM '+table).run().changes;
        if(isTimetable){
          // Preserve train catalog, base route/stop configuration, coach plans,
          // booking limits, manual regret and past chart history.
          deleted+=db.prepare('DELETE FROM swift_journey_automation WHERE journey_date>=?').run(istToday()).changes;
          db.prepare('UPDATE catalog SET revision=revision+1 WHERE id=1').run();
        }
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      audit(admin,'ADMIN CLEANUP: '+phrase+' • '+deleted+' records');
      return send(res,200,{ok:true,deleted,revision:getCatalog().revision});
    }
    // Delete a selected train's booking records only, across all pages.
    // Date scope is explicit; no wildcard or arbitrary search query is accepted.
    if(p==='/api/admin/bookings/delete-by-train'&&(req.method==='GET'||req.method==='POST')){
      const admin=await auth(req,true);
      const isWrite=req.method==='POST';
      if(isWrite)csrf(req,admin);
      const input=isWrite?await body(req):Object.fromEntries(url.searchParams);
      const trainId=String(input.trainId||'').trim(),date=String(input.date||'').trim();
      if(!trainId||trainId.length>50||!['date','all'].includes(input.scope)||(input.scope==='date'?!validDay(date):!!date))
        fail(400,'Select one train and an explicit journey date or all dates.');
      const where=input.scope==='date'?'train_id=? AND date=?':'train_id=?';
      const args=input.scope==='date'?[trainId,date]:[trainId];
      const snapshot=()=>{
        const hash=crypto.createHash('sha256');
        const statuses={},dates=new Set();
        let total=0;
        for(const row of db.prepare('SELECT pnr,date,status,body FROM bookings WHERE '+where+' ORDER BY pnr').iterate(...args)){
          hash.update(JSON.stringify([row.pnr,row.date,row.status,row.body])+'\n');
          total++;dates.add(row.date);statuses[row.status]=(statuses[row.status]||0)+1;
        }
        return {total,statuses,dates:[...dates].sort(),fingerprint:hash.digest('hex')};
      };
      const phrase='DELETE '+trainId+' '+(date||'ALL DATES');
      if(!isWrite){
        const data=snapshot();
        return send(res,200,{...data,trainId,trainName:train(trainId)?.name||trainId,date,scope:input.scope,phrase});
      }
      if(input.confirm!==phrase||!Number.isSafeInteger(input.expectedCount)||input.expectedCount<1||!/^[a-f0-9]{64}$/.test(String(input.fingerprint||'')))fail(400,'Review the exact train and scope before confirming deletion.');
      const reason=String(input.reason||'').replace(/[\x00-\x1F\x7F]/g,' ').trim();
      if(reason.length<3||reason.length>160)fail(400,'Provide a deletion reason (3–160 characters).');
      let deleted=0;
      db.exec('BEGIN IMMEDIATE');
      try{
        const current=snapshot();
        if(current.total!==input.expectedCount||current.fingerprint!==input.fingerprint)fail(409,'Selected bookings changed. Preview again. Nothing deleted.');
        deleted=db.prepare('DELETE FROM bookings WHERE '+where).run(...args).changes;
        if(deleted!==current.total)fail(409,'Booking count changed. Nothing deleted.');
        // Entire selected train/date queue is removed, so no remaining
        // passengers on that service need renumbering. Existing DELETE
        // triggers clear the booking's DM outbox/reminders.
        // Never reset chart/capacity locks, manual REGRET or EFT records here.
        audit(admin,'ADMIN DELETE TRAIN BOOKINGS: '+trainId+' / '+(date||'ALL DATES')+' • '+deleted+' tickets | Reason: '+reason);
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      return send(res,200,{ok:true,deleted,trainId,date,scope:input.scope});
    }

    if(p==='/api/admin/clear-all-bookings' && req.method==='POST'){
      const s=await auth(req,true);csrf(req,s);
      const data=await body(req);
      if(data.confirm!=='DELETE ALL BOOKINGS')fail(400,'Enter DELETE ALL BOOKINGS to confirm.');
      const expected=Number(data.expectedCount);
      if(!Number.isSafeInteger(expected)||expected<0)fail(400,'Invalid booking count.');
      db.exec('BEGIN IMMEDIATE');let deleted;
      try {
        const actual=db.prepare('SELECT COUNT(*) AS n FROM bookings').get().n;
        if(actual!==expected)fail(409,'Booking total changed. Refresh All Bookings and confirm again.');
        deleted=db.prepare('DELETE FROM bookings').run().changes;
        db.exec('COMMIT');
      }catch(error){db.exec('ROLLBACK');throw error;}
      audit(s,`ADMIN CLEANUP: permanently cleared ${deleted} booking records`);
      return send(res,200,{ok:true,deleted});
    }
    const bookingExport=p.match(/^\/api\/admin\/bookings\/export\.(pdf|xlsx)$/);
    if(bookingExport && req.method==='GET'){
      const s=await auth(req,true);
      const scope=url.searchParams.get('scope')==='all'?'all':'confirmed';
      const selection=scope==='confirmed' ? "WHERE status='Confirmed'" : '';
      const tickets=db.prepare(`SELECT body FROM bookings ${selection} ORDER BY date ASC,rowid ASC`).all()
        .map(x=>JSON.parse(x.body));
      const stamp=new Date().toISOString().slice(0,10);
      const filename=`SwiftRail-${scope==='confirmed'?'Confirmed':'All'}-Bookings-${stamp}.${bookingExport[1]}`;
      if(bookingExport[1]==='xlsx'){
        const result=bookingWorkbook(tickets,scope);
        audit(s,`Exported ${tickets.length} ${scope} tickets to Excel`);
        res.writeHead(200,{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition':`attachment; filename="${filename}"`,
          'Content-Length':result.byteLength,'Cache-Control':'private, no-store',
          'X-Content-Type-Options':'nosniff'});
        res.end(result);return true;
      }
      const {default:PDFDocument}=await import('pdfkit');
      const doc=new PDFDocument({size:'A4',margin:0,compress:true,
        info:{Title:`Swift Rail - ${scope} Booking Archive`,Author:'Swift Rail'}});
      const NAVY='#17365B',INK='#1B3553',MUTED='#5F7390',ORANGE='#EF752D',PALE='#F1F6FC',WHITE='#FFFFFF';
      const fmt=v=>String(v??'').replace(/[\x00-\x1F\x7F]/g,' ').slice(0,200);
      let page=0, y=0;
      const newPage=()=>{
        if(page)doc.addPage();page++;
        doc.rect(0,0,595.28,83).fill(NAVY);doc.rect(0,0,595.28,5).fill(ORANGE);
        doc.font('Helvetica-Bold').fontSize(21).fillColor(WHITE).text('SWIFT RAIL',34,22);
        doc.font('Helvetica').fontSize(9).fillColor('#D5E6FA')
          .text(`BOOKING ARCHIVE  /  ${scope==='confirmed'?'CONFIRMED ONLY':'ALL STATUS TYPES'}`,34,55);
        doc.font('Helvetica').fontSize(8).fillColor(MUTED)
          .text(`Generated: ${stamp}    •    ${tickets.length} records    •    Page ${page}`,34,811,{width:527});
        y=101;
      };
      const drawPair=(label,value,x,yy,width)=>{
        doc.font('Helvetica-Bold').fontSize(7).fillColor(MUTED).text(label.toUpperCase(),x,yy,{width,height:11});
        doc.font('Helvetica').fontSize(9).fillColor(INK)
          .text(fmt(value)||'—',x,yy+12,{width,height:19,ellipsis:true});
      };
      res.writeHead(200,{'Content-Type':'application/pdf',
        'Content-Disposition':`attachment; filename="${filename}"`,
        'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'});
      doc.on('error',error=>{console.warn('Swift Rail archive PDF error:',error.message);if(!res.destroyed)res.destroy(error);});
      doc.pipe(res);newPage();
      if(!tickets.length){
        doc.font('Helvetica-Bold').fontSize(16).fillColor(NAVY).text('No matching bookings',34,135);
        doc.font('Helvetica').fontSize(10).fillColor(MUTED).text('There are no bookings in this export scope.',34,172);
      }
      for(const b of tickets){
        const values=reportRow(b);
        const pairs=[
          [REPORT_HEADERS[0],values[0],REPORT_HEADERS[1],values[1]],
          [REPORT_HEADERS[2],values[2],REPORT_HEADERS[3],values[3]],
          [REPORT_HEADERS[4],values[4],REPORT_HEADERS[5],values[5]],
          [REPORT_HEADERS[6],values[6],REPORT_HEADERS[7],values[7]],
          ['Route',`${b.from||''} -> ${b.to||''}`,REPORT_HEADERS[10],values[10]],
          [REPORT_HEADERS[11],values[11],REPORT_HEADERS[12],values[12]],
          [REPORT_HEADERS[13],values[13],REPORT_HEADERS[14],values[14]],
          [REPORT_HEADERS[16],values[16],REPORT_HEADERS[17],values[17]],
          [REPORT_HEADERS[18],values[18],REPORT_HEADERS[19],values[19]],
          [REPORT_HEADERS[20],values[20],REPORT_HEADERS[21],values[21]],
          [REPORT_HEADERS[29],values[29], 'Seat Preference', values[18]],
          ['VIKALP opted',b.vikalpOpted?'Yes':'No','VIKALP transferred to',b.vikalpTransferredAt?b.trainName:'Not transferred'],
          [REPORT_HEADERS[22],values[22],REPORT_HEADERS[23],values[23]],
          [REPORT_HEADERS[24],values[24], 'Recorded age / gender (legacy)',`${values[25]} ${values[26]}`.trim()],
          ['Recorded citizenship / country (legacy)',`${values[27]} ${values[28]}`.trim(),REPORT_HEADERS[15],values[15]]
        ];
        const h=34+pairs.length*32+12;
        if(y+h>792)newPage();
        doc.roundedRect(33,y,529,h,11).fill(PALE);
        doc.roundedRect(33,y,529,34,10).fill('#DDE9F8');
        doc.font('Helvetica-Bold').fontSize(12).fillColor(NAVY)
          .text(fmt(b.pnr),48,y+10,{width:230});
        doc.font('Helvetica-Bold').fontSize(9)
          .fillColor(b.status==='Confirmed'?'#127B57':b.status==='Pending'?ORANGE:'#B54242')
          .text(fmt(b.status),386,y+11,{width:157,align:'right'});
        for(let i=0;i<pairs.length;i++){
          const yy=y+43+i*32;const z=pairs[i];
          drawPair(z[0],z[1],48,yy,233);drawPair(z[2],z[3],304,yy,239);
        }
        y+=h+13;
      }
      doc.end();
      audit(s,`Exported ${tickets.length} ${scope} tickets to PDF`);
      return true;
    }
    const remove=p.match(/^\/api\/admin\/remove-all-(trains|stations|destinations|faqs)$/);
    if(remove&&req.method==='POST'){
      const s=await auth(req,true);csrf(req,s);const data=await body(req),kind=remove[1],phrase=`REMOVE ALL ${kind.toUpperCase()}`;if(data.confirm!==phrase)fail(400,`Type ${phrase} to continue.`);
      if(['trains','stations'].includes(kind)&&hasCurrentEftAllocations())fail(409,'Current EFT berth allocations exist. Finish those journeys before removing all trains or stations.');
      // Catalog cleanup is independent of ticket history. A separate action
      // explicitly deletes booking records if the admin requests it.
      const current=getCatalog();
      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare('UPDATE catalog SET body=?,revision=revision+1 WHERE id=1')
          .run(JSON.stringify({...current,[kind]:[]}));
        if(kind==='trains'){
          db.prepare('DELETE FROM swift_timetable_calendar_v1').run();
          db.prepare('DELETE FROM swift_public_timetable_dates_v1').run();
          db.prepare('DELETE FROM swift_train_limits').run();
          db.prepare('DELETE FROM swift_train_coach_plans').run();db.prepare('DELETE FROM swift_train_stops').run();db.prepare('DELETE FROM swift_train_queues').run();db.prepare('DELETE FROM swift_train_schedules').run();
          db.prepare('DELETE FROM swift_coaches').run();
          db.prepare('DELETE FROM swift_manual_regret').run();
        }
        db.exec('COMMIT');
      } catch(error) {db.exec('ROLLBACK');throw error;}
      audit(s,`Removed all ${kind}; historical tickets retained`);
      return send(res,200,{ok:true,kind,historyPreserved:true});
    }
    const qrPDF=p.match(/^\/ticket-download\/(SR[A-F0-9]{8})\/([a-f0-9]{40})$/);
    if(qrPDF && req.method==='GET'){
      const b=getTicket(qrPDF[1]);
      if(!b||b.status!=='Confirmed')fail(404,'This confirmed ticket is no longer available.');
      const supplied=Buffer.from(qrPDF[2],'hex');
      const expected=Buffer.from(pdfShareToken(b),'hex');
      if(supplied.length!==expected.length || !crypto.timingSafeEqual(supplied,expected))
        fail(404,'Ticket link is invalid.');
      await pdf(res,b);return true;
    }
    const pnrGetMatch=p.match(/^\/api\/bookings\/(SR[A-F0-9]{8})$/);
    if(pnrGetMatch&&req.method==='GET'){
      const s=await auth(req),b=getTicket(pnrGetMatch[1]);
      if(!b||b.userId!==s.user.id)fail(404,'No matching ticket for your Discord account.');
      const t=train(b.trainId,b.date);
      const ctrl=t&&validDay(b.date)?journeyControl(t,b.date):null;
      const preparedAt=ctrl?.chart_at||b.chartPreparedAt||null;
      const dueMs=t&&validDay(b.date)?chartEpoch(t,b.date):NaN;
      return send(res,200,{
        ...b,
        chartStatus:preparedAt?'CHART PREPARED':'CHART NOT PREPARED',
        chartPreparedAt:preparedAt,
        chartDue:Number.isFinite(dueMs)?new Date(dueMs).toISOString():null,
        chartCheckedAt:new Date().toISOString()
      });
    }
    const pdfMatch=p.match(/^\/api\/bookings\/(SR[A-F0-9]{8})\/pdf$/);
    if(pdfMatch&&req.method==='GET'){const s=await auth(req),b=getTicket(pdfMatch[1]);if(!b||b.userId!==s.user.id)fail(404,'Ticket not found.');if(!['Confirmed','Rejected'].includes(b.status))fail(403,'PDF is available for confirmed or rejected bookings only.');if(b.status==='Rejected')await rejectedPdf(res,b);else await pdf(res,b);return true;}
    const updateMatch=p.match(/^\/api\/admin\/ticket-update\/(SR[A-F0-9]{8})$/);
    if(updateMatch&&req.method==='PATCH'){const s=await auth(req,true);csrf(req,s);const d=await body(req),b=getTicket(updateMatch[1]);if(!b)fail(404,'Ticket not found.');if(!['Rejected','Cancelled'].includes(d.status))fail(400,'Use manual confirmation to assign a seat.');b.status=d.status;b.seat=0;b.reason=String(d.reason||'Updated by staff').slice(0,160);update(b);promoteQueues(train(b.trainId,b.date),b.date);audit(s,`${b.status}: ${b.pnr}${b.status==='Rejected' ? ` | Reason: ${String(b.reason||'Rejected by staff').replace(/\s+/g,' ').trim().slice(0,160)}` : ''}`);return send(res,200,b);}

    // Live Roblox TTE Tablet API (/api/roblox/live-ttc/*)
    // Authenticated via private ROBLOX_BRIDGE_KEY (x-api-key header).
    // No inspector User ID allowlist: role assignment is controlled by the game's
    // own Ticket Checker role system.
    if(p.startsWith('/api/roblox/live-ttc/')){
      const expectedKey=String(env.ROBLOX_BRIDGE_KEY||'').trim();
      if(!expectedKey)fail(503,'Roblox bridge API key is not configured.');
      const providedKey=String(req.headers['x-api-key']||'').trim();
      const keyA=crypto.createHash('sha256').update(providedKey).digest();
      const keyB=crypto.createHash('sha256').update(expectedKey).digest();
      if(!providedKey||!crypto.timingSafeEqual(keyA,keyB))fail(401,'Invalid API key.');

      const matchTrainNumber=(list,rawNumber)=>{
        const num=String(rawNumber||'').trim();
        if(!num)return null;
        const exact=list.find(x=>String(x.id)===num);
        if(exact)return exact;
        const norm=num.replace(/^0+/,'');
        if(!norm)return null;
        const loose=list.filter(x=>String(x.id).replace(/^0+/,'')===norm);
        return loose.length===1?loose[0]:null;
      };
      const ttcServiceSummary=(t,date)=>{
        const pts=routePoints(t);
        const ctrl=journeyControl(t,date);
        return {
          trainNumber:String(t.id),
          trainName:String(t.name),
          date,
          from:String(t.from),
          to:String(t.to),
          departure:String(t.departure||''),
          stations:pts.map(pt=>({
            name:pt.station,
            code:pt.code||'',
            arrival:timeAt(t.departure,pt.offsetArrival),
            departure:timeAt(t.departure,pt.offsetDeparture)
          })),
          classes:plan(t).map(item=>item.code),
          chartStatus:ctrl?.chart_at?'CHART PREPARED':'CHART NOT PREPARED'
        };
      };

      if(p==='/api/roblox/live-ttc/access'&&req.method==='GET'){
        const inspectorId=String(url.searchParams.get('inspectorRobloxUserId')||'').trim();
        if(!/^-?\d{1,20}$/.test(inspectorId))fail(400,'Invalid inspector Roblox User ID.');
        return send(res,200,{ok:true,authorized:true,inspectorRobloxUserId:inspectorId});
      }

      if(p==='/api/roblox/live-ttc/trains'&&req.method==='GET'){
        const date=String(url.searchParams.get('date')||istToday());
        if(!validDay(date))fail(400,'Choose a valid journey date.');
        const scheduled=new Set(publicTrainsForDate(date).map(t=>t.id));
        const query=String(url.searchParams.get('q')||'').trim().toLowerCase();
        const current=getCatalog();
        const trains=current.trains.filter(t=>!query||String(t.id).toLowerCase().includes(query)||String(t.name).toLowerCase().includes(query)).map(t=>({
          trainNumber:String(t.id),trainName:String(t.name),id:String(t.id),name:String(t.name),active:!!t.active,scheduled:scheduled.has(t.id)
        }));
        return send(res,200,{ok:true,date,revision:current.revision,trains});
      }
      if(p==='/api/roblox/live-ttc/services'&&req.method==='GET'){
        const date=String(url.searchParams.get('date')||'').trim();
        const rawNumbers=String(url.searchParams.get('numbers')||'').trim();
        if(!validDay(date))fail(400,'Select a valid journey date.');
        const numbers=rawNumbers.split(',').map(x=>x.trim()).filter(Boolean).slice(0,300);
        if(!numbers.length)return send(res,200,{ok:true,date,services:publicTrainsForDate(date).map(t=>ttcServiceSummary(t,date)),revision:getCatalog().revision});
        const activeOnDate=publicTrainsForDate(date);
        const services=[];
        const seen=new Set();
        for(const num of numbers){
          const matched=matchTrainNumber(activeOnDate,num);
          if(matched&&!seen.has(matched.id)){
            seen.add(matched.id);
            services.push(ttcServiceSummary(matched,date));
          }
        }
        return send(res,200,{ok:true,date,services});
      }

      if(p==='/api/roblox/live-ttc/passengers'&&req.method==='GET'){
        const date=String(url.searchParams.get('date')||'').trim();
        const trainNumber=String(url.searchParams.get('trainNumber')||'').trim();
        if(!validDay(date)||!trainNumber)fail(400,'Provide trainNumber and valid date.');
        const activeOnDate=trainsForDate(date).filter(t=>t.active);
        const matched=matchTrainNumber(activeOnDate,trainNumber);
        if(!matched)fail(404,'No active published service found for this train and date.');
        const bookingRows=db.prepare("SELECT body FROM bookings WHERE train_id=? AND date=? AND status IN ('Confirmed','RAC','Waitlisted','Pending') ORDER BY rowid ASC")
          .all(matched.id,date)
          .map(r=>{try{return JSON.parse(r.body);}catch{return null;}})
          .filter(Boolean)
          .map(b=>({
            pnr:String(b.pnr||''),
            passenger:String(b.passenger||b.robloxUsername||''),
            username:String(b.robloxUsername||''),
            status:queueLabel(b,matched),
            from:String(b.from||matched.from),
            boardingAt:String(b.boardingAt||b.from||matched.from),
            to:String(b.to||matched.to),
            class:String(b.coach||''),
            coach:b.status==='Confirmed'?String(b.coachId||(b.coachNumber?String(b.coachNumber):'')):'',
            seat:b.status==='Confirmed'&&b.seat?String(b.seat):'',
            source:'BOOKING'
          }));
        const eftRows=db.prepare('SELECT body FROM swift_onboard_eft_v1 WHERE train_id=? AND journey_date=? ORDER BY rowid ASC')
          .all(matched.id,date)
          .map(r=>{try{return JSON.parse(r.body);}catch{return null;}})
          .filter(Boolean)
          .map(t=>({
            pnr:String(t.serial||''),
            passenger:String(t.username||''),
            username:String(t.username||''),
            status:'EFT (ONBOARD)',
            from:String(t.from||''),
            boardingAt:String(t.from||''),
            to:String(t.to||''),
            class:String(t.class||''),
            coach:String(t.coach||''),
            seat:t.seat?String(t.seat):'',
            source:'EFT'
          }));
        const rows=[...bookingRows,...eftRows];
        return send(res,200,{ok:true,service:ttcServiceSummary(matched,date),rows,total:rows.length});
      }

      if((p==='/api/roblox/live-ttc/issue'||p==='/api/roblox/live-ttc/issue-berth')&&req.method==='POST'){
        const input=await body(req);
        const date=String(input.date||'').trim();
        const trainNumber=String(input.trainNumber||'').trim();
        const fromStation=String(input.from||'').trim();
        const toStation=String(input.to||'').trim();
        const travelClass=String(input.class||'').trim();
        const passengerRobloxUserId=String(input.passengerRobloxUserId||'').trim();
        const passengerUsername=String(input.passengerUsername||'').trim();
        const inspectorRobloxUserId=String(input.inspectorRobloxUserId||'').trim();
        const inspectorName=clean(input.inspectorName||('TTE-'+inspectorRobloxUserId)).slice(0,40);
        if(!validDay(date)||!trainNumber)fail(400,'Valid trainNumber and date are required.');
        if(!/^\d{1,20}$/.test(passengerRobloxUserId)||Number(passengerRobloxUserId)<=0)fail(400,'Valid passenger Roblox User ID is required.');
        if(!/^[A-Za-z0-9_]{3,20}$/.test(passengerUsername))fail(400,'Valid passenger Roblox username is required.');
        if(!/^-?\d{1,20}$/.test(inspectorRobloxUserId))fail(400,'Valid inspector Roblox User ID is required.');
        const activeOnDate=publicTrainsForDate(date);
        const matched=matchTrainNumber(activeOnDate,trainNumber);
        if(!matched)fail(404,'No active published service found for this train and date.');
        const leg=routeLeg(matched,fromStation,toStation);
        if(!leg)fail(400,'Invalid From/To station order for this train.');
        if(!plan(matched).some(item=>item.code===travelClass))fail(400,'Selected class is not available on this train.');

        const mode=p.endsWith('/issue-berth');
        if(mode!== (input.allocateBerth===true))fail(400,'Use the correct EFT issuance endpoint for the selected mode.');
        const coachId=String(input.coach||'').trim(),seat=Number(input.seat||0);
        if(!mode&&(coachId||seat))fail(400,'Select berth allotment explicitly, or issue a fine-only EFT.');
        const physicalCoach=mode?classCoaches(matched,travelClass).find(x=>x.id===coachId):null;
        if(mode&&(!physicalCoach||!integer(seat,1,physicalCoach.seats)))fail(400,'Choose a valid coach and berth in the selected class.');
        const existingBookings=db.prepare("SELECT body FROM bookings WHERE train_id=? AND date=? AND status IN ('Confirmed','RAC','Waitlisted','Pending')")
          .all(matched.id,date)
          .map(r=>{try{return JSON.parse(r.body);}catch{return null;}})
          .filter(Boolean);
        if(existingBookings.some(b=>String(b.robloxUsername||'').trim().toLowerCase()===passengerUsername.toLowerCase())){
          fail(409,'Passenger already has an active reservation on this train and date.');
        }

        let ticket,duplicate=false;
        db.exec('BEGIN IMMEDIATE');
        try{
          const existing=db.prepare('SELECT body FROM swift_onboard_eft_v1 WHERE train_id=? AND journey_date=? AND passenger_roblox_id=?')
            .get(matched.id,date,passengerRobloxUserId);
          if(existing){
            ticket=JSON.parse(existing.body);
            if(Boolean(ticket.coach)!==mode||(mode&&(ticket.coach!==coachId||Number(ticket.seat)!==seat||ticket.from!==leg.from||ticket.to!==leg.to||ticket.class!==travelClass)))fail(409,'An EFT already exists for this passenger and service. Existing allocation unchanged.');
            duplicate=true;
          }else{
            if(mode&&occupied(matched,date,travelClass,leg.from,leg.to).get(coachId)?.has(seat))fail(409,'Berth already occupied for this journey segment. Refresh Seat Map and choose another berth.');
            const serial='EFT-'+crypto.randomBytes(4).toString('hex').toUpperCase();
            const nowIso=new Date().toISOString();
            ticket={
              serial,
              pnr:serial,
              username:passengerUsername,
              passenger:passengerUsername,
              trainNumber:String(matched.id),
              trainName:String(matched.name),
              date,
              from:leg.from,
              to:leg.to,
              class:travelClass,
              departure:leg.departure,
              issuedBy:inspectorName,
              issuedAt:nowIso,
              fare:'0.00',
              status:'ONBOARD EFT',
              reason:String(input.reason||'Without Ticket').slice(0,80),
              coach:mode?coachId:'',
              seat:mode?seat:''

            };
            db.prepare('INSERT INTO swift_onboard_eft_v1(serial,train_id,journey_date,passenger_roblox_id,passenger_username,body,created_at) VALUES(?,?,?,?,?,?,?)')
              .run(serial,matched.id,date,passengerRobloxUserId,passengerUsername,JSON.stringify(ticket),nowIso);
            audit({user:{id:'ROBLOX:'+inspectorRobloxUserId}},'Onboard EFT issued '+serial+' • '+matched.id+' / '+date+' for @'+passengerUsername);
          }
          db.exec('COMMIT');
        }catch(error){db.exec('ROLLBACK');throw error;}
        return send(res,200,{ok:true,duplicate,ticket});
      }

      fail(404,'Unknown live TTC endpoint.');
    }

    return false;
  }
  // Register ONLY /myticket in each scope; never bulk-replace other commands.
  async function syncMyTicketCommand(){
    if(!env.DISCORD_BOT_TOKEN||!snowflake(env.DISCORD_CLIENT_ID))return;
    const base='/applications/'+env.DISCORD_CLIENT_ID;
    const def={name:'myticket',description:'View your private Swift Rail ticket and live status',type:1,options:[{type:3,name:'pnr',description:'Optional PNR; leave blank for latest ticket',required:false,min_length:10,max_length:10}]};
    const scopes=[{label:'GLOBAL (server and bot DM)',route:base+'/commands',payload:{...def,integration_types:[0],contexts:[0,1]}}];
    if(snowflake(env.DISCORD_GUILD_ID))scopes.push({label:'GUILD (Swift Rail server)',route:base+'/guilds/'+env.DISCORD_GUILD_ID+'/commands',payload:def});
    for(const scope of scopes){
      try{
        const cmd=await dmRequest(scope.route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(scope.payload)});
        if(!cmd.id||cmd.name!=='myticket')throw Error('Unexpected command response');
        console.info('Swift Rail /myticket registered: '+scope.label+' • '+cmd.id);
      }catch(error){
        console.warn('Swift Rail /myticket sync failed: '+scope.label+' • '+(error.status?'HTTP '+error.status:'network/configuration error')+(error.discordCode?' / '+error.discordCode:''));
      }
    }
  }
  db.prepare("UPDATE swift_reschedule_notice_v1 SET status='uncertain' WHERE status='sending'").run();
  // Recover interrupted rendering safely; never blindly resend an ambiguous Discord upload.
  db.prepare("UPDATE swift_timetable_discord_v1 SET status='pending' WHERE status='rendering'").run();
  db.prepare("UPDATE swift_timetable_discord_v1 SET status='uncertain',detail='Interrupted during Discord upload; check the channel before taking further action.' WHERE status='sending'").run();
  const timetableDiscordTimer=setInterval(()=>void tickTimetableDiscord().catch(e=>console.warn('Swift timetable announcement:',e.message)),5000);timetableDiscordTimer.unref?.();
  let timetableImportBusy=false;
  const automationTimer=setInterval(automationTick,10000);automationTimer.unref?.();
  const automationInitial=setTimeout(automationTick,1000);automationInitial.unref?.();
  const commandSyncTimer=setTimeout(()=>{void syncMyTicketCommand();},3000);
  commandSyncTimer.unref?.();
  try{
    dmSetup();
    if(dmEnabled()){
      const timer=setInterval(()=>{void dmTick();},5000);timer.unref?.();
      const initial=setTimeout(()=>{void dmTick();},2000);initial.unref?.();
      console.info('Swift Rail V23: private ticket DM worker enabled; automated reservations and chart preparation active.');
    }
  }catch(error){console.warn('Swift Rail DM worker unavailable:',error.name||'Error');}
  return {isOpen,handle,interaction,notify};
}
