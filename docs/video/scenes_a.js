/* ---------- 1. Intro ---------- */
scene({ title: 'AgentIQ', dur: 9, bare: true }, (R, tl) => {
  const cx = 960, cy = 400;
  for (let i = 0; i < 4; i++) {
    const r = el('circle', { cx, cy, r: 60, fill: 'none', stroke: C.orch, 'stroke-width': 2, opacity: 0 }, R);
    tl.fromTo(r, { attr: { r: 70 }, opacity: 0.8 }, { attr: { r: 380 + i * 60 }, opacity: 0, duration: 3.4, ease: 'power1.out' }, 0.4 + i * 0.55);
  }
  const hexPts = (rad) => [0, 1, 2, 3, 4, 5].map((k) => {
    const a = (Math.PI / 3) * k - Math.PI / 6;
    return [cx + rad * Math.cos(a), cy + rad * Math.sin(a)].join(',');
  }).join(' ');
  const hex = el('polygon', { points: hexPts(125), fill: 'url(#gHex)', stroke: C.orch, 'stroke-width': 5, filter: 'url(#glow)' }, R);
  pop(tl, hex, 0.2, 0.9);
  const iq = txt(R, cx, cy + 4, 'IQ', { size: 96, weight: 800 });
  pop(tl, iq, 0.6, 0.8);

  const orb = grp(R, cx, cy);
  [C.book, C.know, C.sent, C.fol].forEach((col, i) => {
    const a = (Math.PI / 2) * i;
    el('circle', { cx: 205 * Math.cos(a), cy: 205 * Math.sin(a), r: 15, fill: col, filter: 'url(#glow)' }, orb);
  });
  tl.from(orb, { autoAlpha: 0, duration: 0.6 }, 1.2);
  tl.to(orb, { rotation: 360, duration: 9, ease: 'none' }, 0);

  const title = txt(R, cx, 690, 'AgentIQ', { size: 150, weight: 800 });
  title.setAttribute('clip-path', 'url(#clipTitle)');
  tl.fromTo('#clipTitleRect', { attr: { x: cx, width: 0 } }, { attr: { x: cx - 480, width: 960 }, duration: 1.1, ease: 'power3.inOut' }, 1.0);
  const sub = txt(R, cx, 822, 'Multi-agent customer-support calling system', { size: 36, weight: 500, fill: C.ink2 });
  rise(tl, sub, 2.0, 0.7);

  const row = grp(R, 0, 920);
  ['📞', '💬', '✉️', '🏨', '🍽️', '🩺'].forEach((e, i) => {
    const t = ico(row, cx - 275 + i * 110, 0, e, 56);
    rise(tl, t, 2.6 + i * 0.15, 0.5, 30);
  });
  const sep = el('line', { x1: cx - 5, x2: cx - 5, y1: -26, y2: 26, stroke: C.line, 'stroke-width': 3 }, row);
  sep.setAttribute('transform', 'translate(110 0)');
  fade(tl, sep, 3.2);
});

