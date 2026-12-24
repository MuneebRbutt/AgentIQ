/* ---------- 19. Operator dashboard ---------- */
scene({ title: 'Operator dashboard', dur: 21, color: C.fol }, (R, tl) => {
  const WX = 90, WY = 160, WW = 1740, WH = 800;
  const win = box(R, WX, WY, WW, WH, { color: C.line, fill: '#0C1330', r: 22, tint: false });
  rect(win, 0, 0, WW, 56, { r: 22, fill: C.panel2 });
  [C.bad, C.warn, C.ok].forEach((c, i) => el('circle', { cx: 34 + i * 28, cy: 28, r: 8, fill: c }, win));
  pill(win, 540, 28, 'agentiq / profiles / grand-hotel', C.dim, { size: 18, mono: true });
  pop(tl, win, 0.4, 0.6);
  const tabs = [['🏠', 'Overview'], ['📋', 'Profile'], ['📚', 'Documents'], ['💬', 'Test console'], ['🚨', 'Escalations'], ['📊', 'Analytics'], ['📞', 'Calls, SMS & email']];
  const side = tabs.map((t, i) => {
    const b = box(win, 20, 84 + i * 90, 300, 74, { icon: t[0], title: t[1], row: true, color: C.line, tsize: 21, r: 14, tint: false });
    return b;
  });
  side.forEach((b, i) => rise(tl, b, 0.9 + i * 0.1, 0.35, 10));
  const CX = 350, CY = 84, CW = WW - 370, CH = WH - 110;
  const panels = [];
  const mkPanel = (i) => { const g = grp(win, CX, CY); panels[i] = g; return g; };

  // 0 overview
  { const g = mkPanel(0);
    ['Conversations', 'Bookings', 'Escalations', 'Sentiment'].forEach((k, i) => {
      const b = box(g, i * 345, 0, 320, 140, { color: [C.orch, C.book, C.sent, C.know][i], title: k, sub: '', tsize: 25, r: 18 });
      const h = [60, 40, 90, 75][i];
      rect(b, 30, 100, 260, 14, { r: 7, fill: C.panel });
      rect(b, 30, 100, h * 2.6, 14, { r: 7, fill: [C.orch, C.book, C.sent, C.know][i] });
    });
    const gr = box(g, 0, 180, 1380, 360, { color: C.line, r: 20, tint: false });
    const rnd = rng(3); let px = 40;
    for (let i = 0; i < 18; i++) { const h = 60 + rnd() * 220; rect(gr, px, 320 - h, 44, h, { r: 8, fill: C.orch }); px += 72; }
  }
  // 1 profile
  { const g = mkPanel(1);
    const form = box(g, 0, 0, 900, 600, { color: C.line, r: 20, tint: false });
    [['Business name', 'Grand Hotel'], ['Opening time', '09:00'], ['Closing time', '08:00'], ['Cancellation notice', '24 h']].forEach((f, i) => {
      txt(form, 40, 60 + i * 120, f[0], { size: 21, anchor: 'start', fill: C.ink2 });
      const inp = rect(form, 40, 84 + i * 120, 520, 44, { r: 10, fill: C.panel, stroke: i === 2 ? C.bad : C.line });
      txt(form, 58, 107 + i * 120, f[1], { size: 22, anchor: 'start', mono: true });
      if (i === 2) {
        const er = txt(form, 580, 107 + i * 120, '✖ must be after opening', { size: 20, anchor: 'start', fill: C.bad });
        tl.from(er, { autoAlpha: 0, duration: 0.3 }, 3.6);
        tl.to(er, { attr: { fill: C.ok }, duration: 0.01 }, 5.2);
        tl.call(() => { er.textContent = '✔ valid'; }, null, 5.2); tl.call(() => { er.textContent = '✖ must be after opening'; }, null, 5.1);
      }
    });
    const side2 = box(g, 950, 0, 430, 300, { color: C.know, r: 20 });
    txt(side2, 215, 46, 'POST /profiles/validate', { size: 22, mono: true });
    txt(side2, 215, 100, 'server is the authority', { size: 21, fill: C.ink2 });
    ['plain-words errors', 'version bump on save', '409 if stale'].forEach((s, i) => pill(side2, 215, 160 + i * 46, s, C.know, { size: 18 }));
  }
  // 2 documents
  { const g = mkPanel(2);
    const dz = box(g, 0, 0, 1380, 190, { icon: '⬆️', title: 'Drop menu.pdf here', color: C.know, tsize: 28, r: 20 });
    const files = [['📕 menu.pdf', 1, 'indexed'], ['📘 policies.docx', 1, 'indexed'], ['📄 faq.txt', 0.7, 'replacing…']];
    files.forEach((f, i) => {
      const b = box(g, 0, 230 + i * 100, 1380, 80, { title: f[0], row: true, color: C.line, tsize: 24, r: 16, tint: false });
      gsap.set(b.querySelectorAll('text'), { 'text-anchor': 'start' });
      rect(b, 560, 30, 500, 20, { r: 10, fill: C.panel });
      const bar = rect(b, 560, 30, 500 * f[1], 20, { r: 10, fill: C.know });
      tl.from(bar, { attr: { width: 0 }, duration: 0.9 }, 7.6 + i * 0.3);
      pill(b, 1230, 40, f[2], f[1] === 1 ? C.ok : C.warn, { size: 19 });
    });
  }
  // 3 console
  { const g = mkPanel(3);
    const ch = box(g, 0, 0, 900, 600, { color: C.line, r: 20, tint: false });
    [['👤', 'Cancel my booking and tell me the refund policy', 90, C.ink2], ['🤖', 'Done. Refunds arrive within 5 days.', 210, C.orch], ['👤', 'Thanks!', 330, C.ink2]].forEach((m, i) => {
      const b = box(ch, i === 1 ? 140 : 30, m[2], 700, 80, { icon: m[0], title: m[1], row: true, color: m[3], tsize: 22, r: 40 });
    });
    const tm = box(g, 950, 0, 430, 420, { color: C.orch, r: 20 });
    txt(tm, 215, 40, 'timings per turn', { size: 22, mono: true });
    [['understand', 0.4], ['agent.booking', 0.7], ['agent.knowledge', 0.5], ['reply', 0.3], ['total', 1.0]].forEach((t, i) => {
      txt(tm, 24, 100 + i * 62, t[0], { size: 16, anchor: 'start', mono: true, fill: C.ink2 });
      rect(tm, 24, 118 + i * 62, 380, 14, { r: 7, fill: C.panel });
      rect(tm, 24, 118 + i * 62, 380 * t[1], 14, { r: 7, fill: i === 4 ? C.ok : C.orch });
    });
  }
  // 4 escalations
  { const g = mkPanel(4);
    [['Keyword: refund', 'open', C.warn], ['Repeated negative', 'open', C.warn], ['Keyword: manager', 'resolved', C.ok]].forEach((r, i) => {
      const b = box(g, 0, i * 120, 1380, 98, { icon: '🚨', title: r[0], sub: 'tap to read the conversation', row: true, color: i < 2 ? C.sent : C.line, tsize: 25, ssize: 17, r: 18 });
      pill(b, 1260, 49, r[1], r[2], { size: 22 });
    });
  }
  // 5 analytics
  { const g = mkPanel(5);
    const a = box(g, 0, 0, 670, 400, { color: C.line, r: 20, tint: false });
    txt(a, 335, 36, 'conversations per day', { size: 20, fill: C.ink2 });
    const rnd = rng(9); for (let i = 0; i < 10; i++) { const h = 50 + rnd() * 250; rect(a, 40 + i * 60, 360 - h, 36, h, { r: 8, fill: C.orch }); }
    const b = box(g, 710, 0, 670, 400, { color: C.line, r: 20, tint: false });
    txt(b, 335, 36, 'intents by agent', { size: 20, fill: C.ink2 });
    [[C.book, 0.8], [C.know, 0.95], [C.sent, 0.3], [C.fol, 0.5]].forEach((x, i) => { rect(b, 50, 90 + i * 70, 560, 30, { r: 15, fill: C.panel }); rect(b, 50, 90 + i * 70, 560 * x[1], 30, { r: 15, fill: x[0] }); });
  }
  // 6 numbers
  { const g = mkPanel(6);
    [['+1 415 ••• ••23', 'Grand Hotel'], ['+92 42 ••• ••08', 'City Clinic'], ['table@mail.•••', 'Spice Table']].forEach((r, i) => {
      const b = box(g, 0, i * 120, 1380, 98, { icon: i < 2 ? '📞' : '✉️', title: r[0], sub: 'routes calls and texts to →', row: true, color: C.fol, tsize: 25, ssize: 17, r: 18 });
      pill(b, 1180, 49, r[1], C.fol, { size: 22, solid: true });
    });
    pill(g, 690, 420, 'webhook URLs are shown here; Twilio signatures are always checked', C.ok, { size: 20 });
  }
  const times = [1.6, 3.2, 7.0, 9.8, 12.8, 15.0, 17.4];
  panels.forEach((p, i) => {
    tl.from(p, { autoAlpha: 0, x: '+=40', duration: 0.5, ease: 'power2.out' }, times[i]);
    if (i < panels.length - 1) tl.to(p, { autoAlpha: 0, x: '-=40', duration: 0.4 }, times[i + 1] - 0.4);
    const sb = side[i].querySelector('rect');
    tl.to(sb, { attr: { stroke: C.fol, 'stroke-width': 4 }, duration: 0.3 }, times[i]);
    if (i < panels.length - 1) tl.to(sb, { attr: { stroke: C.line, 'stroke-width': 2 }, duration: 0.3 }, times[i + 1]);
  });
  const stack = ['React 19', 'Vite', 'TanStack Query', 'typed API client from openapi.json'];
  let sx = 90;
  stack.forEach((s, i) => { const p = pill(R, sx, 995, s, C.dim, { size: 18, anchor: 'start', mono: true }); sx += p._w + 14; fade(tl, p, 18.4 + i * 0.2); });
});

