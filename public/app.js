
'use strict';

const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(
  /[&<>"']/g,
  c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c])
);

const classes = {
  SL: 'Sleeper (SL)',
  '3A': 'AC 3 Tier (3A)',
  '2A': 'AC 2 Tier (2A)',
  '1A': 'AC First Class (1A)',
  CC: 'AC Chair Car (CC)',
  EC: 'Executive Chair Car (EC)',
  '2S': 'Second Sitting (2S)'
};

const quotas = {
  GN: 'General',
  TQ: 'Tatkal',
  DP: 'Duty Pass / Staff'
};

const prefs = {
  SL: ['No preference','Lower','Middle','Upper','Side Lower','Side Upper'],
  '3A': ['No preference','Lower','Middle','Upper','Side Lower','Side Upper'],
  '2A': ['No preference','Lower','Upper','Side Lower','Side Upper'],
  '1A': ['No preference','Lower','Upper','Cabin','Coupe'],
  CC: ['No preference','Window','Aisle'],
  EC: ['No preference','Window','Aisle'],
  '2S': ['No preference','Window','Middle','Aisle']
};

let catalog = structuredClone(SWIFT_DEFAULT);
let me = { user: null, configured: false };
let online = false;
let tickets = [];
let results = [];
let activeTicket = null;
let adminTab = 'overview';
let toastTimer;

function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 4500);
}

async function api(url, method = 'GET', data) {
  const r = await fetch(url, {
    method,
    cache: 'no-store',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': me.csrf || ''
    },
    body: data === undefined ? undefined : JSON.stringify(data)
  });

  let value;
  try {
    value = await r.json();
  } catch {
    throw Error('Server returned an invalid response.');
  }

  if (!r.ok) throw Error(value.error || 'Request failed');
  return value;
}

const safe = fn => (...args) => {
  try {
    return Promise.resolve(fn(...args))
      .catch(e => toast(e.message));
  } catch (e) {
    toast(e.message);
  }
};

function theme(value) {
  document.documentElement.dataset.theme = value;
  $('themeToggle').textContent = value === 'dark' ? '☀' : '☾';
  $('themeToggle').setAttribute(
    'aria-label',
    'Switch to ' + (value === 'dark' ? 'light' : 'dark') + ' mode'
  );
  document.querySelector('meta[name="theme-color"]').content =
    value === 'dark' ? '#101729' : '#21366b';
}

let initialTheme = 'light';
try {
  initialTheme = localStorage.getItem('swift.theme') || 'light';
} catch {}

theme(initialTheme);

$('themeToggle').onclick = () => {
  const value = document.documentElement.dataset.theme === 'dark'
    ? 'light' : 'dark';
  theme(value);
  try { localStorage.setItem('swift.theme', value); } catch {}
};

const day = d => new Date(
  d.getTime() - d.getTimezoneOffset() * 60000
).toISOString().slice(0, 10);

const dateText = d => new Date(d + 'T12:00:00')
  .toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

const duration = m => Math.floor(m / 60) + 'h ' + m % 60 + 'm';

$('date').value = day(new Date());
$('date').min = $('date').value;
$('date').max = day(new Date(Date.now() + 90 * 86400000));

function arrival(t) {
  const [h, m] = t.departure.split(':').map(Number);
  const n = h * 60 + m + t.minutes;
  return String(Math.floor(n / 60) % 24).padStart(2, '0') +
    ':' + String(n % 60).padStart(2, '0') +
    (n >= 1440 ? ' +1 day' : '');
}

function imageSafe(v) {
  return typeof v === 'string' && (
    v === '' ||
    /^https:\/\/[^\s<>"']{1,2000}$/.test(v) ||
    (
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v) &&
      v.length <= 1100000
    )
  );
}