/* ---------- 2. Big picture ---------- */
scene({ title: 'The big picture', dur: 15, color: C.orch }, (R, tl) => {
  // Operator side
  const op = box(R, 90, 330, 230, 150, { icon: '🧑', title: 'Operator', color: C.fol, tsize: 28 });
  const dash = box(R, 90, 560, 230, 150, { icon: '🖥️', title: 'Dashboard', color: C.fol, tsize: 28 });
  const prof = box(R, 440, 400, 270, 340, { color: C.know, fill: C.panel2, r: 22 });
  txt(prof, 135, 40, '📋 Business profile', { size: 25 });
  const rows = ['hours', 'resources', 'policies', 'FAQs', 'escalation', 'follow-up'];
  rows.forEach((r, i) => {
    rect(prof, 28, 85 + i * 40, 90 + (i % 3) * 30, 14, { r: 7, fill: C.know });
    rect(prof, 28 + 110 + (i % 3) * 30, 85 + i * 40, 90 - (i % 3) * 20, 14, { r: 7, fill: C.line });
  });
  pop(tl, op, 0.6); pop(tl, dash, 1.2); pop(tl, prof, 2.0);
  const f1 = flow(R, [[205, 480], [205, 560]], { color: C.fol }); drawIn(tl, f1, 1.0, 0.5);
  const f2 = flow(R, [[320, 635], [380, 635], [380, 570], [436, 570]], { color: C.fol }); drawIn(tl, f2, 1.8, 0.7);

  // Core
  const cx = 1010, cy = 570;
  const core = grp(R, cx, cy);
  const hp = [0, 1, 2, 3, 4, 5].map((k) => { const a = (Math.PI / 3) * k - Math.PI / 6; return [150 * Math.cos(a), 150 * Math.sin(a)].join(','); }).join(' ');
  el('polygon', { points: hp, fill: 'url(#gHex)', stroke: C.orch, 'stroke-width': 5, filter: 'url(#glow)' }, core);
  txt(core, 0, -22, '🧠', { size: 70, weight: 400 });
  txt(core, 0, 48, 'AgentIQ', { size: 36, weight: 800 });
  const dots = [C.book, C.know, C.sent, C.fol].map((col, i) => el('circle', { cx: -54 + i * 36, cy: 98, r: 10, fill: col }, core));
  pop(tl, core, 3.0, 0.9);
  tl.from(dots, { scale: 0, transformOrigin: '50% 50%', stagger: 0.12, duration: 0.4 }, 3.6);
  const cfg = flow(R, [[710, 570], [858, 570]], { color: C.know }); drawIn(tl, cfg, 3.3, 0.6);
  const cfgPk = packet(R, C.know);
  for (let i = 0; i < 3; i++) travel(tl, cfgPk, cfg, 4.2 + i * 0.7, 0.6);
  pop(tl, pill(R, 785, 520, 'config', C.know, { size: 18 }), 3.6, 0.4);

  // Customers
  const cust = [
    { y: 330, e: '📞', n: 'Call' }, { y: 560, e: '💬', n: 'SMS' }, { y: 790, e: '✉️', n: 'Email' },
  ];
  cust.forEach((c, i) => {
    const b = box(R, 1560, c.y - 55, 270, 130, { icon: c.e, title: 'Customer', sub: c.n, color: C.orch, row: true, tsize: 27 });
    pop(tl, b, 4.4 + i * 0.35);
    const to = flow(R, [[1555, c.y + 4], [1380, c.y + 4], [1250, 570 + (c.y - 570) * 0.35]], { color: C.orch });
    drawIn(tl, to, 5.0 + i * 0.35, 0.7);
    const back = flow(R, [[1250, 575 + (c.y - 570) * 0.35 + 22], [1380, c.y + 36], [1555, c.y + 36]], { color: C.ok, opacity: 0.8 });
    drawIn(tl, back, 5.2 + i * 0.35, 0.7);
    const p1 = packet(R, C.orch), p2 = packet(R, C.ok);
    for (let k = 0; k < 2; k++) {
      travel(tl, p1, to, 7.3 + k * 2.8 + i * 0.5, 0.9);
      travel(tl, p2, back, 8.4 + k * 2.8 + i * 0.5, 0.9);
    }
  });
  const dom = grp(R, 960, 925);
  ['🏨 Hotel', '🍽️ Restaurant', '🩺 Clinic'].forEach((s, i) => {
    const p = pill(dom, -300 + i * 300, 0, s, [C.orch, C.book, C.know][i], { size: 22 });
    pop(tl, p, 11 + i * 0.3, 0.4);
  });
  const same = pill(dom, 0, 62, 'same code · different profile', C.ink2, { size: 20 });
  rise(tl, same, 12.2, 0.5, 14);
});