/* ---------- 20. Evaluation ---------- */
scene({ title: 'Evaluation against baselines', dur: 23, color: C.sent }, (R, tl) => {
  const sc = box(R, 90, 180, 440, 130, { icon: '📋', title: '30 scenarios', sub: '3 domains × 10, with ground truth', row: true, color: C.orch, tsize: 27, ssize: 17, r: 22 });
  pop(tl, sc, 0.4, 0.5);
  const sys = [['🧩', 'AgentIQ', 'multi-agent', C.orch], ['🧠', 'Single agent', 'one prompt, same model', C.book], ['☎️', 'IVR', 'keypad menu', C.dim]];
  const sb = sys.map((s, i) => box(R, 90, 370 + i * 112, 440, 92, { icon: s[0], title: s[1], sub: s[2], row: true, color: s[3], tsize: 25, ssize: 16, r: 18 }));
  sb.forEach((b, i) => pop(tl, b, 1.0 + i * 0.3, 0.45));
  [[310, 370], [310, 370]].forEach(() => {});
  const f0 = flow(R, [[310, 314], [310, 366]], { color: C.ink2 }); drawIn(tl, f0, 0.9, 0.3);
  const fresh = pill(R, 310, 722, 'each in a fresh throwaway tenant', C.warn, { size: 18 }); fade(tl, fresh, 2.6);
  const scr = box(R, 90, 770, 440, 130, { icon: '⚖️', title: 'Scoring', sub: 'transcript · hand-off · bookings only', row: true, color: C.sent, tsize: 27, ssize: 16, r: 22 });
  const f1 = flow(R, [[310, 746], [310, 766]], { color: C.ink2 }); drawIn(tl, f1, 3.0, 0.3); pop(tl, scr, 3.0, 0.5);

  // chart
  const ch = box(R, 600, 170, 1230, 740, { color: C.line, r: 26, tint: false });
  const base = 640, top = 140, H = base - top;
  [0, 25, 50, 75, 100].forEach((v) => {
    const y = base - (H * v) / 100;
    const l = rect(ch, 60, y - 1, 1130, 2, { r: 1, fill: C.line }); l.setAttribute('opacity', 0.5);
    txt(ch, 40, y, String(v), { size: 16, anchor: 'end', fill: C.dim, mono: true });
  });
  const groups = [
    ['Task completion', [58.3, 13.9, 58.3]], ['Scenario success', [56.7, 16.7, 50.0]],
    ['Knowledge accuracy', [57.1, 4.8, 71.4]], ['Response accuracy', [86.5, 75.4, 76.2]],
  ];
  const colors = [C.orch, C.book, C.dim];
  groups.forEach((gp, gi) => {
    const gx = 100 + gi * 285;
    txt(ch, gx + 110, base + 44, gp[0], { size: 20, fill: C.ink2 });
    gp[1].forEach((v, k) => {
      const x = gx + k * 74, h = (H * v) / 100;
      const bar = rect(ch, x, base - h, 62, h, { r: 8, fill: colors[k] });
      const lb = txt(ch, x + 31, base - h - 18, v.toFixed(1) + '%', { size: 17, mono: true, fill: colors[k] === C.dim ? C.ink2 : colors[k] });
      const at = 6.0 + gi * 2.6 + k * 0.35;
      tl.from(bar, { attr: { height: 0, y: base }, duration: 0.9, ease: 'power3.out' }, at);
      fade(tl, lb, at + 0.7, 0.3);
    });
  });
  // legend
  const lg = grp(R, 0, 0);
  sys.forEach((s, i) => {
    el('rect', { x: 700 + i * 300, y: 190, width: 22, height: 22, rx: 6, fill: colors[i] }, lg);
    txt(lg, 734 + i * 300, 202, s[1], { size: 21, anchor: 'start' }, lg);
  });
  fade(tl, lg, 5.0);
  // latency honesty row
  const lt = grp(R, 0, 0);
  txt(lt, 1215, 832, 'mean response time', { size: 22, fill: C.ink2 });
  [['10.3 s', colors[0]], ['4.4 s', colors[1]], ['0.002 s', C.ink2]].forEach((x, i) => pill(lt, 940 + i * 270, 880, x[0], x[1], { size: 24, mono: true }));
  tl.from(lt, { autoAlpha: 0, y: '+=14', duration: 0.5 }, 16.8);
  const note = pill(R, 1215, 950, 'results of the run on 2026-12-13 · 30 scenarios · 1 repetition · reported as measured', C.dim, { size: 17 });
  fade(tl, note, 17.4);
  const f2 = flow(R, [[534, 835], [596, 835]], { color: C.sent }); drawIn(tl, f2, 5.0, 0.4);
  modTag(R, 90, 985, 'evaluation/ · python -m app.cli evaluate · eval/reports/', C.dim);
});

