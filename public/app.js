'use strict';
const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const classes = {
  SL:'Sleeper (SL)', '3A':'AC 3 Tier (3A)', '3E':'AC 3 Tier Economy (3E)',
  '2A':'AC 2 Tier (2A)', '1A':'AC First Class (1A)',
  CC:'AC Chair Car (CC)', EC:'Executive Chair Car (EC)',
  '2S':'Second Sitting (2S)',EA:'Anubhuti (EA)',FC:'First Class (FC)',
  EV:'AC Vistadome (EV)',VS:'Non-AC Vistadome (VS)',
  GR3A:'Garib Rath AC 3 Tier (3A / G)',GRCC:'Garib Rath Chair Car (CC / J)'
};
const quotas = {GN:'General',TQ:'Tatkal',DP:'Duty Pass / Staff'};
const sleepPrefs = ['No preference','Lower','Middle','Upper','Side Lower','Side Upper'];
const sitPrefs = ['No preference','Window','Aisle'];
const prefs = {
  SL:sleepPrefs,'3A':sleepPrefs,'3E':sleepPrefs,GR3A:[...sleepPrefs,'Side Middle'],
  '2A':['No preference','Lower','Upper','Side Lower','Side Upper'],
  '1A':['No preference','Lower','Upper','Cabin','Coupe'],
  CC:sitPrefs,EC:sitPrefs,'2S':['No preference','Window','Middle','Aisle'],
  EA:sitPrefs,FC:['No preference','Cabin','Coupe','Window'],EV:sitPrefs,
  VS:sitPrefs,GRCC:sitPrefs
};
let catalog=structuredClone(SWIFT_DEFAULT),me={user:null,configured:false},online=false,tickets=[],results=[],activeTicket=null,adminTab='overview',toastTimer;
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4500)}
async function api(url,method='GET',data){const r=await fetch(url,{method,headers:{'Content-Type':'application/json','X-CSRF-Token':me.csrf||''},body:data===undefined?undefined:JSON.stringify(data)});let value;try{value=await r.json()}catch{throw Error('Server is unavailable. Start Swift Rail with npm start.')}if(!r.ok)throw Error(value.error||'Request failed');return value}
const safe=fn=>(...args)=>{try{return Promise.resolve(fn(...args)).catch(e=>toast(e.message))}catch(e){toast(e.message)}};
function theme(value){document.documentElement.dataset.theme=value;$('themeToggle').textContent=value==='dark'?'☀':'☾';$('themeToggle').setAttribute('aria-label','Switch to '+(value==='dark'?'light':'dark')+' mode');document.querySelector('meta[name="theme-color"]').content=value==='dark'?'#101729':'#21366b'}
let initialTheme='light';try{initialTheme=localStorage.getItem('swift.theme')||'light'}catch{}theme(initialTheme);$('themeToggle').onclick=()=>{const value=document.documentElement.dataset.theme==='dark'?'light':'dark';theme(value);try{localStorage.setItem('swift.theme',value)}catch{}};
const day=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10),dateText=d=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),duration=m=>Math.floor(m/60)+'h '+m%60+'m';
$('date').value=day(new Date());$('date').min=$('date').value;$('date').max=day(new Date(Date.now()+90*86400000));
function arrival(t){const [h,m]=t.departure.split(':').map(Number),n=h*60+m+t.minutes;return String(Math.floor(n/60)%24).padStart(2,'0')+':'+String(n%60).padStart(2,'0')+(n>=1440?' +1 day':'')}
function imageSafe(v){return typeof v==='string'&&(v===''||/^https:\/\/[^\s<>"']{1,2000}$/.test(v)||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)&&v.length<=1100000)}
function applyCatalog(){catalog.faqs??=structuredClone(SWIFT_DEFAULT.faqs);const faqList=document.querySelector('.faq-list');if(faqList)faqList.innerHTML=catalog.faqs.map((f,i)=>'<details class="faq-item"><summary><span class="faq-number">'+String(i+1).padStart(2,'0')+'</span><span>'+esc(f.question)+'</span><b aria-hidden="true">+</b></summary><div class="faq-answer"><p>'+esc(f.answer)+'</p></div></details>').join('');const s=catalog.settings;document.title=s.brand+' — Virtual Railway';document.querySelectorAll('.brand').forEach(el=>{el.replaceChildren();const icon=document.createElement('span');icon.className='brand-icon';if(s.logoImage&&imageSafe(s.logoImage)){const img=document.createElement('img');img.src=s.logoImage;img.alt=s.brand+' server logo';img.className='server-logo';icon.append(img);icon.classList.add('has-logo')}else icon.textContent='▥';el.append(icon,document.createTextNode(s.brand))});$('announcement').textContent=s.announcement;document.querySelector('.hero h1').replaceChildren(document.createTextNode(s.headline));document.querySelector('.hero-copy>p').textContent=s.description;document.querySelector('.hero-copy .eyebrow').textContent=s.eyebrow;document.querySelector('#journeys h2').textContent=s.journeyHeading;document.querySelector('#journeys .section-heading p').textContent=s.journeySubtitle;document.querySelector('.footer-note>p').textContent=s.footerText;const art=document.querySelector('.hero-art');art.classList.toggle('custom-image',!!s.heroImage&&imageSafe(s.heroImage));art.style.backgroundImage=s.heroImage&&imageSafe(s.heroImage)?'url("'+s.heroImage+'")':'';$('stations').innerHTML=catalog.stations.map(st=>'<option value="'+esc(st.name)+'">').join('');document.querySelector('.destination-grid').innerHTML=catalog.destinations.map((d,i)=>'<button class="destination '+esc(d.style)+'" data-route-index="'+i+'"><span class="destination-scene">↗</span><span class="destination-top">'+esc(d.tag)+' <b>↗</b></span><span class="destination-bottom"><small>FROM '+esc(d.from).toUpperCase()+' TO</small><strong>'+esc(d.title)+'</strong><span>'+esc(d.subtitle)+'</span></span></button>').join('');document.querySelectorAll('[data-route-index]').forEach(b=>{const d=catalog.destinations[Number(b.dataset.routeIndex)];if(d.image&&imageSafe(d.image)){b.style.backgroundImage='url("'+d.image+'")';b.classList.add('has-image')}b.onclick=()=>{$('from').value=d.from;$('to').value=d.to;hints();$('searchForm').requestSubmit()}});hints();if(results.length){const previous=results[0];results=catalog.trains.filter(t=>t.active&&t.from===previous.from&&t.to===previous.to).map(t=>({...t,date:previous.date,quota:previous.quota}));if(online)refreshAvailability().catch(e=>toast(e.message));else renderResults()}}
function hints(){['from','to'].forEach(id=>{const s=catalog.stations.find(s=>s.name===$(id).value);$(id+'Code').textContent=s?s.code+' · '+s.fullName:'Select a station'})}
['from','to'].forEach(id=>$(id).oninput=hints);$('swap').onclick=()=>{[$('from').value,$('to').value]=[$('to').value,$('from').value];hints()};
function open(html,title='SWIFT RAIL'){const modal=$('modal');modal.classList.remove('admin-dialog');$('modalEyebrow').textContent=title;$('modalContent').innerHTML=html;if(!modal.open)modal.showModal()}
$('closeModal').onclick=()=>$('modal').close();$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=$('modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('modal').close()}});
// Discord sign-in must never depend on the catalog or ticket API loading.
// /auth/discord is the server's real OAuth entry point and performs its own
// configuration checks, returning a meaningful error if OAuth is unavailable.
function signIn(){
  if(location.protocol==='file:'){
    open('<h2>Discord sign-in requires the live Swift Rail website.</h2><p>Open the deployed website to sign in with Discord.</p>','DISCORD SIGN-IN');
    return;
  }
  location.assign('/auth/discord');
}
$('loginButton').onclick=safe(async()=>{if(!me.user)return signIn();open('<h2>'+esc(me.user.displayName)+'</h2><p>Signed in as @'+esc(me.user.username)+'</p><button class="secondary" id="logout">Sign out</button>');$('logout').onclick=safe(async()=>{await api('/auth/logout','POST',{});location.reload()})});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=safe(async()=>{if(b.dataset.view==='pnr')pnrForm();else if(b.dataset.view==='bookings')await myTickets();else $('from').focus()}));
let searchSequence=0;
$('searchForm').onsubmit=safe(async e=>{e.preventDefault();const from=catalog.stations.find(s=>s.name.toLowerCase()===$('from').value.trim().toLowerCase()),to=catalog.stations.find(s=>s.name.toLowerCase()===$('to').value.trim().toLowerCase());if(!from||!to||from.name===to.name)return toast('Choose two different stations from the list.');if(!$('date').checkValidity())return $('date').reportValidity();const sequence=++searchSequence,date=$('date').value,quota=$('quota').value;results=catalog.trains.filter(t=>t.active&&t.from===from.name&&t.to===to.name).map(t=>({...t,date,quota}));$('results').hidden=false;$('resultsTitle').textContent=from.name+' → '+to.name;$('resultsMeta').textContent=dateText(date)+' · '+quotas[quota]+' · '+results.length+' services · Choose your coach below';if(online){$('trainList').innerHTML='<div class="availability-loading"><span></span> Checking coach availability…</div>';try{const data=await api('/api/availability?date='+encodeURIComponent(date));if(sequence!==searchSequence)return;results=results.map(t=>({...t,available:data.trains.find(r=>r.trainId===t.id)?.coaches||{}}))}catch(error){if(sequence!==searchSequence)return;results=results.map(t=>({...t,availabilityError:true}));toast(error.message)}}if(sequence!==searchSequence)return;renderResults();$('results').scrollIntoView({behavior:'smooth'})});
async function refreshAvailability(){if(!online||!results.length)return;const data=await api('/api/availability?date='+encodeURIComponent(results[0].date));results=results.map(t=>({...t,availabilityError:false,available:data.trains.find(r=>r.trainId===t.id)?.coaches||{}}));renderResults()}
function renderResults(){const sorted=[...results].sort((a,b)=>$('sort').value==='duration'?a.minutes-b.minutes:$('sort').value==='name'?a.name.localeCompare(b.name):a.departure.localeCompare(b.departure));$('trainList').innerHTML=sorted.map((t,i)=>'<article class="train-card" style="--card-index:'+i+'"><div class="train-topline"><div class="train-identity"><span class="train-number">'+esc(t.id)+'</span><h3>'+esc(t.name)+'</h3></div><span class="train-quota">'+esc(quotas[t.quota])+' · Free virtual journey</span></div><div class="train-times"><div><strong>'+t.departure+'</strong><small>'+esc(t.from)+'</small></div><div class="duration">'+duration(t.minutes)+' · Direct</div><div><strong>'+arrival(t)+'</strong><small>'+esc(t.to)+'</small></div></div><div class="coach-strip">'+t.classes.filter(code=>Object.hasOwn(classes,code)).map(code=>{const seats=online?t.available?.[code]:t.capacity,known=Number.isInteger(seats)&&!t.availabilityError,full=known&&seats<=0;return '<button class="coach-tile '+(full?'coach-full':'')+'" data-reserve="'+i+'" data-coach="'+code+'" '+(full||!known?'disabled':'')+'><span class="coach-class">'+esc(classes[code])+'</span><strong class="coach-seats">'+(!known?'Unavailable':full?'FULL':(online?'AVAILABLE ':'DEMO · ')+seats)+'</strong><span class="coach-action">'+(!known?'Search again':full?'Try another coach':'Book Now ↗')+'</span></button>'}).join('')+'</div><div class="train-card-note">'+(online?'Live virtual inventory · Availability is confirmed when you reserve.':'Preview inventory only · Start the server for live availability and bookings.')+'</div></article>').join('')||'<div class="empty-state">No service matches this route. Try another destination.</div>';$('trainList').querySelectorAll('[data-reserve]').forEach(b=>b.onclick=()=>bookingForm({...sorted[Number(b.dataset.reserve)],coach:b.dataset.coach}))}

$('sort').onchange=renderResults;
// Passenger booking wizard: details -> captcha -> clearly simulated payment.
const wizardStyle = document.createElement('style');
wizardStyle.textContent = `
  .srw-steps{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 20px}
  .srw-step{border-radius:99px;background:#edf1f9;color:#45617c;padding:8px 12px;font:700 12px system-ui}
  .srw-step.active{background:#183965;color:white}
  .srw-step.passed{background:#d8f5e5;color:#176542}
  .srw-note{padding:11px 13px;border-radius:10px;background:#fff0de;border:1px solid #edd4b7;color:#754415;margin:10px 0}
  .srw-captcha{display:flex;align-items:center;justify-content:center;min-height:72px;margin:12px 0;
    border:2px dashed #b9b2ae;border-radius:12px;background:repeating-linear-gradient(120deg,#fff1d8,#fff1d8 10px,#fce8d0 12px);
    color:#173c65;font:900 29px ui-monospace,monospace;letter-spacing:9px;user-select:none;transform:skew(-3deg)}
  .srw-pay{display:grid;gap:9px;margin:18px 0}
  .srw-pay label{display:flex;align-items:center;gap:10px;padding:13px;border:1px solid #e9c49f;
    border-radius:11px;background:#fff2df;font-weight:650;cursor:pointer}
  .srw-pay input{width:auto!important;accent-color:#e27335}
  .srw-progress{height:7px;border-radius:20px;background:#e8d6c5;overflow:hidden;margin:13px 0}
  .srw-progress span{display:block;background:linear-gradient(90deg,#163965,#f0772b);height:100%;width:5%;animation:srwload 1.1s ease forwards}
  @keyframes srwload{to{width:100%}}
  @media(prefers-reduced-motion:reduce){.srw-progress span{animation:none;width:100%}}
`;
document.head.append(wizardStyle);

function bookingForm(t) {
  if (!me.user) return signIn();
  if (t.quota === 'DP' && !me.staff) {
    return toast('Duty Pass requires the staff role or Administrator permission.');
  }

  const details = {
    trainId:t.id, date:t.date, coach:t.coach, quota:t.quota,
    discordUsername:me.user.username
  };
  let challenge = null;
  let answer = '';
  const title = `<h2>Book Now • ${esc(t.name)}</h2><p>${esc(t.from)} → ${esc(t.to)} · ${dateText(t.date)} · ${esc(classes[t.coach]||t.coach)}</p>`;
  const steps = active => '<div class="srw-steps" aria-label="Booking steps">' +
    ['Passenger details','Verification','Demo payment'].map((name,index) =>
      `<span class="srw-step ${index+1===active?'active':index+1<active?'passed':''}">${index+1}. ${name}</span>`
    ).join('') + '</div>';

  function passengerStep() {
    open(title + steps(1) + `
      <form id="srwDetails">
        <div class="modal-input"><label for="srwPassenger">PASSENGER DISPLAY NAME</label>
          <input id="srwPassenger" minlength="2" maxlength="40" required value="${esc(details.passenger||'')}"></div>
        <div class="modal-grid">
          <div class="modal-input"><label for="srwAge">AGE</label>
            <input id="srwAge" type="number" min="1" max="120" required value="${esc(details.age??'')}"></div>
          <div class="modal-input"><label for="srwGender">GENDER</label>
            <select id="srwGender" required>${['Male','Female','Other','Prefer not to say'].map(g=>`<option value="${esc(g)}" ${details.gender===g?'selected':''}>${esc(g)}</option>`).join('')}</select></div>
        </div>
        <div class="modal-grid">
          <div class="modal-input"><label for="srwCitizenship">CITIZENSHIP</label>
            <select id="srwCitizenship" required>${['Indian','Other','Prefer not to say'].map(g=>`<option value="${esc(g)}" ${details.citizenship===g?'selected':''}>${esc(g)}</option>`).join('')}</select></div>
          <div class="modal-input"><label for="srwRoblox">ROBLOX USERNAME</label>
            <input id="srwRoblox" maxlength="20" required autocapitalize="none" spellcheck="false" value="${esc(details.robloxUsername||'')}"></div>
        </div>
        <div class="modal-grid">
          <div class="modal-input"><label for="srwDiscord">DISCORD USERNAME</label><input id="srwDiscord" value="${esc(me.user.username)}" readonly></div>
          <div class="modal-input"><label for="srwPreference">SEAT / BERTH PREFERENCE</label>
            <select id="srwPreference">${(prefs[t.coach]||['No preference']).map(p=>`<option ${p===details.preference?'selected':''}>${esc(p)}</option>`).join('')}</select></div>
        </div>
        <p class="srw-note">Only age, gender and citizenship category are requested—never an ID number, address or banking information. All journeys are virtual.</p>
        <button type="submit" class="primary full">Next • Verification →</button>
      </form>`, 'PASSENGER DETAILS');
    $('srwDetails').onsubmit = safe(async e => {
      e.preventDefault();
      details.passenger = $('srwPassenger').value.trim();
      details.age = Number($('srwAge').value);
      details.gender = $('srwGender').value;
      details.citizenship = $('srwCitizenship').value;
      const robloxInput = $('srwRoblox');
      const cleanRobloxUsername = robloxInput.value.replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(cleanRobloxUsername)) {
        robloxInput.focus();
        toast('Enter a Roblox username with 3–20 letters, numbers or underscores; no spaces.');
        return;
      }
      robloxInput.value = cleanRobloxUsername;
      details.robloxUsername = cleanRobloxUsername;
      details.preference = $('srwPreference').value;
      await verificationStep();
    });
  }

  async function verificationStep(reload = true) {
    if (reload || !challenge) challenge = await api('/api/booking-captcha');
    open(title + steps(2) + `
      <p>Enter the characters shown below. This is Swift Rail's own demonstration verification, not an official IRCTC captcha.</p>
      <div class="srw-captcha" aria-label="Captcha characters">${esc(challenge.captchaText)}</div>
      <form id="srwCaptchaForm">
        <div class="modal-input"><label for="srwCaptchaAnswer">CAPTCHA CHARACTERS</label>
          <input id="srwCaptchaAnswer" required autocomplete="off" maxlength="6" minlength="6" placeholder="Enter 6 characters" style="text-transform:uppercase"></div>
        <div class="ticket-actions"><button type="button" class="secondary" id="srwNewCaptcha">↻ New Captcha</button>
          <button type="button" class="secondary" id="srwBackDetails">← Back</button>
          <button type="submit" class="primary">Next • Demo Payment →</button></div>
      </form>`, 'HUMAN VERIFICATION');
    $('srwNewCaptcha').onclick = safe(() => verificationStep(true));
    $('srwBackDetails').onclick = passengerStep;
    $('srwCaptchaForm').onsubmit = safe(e => {
      e.preventDefault();
      answer = $('srwCaptchaAnswer').value.trim().toUpperCase();
      paymentStep();
    });
  }

  function paymentStep() {
    open(title + steps(3) + `
      <div class="srw-note"><strong>DEMO CHECKOUT — ₹0.00</strong><p>This is a simulation for Roblox roleplay. No money moves and no real payment details are accepted.</p></div>
      <form id="srwPaymentForm">
        <div class="srw-pay">
          <label><input type="radio" name="srwMethod" value="DEMO_UPI" checked> ◈ Demo UPI animation</label>
          <label><input type="radio" name="srwMethod" value="DEMO_WALLET"> ◉ Demo Wallet animation</label>
          <label><input type="radio" name="srwMethod" value="DEMO_CARD"> ▣ Demo Card animation (no card number)</label>
        </div>
        <div id="srwPayProgress" role="status" aria-live="polite"></div>
        <div class="ticket-actions"><button type="button" class="secondary" id="srwBackCaptcha">← Back</button>
          <button id="srwPayNow" type="submit" class="primary">Book Now • Complete Demo Checkout →</button></div>
      </form>`, 'DEMO PAYMENT');
    $('srwBackCaptcha').onclick = safe(() => verificationStep(false));
    $('srwPaymentForm').onsubmit = safe(async e => {
      e.preventDefault();
      const button = $('srwPayNow');
      if (button.disabled) return;
      button.disabled = true;
      const progress = $('srwPayProgress');
      progress.innerHTML = '<p>Simulating secure checkout… no real payment is taking place.</p><div class="srw-progress"><span></span></div>';
      try {
        const demo = await api('/api/mock-payment', 'POST', {
          captchaId:challenge.captchaId,
          captchaAnswer:answer,
          method:new FormData($('srwPaymentForm')).get('srwMethod')
        });
        await new Promise(resolve => setTimeout(resolve, 1100));
        const booked = await api('/api/bookings', 'POST', {
          ...details, paymentToken:demo.paymentToken
        });
        try { await loadTickets(); } catch (err) { console.warn('Ticket refresh:', err); }
        try { await refreshAvailability(); } catch (err) { console.warn('Availability refresh:', err); }
        showTicket(booked, true);
        toast('Booking submitted. Available seats are confirmed automatically.');
      } catch (err) {
        progress.replaceChildren();
        if (/captcha/i.test(err.message)) {
          toast(err.message);
          await verificationStep(true);
        } else {
          toast(err.message);
        }
      } finally {
        button.disabled = false;
      }
    });
  }

  passengerStep();
}

async function loadTickets(){tickets=me.user?await api('/api/bookings'):[];$('ticketCount').textContent=tickets.filter(t=>['Pending','Confirmed'].includes(t.status)).length}
function ticketMarkup(t){return '<div class="ticket-box"><div class="eyebrow">VIRTUAL PNR · '+esc(t.status).toUpperCase()+'</div><div class="pnr-code">'+esc(t.pnr)+'</div>'+[['Passenger',t.passenger],['Roblox',t.robloxUsername],['Discord','@'+t.discordUsername],['Train',t.trainId+' · '+t.trainName],['Journey',t.from+' → '+t.to],['Date',dateText(t.date)],['Time',t.departure+' → '+arrival(t)],['Coach / Quota',classes[t.coach]+' / '+quotas[t.quota]],['Coach / Seat',t.status==='Confirmed'?(t.coachId||'Coach '+(t.coachNumber||1))+' / '+t.seat:'Awaiting staff allocation'],['Berth / Seat Type',t.status==='Confirmed'?(t.berthType||'Refer to staff chart'):'Not yet assigned'],['Requested preference',t.preference],['Total','Free virtual ticket']].map(([k,v])=>'<div class="ticket-row"><span>'+esc(k)+'</span><span>'+esc(v)+'</span></div>').join('')+'</div>'}
function showTicket(t, fresh = false) {
  activeTicket = t;
  const confirmed = t.status === 'Confirmed';
  const pdfButton = confirmed ? '<button class="primary" id="download">Download PDF ↓</button>' : '';
  const pendingMessage = t.status === 'Pending'
    ? '<p class="srw-note">Your existing reservation is pending chart preparation or staff action. PDF download will appear after confirmation.</p>'
    : '';
  open(
    '<h2>' + (fresh && !confirmed ? 'Booking request received.' : confirmed ? 'Your confirmed Swift Rail ticket' : 'Your virtual ticket') + '</h2>' +
    pendingMessage + ticketMarkup(t) + '<div class="ticket-actions">' + pdfButton +
    '<button class="secondary" id="copy">Copy PNR</button>' +
    (['Confirmed','Pending'].includes(t.status) ? '<button class="secondary danger" id="cancel">Cancel booking</button>' : '') +
    '</div>'
  );
  if (confirmed && $('download')) $('download').onclick = safe(() => download(t));
  $('copy').onclick = safe(async () => {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(t.pnr);
      toast('PNR copied');
    } else toast(t.pnr);
  });
  if ($('cancel')) $('cancel').onclick = () => {
    open('<h2>Cancel this journey?</h2><p>' + esc(t.pnr) + ' · ' + esc(t.from) + ' → ' + esc(t.to) + '</p>' +
      '<div class="ticket-actions"><button class="primary" id="keep">Keep ticket</button>' +
      '<button class="secondary danger" id="confirmCancel">Confirm cancellation</button></div>');
    $('keep').onclick = () => showTicket(t);
    $('confirmCancel').onclick = safe(async () => {
      const updated = await api('/api/bookings/' + t.pnr + '/cancel', 'POST', {});
      await loadTickets();
      try { await refreshAvailability(); } catch {}
      showTicket(updated);
      toast('Virtual ticket cancelled');
    });
  };
}

function pnrForm(){if(!me.user)return signIn();open('<h2>Track your PNR</h2><p>Find tickets booked with your Discord account, across devices.</p><form id="pnrForm"><div class="modal-input"><label for="pnr">VIRTUAL PNR</label><input id="pnr" pattern="[Ss][Rr][A-Za-z0-9]{8}" maxlength="10" required placeholder="SRXXXXXXXX" style="text-transform:uppercase"></div><button class="primary full">Check status ↗</button></form>');$('pnrForm').onsubmit=safe(async e=>{e.preventDefault();showTicket(await api('/api/bookings/'+$('pnr').value.toUpperCase()))})}
async function myTickets(){if(!me.user)return signIn();await loadTickets();open('<h2>My tickets</h2><p>Your Swift Rail bookings, linked to Discord.</p>'+tickets.map((t,i)=>'<div class="saved-ticket"><button class="secondary" data-ticket="'+i+'">View ↗</button><h3>'+esc(t.from)+' → '+esc(t.to)+'</h3><small>'+dateText(t.date)+' · '+esc(t.pnr)+' · '+esc(t.status)+'</small></div>').join('')+(tickets.length?'':'<div class="empty-state">No tickets yet. Find a train to begin.</div>'));document.querySelectorAll('[data-ticket]').forEach(b=>b.onclick=()=>showTicket(tickets[Number(b.dataset.ticket)]))}
async function download(t){
  if (t.status !== 'Confirmed') throw Error('PDF is available after confirmation only.');
  const response=await fetch('/api/bookings/'+encodeURIComponent(t.pnr)+'/pdf',{credentials:'same-origin',cache:'no-store'});
  if(!response.ok){let error={};try{error=await response.json()}catch{}throw Error(error.error||'PDF download failed (HTTP '+response.status+').')}
  const mime=(response.headers.get('Content-Type')||'').toLowerCase();
  if(!mime.includes('application/pdf'))throw Error('Server did not return a PDF. Please check the booking PDF endpoint.');
  const blob=await response.blob();
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='Swift-Rail-'+t.pnr+'.pdf';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function saveBlob(value,name,type){const url=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
// The portal UI never grants access. Every admin API call is independently authorized by the server.
// Admin navigation: one server verification when entering, no extra catalog fetch on every tab.
// Restore the latest V13.3 integrated Admin Portal. Do not open the legacy
// adminHome() UI, which lacks newer booking, RAC/WL, journey-date, and export controls.
async function launchLatestAdmin(){
  if (!document.querySelector('#srv2-bar button')) {
    await import('/public-upgrade.js?restore=13.3-rejected-pdf');
  }
  const launcher = document.querySelector('#srv2-bar button');
  if (!launcher) throw Error('The latest Admin Portal did not load. Verify public/public-upgrade.js is deployed and refresh the page.');
  launcher.click();
}
$('adminButton').onclick=safe(async()=>{
  if(!me.user)return signIn();
  await launchLatestAdmin();
});

// Old fallback links must also open the latest portal, never the old UI.
function openV2Admin(){return launchLatestAdmin();}

// Preload the same V13.3 frontend even if index.html has a stale/missing tag.
// The integrated script is idempotent, so an additional script tag is harmless.
if(location.protocol.startsWith('http')){
  import('/public-upgrade.js?restore=13.3-rejected-pdf').catch(error=>{
    console.warn('Latest Swift Rail Admin Portal failed to load:',error.message);
  });
}

function adminHome(tab='overview'){
  adminTab=tab;
  const currentCatalog=catalog;
  currentCatalog.faqs??=structuredClone(SWIFT_DEFAULT.faqs);
  open('<h2>Swift Rail control centre</h2><p>Manage routes, stations, and settings. Administrator access is verified by the server.</p><div class="admin-layout"><aside class="admin-nav">'+['overview','stations','trains','destinations','faqs','settings','bookings','audit'].map(t=>'<button class="secondary '+(t===tab?'selected':'')+'" data-tab="'+t+'">'+t[0].toUpperCase()+t.slice(1)+'</button>').join('')+'<button class="primary" id="launchV2">Admin Centre V2 ↗</button></aside><div id="adminBody"></div></div>','ADMIN PORTAL');
  $('modal').classList.add('admin-dialog');
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=safe(()=>adminHome(b.dataset.tab)));
  $('launchV2').onclick=safe(openV2Admin);
  const target=$('adminBody');

  if(tab==='overview'){
    target.innerHTML='<div class="stat-grid">'+[['Stations',catalog.stations.length],['Trains',catalog.trains.length],['Destinations',catalog.destinations.length]].map(([name,n])=>'<div class="stat"><strong>'+n+'</strong><small>'+name+'</small></div>').join('')+'</div><p>Manage your stations, trains, coach capacity, destinations, FAQs, website settings and announcements.</p><button class="secondary" id="exportCatalog">Export content backup</button><div class="modal-input"><label for="importCatalog">RESTORE CONTENT BACKUP (JSON)</label><input id="importCatalog" type="file" accept="application/json"></div>';
    $('exportCatalog').onclick=()=>saveBlob(JSON.stringify(catalog,null,2),'Swift-Rail-content.json','application/json');
    $('importCatalog').onchange=safe(async e=>{
      const f=e.target.files[0];if(!f)return;
      if(f.size>6000000)throw Error('Maximum backup size: 6 MB.');
      const imported=JSON.parse(await f.text());
      imported.revision=catalog.revision;
      open('<h2>Restore content backup?</h2><p>Existing tickets remain unchanged.</p><button class="primary" id="restore">Restore content</button><button class="secondary" id="cancelRestore">Back</button>');
      $('cancelRestore').onclick=()=>adminHome('overview');
      $('restore').onclick=safe(async()=>{
        catalog=await api('/api/admin/catalog','PUT',imported);
        applyCatalog();adminHome('overview');toast('Backup restored');
      });
    });
    return;
  }

  if(tab==='settings'){
    // Settings is an actual panel, not a forced editor that traps Back navigation.
    target.innerHTML='<div class="admin-toolbar"><strong>Website settings</strong><button class="primary" id="editSettings">Edit settings</button></div><p>Manage the brand, homepage text, announcement, and images.</p><button class="secondary" id="goOverview">← Back to Overview</button>';
    $('editSettings').onclick=()=>editItem('settings',0);
    $('goOverview').onclick=()=>adminHome('overview');
    return;
  }

  if(tab==='bookings'||tab==='audit'){
    target.innerHTML='<p>Loading '+esc(tab)+'…</p>';
    api('/api/admin/'+tab).then(list=>{
      if(adminTab!==tab||!document.getElementById('adminBody'))return;
      target.innerHTML='<div class="admin-toolbar"><strong>'+esc(tab)+'</strong>'+(tab==='bookings'?'<button class="primary" id="pendingAdmin">Review Pending Bookings ↗</button>':'')+'</div>'+
        (list.length?list.map(v=>'<div class="admin-row"><div><strong>'+esc(tab==='bookings'?v.pnr+' · '+v.passenger:v.action)+'</strong><small>'+esc(tab==='bookings'?v.from+' → '+v.to+' · '+v.date+' · '+v.status+' · Discord @'+v.discordUsername:v.actor+' · '+v.at)+'</small></div></div>').join(''):'<p>No records available.</p>');
      if(tab==='bookings')$('pendingAdmin').onclick=safe(openV2Admin);
    }).catch(err=>{if(document.getElementById('adminBody')===target)target.textContent='Could not load '+tab+': '+err.message});
    return;
  }

  const list=Array.isArray(catalog[tab])?catalog[tab]:[];
  target.innerHTML='<div class="admin-toolbar"><strong>'+esc(tab)+'</strong><div class="ticket-actions"><button class="primary" id="addItem">Add '+esc(tab.slice(0,-1))+' +</button><button class="secondary danger" id="removeAll">Remove All</button></div></div>'+
    list.map((v,i)=>'<div class="admin-row"><div><strong>'+esc(v.name||v.title||v.question)+'</strong><small>'+esc(tab==='trains'?v.id+' · '+v.from+' → '+v.to+' · '+(v.active?'Active':'Inactive'):tab==='stations'?v.code+' · '+v.fullName:tab==='faqs'?v.answer:v.from+' → '+v.to)+'</small></div><div><button class="secondary" data-edit="'+i+'">Edit</button> <button class="secondary danger" data-delete="'+i+'">Remove</button></div></div>').join('')+
    (!list.length?'<p>No entries yet.</p>':'');
  $('addItem').onclick=()=>editItem(tab,-1);
  $('removeAll').onclick=safe(async()=>{
    const phrase='REMOVE ALL '+tab.toUpperCase();
    if(prompt('Type '+phrase+' to delete every '+tab+' entry:')!==phrase)return;
    // Authenticated server endpoint: refuses removing stations while trains still depend on them.
    await api('/api/admin/remove-all-'+tab,'POST',{confirm:phrase});
    catalog=await api('/api/admin/catalog');applyCatalog();adminHome(tab);
    toast('Removed all '+tab);
  });
  document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editItem(tab,Number(b.dataset.edit)));
  document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.delete);
    open('<h2>Remove this item?</h2><p>For a train with booked tickets, consider setting Active to false instead.</p><div class="ticket-actions"><button class="primary" id="noDelete">Go back</button><button class="secondary danger" id="yesDelete">Remove item</button></div>');
    $('noDelete').onclick=()=>adminHome(tab);
    $('yesDelete').onclick=safe(async()=>{
      const next=structuredClone(catalog);next[tab].splice(i,1);
      catalog=await api('/api/admin/catalog','PUT',next);
      applyCatalog();adminHome(tab);toast('Item removed');
    });
  });
}