/* ---------- 3. Architecture layers ---------- */
scene({ title: 'Architecture at a glance', dur: 20, color: C.orch }, (R, tl) => {
  const bandX = 90, bandW = 1400;
  const band = (y, h, label, color, icon) => {
    const b = grp(R, bandX, y);
    el('rect', { width: bandW, height: h, rx: 20, fill: color, opacity: 0.07 }, b);
    el('rect', { width: bandW, height: h, rx: 20, fill: 'none', stroke: color, 'stroke-width': 2, opacity: 0.55 }, b);
    const tag = pill(b, 26, 0, icon + ' ' + label, color, { anchor: 'start', size: 19 });
    gsap.set(tag, { y: -2 });
    rise(tl, b, 0.3 + (y - 150) / 1400, 0.6, 24);
    return b;
  };
  const chB = band(165, 170, 'CHANNELS', C.orch, '🔌');
  const orB = band(375, 170, 'ORCHESTRATOR', C.orch, '🧭');
  const agB = band(585, 190, 'SPECIALIST AGENTS', C.book, '🤖');
  const dtB = band(815, 160, 'DATA', C.data, '🗄️');

  // channels
  [['📞', 'Voice', 'Twilio'], ['💬', 'SMS', 'Twilio'], ['✉️', 'Email', 'IMAP + SMTP'], ['🖥️', 'Text console', 'dashboard']].forEach((c, i) => {
    const b = box(chB, 40 + i * 335, 62, 300, 96, { icon: c[0], title: c[1], sub: c[2], row: true, color: C.orch, tsize: 25, r: 16 });
    pop(tl, b, 1.6 + i * 0.25, 0.5);
  });
  // orchestrator
  [['understand'], ['plan'], ['dispatch'], ['reply']].forEach((c, i) => {
    const b = box(orB, 40 + i * 270, 66, 215, 80, { title: c[0], color: C.orch, tsize: 26, r: 40, mono: true });
    pop(tl, b, 3.0 + i * 0.25, 0.5);
    if (i < 3) { const a = flow(orB, [[260 + i * 270, 106], [304 + i * 270, 106]], { color: C.orch, w: 2.5 }); drawIn(tl, a, 3.4 + i * 0.25, 0.3); }
  });
  const mem = box(orB, 1130, 66, 230, 80, { icon: '🧠', title: 'memory', row: true, color: C.fol, tsize: 24, r: 40 });
  pop(tl, mem, 4.2, 0.5);
  // agents
  [[C.book, '📅', 'Booking'], [C.know, '📚', 'Knowledge'], [C.sent, '💔', 'Sentiment'], [C.fol, '🔔', 'Follow-Up']].forEach((a, i) => {
    const b = box(agB, 40 + i * 335, 60, 300, 112, { icon: a[1], title: a[2], row: true, color: a[0], tsize: 30, r: 16 });
    pop(tl, b, 5.0 + i * 0.3, 0.5);
  });
  // data
  [['🐘', 'PostgreSQL', 'source of truth', C.data], ['🔷', 'ChromaDB', 'per-tenant vectors', C.know], ['⚡', 'Redis', 'cache only', C.warn]].forEach((a, i) => {
    const b = box(dtB, 40 + i * 450, 46, 400, 92, { icon: a[0], title: a[1], sub: a[2], row: true, color: a[3], tsize: 26, r: 16 });
    pop(tl, b, 6.6 + i * 0.3, 0.5);
  });
  // right side
  const dash = box(R, 1560, 250, 280, 150, { icon: '🖥️', title: 'Dashboard', sub: 'React · REST + JWT', color: C.fol, tsize: 28 });
  const ev = box(R, 1560, 470, 280, 150, { icon: '📊', title: 'Evaluation', sub: 'harness · baselines', color: C.sent, tsize: 28 });
  const wk = box(R, 1560, 690, 280, 150, { icon: '⏱️', title: 'Workers', sub: 'follow-ups · email', color: C.fol, tsize: 28 });
  pop(tl, dash, 7.8); pop(tl, ev, 8.1); pop(tl, wk, 8.4);
  [dash, ev, wk].forEach((b, i) => {
    const y = b._y + 75;
    const f = flow(R, [[1555, y], [1500, y]], { color: C.ink2, w: 2.5 }); drawIn(tl, f, 8.4 + i * 0.2, 0.3);
  });

  // a request travels down, the answer travels back up
  const env = grp(R, 0, 0);
  const envBox = box(env, -90, -24, 180, 48, { title: 'Request', color: C.orch, tsize: 22, r: 24, fill: C.panel2 });
  gsap.set(env, { x: 440, y: 230, autoAlpha: 0 });
  tl.set(env, { autoAlpha: 1 }, 9.5);
  tl.to(env, { y: 460, duration: 1.0, ease: 'power2.inOut' }, 9.5);
  tl.to(env, { y: 680, x: 440, duration: 1.0, ease: 'power2.inOut' }, 11.0);
  tl.to(env, { y: 895, x: 650, duration: 1.0, ease: 'power2.inOut' }, 12.5);
  tl.to(env, { y: 680, x: 440, duration: 0.9, ease: 'power2.inOut' }, 14.2);
  tl.to(env, { y: 460, duration: 0.9, ease: 'power2.inOut' }, 15.3);
  tl.to(env, { y: 230, duration: 0.9, ease: 'power2.inOut' }, 16.4);
  tl.set(envBox.querySelectorAll('text')[0], {}, 14.2);
  tl.to(env, { autoAlpha: 0, duration: 0.3 }, 17.5);
  const nr = grp(R, 90, 998);
  txt(nr, 0, 0, 'NormalizedRequest', { size: 20, anchor: 'start', fill: C.orch, mono: true });
  ['tenant_id', 'profile_id', 'session_id', 'channel', 'text', 'customer_ref'].forEach((k, i) => {
    const p = pill(nr, 215 + i * 150 + (i > 1 ? (i - 1) * 8 : 0), 0, k, C.ink2, { size: 15, anchor: 'start', mono: true });
    rise(tl, p, 9.0 + i * 0.12, 0.4, 10);
  });
});