/* ---------- 21. Deployment ---------- */
scene({ title: 'One image, one process', dur: 15, color: C.data }, (R, tl) => {
  const layers = [
    ['🌐', 'React dashboard (built)', C.fol], ['⚙️', 'FastAPI + orchestrator + agents', C.orch], ['⏱️', 'workers: follow-ups · email poller', C.warn],
    ['🔷', 'Chroma embedded', C.know], ['🧠', 'models baked in (embeddings · sentiment)', C.sent], ['👤', 'runs as non-root', C.ok],
  ];
  const wrap = box(R, 90, 190, 760, 640, { icon: '', title: '', color: C.data, r: 26, tint: false });
  pill(R, 200, 190, '🐳 container image', C.data, { size: 20, solid: true });
  layers.forEach((l, i) => {
    const b = box(R, 120, 240 + i * 93, 700, 80, { icon: l[0], title: l[1], row: true, color: l[2], tsize: 23, r: 16 });
    tl.from(b, { autoAlpha: 0, y: '-=40', duration: 0.5, ease: 'bounce.out' }, 0.6 + i * 0.45);
  });
  pop(tl, wrap, 0.3, 0.4);
  // cloud
  const cloud = box(R, 1000, 190, 830, 400, { color: C.orch, r: 28, tint: false });
  pill(R, 1130, 190, '☁️ Render', C.orch, { size: 20, solid: true });
  const ct = box(R, 1040, 250, 360, 150, { icon: '📦', title: 'Container', sub: 'API + dashboard + workers', color: C.data, tsize: 26, ssize: 17, r: 20 });
  const pg = box(R, 1440, 250, 360, 150, { icon: '🐘', title: 'Postgres', sub: 'source of truth', color: C.data, tsize: 26, ssize: 17, r: 20 });
  const rd = box(R, 1440, 430, 360, 130, { icon: '⚡', title: 'Redis', sub: 'cache', color: C.warn, tsize: 26, ssize: 17, r: 20 });
  [cloud, ct, pg, rd].forEach((n, i) => pop(tl, n, 4.2 + i * 0.3, 0.5));
  const a1 = flow(R, [[1404, 325], [1436, 325]], { color: C.data }), a2 = flow(R, [[1330, 404], [1330, 495], [1436, 495]], { color: C.warn });
  drawIn(tl, a1, 5.6, 0.4); drawIn(tl, a2, 5.8, 0.4);
  const ship = flow(R, [[854, 330], [1036, 330]], { color: C.data, w: 4 }); drawIn(tl, ship, 4.0, 0.5);
  const pk = packet(R, C.data, 12); travel(tl, pk, ship, 4.5, 0.8);
  // outside world
  const tw = box(R, 1040, 640, 250, 110, { icon: '☎️', title: 'Twilio', sub: 'calls · SMS', row: true, color: C.orch, tsize: 24, ssize: 16, r: 18 });
  const op = box(R, 1330, 640, 250, 110, { icon: '🧑', title: 'Operators', sub: 'dashboard', row: true, color: C.fol, tsize: 24, ssize: 16, r: 18 });
  const ml = box(R, 1620, 640, 210, 110, { icon: '✉️', title: 'Email', sub: 'IMAP · SMTP', row: true, color: C.fol, tsize: 24, ssize: 16, r: 18 });
  [tw, op, ml].forEach((n, i) => pop(tl, n, 6.6 + i * 0.3, 0.45));
  [[1165, 640], [1455, 640], [1725, 640]].forEach(([x, y], i) => {
    const f = flow(R, [[x, y - 4], [x, 596], [1220 + i * 40, 596], [1220 + i * 40, 404]], { color: C.ink2, w: 2.5 });
    drawIn(tl, f, 7.4 + i * 0.3, 0.6);
  });
  // start.sh
  const ss = grp(R, 90, 880);
  txt(ss, 0, 0, 'start.sh', { size: 22, anchor: 'start', fill: C.ink2, mono: true });
  [['alembic upgrade head', C.data], ['app.cli prepare', C.know], ['uvicorn', C.orch]].forEach((s, i) => {
    const p = pill(ss, 150 + i * 330, 0, (i + 1) + '  ' + s[0], s[1], { size: 20, anchor: 'start', mono: true });
    rise(tl, p, 8.6 + i * 0.6, 0.4, 10);
    if (i < 2) { const a = flow(ss, [[150 + i * 330 + p._w + 8, 0], [150 + (i + 1) * 330 - 8, 0]], { color: C.ink2, w: 2.5 }); drawIn(tl, a, 9.0 + i * 0.6, 0.3); }
  });
  const dm = grp(R, 90, 940);
  txt(dm, 0, 0, 'prepare: rebuilds a missing Chroma index from Postgres · creates the demo business', { size: 20, anchor: 'start', fill: C.ink2 });
  fade(tl, dm, 10.6);
  const dem = grp(R, 1330, 910);
  ['🏨', '🍽️', '🩺'].forEach((e, i) => { const b = box(dem, i * 160, 0, 140, 80, { icon: e, title: '', color: C.ok, r: 16, isize: 40 }); pop(tl, b, 11.4 + i * 0.25, 0.4); });
  const dl = pill(R, 1570, 1020, 'three demo profiles', C.ok, { size: 19 }); fade(tl, dl, 12.2);
  modTag(R, 90, 1005, 'backend/docker/start.sh · deployment.py · render.yaml', C.dim);
});