function applyCatalog() {
  catalog.faqs ??= structuredClone(SWIFT_DEFAULT.faqs);

  const faqList = document.querySelector('.faq-list');
  if (faqList) {
    faqList.innerHTML = catalog.faqs.map((f, i) =>
      '<details class="faq-item"><summary><span class="faq-number">' +
      String(i + 1).padStart(2, '0') +
      '</span><span>' + esc(f.question) +
      '</span><b aria-hidden="true">+</b></summary>' +
      '<div class="faq-answer"><p>' + esc(f.answer) +
      '</p></div></details>'
    ).join('');
  }

  const s = catalog.settings;
  document.title = s.brand + ' — Virtual Railway';

  document.querySelectorAll('.brand').forEach(el => {
    el.replaceChildren();
    const icon = document.createElement('span');
    icon.className = 'brand-icon';

    if (s.logoImage && imageSafe(s.logoImage)) {
      const img = document.createElement('img');
      img.src = s.logoImage;
      img.alt = s.brand + ' server logo';
      img.className = 'server-logo';
      icon.append(img);
      icon.classList.add('has-logo');
    } else {
      icon.textContent = '▥';
    }

    el.append(icon, document.createTextNode(s.brand));
  });

  $('announcement').textContent = s.announcement;
  document.querySelector('.hero h1')
    .replaceChildren(document.createTextNode(s.headline));
  document.querySelector('.hero-copy>p').textContent = s.description;
  document.querySelector('.hero-copy .eyebrow').textContent = s.eyebrow;
  document.querySelector('#journeys h2').textContent = s.journeyHeading;
  document.querySelector('#journeys .section-heading p').textContent =
    s.journeySubtitle;
  document.querySelector('.footer-note>p').textContent = s.footerText;

  const art = document.querySelector('.hero-art');
  art.classList.toggle(
    'custom-image',
    !!s.heroImage && imageSafe(s.heroImage)
  );
  art.style.backgroundImage =
    s.heroImage && imageSafe(s.heroImage)
      ? 'url("' + s.heroImage + '")' : '';

  $('stations').innerHTML = catalog.stations.map(st =>
    '<option value="' + esc(st.name) + '">'
  ).join('');

  document.querySelector('.destination-grid').innerHTML =
    catalog.destinations.map((d, i) =>
      '<button class="destination ' + esc(d.style) +
      '" data-route-index="' + i + '">' +
      '<span class="destination-scene">↗</span>' +
      '<span class="destination-top">' + esc(d.tag) +
      ' <b>↗</b></span><span class="destination-bottom">' +
      '<small>FROM ' + esc(d.from).toUpperCase() + ' TO</small>' +
      '<strong>' + esc(d.title) + '</strong>' +
      '<span>' + esc(d.subtitle) + '</span></span></button>'
    ).join('');

  document.querySelectorAll('[data-route-index]').forEach(b => {
    const d = catalog.destinations[Number(b.dataset.routeIndex)];

    if (d.image && imageSafe(d.image)) {
      b.style.backgroundImage = 'url("' + d.image + '")';
      b.classList.add('has-image');
    }

    b.onclick = () => {
      $('from').value = d.from;
      $('to').value = d.to;
      hints();
      $('searchForm').requestSubmit();
    };
  });

  hints();

  if (results.length) {
    const previous = results[0];
    results = catalog.trains.filter(t =>
      t.active &&
      t.from === previous.from &&
      t.to === previous.to
    ).map(t => ({
      ...t,
      date: previous.date,
      quota: previous.quota
    }));

    if (online) {
      refreshAvailability().catch(e => toast(e.message));
    } else {
      renderResults();
    }
  }
}

function hints() {
  ['from', 'to'].forEach(id => {
    const s = catalog.stations.find(s => s.name === $(id).value);
    $(id + 'Code').textContent = s
      ? s.code + ' · ' + s.fullName : 'Select a station';
  });
}

['from', 'to'].forEach(id => $(id).oninput = hints);

$('swap').onclick = () => {
  [$('from').value, $('to').value] =
    [$('to').value, $('from').value];
  hints();
};

function open(html, title = 'SWIFT RAIL') {
  const modal = $('modal');
  modal.classList.remove('admin-dialog');
  $('modalEyebrow').textContent = title;
  $('modalContent').innerHTML = html;
  if (!modal.open) modal.showModal();
}

$('closeModal').onclick = () => $('modal').close();

$('modal').addEventListener('click', e => {
  if (e.target === $('modal')) {
    const r = $('modal').getBoundingClientRect();
    if (
      e.clientX < r.left || e.clientX > r.right ||
      e.clientY < r.top || e.clientY > r.bottom
    ) {
      $('modal').close();
    }
  }
});

function signIn() {
  if (online && me.configured) {
    location.href = '/auth/discord';
    return;
  }

  open(
    '<h2>Connect your Discord.</h2>' +
    '<p>Discord sign-in requires the Swift Rail server to be configured.</p>',
    'DISCORD SETUP REQUIRED'
  );
}

$('loginButton').onclick = safe(async () => {
  if (!me.user) return signIn();

  open(
    '<h2>' + esc(me.user.displayName) + '</h2>' +
    '<p>Signed in as @' + esc(me.user.username) + '</p>' +
    '<button class="secondary" id="logout">Sign out</button>'
  );

  $('logout').onclick = safe(async () => {
    await api('/auth/logout', 'POST', {});
    location.reload();
  });
});

document.querySelectorAll('[data-view]').forEach(b =>
  b.onclick = safe(async () => {
    if (b.dataset.view === 'pnr') {
      pnrForm();
    } else if (b.dataset.view === 'bookings') {
      await myTickets();
    } else {
      $('from').focus();
    }
  })
);

let searchSequence = 0;

