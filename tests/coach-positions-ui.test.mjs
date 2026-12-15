import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../public/coach-positions.js',import.meta.url),'utf8');
test('coach position script is explicitly allowed by the server and loaded by the dashboard',()=>{
  const server=fs.readFileSync(new URL('../server.mjs',import.meta.url),'utf8');
  const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(server,/'\/coach-positions\.js':\s*'coach-positions\.js'/);
  assert.match(html,/<script src="\/coach-positions\.js\?v=38" defer><\/script>/);
  assert.match(html,/id="coachPositionsButton"/);
});
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.className='';this.textContent='';this.value='';this.dataset={};this.attrs={};this.events={};this.scrollWidth=1000;this.clientWidth=400;this.scrollLeft=0;}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  addEventListener(name,fn){(this.events[name]??=[]).push(fn);}
  setAttribute(name,value){this.attrs[name]=String(value);}
  click(){this.fire('click');}
  fire(name){for(const f of this.events[name]||[])f();}
  attachShadow(){this.shadowRoot=new Element('shadow-root');return this.shadowRoot;}
  showModal(){this.open=true;}
  close(){this.open=false;this.fire('close');}
  querySelector(selector){return this.all(node=>node.className.split(' ').includes(selector.slice(1)))[0];}
  all(predicate){return [...(predicate(this)?[this]:[]),...this.children.flatMap(c=>c.all(predicate))];}
  scrollIntoView(){this.scrolled=true;}
  scrollBy(options){this.scrollLeft+=options.left;this.fire('scroll');}
  scrollTo(options){this.scrollLeft=options.left;this.fire('scroll');}
}
test('opening, rendering and selecting a live rake uses HCPV, coach order and both engines',async()=>{
  const launch=new Element('button'),date=new Element('input'),body=new Element('body');date.value='2099-01-01';
  const trains=[{id:'22221',name:'Rajdhani Express',from:'Walton',to:'Milindagar',departure:'10:00',pushPull:true,coaches:[{id:'EOG1',code:'EOG',name:'Power car',passenger:false},{id:'B1',code:'3A',name:'AC 3 Tier',passenger:true},{id:'SCBP1',code:'SCBP',name:'Parcel van',passenger:false}]}];
  let calls=0,fetchURL='',timer=0;
  const document={documentElement:{dataset:{theme:'dark'}},getElementById:id=>id==='coachPositionsButton'?launch:id==='date'?date:null,createElement:t=>new Element(t),body,hidden:false};
  const context=vm.createContext({document,URLSearchParams,Date,console,setInterval:()=>++timer,clearInterval:()=>{},fetch:async url=>{calls++;fetchURL=url;return {ok:true,json:async()=>({trains,updatedAt:'2099-01-01T12:00:00Z'})};}});
  vm.runInContext(source,context);launch.click();await new Promise(resolve=>setImmediate(resolve));
  const host=body.children[0],shadow=host.shadowRoot;
  assert.ok(shadow,'the viewer uses an isolated shadow root');
  const [stylesheet,dialog]=shadow.children;
  assert.equal(stylesheet.tag,'style');
  assert.match(stylesheet.textContent,/sr-cp-vehicle[\s\S]*sr-cp-windows/);
  assert.match(stylesheet.textContent,/background:#ff9a4c/);
  assert.equal(dialog.dataset.theme,'dark');
  assert.equal(dialog.open,true);assert.equal(calls,1);assert.match(fetchURL,/date=2099-01-01/);
  const vehicles=dialog.all(n=>!!n.dataset.vehicleId);
  assert.deepEqual(vehicles.map(v=>v.dataset.vehicleId),['locomotive-front','EOG1','B1','HCPV1','locomotive-rear']);
  assert.equal(vehicles[2].attrs['aria-pressed'],'true');
  assert.equal(vehicles[3].querySelector('.sr-cp-loading-door')!==undefined,true);
  assert.equal(vehicles[2].querySelector('.sr-cp-windows').children.length,8);
  vehicles[3].click();
  assert.equal(vehicles[3].attrs['aria-pressed'],'true');
  assert.equal(vehicles[2].attrs['aria-pressed'],'false');
  const jump=dialog.all(n=>n.attrs['aria-label']==='Find coach')[0];
  jump.value='B1';jump.fire('change');
  assert.equal(vehicles[2].scrolled,true);
  dialog.querySelector('.sr-cp-button').click();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls,2);assert.equal(vehicles[2].attrs['aria-pressed'],'true');
  dialog.querySelector('.sr-cp-close').click();assert.equal(dialog.open,false);
});