/* ---------- 22. Outro ---------- */
scene({ title: 'AgentIQ', dur: 12, bare: true }, (R, tl) => {
  const cx = 960, cy = 470;
  for (let i = 0; i < 3; i++) {
    const r = el('circle', { cx, cy, r: 100, fill: 'none', stroke: C.orch, 'stroke-width': 2, opacity: 0 }, R);
    tl.fromTo(r, { attr: { r: 130 }, opacity: 0.6 }, { attr: { r: 520 + i * 80 }, opacity: 0, duration: 3.6, ease: 'power1.out' }, 0.3 + i * 0.9);
  }
  const hp = [0, 1, 2, 3, 4, 5].map((k) => { const a = (Math.PI / 3) * k - Math.PI / 6; return [cx + 130 * Math.cos(a), cy + 130 * Math.sin(a)].join(','); }).join(' ');
  const hex = el('polygon', { points: hp, fill: 'url(#gHex)', stroke: C.orch, 'stroke-width': 5, filter: 'url(#glow)' }, R);
  pop(tl, hex, 0.2, 0.8);
  pop(tl, txt(R, cx, cy + 3, 'IQ', { size: 100, weight: 800 }), 0.5, 0.7);
  const ag = [[C.book, '📅', 'Booking', -1, -1], [C.know, '📚', 'Knowledge', 1, -1], [C.sent, '💔', 'Sentiment', -1, 1], [C.fol, '🔔', 'Follow-Up', 1, 1]];
  ag.forEach((a, i) => {
    const x = cx + a[3] * 520, y = cy + a[4] * 200;
    const b = box(R, x - 140, y - 70, 280, 140, { icon: a[1], title: a[2], color: a[0], tsize: 28, r: 22 });
    const f = flow(R, [[cx + a[3] * 135, cy + a[4] * 70], [cx + a[3] * 255 - a[3] * 0, y]], { color: a[0], w: 3, arrow: false });
    const f2 = flow(R, [[cx + a[3] * 145, cy + a[4] * 62], [x - a[3] * 142, y]], { color: a[0], w: 3 });
    R.removeChild(f.path);
    pop(tl, b, 1.4 + i * 0.35, 0.5); drawIn(tl, f2, 1.6 + i * 0.35, 0.5);
  });
  const chs = ['📞', '💬', '✉️', '🖥️'];
  chs.forEach((c, i) => { const t = ico(R, cx - 195 + i * 130, 160, c, 56); rise(tl, t, 3.2 + i * 0.2, 0.5, 20); });
  const dts = ['🐘', '🔷', '⚡'];
  dts.forEach((c, i) => { const t = ico(R, cx - 130 + i * 130, 790, c, 56); rise(tl, t, 3.8 + i * 0.2, 0.5, -20); });
  const t = txt(R, cx, 920, 'One orchestrator · four specialists · any business', { size: 40, weight: 600 });
  rise(tl, t, 5.0, 0.8);
  const o = grp(R, cx, 475);
  [C.book, C.know, C.sent, C.fol].forEach((col, i) => { const a = (Math.PI / 2) * i; el('circle', { cx: 215 * Math.cos(a), cy: 215 * Math.sin(a), r: 13, fill: col, filter: 'url(#glow)' }, o); });
  tl.from(o, { autoAlpha: 0, duration: 0.6 }, 2.4);
  tl.to(o, { rotation: 360, duration: 12, ease: 'none' }, 0);
});