$('searchForm').onsubmit = safe(async e => {
  e.preventDefault();

  const from = catalog.stations.find(s =>
    s.name.toLowerCase() === $('from').value.trim().toLowerCase()
  );
  const to = catalog.stations.find(s =>
    s.name.toLowerCase() === $('to').value.trim().toLowerCase()
  );

  if (!from || !to || from.name === to.name) {
    return toast('Choose two different stations from the list.');
  }

  if (!$('date').checkValidity()) return $('date').reportValidity();

  const sequence = ++searchSequence;
  const date = $('date').value;
  const quota = $('quota').value;

  results = catalog.trains.filter(t =>
    t.active &&
    t.from === from.name &&
    t.to === to.name
  ).map(t => ({ ...t, date, quota }));

  $('results').hidden = false;
  $('resultsTitle').textContent = from.name + ' → ' + to.name;
  $('resultsMeta').textContent =
    dateText(date) + ' · ' + quotas[quota] +
    ' · ' + results.length + ' services · Choose your coach below';

  if (online) {
    $('trainList').innerHTML =
      '<div class="availability-loading"><span></span> Checking coach availability…</div>';

    try {
      const data = await api(
        '/api/availability?date=' + encodeURIComponent(date)
      );

      if (sequence !== searchSequence) return;

      results = results.map(t => ({
        ...t,
        available: data.trains.find(r => r.trainId === t.id)?.coaches || {}
      }));
    } catch (error) {
      if (sequence !== searchSequence) return;

      results = results.map(t => ({
        ...t,
        availabilityError: true
      }));
      toast(error.message);
    }
  }

  if (sequence !== searchSequence) return;
  renderResults();
  $('results').scrollIntoView({ behavior: 'smooth' });
});

async function refreshAvailability() {
  if (!online || !results.length) return;

  const data = await api(
    '/api/availability?date=' + encodeURIComponent(results[0].date)
  );

  results = results.map(t => ({
    ...t,
    availabilityError: false,
    available: data.trains.find(r => r.trainId === t.id)?.coaches || {}
  }));

  renderResults();
}

function renderResults() {
  const sorted = [...results].sort((a, b) =>
    $('sort').value === 'duration'
      ? a.minutes - b.minutes
      : $('sort').value === 'name'
        ? a.name.localeCompare(b.name)
        : a.departure.localeCompare(b.departure)
  );

  $('trainList').innerHTML = sorted.map((t, i) =>
    '<article class="train-card" style="--card-index:' + i + '">' +
    '<div class="train-topline"><div class="train-identity">' +
    '<span class="train-number">' + esc(t.id) + '</span>' +
    '<h3>' + esc(t.name) + '</h3></div>' +
    '<span class="train-quota">' + esc(quotas[t.quota]) +
    ' · Free virtual journey</span></div>' +
    '<div class="train-times"><div><strong>' + t.departure +
    '</strong><small>' + esc(t.from) + '</small></div>' +
    '<div class="duration">' + duration(t.minutes) + ' · Direct</div>' +
    '<div><strong>' + arrival(t) + '</strong><small>' +
    esc(t.to) + '</small></div></div><div class="coach-strip">' +
    t.classes.filter(code => Object.hasOwn(classes, code)).map(code => {
      const seats = online ? t.available?.[code] : t.capacity;
      const known = Number.isInteger(seats) && !t.availabilityError;
      const full = known && seats <= 0;

      return '<button class="coach-tile ' +
        (full ? 'coach-full' : '') +
        '" data-reserve="' + i + '" data-coach="' + code + '" ' +
        (full || !known ? 'disabled' : '') + '>' +
        '<span class="coach-class">' + esc(classes[code]) +
        '</span><strong class="coach-seats">' +
        (!known ? 'Unavailable' : full ? 'FULL' :
          (online ? 'AVAILABLE ' : 'DEMO · ') + seats) +
        '</strong><span class="coach-action">' +
        (!known ? 'Search again' : full ? 'Try another coach' :
          'Choose coach ↗') +
        '</span></button>';
    }).join('') +
    '</div><div class="train-card-note">' +
    (online
      ? 'Live virtual inventory · Staff confirmation is required.'
      : 'Preview inventory only · Start the server for live bookings.') +
    '</div></article>'
  ).join('') ||
    '<div class="empty-state">No service matches this route. Try another destination.</div>';

  $('trainList').querySelectorAll('[data-reserve]').forEach(b =>
    b.onclick = () => bookingForm({
      ...sorted[Number(b.dataset.reserve)],
      coach: b.dataset.coach
    })
  );
}

$('sort').onchange = renderResults;

