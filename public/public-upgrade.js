
// Swift Rail Admin Control Centre V2
// Save as: public/public-upgrade.js
(() => {
  'use strict';

  if (window.__swiftRailV2Loaded) return;
  window.__swiftRailV2Loaded = true;

  const style = document.createElement('style');

  style.textContent = `
    #srv2-bar {
      position:fixed;right:18px;bottom:18px;
      z-index:2147482000;display:flex;gap:8px;
      flex-wrap:wrap;justify-content:end;max-width:90vw
    }
    #srv2-bar button {
      background:#12325d;color:#fff;border:0;
      padding:11px 15px;border-radius:10px;
      box-shadow:0 6px 22px #0019;cursor:pointer;
      font:700 13px system-ui
    }
    #srv2-bar button.srv2-closed {background:#a9242a}
    #srv2-bar button[hidden] {display:none}
    #srv2-screen {
      position:fixed;inset:0;z-index:2147483000;
      background:#07182bc9;display:none;
      align-items:center;justify-content:center;padding:14px
    }
    #srv2-screen.open {display:flex}
    #srv2-modal {
      background:#fff5ea;color:#162d50;border-radius:18px;
      padding:22px;width:min(1000px,96vw);max-height:92vh;
      overflow:auto;box-shadow:0 24px 80px #0007;
      font:14px system-ui
    }
    #srv2-modal * {box-sizing:border-box}
    .srv2-header {
      display:flex;align-items:center;
      justify-content:space-between;gap:12px;
      flex-wrap:wrap;margin-bottom:16px
    }
    .srv2-header h2 {
      font:bold 24px system-ui;margin:0;color:#17345b
    }
    .srv2-actions {
      display:flex;gap:8px;flex-wrap:wrap;margin:10px 0
    }
    #srv2-modal button {
      background:white;border:1px solid #d7c8b7;
      color:#16355b;border-radius:9px;padding:9px 12px;
      font:650 13px system-ui;cursor:pointer
    }
    #srv2-modal button:hover {filter:brightness(.97)}
    #srv2-modal button.primary {
      background:#173965;border-color:#173965;color:white
    }
    #srv2-modal button.danger {
      background:#bd3828;border-color:#bd3828;color:white
    }
    #srv2-modal button:disabled {
      cursor:not-allowed;opacity:.5
    }
    .srv2-card {
      background:#ffe8d5;border:1px solid #e6bea0;
      border-radius:12px;padding:13px;margin:10px 0
    }
    .srv2-note {
      color:#596b83;font:13px system-ui;margin:9px 0
    }
    .srv2-error {
      background:#ffebeb;color:#911e22;padding:12px;
      margin:10px 0;border-radius:9px;white-space:pre-wrap
    }
    .srv2-good {
      background:#e8f9ed;color:#11663c;padding:12px;
      margin:10px 0;border-radius:9px
    }
    .srv2-grid {
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(190px,1fr));
      gap:12px
    }
    .srv2-field {
      display:block;font:650 12px system-ui;margin:8px 0
    }
    .srv2-field input,
    .srv2-field textarea,
    .srv2-field select,
    #srv2-modal select {
      width:100%;display:block;border:1px solid #bcbec5;
      border-radius:8px;padding:10px;background:white;
      color:#17345b;font:14px system-ui;margin-top:5px
    }
    .srv2-field textarea {min-height:70px}
    .srv2-seats {
      display:grid;
      grid-template-columns:repeat(8,minmax(32px,1fr));
      gap:6px;margin:15px 0
    }
    #srv2-modal .srv2-seats button {
      padding:9px 0;background:#e6f8ed;
      border-color:#a2cabb;color:#145438
    }
    #srv2-modal .srv2-seats button[aria-pressed="true"] {
      background:#1863a8;color:white
    }
    #srv2-modal .srv2-seats button:disabled {
      background:#f0cbcb;color:#7c2525
    }
    @media(max-width:550px) {
      #srv2-modal {padding:15px}
      .srv2-seats {
        grid-template-columns:repeat(6,minmax(30px,1fr))
      }
      .srv2-header h2 {font-size:19px}
    }
  `;

  document.head.append(style);

  const node = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text !== undefined) n.textContent = String(text);
    if (cls) n.className = cls;
    return n;
  };

  const control = (label, callback, cls = '') => {
    const b = node('button', label, cls);
    b.type = 'button';

    b.addEventListener('click', () => {
      Promise.resolve().then(callback).catch(showError);
    });

    return b;
  };

  const actionRow = (...buttons) => {
    const r = node('div', undefined, 'srv2-actions');
    r.append(...buttons);
    return r;
  };

  const bar = node('div');
  bar.id = 'srv2-bar';

  const screen = node('div');
  screen.id = 'srv2-screen';

  const modal = node('section');
  modal.id = 'srv2-modal';

  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');

  screen.append(modal);
  document.body.append(bar, screen);

  function note(text, cls = 'srv2-note') {
    const p = node('p', text, cls);
    modal.append(p);
    return p;
  }

  function close() {
    screen.classList.remove('open');
    modal.replaceChildren();
  }

  screen.addEventListener('click', e => {
    if (e.target === screen) close();
  });

  document.addEventListener('keydown', e => {
    if (
      e.key === 'Escape' &&
      screen.classList.contains('open')
    ) {
      close();
    }
  });

  function page(title, back) {
    modal.replaceChildren();

    const head = node('div', undefined, 'srv2-header');
    head.append(node('h2', title));

    head.append(actionRow(
      ...(back ? [control('← Back', back)] : []),
      control('✕ Close', close)
    ));

    modal.append(head);
    screen.classList.add('open');
  }

  function loading(title, back) {
    page(title, back);
    note('Loading…');
  }

  function showError(error) {
    console.error('Swift Rail V2:', error);

    if (!screen.classList.contains('open')) {
      page('Swift Rail');
    }

    note(error?.message || String(error), 'srv2-error');
  }

  async function api(url, options = {}) {
    const res = await fetch(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      ...options
    });

    const raw = await res.text();
    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      throw Error(
        `Server returned HTTP ${res.status} instead of JSON.`
      );
    }

    if (!res.ok) {
      throw Error(data.error || `Request failed (${res.status}).`);
    }

    return data;
  }

  let session = null;
  let sessionTime = 0;
  let sessionInflight = null;

  async function me(force = false) {
    if (
      !force &&
      session &&
      Date.now() - sessionTime < 15000
    ) {
      return session;
    }

    if (sessionInflight) return sessionInflight;

    sessionInflight = api('/api/me')
      .then(data => {
        session = data;
        sessionTime = Date.now();
        return data;
      })
      .finally(() => {
        sessionInflight = null;
      });

    return sessionInflight;
  }

  async function requireAdmin() {
    const data = await me();

    if (!data.user) {
      throw Error('Sign in with Discord first.');
    }

    if (!data.admin) {
      throw Error(
        'Administrator access not verified. Please sign in again or check Discord permissions.'
      );
    }

    return data;
  }

  async function mutate(url, method, payload) {
    const user = await requireAdmin();

    return api(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': user.csrf
      },
      body: JSON.stringify(payload)
    });
  }

  async function catalog() {
    await requireAdmin();
    return api('/api/admin/catalog');
  }

  async function saveCatalog(data) {
    return mutate('/api/admin/catalog', 'PUT', data);
  }

  const statusButton = control(
    'Booking Status',
    statusPage
  );

  const ticketsButton = control(
    '🎫 My PDF Tickets',
    myTickets
  );

  const adminButton = control(
    '⚙ Admin Centre V2',
    home
  );

  ticketsButton.hidden = true;
  adminButton.hidden = true;

  bar.append(statusButton, ticketsButton, adminButton);

  async function refreshStatus() {
    try {
      const x = await api('/api/booking-status');

      statusButton.textContent = x.open
        ? '🟢 Booking OPEN'
        : '🔴 Booking CLOSED';

      statusButton.classList.toggle(
        'srv2-closed',
        !x.open
      );
    } catch {
      statusButton.textContent = 'Booking status unavailable';
    }
  }

  async function refreshUser() {
    try {
      const x = await me(true);
      ticketsButton.hidden = !x.user;
      adminButton.hidden = !x.user;
    } catch {
      ticketsButton.hidden = true;
      adminButton.hidden = true;
    }
  }

  async function home() {
    loading('Swift Rail • Admin Control Centre V2');
    await requireAdmin();

    page('Swift Rail • Admin Control Centre V2');

    note(
      'All booking requests remain Pending until staff approval or emergency auto-confirm.'
    );

    modal.append(actionRow(
      control(
        'Booking OPEN / CLOSED',
        statusPage,
        'primary'
      ),
      control(
        'Pending Bookings',
        pending,
        'primary'
      ),
      control('All Bookings', allBookings),
      control(
        'Emergency Auto Confirm',
        autoConfirm,
        'danger'
      )
    ));

    modal.append(actionRow(
      ...['trains', 'stations', 'destinations', 'faqs']
        .map(kind =>
          control(
            kind[0].toUpperCase() + kind.slice(1),
            () => collection(kind)
          )
        )
    ));
  }

  async function statusPage() {
    loading('Booking Status', home);

    const s = await api('/api/booking-status');
    const user = await me();

    page(
      'Booking Status',
      user.admin ? home : undefined
    );

    note(
      s.open
        ? '🟢 Booking requests are OPEN. Staff approval is required.'
        : '🔴 Booking requests are CLOSED. Wait for an official announcement.'
    );

    if (user.admin) {
      modal.append(control(
        s.open
          ? 'Close Booking Requests'
          : 'Open Booking Requests',
        async () => {
          await mutate(
            '/api/admin/booking-status',
            'PUT',
            { open: !s.open }
          );

          await refreshStatus();
          await statusPage();
        },
        s.open ? 'danger' : 'primary'
      ));
    }
  }

  async function myTickets() {
    loading('My PDF Tickets');

    const list = await api('/api/bookings');
    page('My PDF Tickets');

    if (!list.length) {
      return note('You have no ticket requests yet.');
    }

    for (const t of list) {
      const box = node('div', undefined, 'srv2-card');

      box.append(
        node(
          'strong',
          `${t.pnr} · ${t.trainName} · ${t.status}`
        )
      );

      box.append(
        node(
          'p',
          `${t.from} → ${t.to} · ${t.date}`,
          'srv2-note'
        )
      );

      box.append(control(
        'Download PDF',
        () => {
          location.href =
            `/api/bookings/${encodeURIComponent(t.pnr)}/pdf`;
        },
        'primary'
      ));

      modal.append(box);
    }
  }

  async function pending() {
    loading('Pending Booking Requests', home);

    await requireAdmin();

    const list = await api('/api/admin/pending');

    page('Pending Booking Requests', home);

    modal.append(actionRow(
      control('Refresh', pending),
      control(
        'Emergency Auto Confirm',
        autoConfirm,
        'danger'
      )
    ));

    if (!list.length) {
      return note('There are no pending bookings.');
    }

    for (const t of list) {
      const card = node('div', undefined, 'srv2-card');

      card.append(
        node('strong', `${t.pnr} • ${t.passenger}`)
      );

      card.append(
        node(
          'p',
          `${t.trainName} · ${t.from} → ${t.to} · ${t.date} · ${t.coach}`,
          'srv2-note'
        )
      );

      card.append(actionRow(
        control(
          'Select Coach & Seat',
          () => review(t.pnr),
          'primary'
        ),
        control(
          'Reject',
          () => reject(t.pnr),
          'danger'
        )
      ));

      modal.append(card);
    }
  }

  async function allBookings() {
    loading('All Bookings', home);

    await requireAdmin();

    const list = await api('/api/admin/bookings');

    page('All Bookings', home);

    modal.append(
      control(
        'Pending Requests',
        pending,
        'primary'
      )
    );

    if (!list.length) {
      return note('No bookings yet.');
    }

    for (const t of list) {
      const card = node('div', undefined, 'srv2-card');

      card.append(
        node(
          'strong',
          `${t.pnr} · ${t.status} · ${t.passenger}`
        )
      );

      card.append(
        node(
          'p',
          `${t.trainName} · ${t.date} · ${t.coach} · ${
            t.seat ? `Seat ${t.seat}` : 'No seat allocated'
          }`,
          'srv2-note'
        )
      );

      if (t.status === 'Pending') {
        card.append(
          control(
            'Review Booking',
            () => review(t.pnr)
          )
        );
      }

      modal.append(card);
    }
  }

  async function review(pnr) {
    loading('Seat Allocation', pending);

    await requireAdmin();

    const data = await api(
      `/api/admin/seat-map?pnr=${encodeURIComponent(pnr)}`
    );

    page(`Allocate Seat • ${pnr}`, pending);

    note(
      `${data.className} · ${data.config.coaches} coaches · ${data.config.seats} seats per coach`
    );

    const select = node('select');

    for (const coach of data.coaches) {
      const option = node(
        'option',
        `Coach ${coach.number}`
      );

      option.value = coach.number;
      select.append(option);
    }

    modal.append(select);

    const grid = node(
      'div',
      undefined,
      'srv2-seats'
    );

    modal.append(grid);

    const chosen = note(
      'Select an available seat.'
    );

    let chosenSeat = null;

    function draw() {
      chosenSeat = null;
      grid.replaceChildren();

      const coach = data.coaches.find(
        c => c.number === Number(select.value)
      );

      if (!coach) return;

      for (const seat of coach.seats) {
        const b = control(
          String(seat.number),
          () => {
            chosenSeat = seat.number;

            for (const other of grid.children) {
              other.setAttribute(
                'aria-pressed',
                other === b ? 'true' : 'false'
              );
            }

            chosen.textContent =
              `Coach ${coach.number}, Seat ${seat.number} selected`;
          }
        );

        b.disabled = seat.taken;
        b.title = seat.taken
          ? 'Already taken'
          : 'Available';

        grid.append(b);
      }
    }

    select.addEventListener('change', draw);
    draw();

    modal.append(actionRow(
      control(
        'Confirm Ticket',
        async () => {
          if (!chosenSeat) {
            throw Error('Please select a seat first.');
          }

          await mutate(
            `/api/admin/tickets/${pnr}/confirm`,
            'POST',
            {
              coachNumber: Number(select.value),
              seat: chosenSeat
            }
          );

          await pending();
        },
        'primary'
      ),
      control(
        'Reject Booking',
        () => reject(pnr),
        'danger'
      )
    ));
  }

  function reject(pnr) {
    page(`Reject Booking • ${pnr}`, pending);

    const label = node(
      'label',
      'Rejection reason',
      'srv2-field'
    );

    const reason = node('textarea');
    label.append(reason);
    modal.append(label);

    modal.append(control(
      'Confirm Rejection',
      async () => {
        if (!confirm(`Reject booking ${pnr}?`)) return;

        await mutate(
          `/api/admin/tickets/${pnr}/reject`,
          'POST',
          {
            reason:
              reason.value.trim() || 'Rejected by staff'
          }
        );

        await pending();
      },
      'danger'
    ));
  }

  function autoConfirm() {
    page('Emergency Auto Confirm', home);

    note(
      'Confirm every pending request with an available seat. Requests without seats will remain pending.'
    );

    modal.append(control(
      'Auto Confirm All Pending',
      async () => {
        const confirmation = prompt(
          'Type AUTO CONFIRM PENDING to proceed.'
        );

        if (confirmation !== 'AUTO CONFIRM PENDING') {
          return;
        }

        const result = await mutate(
          '/api/admin/auto-confirm',
          'POST',
          { confirm: confirmation }
        );

        page('Auto Confirm Results', home);

        note(
          `${result.confirmed} confirmed, ${result.skipped} still pending.`,
          'srv2-good'
        );
      },
      'danger'
    ));
  }

  const itemLabel = v =>
    v && typeof v === 'object'
      ? [
          v.id,
          v.name,
          v.title,
          v.question
        ].filter(Boolean).join(' • ') || '(unnamed)'
      : String(v);

  async function collection(kind) {
    loading(`Manage ${kind}`, home);

    const data = await catalog();

    page(
      `Manage ${kind[0].toUpperCase() + kind.slice(1)}`,
      home
    );

    const list = data[kind];

    if (!Array.isArray(list)) {
      return note(
        `Catalog does not contain ${kind}.`
      );
    }

    note(`${list.length} entries`);

    modal.append(actionRow(
      control(
        'Add New',
        () => edit(kind, -1),
        'primary'
      ),
      control(
        `Remove ALL ${kind}`,
        async () => {
          const confirmation =
            `REMOVE ALL ${kind.toUpperCase()}`;

          if (
            prompt(`Type ${confirmation} to continue.`) !==
            confirmation
          ) {
            return;
          }

          await mutate(
            `/api/admin/remove-all-${kind}`,
            'POST',
            { confirm: confirmation }
          );

          await collection(kind);
        },
        'danger'
      )
    ));

    list.forEach((record, index) => {
      const card = node(
        'div',
        undefined,
        'srv2-card'
      );

      card.append(
        node('strong', itemLabel(record))
      );

      if (kind === 'trains') {
        card.append(
          node(
            'p',
            `Default capacity: ${record.capacity} seats per class`,
            'srv2-note'
          )
        );
      }

      card.append(actionRow(
        control(
          'Edit',
          () => edit(kind, index)
        ),
        control(
          'Remove',
          async () => {
            if (
              !confirm(`Remove ${itemLabel(record)}?`)
            ) {
              return;
            }

            const latest = await catalog();
            latest[kind].splice(index, 1);

            await saveCatalog(latest);
            await collection(kind);
          },
          'danger'
        ),
        ...(
          kind === 'trains'
            ? [
                control(
                  'Coach Seats',
                  () => seatConfig(record.id),
                  'primary'
                )
              ]
            : []
        )
      ));

      modal.append(card);
    });
  }

  function newRecord(kind, data) {
    const sample = data[kind]?.[0];

    if (sample !== undefined) {
      const r = JSON.parse(JSON.stringify(sample));

      if (r && typeof r === 'object') {
        if ('id' in r) {
          r.id = `NEW${String(Date.now()).slice(-7)}`;
        }

        if ('name' in r) {
          r.name = 'New Entry';
        }
      }

      return r;
    }

    if (kind === 'trains') {
      return {
        id: `SR${String(Date.now()).slice(-5)}`,
        name: 'New Service',
        from: 'Origin',
        to: 'Destination',
        departure: '10:00',
        minutes: 120,
        classes: ['Sleeper (SL)'],
        capacity: 72,
        active: true
      };
    }

    if (kind === 'stations') {
      return {
        id: `ST${String(Date.now()).slice(-5)}`,
        name: 'New Station'
      };
    }

    if (kind === 'destinations') {
      return {
        title: 'New Destination',
        description: 'Explore a destination'
      };
    }

    return {
      question: 'New Question',
      answer: 'New Answer'
    };
  }

  function encodeValue(value) {
    return value && typeof value === 'object'
      ? JSON.stringify(value)
      : String(value ?? '');
  }

  function parseValue(raw, sample) {
    if (typeof sample === 'number') {
      const value = Number(raw);

      if (!Number.isFinite(value)) {
        throw Error('Enter a valid number.');
      }

      return value;
    }

    if (sample && typeof sample === 'object') {
      try {
        return JSON.parse(raw);
      } catch {
        throw Error('Invalid JSON value.');
      }
    }

    return String(raw).trim();
  }

  async function edit(kind, index) {
    loading(
      'Edit Entry',
      () => collection(kind)
    );

    const data = await catalog();

    const entry = index < 0
      ? newRecord(kind, data)
      : JSON.parse(JSON.stringify(data[kind][index]));

    page(
      `${index < 0 ? 'Add' : 'Edit'} ${kind.slice(0, -1)}`,
      () => collection(kind)
    );

    const form = node('form');
    const grid = node(
      'div',
      undefined,
      'srv2-grid'
    );

    const fields = [];

    const isObject =
      entry &&
      typeof entry === 'object' &&
      !Array.isArray(entry);

    const properties = isObject
      ? Object.entries(entry)
      : [['value', entry]];

    for (const [key, initial] of properties) {
      const label = node(
        'label',
        key === 'capacity'
          ? 'Default seats per coach'
          : key,
        'srv2-field'
      );

      const input = node(
        initial && typeof initial === 'object'
          ? 'textarea'
          : 'input'
      );

      if (typeof initial === 'boolean') {
        input.type = 'checkbox';
        input.checked = initial;
      } else {
        input.value = encodeValue(initial);

        if (typeof initial === 'number') {
          input.type = 'number';
        }
      }

      label.append(input);
      grid.append(label);

      fields.push({ key, initial, input });
    }

    form.append(grid);

    const save = node(
      'button',
      'Save Changes',
      'primary'
    );

    save.type = 'submit';

    form.append(actionRow(
      save,
      control(
        'Cancel',
        () => collection(kind)
      )
    ));

    form.addEventListener('submit', e => {
      e.preventDefault();

      if (save.disabled) return;
      save.disabled = true;

      (async () => {
        const updated = isObject ? {} : null;
        let scalar;

        for (const f of fields) {
          const value =
            typeof f.initial === 'boolean'
              ? f.input.checked
              : parseValue(
                  f.input.value,
                  f.initial
                );

          if (updated) {
            updated[f.key] = value;
          } else {
            scalar = value;
          }
        }

        const latest = await catalog();

        if (index < 0) {
          latest[kind].push(updated ?? scalar);
        } else {
          latest[kind][index] = updated ?? scalar;
        }

        await saveCatalog(latest);
        await collection(kind);
      })()
        .catch(showError)
        .finally(() => {
          save.disabled = false;
        });
    });

    modal.append(form);
  }

  async function seatConfig(trainId) {
    loading(
      'Configure Coach Seats',
      () => collection('trains')
    );

    const data = await api(
      `/api/admin/seat-config?trainId=${encodeURIComponent(trainId)}`
    );

    page(
      `Coach Capacity • ${trainId}`,
      () => collection('trains')
    );

    note(
      'Configure capacity for your Roblox rolling stock. The app prevents reducing capacity below already assigned seats.'
    );

    for (const entry of data.classes) {
      const card = node(
        'div',
        undefined,
        'srv2-card'
      );

      card.append(
        node('strong', entry.name)
      );

      const form = node('form');
      const grid = node(
        'div',
        undefined,
        'srv2-grid'
      );

      const makeNumber = (
        labelText,
        value,
        min,
        max
      ) => {
        const label = node(
          'label',
          labelText,
          'srv2-field'
        );

        const input = node('input');

        input.type = 'number';
        input.min = String(min);
        input.max = String(max);
        input.value = String(value);
        input.required = true;

        label.append(input);
        grid.append(label);

        return input;
      };

      const seats = makeNumber(
        'Seats per coach',
        entry.seats,
        1,
        150
      );

      const coaches = makeNumber(
        'Number of coaches',
        entry.coaches,
        1,
        30
      );

      form.append(grid);

      const save = node(
        'button',
        'Save Coach Capacity',
        'primary'
      );

      save.type = 'submit';
      form.append(save);

      form.addEventListener('submit', e => {
        e.preventDefault();

        if (save.disabled) return;
        save.disabled = true;

        mutate(
          '/api/admin/seat-config',
          'PUT',
          {
            trainId,
            className: entry.name,
            seats: Number(seats.value),
            coaches: Number(coaches.value)
          }
        )
          .then(() => seatConfig(trainId))
          .catch(showError)
          .finally(() => {
            save.disabled = false;
          });
      });

      card.append(form);
      modal.append(card);
    }
  }

  void refreshStatus();
  void refreshUser();

  setInterval(() => {
    void refreshStatus();
  }, 60000);
})();