function editItem(type,index){
  const first=catalog.stations?.[0]?.name||'',second=catalog.stations?.[1]?.name||first;
  const defaults={
    faqs:{question:'',answer:''},
    stations:{name:'',code:'',fullName:''},
    trains:{id:'',name:'',from:first,to:second,departure:'09:00',minutes:120,capacity:72,classes:['SL'],active:true},
    destinations:{title:'',from:first,to:second,subtitle:'',tag:'',image:'',style:'coast'}
  };
  const v=structuredClone(type==='settings'?{logoImage:'',...catalog.settings}:index<0?defaults[type]:catalog[type][index]);
  const labels={question:'FAQ question',answer:'FAQ answer',name:'Name',code:'Station code',fullName:'Full station name',id:'Unique train ID',from:'Departure station',to:'Arrival station',departure:'Departure time',minutes:'Duration (minutes)',capacity:'Seats per coach class / date',classes:'Coach classes (SL, 3A, 2A, 1A, CC, EC, 2S)',active:'Service active',title:'Destination title',subtitle:'Destination subtitle',tag:'Card label',image:'Card image URL or upload',style:'Fallback card style',brand:'Brand name',headline:'Hero heading',description:'Hero description',eyebrow:'Hero top label',announcement:'Announcement',logoImage:'Server logo (PNG/JPEG/WebP URL or upload)',heroImage:'Hero image URL or upload',journeyHeading:'Destination section heading',journeySubtitle:'Destination section subtitle',footerText:'Footer description'};
  const field=(key,value)=>{
    let input;
    if(key==='answer')input='<textarea name="answer" required maxlength="2000">'+esc(value)+'</textarea>';
    else if(key==='from'||key==='to')input='<select name="'+key+'">'+catalog.stations.map(s=>'<option '+(s.name===value?'selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select>';
    else if(key==='active')input='<select name="active"><option value="true" '+(value?'selected':'')+'>Yes</option><option value="false" '+(!value?'selected':'')+'>No</option></select>';
    else if(key==='style')input='<select name="style">'+['coast','desert','city','river'].map(s=>'<option '+(s===value?'selected':'')+'>'+s+'</option>').join('')+'</select>';
    else if(key==='classes')input='<div class="coach-options">'+Object.entries(classes).map(([code,name])=>'<label class="coach-check"><input type="checkbox" name="coachOptions" value="'+code+'" '+(value.includes(code)?'checked':'')+'><span>'+esc(name)+'</span></label>').join('')+'</div>';
    else if(key==='image'||key==='heroImage'||key==='logoImage')input='<input name="'+key+'" value="'+esc(value)+'" placeholder="https://…"><input type="file" data-image-field="'+key+'" accept="image/png,image/jpeg,image/webp">';
    else input='<input name="'+key+'" value="'+esc(Array.isArray(value)?value.join(','):value)+'" type="'+(['minutes','capacity'].includes(key)?'number':key==='departure'?'time':'text')+'" required>';
    return '<div class="'+(['description','announcement','footerText','image','heroImage','logoImage','classes','question','answer'].includes(key)?'wide':'')+'"><label>'+esc(labels[key]||key)+'</label>'+input+'</div>';
  };
  open('<h2>'+(index<0?'Add':'Edit')+' '+esc(type)+'</h2><form id="editForm"><div class="admin-editor">'+Object.entries(v).map(([k,val])=>field(k,val)).join('')+'</div><div id="editError" role="alert" style="color:#a21b24;font-weight:700;margin-top:10px"></div><div class="ticket-actions" style="margin-top:20px"><button class="primary" type="submit" id="saveEdit">Save changes</button><button class="secondary" type="button" id="backAdmin">Back</button></div></form>','CONTENT EDITOR');
  $('modal').classList.add('admin-dialog');
  const backTab=type==='settings'?'settings':type;
  // Back changes the UI immediately. It NEVER reopens the same settings editor.
  $('backAdmin').onclick=()=>adminHome(backTab);
  document.querySelectorAll('[data-image-field]').forEach(input=>input.onchange=safe(async()=>{
    const f=input.files[0];if(!f)return;
    if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>750000)throw Error('Choose PNG, JPEG or WebP under 750 KB');
    const imageData=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f)});
    $('editForm').elements[input.dataset.imageField].value=imageData;
    toast('Image attached. Save changes to publish.');
  }));
  $('editForm').onsubmit=async event=>{
    event.preventDefault();
    const form=event.currentTarget,save=$('saveEdit'),errorBox=$('editError');
    if(save.disabled)return;
    errorBox.textContent='';save.disabled=true;save.textContent='Saving…';
    try{
      const values=Object.fromEntries(new FormData(form));
      if(type==='trains'){
        values.minutes=Number(values.minutes);values.capacity=Number(values.capacity);
        values.active=values.active==='true';
        values.classes=new FormData(form).getAll('coachOptions');
        delete values.coachOptions;
        if(!values.classes.length)throw Error('Select at least one coach class.');
      }
      const next=structuredClone(catalog);
      if(type==='settings')next.settings=values;
      else if(index<0)next[type].push(values);
      else next[type][index]=values;
      // Server checks Discord Admin role and validates the entire catalog.
      catalog=await api('/api/admin/catalog','PUT',next);
      applyCatalog();adminHome(backTab);toast('Changes saved for everyone');
    }catch(error){
      errorBox.textContent='Save failed: '+error.message;
      errorBox.scrollIntoView({block:'nearest'});
    }finally{
      save.disabled=false;save.textContent='Save changes';
    }
  };
}