function bookingForm(t) {
  if (!me.user) return signIn();

  if (t.quota === 'DP' && !me.staff) {
    return toast('Duty Pass requires your server staff role or Administrator permission.');
  }

  open(
    '<h2>Passenger details</h2><p>' +
    esc(t.name) + ' · ' + esc(t.from) + ' → ' + esc(t.to) +
    '<br>' + dateText(t.date) + ' · ' + esc(classes[t.coach]) +
    ' · ' + esc(quotas[t.quota]) + '</p>' +
    '<form id="bookingForm">' +
    '<div class="modal-input"><label for="passenger">PASSENGER DISPLAY NAME</label>' +
    '<input id="passenger" minlength="2" maxlength="40" required></div>' +
    '<div class="modal-grid">' +
    '<div class="modal-input"><label for="robloxUsername">ROBLOX USERNAME</label>' +
    '<input id="robloxUsername" pattern="[A-Za-z0-9_]{3,20}" maxlength="20" required></div>' +
    '<div class="modal-input"><label for="discordUsername">DISCORD USERNAME</label>' +
    '<input id="discordUsername" value="' + esc(me.user.username) +
    '" readonly required></div></div>' +
    '<div class="modal-input"><label for="preference">' +
    (['CC', 'EC', '2S'].includes(t.coach) ? 'SEAT' : 'BERTH') +
    ' PREFERENCE</label><select class="secondary" id="preference">' +
    prefs[t.coach].map(p => '<option>' + esc(p) + '</option>').join('') +
    '</select></div><p>All bookings require staff approval and seat allocation.</p>' +
    '<button class="primary full" type="submit">Request virtual ticket ↗</button></form>'
  );

  $('bookingForm').onsubmit = safe(async e => {
    e.preventDefault();

    const form = e.currentTarget;
    const button = form.querySelector('button');

    const payload = {
      trainId: t.id,
      date: t.date,
      coach: t.coach,
      quota: t.quota,
      passenger: $('passenger').value.trim(),
      robloxUsername: $('robloxUsername').value.trim(),
      discordUsername: $('discordUsername').value,
      preference: $('preference').value
    };

    button.disabled = true;

    try {
      const ticket = await api('/api/bookings', 'POST', payload);
      await loadTickets();

      try {
        await refreshAvailability();
      } catch (err) {
        console.warn('Availability refresh failed:', err);
      }

      showTicket(ticket, true);
    } finally {
      button.disabled = false;
    }
  });
}

async function loadTickets() {
  tickets = me.user ? await api('/api/bookings') : [];
  $('ticketCount').textContent = tickets.filter(t =>
    ['Pending', 'Confirmed'].includes(t.status)
  ).length;
}

function ticketMarkup(t) {
  return '<div class="ticket-box">' +
    '<div class="eyebrow">VIRTUAL PNR · ' +
    esc(t.status).toUpperCase() + '</div>' +
    '<div class="pnr-code">' + esc(t.pnr) + '</div>' +
    [
      ['Passenger', t.passenger],
      ['Roblox', t.robloxUsername],
      ['Discord', '@' + t.discordUsername],
      ['Train', t.trainId + ' · ' + t.trainName],
      ['Journey', t.from + ' → ' + t.to],
      ['Date', dateText(t.date)],
      ['Time', t.departure + ' → ' + arrival(t)],
      ['Coach / Quota', classes[t.coach] + ' / ' + quotas[t.quota]],
      [
        'Allocated seat',
        t.status === 'Confirmed'
          ? (t.coachNumber ? 'Coach ' + t.coachNumber + ' / ' : '') + t.seat
          : 'Awaiting staff allocation'
      ],
      ['Requested preference', t.preference],
      ['Total', 'Free virtual ticket']
    ].map(([k, v]) =>
      '<div class="ticket-row"><span>' + esc(k) +
      '</span><span>' + esc(v) + '</span></div>'
    ).join('') +
    '</div>';
}

function showTicket(t, fresh = false) {
  activeTicket = t;

  open(
    '<h2>' +
    (fresh
      ? t.status === 'Pending'
        ? 'Booking request received.'
        : 'Welcome aboard Swift Rail.'
      : 'Your virtual ticket') +
    '</h2>' +
    ticketMarkup(t) +
    '<div class="ticket-actions">' +
    '<button class="primary" id="download">Download PDF ↓</button>' +
    '<button class="secondary" id="copy">Copy PNR</button>' +
    (['Confirmed', 'Pending'].includes(t.status)
      ? '<button class="secondary danger" id="cancel">Cancel booking</button>'
      : '') +
    '</div>'
  );

  $('download').onclick = safe(() => download(t));

  $('copy').onclick = safe(async () => {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(t.pnr);
      toast('PNR copied');
    } else {
      toast(t.pnr);
    }
  });

  if ($('cancel')) {
    $('cancel').onclick = () => {
      open(
        '<h2>Cancel this journey?</h2><p>' +
        esc(t.pnr) + ' · ' + esc(t.from) + ' → ' +
        esc(t.to) + '</p>' +
        '<div class="ticket-actions">' +
        '<button class="primary" id="keep">Keep ticket</button>' +
        '<button class="secondary danger" id="confirmCancel">Confirm cancellation</button>' +
        '</div>'
      );

      $('keep').onclick = () => showTicket(t);

      $('confirmCancel').onclick = safe(async () => {
        const updated = await api(
          '/api/bookings/' + t.pnr + '/cancel',
          'POST',
          {}
        );

        await loadTickets();
        try { await refreshAvailability(); } catch {}
        showTicket(updated);
        toast('Virtual ticket cancelled');
      });
    };
  }
}