/* ---------- 4. Config, not code ---------- */
scene({ title: 'Config, not code', dur: 16, color: C.know }, (R, tl) => {
  const profX = 110, profY = 190;
  const card = box(R, profX, profY, 560, 700, { color: C.know, fill: C.panel2, r: 24 });
  const head = txt(card, 280, 52, '', { size: 34 });
  const defs = [
    {
      e: '🏨', n: 'Hotel', mode: 'overnight', color: C.orch,
      res: ['🛏️ Deluxe room  ×12  · 2 guests', '🛏️ Suite  ×4  · 4 guests', '🛏️ Family room  ×6  · 5 guests'],
      extra: ['guest name', 'phone', 'email'],
    },
    {
      e: '🍽️', n: 'Restaurant', mode: 'time_slot', color: C.book,
      res: ['🪑 Table for 2  ×8', '🪑 Table for 4  ×10', '🪑 Large table  ×3  · 8'],
      extra: ['name', 'phone', 'party size'],
    },
    {
      e: '🩺', n: 'Clinic', mode: 'time_slot', color: C.fol,
      res: ['🩺 General physician', '👶 Paediatrician', '🧪 Lab technician'],
      extra: ['name', 'phone', 'age', 'reason for visit'],
    },
  ];
  const stacks = defs.map((d, di) => {
    const s = grp(card, 0, 0);
    txt(s, 280, 52, d.e + '  ' + d.n + ' profile', { size: 34, fill: d.color });
    txt(s, 36, 128, 'resources', { size: 20, anchor: 'start', fill: C.ink2, mono: true });
    d.res.forEach((r, i) => {
      const b = box(s, 30, 152 + i * 64, 500, 52, { title: r, row: true, tsize: 21, color: d.color, r: 12 });
      gsap.set(b.querySelectorAll('text'), { 'text-anchor': 'start' });
    });
    txt(s, 36, 372, 'booking_rules.mode', { size: 20, anchor: 'start', fill: C.ink2, mono: true });
    pill(s, 330, 372, d.mode, d.color, { size: 20, mono: true });
    txt(s, 36, 440, 'required fields', { size: 20, anchor: 'start', fill: C.ink2, mono: true });
    d.extra.forEach((x, i) => pill(s, 36 + (i % 2) * 245, 490 + Math.floor(i / 2) * 52, x, C.ink2, { size: 18, anchor: 'start' }));
    let px = 36;
    ['policies', 'FAQs', 'escalation', 'follow_up'].forEach((x) => { const p = pill(s, px, 640, x, C.ink2, { size: 15, anchor: 'start', mono: true }); px += p._w + 12; });
    return s;
  });
  pop(tl, card, 0.6, 0.7);
  stacks.forEach((s, i) => {
    const at = 1.4 + i * 3.4;
    tl.fromTo(s, { autoAlpha: 0, x: 30 }, { autoAlpha: 1, x: 0, duration: 0.5, ease: 'power2.out' }, at);
    if (i < 2) tl.to(s, { autoAlpha: 0, x: -30, duration: 0.4 }, at + 3.0);
  });

  // unchanged core
  const core = box(R, 900, 330, 440, 330, { color: C.orch, fill: C.panel, r: 28 });
  txt(core, 220, 52, 'Core agents', { size: 32 });
  txt(core, 220, 92, 'orchestrator/ · agents/', { size: 19, fill: C.ink2, mono: true, weight: 500 });
  [C.book, C.know, C.sent, C.fol].forEach((c, i) => {
    el('circle', { cx: 90 + i * 87, cy: 175, r: 28, fill: c, opacity: 0.9 }, core);
  });
  [['📅', 0], ['📚', 1], ['💔', 2], ['🔔', 3]].forEach(([e, i]) => ico(core, 90 + i * 87, 177, e, 30));
  const lock = pill(core, 220, 270, '🔒 never edited per domain', C.orch, { size: 20 });
  pop(tl, core, 1.2, 0.7); pop(tl, lock, 2.0, 0.5);
  const f = flow(R, [[675, 495], [895, 495]], { color: C.know, w: 4 });
  drawIn(tl, f, 1.6, 0.6);
  const pk = packet(R, C.know, 11);
  for (let i = 0; i < 9; i++) travel(tl, pk, f, 2.3 + i * 1.2, 0.7);

  // the forbidden branch
  const bad = box(R, 1410, 330, 410, 140, { color: C.bad, fill: '#2A0F1C', r: 18, tint: false });
  txt(bad, 205, 50, 'if domain == "clinic":', { size: 24, mono: true, fill: C.bad });
  txt(bad, 205, 92, '    ...  # a bug in core code', { size: 20, mono: true, fill: C.dim, weight: 400 });
  const x = txt(R, 1615, 400, '✖', { size: 120, fill: C.bad, weight: 800 });
  gsap.set(x, { transformOrigin: '50% 50%' });
  pop(tl, bad, 5.5, 0.6);
  tl.from(x, { autoAlpha: 0, scale: 3, duration: 0.4, ease: 'power3.in' }, 6.4);

  // versioning
  const ver = grp(R, 1000, 760);
  const vh = txt(ver, 0, -50, 'Every save is a version', { size: 24, anchor: 'start', fill: C.ink2 }); rise(tl, vh, 7.8, 0.5, 12);
  ['v1', 'v2', 'v3'].forEach((v, i) => {
    const b = box(ver, i * 160, -10, 130, 70, { title: v, sub: i < 2 ? 'snapshot' : 'current', color: i < 2 ? C.dim : C.know, tsize: 26, ssize: 16, r: 14, mono: true });
    pop(tl, b, 8.0 + i * 0.6, 0.4);
    if (i < 2) { const a = flow(ver, [[i * 160 + 134, 25], [(i + 1) * 160 - 4, 25]], { color: C.ink2, w: 2.5 }); drawIn(tl, a, 8.3 + i * 0.6, 0.3); }
  });
  const stale = pill(ver, 0, 112, '409 on stale version', C.warn, { size: 19, anchor: 'start', mono: true });
  rise(tl, stale, 10.4, 0.5, 14);
  const valid = pill(ver, 250, 112, 'validated before save', C.ok, { size: 19, anchor: 'start', mono: true });
  rise(tl, valid, 10.9, 0.5, 14);
  modTag(R, 110, 960, 'app/profiles/schema.py  ·  BusinessProfileConfig', C.dim);
});