function cleanFooterBranding() {
  const footer = document.querySelector('footer');
  if (!footer) return;
  const walker = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    let value = n.nodeValue;
    // Keep the copyright symbol, but remove the year.
    value = value.replace(/©\s*20\d{2}\b/g, '©');
    // Remove owner attribution without touching a separate Contact Sucharit link.
    value = value.replace(/\bOwner\s*[:\-–|]?\s*Sucharit(?:\s+Pal)?\b/gi, '');
    value = value.replace(/\bOwned\s+by\s+Sucharit(?:\s+Pal)?\b/gi, '');
    n.nodeValue = value;
  }
  footer.querySelectorAll('[data-owner],.footer-owner').forEach(e => e.remove());
  // If a year was injected into its own element, clear it rather than removing ©.
  footer.querySelectorAll('#year,.copyright-year').forEach(e => { e.textContent = ''; });
}

applyCatalog();
cleanFooterBranding();
// Load identity separately from catalog and tickets. A catalog or ticket API
// failure must not make a correctly configured Discord sign-in appear disabled.
(async()=>{
  if(location.protocol==='file:')return;
  try{
    me=await api('/api/me');
    online=!!me.configured;
    if(me.user)$('loginButton').textContent='@'+me.user.username;
  }catch(error){
    console.warn('Swift Rail identity initialization:',error);
    // The Sign In button still goes straight to the real OAuth endpoint.
  }
  try{
    catalog=await api('/api/catalog');
    applyCatalog();
  }catch(error){
    console.warn('Swift Rail catalog initialization:',error);
    toast('Unable to refresh the train catalog. Please reload the page.');
  }
  if(me.user){
    try{await loadTickets();}
    catch(error){console.warn('Swift Rail tickets initialization:',error);}
  }
})();
if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}}),{threshold:.08});document.querySelectorAll('.content-section,.why-section,.closing,.feature').forEach(el=>{el.classList.add('reveal');observer.observe(el)})}

let scrollPending=false;window.addEventListener('scroll',()=>{if(scrollPending)return;scrollPending=true;requestAnimationFrame(()=>{const max=document.documentElement.scrollHeight-window.innerHeight;$('scrollProgress').style.transform='scaleX('+(max>0?Math.min(window.scrollY/max,1):0)+')';scrollPending=false})},{passive:true});


const pauseButton=$('pauseMotion');if(pauseButton)pauseButton.onclick=()=>{const panel=document.querySelector('.motion-panel'),paused=panel.classList.toggle('motion-paused');pauseButton.textContent=paused?'Play animation':'Pause animation';pauseButton.setAttribute('aria-pressed',String(paused))};
let hoverFrame=0;document.addEventListener('pointermove',event=>{if(event.pointerType!=='mouse'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;const target=event.target.closest('button,a,.train-card,.destination,.faq-item,.modal-input,.station-field,.date-field,.quota-field');if(!target)return;cancelAnimationFrame(hoverFrame);hoverFrame=requestAnimationFrame(()=>{const rect=target.getBoundingClientRect();target.style.setProperty('--pointer-x',(event.clientX-rect.left)+'px');target.style.setProperty('--pointer-y',(event.clientY-rect.top)+'px')})},{passive:true});