function pnrForm() {
  if (!me.user) return signIn();

  open(
    '<h2>Track your PNR</h2><p>Find tickets booked with your Discord account.</p>' +
    '<form id="pnrForm"><div class="modal-input">' +
    '<label for="pnr">VIRTUAL PNR</label>' +
    '<input id="pnr" pattern="[Ss][Rr][A-Za-z0-9]{8}" maxlength="10" required ' +
    'placeholder="SRXXXXXXXX" style="text-transform:uppercase"></div>' +
    '<button class="primary full">Check status ↗</button></form>'
  );

  $('pnrForm').onsubmit = safe(async e => {
    e.preventDefault();
    showTicket(await api(
      '/api/bookings/' + $('pnr').value.toUpperCase()
    ));
  });
}

async function myTickets() {
  if (!me.user) return signIn();

  await loadTickets();

  open(
    '<h2>My tickets</h2><p>Your Swift Rail bookings, linked to Discord.</p>' +
    tickets.map((t, i) =>
      '<div class="saved-ticket">' +
      '<button class="secondary" data-ticket="' + i + '">View ↗</button>' +
      '<h3>' + esc(t.from) + ' → ' + esc(t.to) + '</h3>' +
      '<small>' + dateText(t.date) + ' · ' +
      esc(t.pnr) + ' · ' + esc(t.status) + '</small></div>'
    ).join('') +
    (tickets.length ? '' :
      '<div class="empty-state">No tickets yet. Find a train to begin.</div>')
  );

  document.querySelectorAll('[data-ticket]').forEach(b =>
    b.onclick = () => showTicket(
      tickets[Number(b.dataset.ticket)]
    )
  );
}