/* ---------- 5. Tenant isolation ---------- */
scene({ title: 'Tenant isolation', dur: 14, color: C.sent }, (R, tl) => {
  const lanes = [
    { n: 'Grand Hotel', c: C.orch, y: 200 },
    { n: 'Spice Table', c: C.book, y: 440 },
    { n: 'City Clinic', c: C.fol, y: 680 },
  ];
  lanes.forEach((l, i) => {
    const g = grp(R, 560, l.y);
    el('rect', { width: 1290, height: 200, rx: 22, fill: l.c, opacity: 0.07 }, g);
    el('rect', { width: 1290, height: 200, rx: 22, fill: 'none', stroke: l.c, 'stroke-width': 2, opacity: 0.6 }, g);
    pill(g, 24, 0, '🏢 tenant · ' + l.n, l.c, { anchor: 'start', size: 19 });
    const pg = box(g, 60, 55, 340, 110, { icon: '🐘', title: 'Postgres rows', sub: 'tenant_id on every query', row: true, color: C.data, tsize: 24, ssize: 17, r: 16 });
    const ch = box(g, 460, 55, 340, 110, { icon: '🔷', title: 'Chroma collection', sub: 'one per tenant', row: true, color: C.know, tsize: 24, ssize: 17, r: 16 });
    const op = box(g, 860, 55, 340, 110, { icon: '🧑', title: 'Operators', sub: 'see only their tenant', row: true, color: l.c, tsize: 24, ssize: 17, r: 16 });
    rise(tl, g, 0.4 + i * 0.4, 0.6, 30);
    [pg, ch, op].forEach((b, k) => pop(tl, b, 1.0 + i * 0.4 + k * 0.15, 0.4));
  });
  // identity sources
  const jwt = box(R, 90, 270, 360, 130, { icon: '🔑', title: 'JWT', sub: 'operator session', row: true, color: C.ok, tsize: 28, r: 18 });
  const num = box(R, 90, 450, 360, 130, { icon: '☎️', title: 'Dialled number', sub: 'Twilio mapping', row: true, color: C.ok, tsize: 28, r: 18 });
  const llm = box(R, 90, 650, 360, 130, { icon: '🤖', title: 'LLM output', sub: 'never trusted', row: true, color: C.bad, tsize: 28, r: 18 });
  pop(tl, jwt, 2.2); pop(tl, num, 2.5); pop(tl, llm, 2.8);
  const gate = box(R, 465, 380, 70, 220, { color: C.ok, r: 16 });
  txt(gate, 35, 110, 'tenant_id', { size: 22, mono: true }).setAttribute('transform', 'rotate(-90 35 110)');
  pop(tl, gate, 3.2, 0.5);
  const f1 = flow(R, [[455, 335], [465, 400]], { color: C.ok, arrow: false });
  const f2 = flow(R, [[455, 515], [465, 490]], { color: C.ok, arrow: false });
  const route = (y) => flow(R, [[536, 490], [545, 490], [545, y], [585, y]], { color: C.ok, w: 3 });
  const rts = [route(300), route(540), route(780)];
  rts.forEach((r, i) => drawIn(tl, r, 3.7 + i * 0.2, 0.5));
  const pk = packet(R, C.ok, 10);
  travel(tl, pk, rts[0], 4.6, 0.8); travel(tl, pk, rts[1], 5.6, 0.8); travel(tl, pk, rts[2], 6.6, 0.8);
  const x = txt(R, 408, 715, '✖', { size: 64, fill: C.bad, weight: 800 });
  tl.from(x, { autoAlpha: 0, scale: 3, transformOrigin: '50% 50%', duration: 0.4 }, 3.4);

  // cross-tenant attack
  const atk = packet(R, C.bad, 12);
  const a1 = flow(R, [[1300, 330], [1300, 520]], { color: C.bad, w: 3, arrow: false, dash: '10 8' });
  fade(tl, a1.path, 8.6, 0.3);
  travel(tl, atk, a1, 8.8, 0.9, { keep: true });
  const wall = el('rect', { x: 1260, y: 428, width: 80, height: 8, rx: 4, fill: C.bad }, R);
  tl.from(wall, { autoAlpha: 0, scaleX: 0, transformOrigin: '50% 50%', duration: 0.3 }, 9.3);
  const nf = pill(R, 1300, 490, '404 · exactly like a missing row', C.bad, { size: 22, solid: true });
  pop(tl, nf, 9.9, 0.5);
  tl.to(atk, { autoAlpha: 0, duration: 0.2 }, 10.0);
  modTag(R, 90, 975, 'app/tenancy/scoping.py  ·  scoped(select(Model), Model, auth.tenant_id)', C.dim);
});