// Download an actual PDF from the server, never HTML.
async function download(t) {
  const response = await fetch(
    '/api/bookings/' + encodeURIComponent(t.pnr) + '/pdf',
    { credentials: 'same-origin', cache: 'no-store' }
  );

  if (!response.ok) {
    let error = {};
    try { error = await response.json(); } catch {}
    throw Error(
      error.error || 'PDF download failed (HTTP ' + response.status + ').'
    );
  }

  const mime = (response.headers.get('Content-Type') || '').toLowerCase();

  if (!mime.includes('application/pdf')) {
    throw Error('Server did not return a PDF. Check the PDF endpoint.');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = 'Swift-Rail-' + t.pnr + '.pdf';
  document.body.append(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function saveBlob(value, name, type) {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// Administrator navigation
$('adminButton').onclick = safe(async () => {
  if (!me.user) return signIn();

  catalog = await api('/api/admin/catalog');
  catalog.faqs ??= structuredClone(SWIFT_DEFAULT.faqs);

  adminHome('overview');
});

// Open the independent Admin Centre V2.
async function openV2Admin() {
  if ($('modal')?.open) $('modal').close();

  await import('/public-upgrade.js?sr-v2=2');

  const button = [...document.querySelectorAll('#srv2-bar button')]
    .find(el => el.textContent.includes('Admin Centre'));

  if (!button) {
    throw Error(
      'Admin Centre V2 launcher is unavailable. Check public-upgrade.js.'
    );
  }

  button.click();
}

// Load V2 independently of the server's HTML injection.
if (location.protocol.startsWith('http')) {
  import('/public-upgrade.js?sr-v2=2').catch(error => {
    console.warn('Swift Rail V2 could not load:', error.message);
  });
}

function adminHome(tab = 'overview') {
  adminTab = tab;
  catalog.faqs ??= structuredClone(SWIFT_DEFAULT.faqs);

  open(
    '<h2>Swift Rail control centre</h2>' +
    '<p>Manage routes, stations and website settings. Administrator access is verified by the server.</p>' +
    '<div class="admin-layout"><aside class="admin-nav">' +
    ['overview','stations','trains','destinations','faqs','settings','bookings','audit']
      .map(t =>
        '<button class="secondary ' +
        (t === tab ? 'selected' : '') +
        '" data-tab="' + t + '">' +
        t[0].toUpperCase() + t.slice(1) + '</button>'
      ).join('') +
    '<button class="primary" id="launchV2">Admin Centre V2 ↗</button>' +
    '</aside><div id="adminBody"></div></div>',
    'ADMIN PORTAL'
  );

  $('modal').classList.add('admin-dialog');

  document.querySelectorAll('[data-tab]').forEach(b =>
    b.onclick = () => adminHome(b.dataset.tab)
  );

  $('launchV2').onclick = safe(openV2Admin);

  const target = $('adminBody');

  // Overview
  if (tab === 'overview') {
    target.innerHTML =
      '<div class="stat-grid">' +
      [
        ['Stations', catalog.stations.length],
        ['Trains', catalog.trains.length],
        ['Destinations', catalog.destinations.length]
      ].map(([name, count]) =>
        '<div class="stat"><strong>' + count +
        '</strong><small>' + name + '</small></div>'
      ).join('') +
      '</div>' +
      '<p>Manage trains, stations, routes, seat capacity, website content and announcements.</p>' +
      '<button class="secondary" id="exportCatalog">Export content backup</button>' +
      '<div class="modal-input">' +
      '<label for="importCatalog">RESTORE CONTENT BACKUP (JSON)</label>' +
      '<input id="importCatalog" type="file" accept="application/json"></div>';

    $('exportCatalog').onclick = () =>
      saveBlob(
        JSON.stringify(catalog, null, 2),
        'Swift-Rail-content.json',
        'application/json'
      );

    $('importCatalog').onchange = safe(async e => {
      const file = e.target.files[0];
      if (!file) return;
      if (file.size > 6000000) throw Error('Maximum size: 6 MB.');

      const imported = JSON.parse(await file.text());
      imported.revision = catalog.revision;

      open(
        '<h2>Restore content backup?</h2>' +
        '<p>Existing tickets remain unchanged.</p>' +
        '<button class="primary" id="restore">Restore content</button>' +
        '<button class="secondary" id="cancelRestore">Back</button>'
      );

      $('cancelRestore').onclick = () => adminHome('overview');

      $('restore').onclick = safe(async () => {
        catalog = await api('/api/admin/catalog', 'PUT', imported);
        applyCatalog();
        adminHome('overview');
        toast('Backup restored');
      });
    });

    return;
  }

  // Settings gets its own page, avoiding the editor loop.
  if (tab === 'settings') {
    target.innerHTML =
      '<div class="admin-toolbar"><strong>Website settings</strong>' +
      '<button class="primary" id="editSettings">Edit settings</button></div>' +
      '<p>Manage the brand, homepage text, announcement and images.</p>' +
      '<button class="secondary" id="goOverview">← Back to Overview</button>';

    $('editSettings').onclick = () => editItem('settings', 0);
    $('goOverview').onclick = () => adminHome('overview');
    return;
  }

  // Bookings and audit load without blocking tab navigation.
  if (tab === 'bookings' || tab === 'audit') {
    target.innerHTML = '<p>Loading ' + esc(tab) + '…</p>';

    api('/api/admin/' + tab)
      .then(list => {
        if (
          adminTab !== tab ||
          document.getElementById('adminBody') !== target
        ) return;

        target.innerHTML =
          '<div class="admin-toolbar"><strong>' + esc(tab) + '</strong>' +
          (tab === 'bookings'
            ? '<button class="primary" id="pendingAdmin">Review Pending Bookings ↗</button>'
            : '') +
          '</div>' +
          (list.length
            ? list.map(v =>
              '<div class="admin-row"><div><strong>' +
              esc(tab === 'bookings'
                ? v.pnr + ' · ' + v.passenger
                : v.action) +
              '</strong><small>' +
              esc(tab === 'bookings'
                ? v.from + ' → ' + v.to + ' · ' + v.date +
                  ' · ' + v.status + ' · Discord @' + v.discordUsername
                : v.actor + ' · ' + v.at) +
              '</small></div></div>'
            ).join('')
            : '<p>No records available.</p>');

        if (tab === 'bookings') {
          $('pendingAdmin').onclick = safe(openV2Admin);
        }
      })
      .catch(error => {
        if (document.getElementById('adminBody') === target) {
          target.textContent =
            'Could not load ' + tab + ': ' + error.message;
        }
      });

    return;
  }

  // Stations, trains, destinations and FAQs
  const list = Array.isArray(catalog[tab]) ? catalog[tab] : [];

  target.innerHTML =
    '<div class="admin-toolbar"><strong>' + esc(tab) +
    '</strong><div class="ticket-actions">' +
    '<button class="primary" id="addItem">Add ' +
    esc(tab.slice(0, -1)) + ' +</button>' +
    '<button class="secondary danger" id="removeAll">Remove All</button>' +
    '</div></div>' +
    list.map((v, i) =>
      '<div class="admin-row"><div><strong>' +
      esc(v.name || v.title || v.question) +
      '</strong><small>' +
      esc(tab === 'trains'
        ? v.id + ' · ' + v.from + ' → ' + v.to +
          ' · ' + (v.active ? 'Active' : 'Inactive')
        : tab === 'stations'
          ? v.code + ' · ' + v.fullName
          : tab === 'faqs'
            ? v.answer
            : v.from + ' → ' + v.to) +
      '</small></div><div>' +
      '<button class="secondary" data-edit="' + i + '">Edit</button> ' +
      '<button class="secondary danger" data-delete="' + i +
      '">Remove</button></div></div>'
    ).join('') +
    (!list.length ? '<p>No entries yet.</p>' : '');

  $('addItem').onclick = () => editItem(tab, -1);

  $('removeAll').onclick = safe(async () => {
    const phrase = 'REMOVE ALL ' + tab.toUpperCase();

    if (
      prompt('Type ' + phrase + ' to delete every ' + tab + ' entry:') !== phrase
    ) return;

    await api(
      '/api/admin/remove-all-' + tab,
      'POST',
      { confirm: phrase }
    );

    catalog = await api('/api/admin/catalog');
    applyCatalog();
    adminHome(tab);
    toast('Removed all ' + tab);
  });

  document.querySelectorAll('[data-edit]').forEach(b => {
    b.onclick = () => editItem(tab, Number(b.dataset.edit));
  });

  document.querySelectorAll('[data-delete]').forEach(b => {
    b.onclick = () => {
      const index = Number(b.dataset.delete);

      open(
        '<h2>Remove this item?</h2>' +
        '<p>For trains with tickets, consider setting Active to false instead.</p>' +
        '<div class="ticket-actions">' +
        '<button class="primary" id="noDelete">Go back</button>' +
        '<button class="secondary danger" id="yesDelete">Remove item</button>' +
        '</div>'
      );

      $('noDelete').onclick = () => adminHome(tab);

      $('yesDelete').onclick = safe(async () => {
        const next = structuredClone(catalog);
        next[tab].splice(index, 1);

        catalog = await api('/api/admin/catalog', 'PUT', next);
        applyCatalog();
        adminHome(tab);
        toast('Item removed');
      });
    };
  });
}

function editItem(type, index) {
  const first = catalog.stations?.[0]?.name || '';
  const second = catalog.stations?.[1]?.name || first;

  const defaults = {
    faqs: { question: '', answer: '' },
    stations: { name: '', code: '', fullName: '' },
    trains: {
      id: '',
      name: '',
      from: first,
      to: second,
      departure: '09:00',
      minutes: 120,
      capacity: 72,
      classes: ['SL'],
      active: true
    },
    destinations: {
      title: '',
      from: first,
      to: second,
      subtitle: '',
      tag: '',
      image: '',
      style: 'coast'
    }
  };

  const v = structuredClone(
    type === 'settings'
      ? { logoImage: '', ...catalog.settings }
      : index < 0 ? defaults[type] : catalog[type][index]
  );

  const labels = {
    question: 'FAQ question',
    answer: 'FAQ answer',
    name: 'Name',
    code: 'Station code',
    fullName: 'Full station name',
    id: 'Unique train ID',
    from: 'Departure station',
    to: 'Arrival station',
    departure: 'Departure time',
    minutes: 'Duration (minutes)',
    capacity: 'Seats per coach class / date',
    classes: 'Coach classes (SL, 3A, 2A, 1A, CC, EC, 2S)',
    active: 'Service active',
    title: 'Destination title',
    subtitle: 'Destination subtitle',
    tag: 'Card label',
    image: 'Card image URL or upload',
    style: 'Fallback card style',
    brand: 'Brand name',
    headline: 'Hero heading',
    description: 'Hero description',
    eyebrow: 'Hero top label',
    announcement: 'Announcement',
    logoImage: 'Server logo (PNG/JPEG/WebP URL or upload)',
    heroImage: 'Hero image URL or upload',
    journeyHeading: 'Destination section heading',
    journeySubtitle: 'Destination section subtitle',
    footerText: 'Footer description'
  };

  const field = (key, value) => {
    let input;

    if (key === 'answer') {
      input =
        '<textarea name="answer" required maxlength="2000">' +
        esc(value) + '</textarea>';
    } else if (key === 'from' || key === 'to') {
      input =
        '<select name="' + key + '">' +
        catalog.stations.map(s =>
          '<option ' + (s.name === value ? 'selected' : '') + '>' +
          esc(s.name) + '</option>'
        ).join('') +
        '</select>';
    } else if (key === 'active') {
      input =
        '<select name="active">' +
        '<option value="true" ' + (value ? 'selected' : '') + '>Yes</option>' +
        '<option value="false" ' + (!value ? 'selected' : '') +
        '>No</option></select>';
    } else if (key === 'style') {
      input =
        '<select name="style">' +
        ['coast', 'desert', 'city', 'river'].map(s =>
          '<option ' + (s === value ? 'selected' : '') + '>' +
          s + '</option>'
        ).join('') + '</select>';
    } else if (key === 'classes') {
      input =
        '<div class="coach-options">' +
        Object.entries(classes).map(([code, name]) =>
          '<label class="coach-check">' +
          '<input type="checkbox" name="coachOptions" value="' + code +
          '" ' + (value.includes(code) ? 'checked' : '') + '>' +
          '<span>' + esc(name) + '</span></label>'
        ).join('') + '</div>';
    } else if (['image', 'heroImage', 'logoImage'].includes(key)) {
      input =
        '<input name="' + key + '" value="' + esc(value) +
        '" placeholder="https://…">' +
        '<input type="file" data-image-field="' + key +
        '" accept="image/png,image/jpeg,image/webp">';
    } else {
      input =
        '<input name="' + key + '" value="' +
        esc(Array.isArray(value) ? value.join(',') : value) +
        '" type="' +
        (['minutes', 'capacity'].includes(key)
          ? 'number'
          : key === 'departure' ? 'time' : 'text') +
        '" required>';
    }

    return '<div class="' +
      ([
        'description','announcement','footerText','image',
        'heroImage','logoImage','classes','question','answer'
      ].includes(key) ? 'wide' : '') +
      '"><label>' + esc(labels[key] || key) +
      '</label>' + input + '</div>';
  };

  open(
    '<h2>' + (index < 0 ? 'Add' : 'Edit') + ' ' +
    esc(type) + '</h2>' +
    '<form id="editForm">' +
    '<div class="admin-editor">' +
    Object.entries(v).map(([k, val]) => field(k, val)).join('') +
    '</div>' +
    '<div id="editError" role="alert" style="color:#a21b24;font-weight:700;margin-top:10px"></div>' +
    '<div class="ticket-actions" style="margin-top:20px">' +
    '<button class="primary" type="submit" id="saveEdit">Save changes</button>' +
    '<button class="secondary" type="button" id="backAdmin">Back</button>' +
    '</div></form>',
    'CONTENT EDITOR'
  );

  $('modal').classList.add('admin-dialog');

  const backTab = type === 'settings' ? 'settings' : type;

  // Back immediately changes to a proper admin page.
  $('backAdmin').onclick = () => adminHome(backTab);

  document.querySelectorAll('[data-image-field]').forEach(input => {
    input.onchange = safe(async () => {
      const file = input.files[0];
      if (!file) return;

      if (
        !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
        file.size > 750000
      ) {
        throw Error('Choose PNG, JPEG or WebP under 750 KB.');
      }

      const imageData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      $('editForm').elements[input.dataset.imageField].value = imageData;
      toast('Image attached. Save changes to publish.');
    });
  });

  $('editForm').onsubmit = async e => {
    e.preventDefault();

    const form = e.currentTarget;
    const save = $('saveEdit');
    const errorBox = $('editError');

    if (save.disabled) return;

    errorBox.textContent = '';
    save.disabled = true;
    save.textContent = 'Saving…';

    try {
      const values = Object.fromEntries(new FormData(form));

      if (type === 'trains') {
        values.minutes = Number(values.minutes);
        values.capacity = Number(values.capacity);
        values.active = values.active === 'true';
        values.classes = new FormData(form).getAll('coachOptions');
        delete values.coachOptions;

        if (!values.classes.length) {
          throw Error('Select at least one coach class.');
        }
      }

      const next = structuredClone(catalog);

      if (type === 'settings') {
        next.settings = values;
      } else if (index < 0) {
        next[type].push(values);
      } else {
        next[type][index] = values;
      }

      catalog = await api('/api/admin/catalog', 'PUT', next);

      applyCatalog();
      adminHome(backTab);
      toast('Changes saved for everyone');
    } catch (error) {
      errorBox.textContent = 'Save failed: ' + error.message;
      errorBox.scrollIntoView({ block: 'nearest' });
    } finally {
      save.disabled = false;
      save.textContent = 'Save changes';
    }
  };
}

// Initial page setup
applyCatalog();

(async () => {
  if (location.protocol === 'file:') return;

  try {
    catalog = await api('/api/catalog');
    me = await api('/api/me');
    online = true;

    applyCatalog();

    if (me.user) {
      $('loginButton').textContent = '@' + me.user.username;
      await loadTickets();
    }
  } catch (error) {
    console.warn('Swift Rail initialization:', error);
    toast('Unable to load Swift Rail services. Please refresh.');
  }
})();

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    entries => entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    }),
    { threshold: 0.08 }
  );

  document.querySelectorAll(
    '.content-section,.why-section,.closing,.feature'
  ).forEach(el => {
    el.classList.add('reveal');
    observer.observe(el);
  });
}

let scrollPending = false;

window.addEventListener('scroll', () => {
  if (scrollPending) return;
  scrollPending = true;

  requestAnimationFrame(() => {
    const max =
      document.documentElement.scrollHeight - window.innerHeight;

    $('scrollProgress').style.transform =
      'scaleX(' +
      (max > 0 ? Math.min(window.scrollY / max, 1) : 0) +
      ')';

    scrollPending = false;
  });
}, { passive: true });

const pauseButton = $('pauseMotion');

if (pauseButton) {
  pauseButton.onclick = () => {
    const panel = document.querySelector('.motion-panel');
    const paused = panel.classList.toggle('motion-paused');

    pauseButton.textContent = paused
      ? 'Play animation'
      : 'Pause animation';

    pauseButton.setAttribute('aria-pressed', String(paused));
  };
}

let hoverFrame = 0;

document.addEventListener('pointermove', event => {
  if (
    event.pointerType !== 'mouse' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) return;

  const target = event.target.closest(
    'button,a,.train-card,.destination,.faq-item,.modal-input,.station-field,.date-field,.quota-field'
  );

  if (!target) return;

  cancelAnimationFrame(hoverFrame);

  hoverFrame = requestAnimationFrame(() => {
    const rect = target.getBoundingClientRect();

    target.style.setProperty(
      '--pointer-x',
      (event.clientX - rect.left) + 'px'
    );

    target.style.setProperty(
      '--pointer-y',
      (event.clientY - rect.top) + 'px'
    );
  });
}, { passive: true });
