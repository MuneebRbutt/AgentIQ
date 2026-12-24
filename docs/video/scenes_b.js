/* ---------- 6. Voice pipeline ---------- */
scene({ title: 'Channel 1 · Voice pipeline', dur: 21, color: C.orch }, (R, tl) => {
  const X = (i) => 90 + i * 300, W = 230, H = 130;
  const top = [
    ['📱', 'Caller', ''], ['☎️', 'Twilio', 'phone number'], ['🔐', 'Webhook', 'signature check'],
    ['🗺️', 'Number → profile', 'tenant from number'], ['🎙️', 'Speech-to-text', 'Twilio · Whisper'], ['🧠', 'Orchestrator', 'channel="voice"'],
  ];
  const bot = [
    ['🧹', 'speakable()', 'no markdown'], ['🗣️', 'Text-to-speech', 'Say · OpenAI voice'], ['🗂️', 'Audio cache', 'served from Redis'],
    ['📄', 'TwiML', 'Play / Say + Gather'], ['☎️', 'Twilio', ''], ['📱', 'Caller', 'hears the answer'],
  ];
  const col = [C.ink2, C.orch, C.ok, C.know, C.book, C.orch];
  const t = top.map((n, i) => box(R, X(i), 190, W, H, { icon: n[0], title: n[1], sub: n[2] || undefined, color: col[i], tsize: 22, ssize: 16, r: 18 }));
  const b = bot.map((n, i) => box(R, X(5 - i), 470, W, H, { icon: n[0], title: n[1], sub: n[2] || undefined, color: [C.sent, C.fol, C.warn, C.orch, C.orch, C.ink2][i], tsize: 22, ssize: 16, r: 18 }));
  t.forEach((n, i) => pop(tl, n, 0.5 + i * 0.35, 0.45));
  b.forEach((n, i) => pop(tl, n, 2.8 + i * 0.3, 0.45));

  const hf = []; // top row connectors
  for (let i = 0; i < 5; i++) {
    const f = flow(R, [[X(i) + W + 4, 255], [X(i + 1) - 6, 255]], { color: C.orch, w: 3 });
    drawIn(tl, f, 1.0 + i * 0.35, 0.3); hf.push(f);
  }
  const down = flow(R, [[X(5) + W / 2, 324], [X(5) + W / 2, 466]], { color: C.orch, w: 3 }); drawIn(tl, down, 2.7, 0.4);
  const hb = [];
  for (let i = 5; i > 0; i--) {
    const f = flow(R, [[X(i) - 6, 535], [X(i - 1) + W + 4, 535]], { color: C.ok, w: 3 });
    drawIn(tl, f, 3.1 + (5 - i) * 0.3, 0.3); hb.push(f);
  }

  // speech wave above the caller
  wave(tl, R, 100, 160, 21, C.orch, 5.4, 1.6, { amp: 46 });
  wave(tl, R, 100, 640, 21, C.ok, 15.0, 1.6, { amp: 46 });

  // a request travels top row, drops, returns
  const pk = packet(R, C.orch, 11);
  hf.forEach((f, i) => travel(tl, pk, f, 6.8 + i * 0.7, 0.55, { keep: true }));
  travel(tl, pk, down, 10.4, 0.6, { keep: true });
  const pk2 = packet(R, C.ok, 11);
  tl.set(pk, { autoAlpha: 0 }, 11.0);
  hb.forEach((f, i) => travel(tl, pk2, f, 11.3 + i * 0.7, 0.55));

  // gate icons that react: signature check
  const sig = txt(R, X(2) + W / 2, 168, '✔ valid', { size: 22, fill: C.ok, weight: 700 });
  tl.from(sig, { autoAlpha: 0, y: '+=10', duration: 0.4 }, 7.9);
  tl.to(sig, { autoAlpha: 0, duration: 0.3 }, 9.4);

  // per-stage timing bar
  const ty = 740;
  const hd = txt(R, 90, ty - 50, 'Every turn records its stage timings', { size: 26, anchor: 'start', fill: C.ink2 });
  fade(tl, hd, 6.0);
  const segs = [['STT', C.book, 0.14], ['understand', C.orch, 0.2], ['agents', C.know, 0.28], ['reply', C.sent, 0.1], ['TTS', C.fol, 0.28]];
  el('rect', { x: 90, y: ty, width: 1740, height: 64, rx: 12, fill: C.panel }, R);
  let cx = 90;
  segs.forEach((s, i) => {
    const w = 1740 * s[2];
    const r = el('rect', { x: cx, y: ty, width: w - 4, height: 64, rx: 10, fill: s[1], opacity: 0.85 }, R);
    const lb = txt(R, cx + w / 2, ty + 32, s[0], { size: 24, fill: C.bg, weight: 800 });
    tl.from([r, lb], { autoAlpha: 0, duration: 0.01 }, 7.3 + i * 0.9);
    tl.from(r, { attr: { width: 0 }, duration: 0.8, ease: 'power2.out' }, 7.3 + i * 0.9);
    cx += w;
  });
  const tot = pill(R, 960, ty + 108, 'voice_calls.timings  ·  python -m app.cli voice-latency', C.dim, { size: 20, mono: true });
  fade(tl, tot, 12.5);

  // fallbacks
  const fb = grp(R, 0, 905);
  const w1 = box(fb, 90, 0, 330, 80, { icon: '🎙️', title: 'Whisper fails', row: true, color: C.bad, tsize: 22, r: 16 });
  const w2 = box(fb, 520, 0, 400, 80, { icon: '☎️', title: 'Twilio recogniser takes over', row: true, color: C.ok, tsize: 21, r: 16 });
  const w3 = box(fb, 1040, 0, 780, 80, { icon: '🛡️', title: 'Failing webhook still answers 200 with a spoken apology', row: true, color: C.warn, tsize: 21, r: 16 });
  pop(tl, w1, 15.5, 0.4); pop(tl, w2, 16.2, 0.4); pop(tl, w3, 17.2, 0.4);
  const fa = flow(fb, [[424, 40], [514, 40]], { color: C.ok, w: 3 }); drawIn(tl, fa, 15.9, 0.3);
  modTag(R, 90, 1005, 'channels/voice/service.py · twiml.py · providers/speech.py', C.dim);
});

/* ---------- 7. SMS & email ---------- */
scene({ title: 'Channels 2 & 3 · SMS and email', dur: 15, color: C.orch }, (R, tl) => {
  const X = (i) => 90 + i * 295, W = 250, H = 122;
  const lane = (y, label, color, nodes) => {
    const bg = rect(R, 60, y - 62, 1800, 230, { r: 22, fill: color });
    bg.setAttribute('opacity', 0.06);
    const bd = rect(R, 60, y - 62, 1800, 230, { r: 22, stroke: color });
    bd.setAttribute('fill', 'none'); bd.setAttribute('opacity', 0.5);
    const tag = pill(R, 90, y - 62, label, color, { anchor: 'start', size: 19 });
    rise(tl, [bg, bd, tag], 0.3, 0.5, 20);
    const bx = nodes.map((n, i) => {
      const b = box(R, X(i), y - 10, W, H, { icon: n[0], title: n[1], sub: n[2], color: n[3] || color, tsize: 22, ssize: 15, r: 18 });
      pop(tl, b, 0.7 + i * 0.25, 0.45);
      return b;
    });
    const fl = [];
    for (let i = 0; i < nodes.length - 1; i++) {
      const f = flow(R, [[X(i) + W + 4, y + 51], [X(i + 1) - 6, y + 51]], { color, w: 3 });
      drawIn(tl, f, 1.3 + i * 0.25, 0.3); fl.push(f);
    }
    return { bx, fl, y };
  };
  const sms = lane(215, '💬 SMS', C.know, [
    ['💬', 'Twilio webhook', '/sms/incoming'], ['🔐', 'Signature', 'X-Twilio-Signature', C.ok],
    ['🧾', 'Dedupe', 'once per provider id', C.warn], ['⏱️', 'Rate limit', 'per sender, per hour', C.warn],
    ['🔎', 'Conversation', 'open one by phone'], ['🧠', 'Orchestrator', 'channel="sms"', C.orch],
  ]);
  const em = lane(545, '✉️ Email', C.fol, [
    ['📥', 'IMAP poll', 'one mailbox'], ['🚫', 'Skip', 'auto-mail · own addresses', C.bad],
    ['✂️', 'Trim', 'quotes + signature', C.warn], ['🧭', 'Route', 'plus-address → profile', C.ok],
    ['🧠', 'Orchestrator', 'channel="email"', C.orch], ['📤', 'SMTP reply', 'threaded · auto-replied', C.fol],
  ]);
  [sms, em].forEach((L, li) => {
    const pk = packet(R, li ? C.fol : C.know, 11);
    L.fl.forEach((f, i) => travel(tl, pk, f, 4.0 + li * 0.6 + i * 0.7, 0.55, { keep: i < 4 }));
  });
  // duplicate webhook retry is ignored
  const dup = packet(R, C.bad, 10);
  travel(tl, dup, sms.fl[1], 8.6, 0.5, { keep: true });
  const dx = txt(R, X(2) + W / 2, 160, '↩ retry ignored', { size: 22, fill: C.bad, weight: 700 });
  tl.from(dx, { autoAlpha: 0, y: '+=10', duration: 0.4 }, 9.2); tl.to(dx, { autoAlpha: 0, duration: 0.3 }, 11.0);
  tl.to(dup, { autoAlpha: 0, duration: 0.2 }, 9.1);
  // answered with TwiML
  const rep = pill(R, X(5) + W / 2, 405, '<Message> TwiML reply', C.know, { size: 19, mono: true });
  rise(tl, rep, 10.0, 0.5, 10);
  const stop = pill(R, 90 + 150, 405, 'STOP · HELP → no reply', C.dim, { size: 19, mono: true, anchor: 'start' });
  gsap.set(stop, { x: 90, y: 405 - 18 });
  rise(tl, stop, 10.6, 0.5, 10);
  const auto = pill(R, X(5) + W / 2, 735, 'Auto-Submitted: auto-replied', C.fol, { size: 19, mono: true });
  rise(tl, auto, 11.4, 0.5, 10);
  const own = pill(R, 90, 735, 'never answers its own address or automatic mail', C.bad, { size: 19, anchor: 'start' });
  rise(tl, own, 11.0, 0.5, 10);
  const ih = txt(R, 960, 860, 'InboundHandler: every channel enters one handler', { size: 28, fill: C.ink2 });
  const bracket = flow(R, [[X(1) - 10, 830], [X(4) + W + 10, 830]], { color: C.dim, w: 2, arrow: false, dash: '6 8' });
  fade(tl, ih, 12.0); fade(tl, bracket.path, 12.0);
  modTag(R, 90, 975, 'channels/inbound.py · channels/sms/ · channels/email/', C.dim);
});

/* ---------- 8. Orchestrator graph ---------- */
scene({ title: 'The orchestrator · one turn', dur: 25, color: C.orch }, (R, tl) => {
  const mk = (x, y, w, h, title, sub, color, icon) => box(R, x, y, w, h, { icon, title, sub, color, tsize: 25, ssize: 16, r: 18, row: !!icon });
  const circ = (cx, cy, label, color) => {
    const g = grp(R, 0, 0);
    el('circle', { cx, cy, r: 40, fill: C.panel, stroke: color, 'stroke-width': 3 }, g);
    txt(g, cx, cy + 1, label, { size: 17, mono: true, weight: 700, fill: color });
    return g;
  };
  const start = circ(110, 540, 'START', C.ok);
  const und = mk(262, 390, 250, 110, 'understand', 'intents + subtasks', C.orch, '🧩');
  const sen = mk(262, 590, 250, 110, 'sentiment', 'every message', C.sent, '💔');
  const dec = grp(R, 0, 0);
  el('polygon', { points: '650,490 710,550 650,610 590,550', fill: C.panel2, stroke: C.warn, 'stroke-width': 3 }, dec);
  txt(dec, 650, 551, 'decide', { size: 21, mono: true, weight: 700, fill: C.warn });
  const esc = mk(800, 200, 210, 100, 'escalate', 'hand off', C.bad, '🚨');
  const cla = mk(800, 340, 210, 100, 'clarify', 'ask again', C.warn, '❓');
  const dis = mk(800, 500, 210, 100, 'dispatch', 'ready tasks', C.orch, '🚦');
  const ag1 = mk(1120, 430, 230, 100, 'run_agent', 'Booking', C.book, '📅');
  const ag2 = mk(1120, 570, 230, 100, 'run_agent', 'Knowledge', C.know, '📚');
  const rep = mk(1440, 500, 200, 100, 'reply', 'compose', C.ok, '💬');
  const end = circ(1790, 550, 'END', C.ok);
  [start, und, sen, dec, esc, cla, dis, ag1, ag2, rep, end].forEach((n, i) => pop(tl, n, 0.4 + i * 0.28, 0.45));

  const E = {};
  E.s1 = flow(R, [[152, 540], [200, 540], [200, 445], [258, 445]], { color: C.ink2 });
  E.s2 = flow(R, [[200, 540], [200, 645], [258, 645]], { color: C.ink2 });
  E.u = flow(R, [[514, 445], [650, 445], [650, 486]], { color: C.orch });
  E.v = flow(R, [[514, 645], [650, 645], [650, 614]], { color: C.sent });
  E.esc = flow(R, [[710, 550], [750, 550], [750, 250], [796, 250]], { color: C.bad });
  E.cla = flow(R, [[750, 390], [796, 390]], { color: C.warn });
  E.dis = flow(R, [[750, 550], [796, 550]], { color: C.orch });
  E.a1 = flow(R, [[1012, 550], [1070, 550], [1070, 480], [1116, 480]], { color: C.book });
  E.a2 = flow(R, [[1070, 550], [1070, 620], [1116, 620]], { color: C.know });
  E.loop = flow(R, [[1235, 674], [1235, 730], [905, 730], [905, 604]], { color: C.orch, dash: '12 8' });
  E.done = flow(R, [[850, 604], [850, 810], [1540, 810], [1540, 604]], { color: C.ok, dash: '12 8' });
  E.rep = flow(R, [[1642, 550], [1746, 550]], { color: C.ok });
  E.e1 = flow(R, [[1012, 250], [1790, 250], [1790, 506]], { color: C.bad, opacity: 0.7 });
  E.e2 = flow(R, [[1012, 390], [1700, 390], [1700, 470], [1790, 470], [1790, 506]], { color: C.warn, opacity: 0.7, arrow: false });
  Object.values(E).forEach((f, i) => drawIn(tl, f, 3.4 + i * 0.18, 0.4));

  const lbl = (x, y, s, c) => { const p = pill(R, x, y, s, c, { size: 17 }); fade(tl, p, 5.8); return p; };
  lbl(330, 545, '∥ in parallel', C.orch);
  lbl(930, 170, 'rule fires', C.bad);
  lbl(930, 462, 'low confidence', C.warn);
  lbl(1060, 765, 'loop until nothing is ready', C.orch);
  lbl(1200, 840, 'no ready tasks', C.ok);
  const join = pill(R, 650, 700, 'waits for both', C.warn, { size: 17 }); fade(tl, join, 5.8);

  // the message flows
  const mA = packet(R, C.orch, 11), mB = packet(R, C.sent, 11);
  const t0 = 7.0;
  tl.set(mA, { autoAlpha: 1 }, t0);
  travel(tl, mA, E.s1, t0, 0.7, { keep: true });
  travel(tl, mB, E.s2, t0, 0.7, { keep: true });
  travel(tl, mA, E.u, t0 + 0.8, 0.9, { keep: true });
  travel(tl, mB, E.v, t0 + 0.8, 0.9, { keep: true });
  pulse(tl, und, t0 + 0.75); pulse(tl, sen, t0 + 0.75);
  tl.to([mA, mB], { autoAlpha: 0, duration: 0.15 }, t0 + 1.75);
  pulse(tl, dec, t0 + 1.8, null, 0.6);
  const mC = packet(R, C.ok, 11);
  travel(tl, mC, E.dis, t0 + 2.5, 0.5);
  pulse(tl, dis, t0 + 2.9);
  const mD = packet(R, C.book, 11), mE = packet(R, C.know, 11);
  travel(tl, mD, E.a1, t0 + 3.5, 0.7); travel(tl, mE, E.a2, t0 + 3.5, 0.7);
  pulse(tl, ag1, t0 + 4.1, null, 0.9); pulse(tl, ag2, t0 + 4.1, null, 0.9);
  const mF = packet(R, C.orch, 11);
  travel(tl, mF, E.loop, t0 + 5.3, 1.3);
  pulse(tl, dis, t0 + 6.4);
  const mG = packet(R, C.ok, 11);
  travel(tl, mG, E.done, t0 + 7.0, 1.6);
  pulse(tl, rep, t0 + 8.5);
  const mH = packet(R, C.ok, 11);
  travel(tl, mH, E.rep, t0 + 9.0, 0.6);
  pulse(tl, end, t0 + 9.5);
  // replay the two shortcuts
  const mI = packet(R, C.bad, 11), mJ = packet(R, C.warn, 11);
  travel(tl, mI, E.esc, t0 + 11.0, 0.9); travel(tl, mI, E.e1, t0 + 12.0, 1.4);
  pulse(tl, esc, t0 + 11.8);
  travel(tl, mJ, E.cla, t0 + 14.0, 0.5); travel(tl, mJ, E.e2, t0 + 14.6, 1.2);
  pulse(tl, cla, t0 + 14.4);

  // turn state
  const st = grp(R, 90, 900);
  txt(st, 0, 0, 'TurnState', { size: 22, anchor: 'start', fill: C.orch, mono: true });
  let sx = 160;
  ['turn', 'tasks', 'results (merged)', 'escalation', 'timings'].forEach((k, i) => {
    const p = pill(st, sx, 0, k, C.ink2, { size: 16, anchor: 'start', mono: true });
    sx += p._w + 14;
    rise(tl, p, 6.2 + i * 0.12, 0.4, 8);
  });
  modTag(R, 90, 975, 'orchestrator/graph.py · build_graph()  ·  LangGraph StateGraph per turn', C.dim);
});

/* ---------- 9. Understanding and planning ---------- */
scene({ title: 'Understand · decompose · plan', dur: 21, color: C.orch }, (R, tl) => {
  const cx = 960;
  /* Panel A: split a two-part request */
  const A = grp(R, 0, 0);
  const bub = box(A, 380, 160, 1160, 100, { icon: '🗣️', title: '"A table for 4 tomorrow at 8 — and is there parking?"', row: true, color: C.ink2, tsize: 31, r: 50 });
  const und = box(A, 700, 310, 520, 100, { icon: '🧩', title: 'understand', sub: '1 structured model call · temperature 0', row: true, color: C.orch, tsize: 28, ssize: 17, r: 22 });
  const f0 = flow(A, [[cx, 264], [cx, 306]], { color: C.ink2 });
  const t1 = box(A, 250, 500, 640, 230, { color: C.book, r: 22 });
  pill(t1, 120, 36, '📅 Booking', C.book, { size: 22 });
  [['task', 'T1'], ['service', 'table'], ['party_size', '4'], ['start', 'tomorrow 20:00'], ['depends_on', '[ ]']].forEach((r, i) => {
    txt(t1, 40, 82 + i * 30, r[0], { size: 19, anchor: 'start', fill: C.ink2, mono: true, weight: 500 });
    txt(t1, 240, 82 + i * 30, r[1], { size: 19, anchor: 'start', mono: true });
  });
  const t2 = box(A, 1030, 500, 640, 230, { color: C.know, r: 22 });
  pill(t2, 130, 36, '📚 Knowledge', C.know, { size: 22 });
  [['task', 'T2'], ['question', '"is there parking?"'], ['depends_on', '[ ]']].forEach((r, i) => {
    txt(t2, 40, 82 + i * 30, r[0], { size: 19, anchor: 'start', fill: C.ink2, mono: true, weight: 500 });
    txt(t2, 240, 82 + i * 30, r[1], { size: 19, anchor: 'start', mono: true });
  });
  const f1 = flow(A, [[cx - 140, 412], [570, 412], [570, 496]], { color: C.book });
  const f2 = flow(A, [[cx + 140, 412], [1350, 412], [1350, 496]], { color: C.know });
  // gantt
  txt(A, 90, 800, 'time', { size: 20, anchor: 'start', fill: C.dim, mono: true });
  const g1 = rect(A, 190, 775, 700, 34, { r: 17, fill: C.book });
  const g2 = rect(A, 190, 825, 470, 34, { r: 17, fill: C.know });
  txt(A, 215, 792, 'T1 Booking', { size: 19, anchor: 'start', fill: C.bg, weight: 800 });
  txt(A, 215, 842, 'T2 Knowledge', { size: 19, anchor: 'start', fill: C.bg, weight: 800 });
  const par = pill(A, 1330, 815, '∥ run in parallel, each with its own DB session', C.orch, { size: 20 });
  const trust = pill(A, cx, 925, '🔐 tenant · profile · caller phone come from the channel, never from the model', C.ok, { size: 19 });
  rise(tl, bub, 0.5); pop(tl, und, 1.4); drawIn(tl, f0, 1.2, 0.3);
  drawIn(tl, f1, 2.4, 0.5); drawIn(tl, f2, 2.4, 0.5); pop(tl, t1, 2.9); pop(tl, t2, 3.2);
  tl.from([g1, g2], { attr: { width: 0 }, duration: 1.0, stagger: 0.0, ease: 'power2.out' }, 4.2);
  fade(tl, par, 5.3); fade(tl, trust, 5.8);
  tl.to(A, { autoAlpha: 0, duration: 0.5 }, 7.2);

  /* Panel B: dependency */
  const B = grp(R, 0, 0);
  tl.from(B, { autoAlpha: 0, duration: 0.5 }, 7.7);
  txt(B, 960, 190, 'Dependent subtasks wait for what they need', { size: 34, fill: C.ink2 });
  const dep = (y, ok) => {
    const L = grp(B, 0, y);
    txt(L, 120, 0, ok ? 'cancel, then ask the refund policy' : 'same request, but the cancel fails', { size: 22, anchor: 'start', fill: C.ink2 });
    rect(L, 190, 50, 480, 38, { r: 19, fill: ok ? C.book : C.bad });
    txt(L, 215, 69, ok ? 'T3 cancel booking ✔' : 'T3 cancel booking ✖', { size: 20, anchor: 'start', fill: C.bg, weight: 800 });
    const w = rect(L, 670, 110, 480, 38, { r: 19, fill: 'none', stroke: C.know, sw: 2 });
    if (!ok) { w.setAttribute('stroke', C.dim); w.setAttribute('stroke-dasharray', '8 6'); }
    else rect(L, 670, 110, 480, 38, { r: 19, fill: C.know });
    txt(L, 695, 129, ok ? 'T4 Knowledge · depends_on T3' : 'T4 skipped — dependency not completed', { size: 20, anchor: 'start', fill: ok ? C.bg : C.dim, weight: 800 });
    flow(L, [[672, 90], [672, 108]], { color: C.ink2, w: 2.5 });
    return L;
  };
  const d1 = dep(300, true), d2 = dep(560, false);
  tl.from(d1, { autoAlpha: 0, y: '+=30', duration: 0.6 }, 8.5);
  tl.from(d2, { autoAlpha: 0, y: '+=30', duration: 0.6 }, 11.2);
  tl.to(B, { autoAlpha: 0, duration: 0.5 }, 14.0);

  /* Panel C: low confidence */
  const Cc = grp(R, 0, 0);
  tl.from(Cc, { autoAlpha: 0, duration: 0.5 }, 14.5);
  txt(Cc, 960, 200, 'Not sure what the customer wants?', { size: 36, fill: C.ink2 });
  const bubc = box(Cc, 560, 300, 800, 90, { icon: '🤷', title: 'unclear request · low confidence', row: true, color: C.warn, tsize: 28, r: 45 });
  const steps = ['ask again', 'ask again', 'hand off to a person'];
  steps.forEach((s, i) => {
    const x = 330 + i * 450;
    const ring = el('circle', { cx: x + 120, cy: 600, r: 70, fill: C.panel, stroke: i < 2 ? C.warn : C.bad, 'stroke-width': 4 }, Cc);
    txt(Cc, x + 120, 600, i < 2 ? `${i + 1} / 3` : '3 / 3', { size: 34, fill: i < 2 ? C.warn : C.bad, mono: true, weight: 800 });
    const lb = txt(Cc, x + 120, 720, s, { size: 25, fill: C.ink });
    pop(tl, ring, 15.6 + i * 1.2, 0.5); fade(tl, lb, 15.8 + i * 1.2);
    if (i < 2) { const a = flow(Cc, [[x + 200, 600], [x + 370, 600]], { color: C.warn }); drawIn(tl, a, 16.0 + i * 1.2, 0.5); }
  });
  rise(tl, bubc, 15.0);
  modTag(R, 90, 975, 'orchestrator/understanding.py · planning.py · plan()', C.dim);
});

/* ---------- 10. Booking agent ---------- */
scene({ title: 'Booking agent · create a booking', dur: 33, color: C.book }, (R, tl) => {
  const names = [['📥', 'Subtask'], ['🧾', 'Fields'], ['✅', 'Availability'], ['🔁', 'Alternatives'], ['🔒', 'Confirm'], ['💾', 'Commit']];
  const st = names.map((n, i) => box(R, 70 + i * 292, 160, 250, 84, { icon: n[0], title: n[1], row: true, color: C.line, tsize: 24, r: 42 }));
  st.forEach((s, i) => pop(tl, s, 0.3 + i * 0.12, 0.4));
  const act = (i, at, off) => {
    tl.to(st[i], { filter: 'url(#glowStrong)', duration: 0.01 }, at);
    tl.to(st[i].querySelector('rect'), { attr: { stroke: C.book, 'stroke-width': 4 }, duration: 0.3 }, at);
    tl.to(st[i], { filter: 'none', duration: 0.01 }, off);
    tl.to(st[i].querySelector('rect'), { attr: { stroke: C.ok, 'stroke-width': 2 }, duration: 0.3 }, off);
  };
  const panel = () => { const g = grp(R, 0, 0); return g; };
  const bubble = (p, x, y, w, s, color, who) => {
    const b = box(p, x, y, w, 80, { icon: who, title: s, row: true, color, tsize: 23, r: 40 });
    return b;
  };
  const stepAt = [0.9, 6.0, 11.4, 16.4, 21.0, 26.0], stepEnd = [5.7, 11.1, 16.1, 20.7, 25.7, 31.2];
  const P = names.map(() => panel());
  P.forEach((p, i) => { tl.from(p, { autoAlpha: 0, duration: 0.4 }, stepAt[i]); tl.to(p, { autoAlpha: 0, duration: 0.35 }, stepEnd[i]); act(i, stepAt[i], stepEnd[i]); });

  // 1 subtask
  {
    const p = P[0];
    const c = box(p, 120, 320, 760, 470, { color: C.book, r: 22 });
    pill(c, 190, 38, 'BookingSubtask', C.book, { size: 22, mono: true });
    const rows = [['action', '"create"'], ['service_id', '"table_4"'], ['party_size', '4'], ['start', '"2026-12-18 20:00"'], ['confirmed', 'false']];
    rows.forEach((r, i) => {
      const y = 100 + i * 66;
      txt(c, 40, y, r[0], { size: 25, anchor: 'start', fill: C.ink2, mono: true, weight: 500 });
      const v = txt(c, 300, y, r[1], { size: 25, anchor: 'start', mono: true, fill: i === 4 ? C.bad : C.ink });
      rise(tl, v, stepAt[0] + 0.6 + i * 0.35, 0.4, 10);
      if (i === 4) { const lk = ico(c, 480, y, '🔒', 34); pop(tl, lk, stepAt[0] + 2.6, 0.4); const nt = txt(c, 520, y, 'the model can never set it', { size: 20, anchor: 'start', fill: C.bad, weight: 600 }); fade(tl, nt, stepAt[0] + 2.8); }
    });
    const x = box(p, 960, 320, 840, 470, { color: C.ok, r: 22 });
    pill(x, 230, 38, 'AgentContext · trusted', C.ok, { size: 22, mono: true });
    [['🏢', 'tenant_id', 'from the login or the number'], ['📋', 'profile', 'rules, resources, policies'], ['📞', 'caller phone', 'from the call or text'], ['🕒', 'clock', 'injected, testable']].forEach((r, i) => {
      const y = 110 + i * 85;
      const it = box(x, 30, y - 32, 780, 66, { icon: r[0], title: r[1], sub: r[2], row: true, color: C.ok, tsize: 22, ssize: 16, r: 14, tint: false });
      rise(tl, it, stepAt[0] + 1.0 + i * 0.4, 0.4, 14);
    });
  }
  // 2 required fields
  {
    const p = P[1];
    const c = box(p, 120, 320, 760, 470, { color: C.book, r: 22 });
    txt(c, 380, 40, 'What the profile says is required', { size: 25, fill: C.ink2 });
    const fields = [['party size', true], ['date and time', true], ['guest name', false], ['phone', true], ['email', true]];
    fields.forEach((f, i) => {
      const y = 100 + i * 68;
      const row = box(c, 40, y - 28, 680, 56, { title: f[0], row: true, color: C.line, tsize: 24, r: 14, tint: false });
      gsap.set(row.querySelectorAll('text'), { 'text-anchor': 'start' });
      const mk = txt(c, 670, y, f[1] ? '✔' : '✖', { size: 34, fill: f[1] ? C.ok : C.bad, weight: 800 });
      rise(tl, row, stepAt[1] + 0.5 + i * 0.3, 0.35, 10); pop(tl, mk, stepAt[1] + 0.8 + i * 0.3, 0.3);
      if (i === 2) {
        tl.to(mk, { attr: { fill: C.ok }, duration: 0.01 }, stepAt[1] + 3.6);
        tl.call(() => { mk.textContent = '✔'; }, null, stepAt[1] + 3.6);
        tl.call(() => { mk.textContent = '✖'; }, null, stepAt[1] + 3.5);
      }
    });
    const chip = pill(p, 1300, 360, 'NEEDS_INFO', STATUS.needs_info, { size: 30, solid: true, mono: true });
    pop(tl, chip, stepAt[1] + 2.0, 0.5);
    const b1 = bubble(p, 960, 450, 840, '"What name should I put it under?"', C.orch, '🤖');
    const b2 = bubble(p, 960, 570, 840, '"Under Sara Khan."', C.ink2, '👤');
    rise(tl, b1, stepAt[1] + 2.4); rise(tl, b2, stepAt[1] + 3.3);
    const ok = pill(p, 1380, 720, 'all fields present ✔', C.ok, { size: 24 });
    pop(tl, ok, stepAt[1] + 4.2, 0.4);
    tl.to(chip, { autoAlpha: 0, duration: 0.3 }, stepAt[1] + 3.9);
  }
  // 3 availability checks
  {
    const p = P[2];
    const reasons = ['unknown_service', 'party_size', 'nights', 'too_soon', 'too_far_ahead', 'not_on_slot', 'closed', 'no_capacity'];
    reasons.forEach((r, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 120 + col * 440, y = 320 + row * 110;
      const bx = box(p, x, y, 400, 84, { icon: '', title: r, row: true, color: C.line, tsize: 22, mono: true, r: 16, tint: false });
      const last = i === 7;
      const dot = el('circle', { cx: x + 355, cy: y + 42, r: 14, fill: C.line }, p);
      const mark = txt(p, x + 355, y + 43, '', { size: 18, fill: C.bg, weight: 800 });
      rise(tl, bx, stepAt[2] + 0.3 + i * 0.1, 0.3, 10);
      tl.to(dot, { attr: { fill: last ? C.bad : C.ok }, duration: 0.2 }, stepAt[2] + 1.0 + i * 0.4);
      tl.call(() => { mark.textContent = last ? '✖' : '✔'; }, null, stepAt[2] + 1.0 + i * 0.4);
      tl.call(() => { mark.textContent = ''; }, null, stepAt[2] + 0.9 + i * 0.4);
    });
    const c = box(p, 1050, 320, 750, 410, { color: C.book, r: 22 });
    txt(c, 375, 44, 'AvailabilityChecker', { size: 28, mono: true });
    txt(c, 375, 92, 'pure Python · no database · no prompt', { size: 19, fill: C.ink2 });
    const rows = [['request', '8 PM · party of 4'], ['capacity', 'all tables taken'], ['check', 'no_capacity']];
    rows.forEach((r, i) => {
      txt(c, 50, 170 + i * 60, r[0], { size: 22, anchor: 'start', fill: C.ink2, mono: true, weight: 500 });
      txt(c, 260, 170 + i * 60, r[1], { size: 22, anchor: 'start', mono: true, fill: i === 2 ? C.bad : C.ink });
    });
    pop(tl, c, stepAt[2] + 0.5, 0.5);
    const chip = pill(p, 1425, 790, 'UNAVAILABLE', STATUS.unavailable, { size: 30, solid: true, mono: true });
    pop(tl, chip, stepAt[2] + 4.6, 0.5);
    const rule = pill(p, 460, 790, 'business rules live in tools, not prompts', C.orch, { size: 22 });
    fade(tl, rule, stepAt[2] + 3.2);
  }
  // 4 alternatives
  {
    const p = P[3];
    const days = ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
    const slots = ['18:00', '19:00', '20:00', '21:00'];
    const free = new Set(['1-1', '1-2', '2-1', '5-0']); // sat 7pm, sat 8pm, sun 7pm
    days.forEach((d, i) => {
      const x = 150 + i * 160;
      txt(p, x + 55, 330, d, { size: 26, fill: C.ink2 });
      slots.forEach((s, k) => {
        const y = 380 + k * 80;
        const isFree = free.has(`${i}-${k}`);
        const cell = rect(p, x, y, 110, 58, { r: 12, fill: C.panel, stroke: C.line });
        txt(p, x + 55, y + 30, s, { size: 20, mono: true, fill: C.ink2 });
        rise(tl, cell, stepAt[3] + 0.2 + i * 0.07, 0.25, 8);
        if (isFree && i < 3) tl.to(cell, { attr: { fill: C.ok + '55', stroke: C.ok, 'stroke-width': 3 }, duration: 0.35 }, stepAt[3] + 1.3 + i * 0.55 + k * 0.05);
      });
    });
    const scan = rect(p, 150, 360, 110, 340, { r: 14, stroke: C.book, sw: 3 }); scan.setAttribute('fill', 'none');
    tl.fromTo(scan, { attr: { x: 150 } }, { attr: { x: 150 + 6 * 160 }, duration: 2.8, ease: 'power1.inOut' }, stepAt[3] + 0.8);
    tl.to(scan, { autoAlpha: 0, duration: 0.3 }, stepAt[3] + 3.7);
    const lim = pill(p, 1560, 410, 'looks 7 days ahead', C.book, { size: 22 });
    const b = bubble(p, 1230, 520, 590, '"Saturday 7 or 8 PM?"', C.orch, '🤖');
    pop(tl, lim, stepAt[3] + 0.8, 0.4); rise(tl, b, stepAt[3] + 3.4);
    const ch = pill(p, 1560, 650, 'alternatives', STATUS.unavailable, { size: 26, solid: true, mono: true });
    pop(tl, ch, stepAt[3] + 3.8, 0.4);
  }
  // 5 confirm
  {
    const p = P[4];
    const b1 = bubble(p, 120, 320, 1050, '"Table for 4, Saturday 8 PM, under Sara Khan. Shall I book it?"', C.orch, '🤖');
    const b2 = bubble(p, 700, 440, 480, '"Yes, please."', C.ink2, '👤');
    rise(tl, b1, stepAt[4] + 0.4); rise(tl, b2, stepAt[4] + 1.6);
    const need = [['read-back shown', stepAt[4] + 1.0], ['unchanged "yes" heard', stepAt[4] + 2.2]];
    need.forEach((n, i) => {
      const y = 600 + i * 90;
      const r = box(p, 120, y, 640, 70, { title: n[0], row: true, color: C.ok, tsize: 24, r: 16 });
      gsap.set(r.querySelectorAll('text'), { 'text-anchor': 'start' });
      const m = txt(p, 700, y + 36, '✔', { size: 34, fill: C.ok, weight: 800 });
      rise(tl, r, n[1], 0.4, 10); pop(tl, m, n[1] + 0.4, 0.3);
    });
    const lk = txt(p, 1500, 560, '🔒', { size: 130, weight: 400 });
    const ul = txt(p, 1500, 560, '🔓', { size: 130, weight: 400 });
    gsap.set(ul, { autoAlpha: 0 });
    tl.from(lk, { autoAlpha: 0, scale: 0.5, transformOrigin: '50% 50%', duration: 0.5 }, stepAt[4] + 0.6);
    tl.to(lk, { autoAlpha: 0, duration: 0.2 }, stepAt[4] + 3.2); tl.to(ul, { autoAlpha: 1, duration: 0.2 }, stepAt[4] + 3.2);
    const cf = pill(p, 1500, 680, 'confirmed = true', C.ok, { size: 26, mono: true });
    pop(tl, cf, stepAt[4] + 3.4, 0.4);
    const nt = pill(p, 1300, 790, 'only code flips it · orchestrator/memory.py', C.orch, { size: 20 });
    fade(tl, nt, stepAt[4] + 3.8);
  }
  // 6 commit
  {
    const p = P[5];
    const chain = [['🔒', 'Advisory lock', 'one writer per profile', C.warn], ['🔁', 'Re-check', 'availability again', C.book], ['💾', 'INSERT', 'bookings row', C.data], ['📜', 'BookingEvent', 'created', C.fol], ['✅', 'COMPLETED', 'ref BK-7F3A', C.ok]];
    const cb = chain.map((n, i) => box(p, 90 + i * 355, 340, 300, 140, { icon: n[0], title: n[1], sub: n[2], color: n[3], tsize: 23, ssize: 16, r: 18 }));
    cb.forEach((b, i) => pop(tl, b, stepAt[5] + 0.3 + i * 0.4, 0.4));
    const fl = [];
    for (let i = 0; i < 4; i++) { const f = flow(p, [[90 + i * 355 + 304, 410], [90 + (i + 1) * 355 - 6, 410]], { color: C.ink2 }); drawIn(tl, f, stepAt[5] + 0.7 + i * 0.4, 0.3); fl.push(f); }
    const pk = packet(p, C.book, 11);
    fl.forEach((f, i) => travel(tl, pk, f, stepAt[5] + 2.3 + i * 0.6, 0.5, { keep: i < 3 }));
    const sts = [['completed', C.ok], ['needs_info', C.warn], ['needs_confirmation', C.orch], ['unavailable', C.fol], ['rejected', C.bad], ['no_answer', C.dim]];
    txt(p, 960, 580, 'Every agent answers with one of these', { size: 26, fill: C.ink2 });
    let px = 190;
    sts.forEach((s, i) => { const c = pill(p, px, 650, s[0], s[1], { size: 23, mono: true, anchor: 'start' }); px += c._w + 22; rise(tl, c, stepAt[5] + 3.6 + i * 0.2, 0.35, 10); });
    const tr = pill(p, 960, 770, 'tenant check · cancellation rules · everything validated in Python', C.orch, { size: 22 });
    fade(tl, tr, stepAt[5] + 5.0);
  }
  modTag(R, 90, 1000, 'agents/booking/agent.py · bookings/availability.py · bookings/service.py', C.dim);
});

/* ---------- 11. Availability engine ---------- */
scene({ title: 'Availability engine', dur: 20, color: C.book }, (R, tl) => {
  // left: time_slot
  const L = grp(R, 0, 0);
  pill(L, 90, 175, 'booking_rules.mode = time_slot', C.book, { size: 22, mono: true, anchor: 'start' });
  const x0 = 200, hr = 125; // px per hour, 18:00 → 23:00
  ['18', '19', '20', '21', '22', '23'].forEach((h, i) => {
    const t = txt(L, x0 + i * hr, 560, h + ':00', { size: 18, mono: true, fill: C.dim });
    const gl = rect(L, x0 + i * hr - 1, 260, 2, 270, { r: 1, fill: C.line }); gl.setAttribute('opacity', 0.6);
  });
  const rows = ['T1', 'T2', 'T3'];
  const rowY = (i) => 280 + i * 90;
  rows.forEach((r, i) => {
    txt(L, 130, rowY(i) + 30, r, { size: 26, fill: C.ink2, mono: true });
    rect(L, x0 - 2, rowY(i), 5 * hr + 4, 60, { r: 12, fill: C.panel });
  });
  const busy = [[0, 0.5, 2.0], [0, 3.0, 4.5], [1, 1.0, 3.0], [2, 4.0, 5.0]];
  busy.forEach((b, i) => {
    const r = rect(L, x0 + b[1] * hr, rowY(b[0]) + 5, (b[2] - b[1]) * hr, 50, { r: 10, fill: C.line });
    tl.from(r, { attr: { width: 0 }, duration: 0.5 }, 0.8 + i * 0.15);
  });
  const req = rect(L, x0 + 2 * hr, rowY(0) + 3, 1.5 * hr, 54, { r: 12, fill: C.book, stroke: C.bg });
  txt(L, 0, 0, '', {});
  tl.from(req, { autoAlpha: 0, scale: 0.6, transformOrigin: '50% 50%', duration: 0.4 }, 2.0);
  tl.to(req, { attr: { fill: C.bad }, duration: 0.3 }, 2.8);
  const x1 = pill(L, 330, 245, 'overlap', C.bad, { size: 18, solid: true }); gsap.set(x1, { autoAlpha: 0 });
  tl.to(x1, { autoAlpha: 1, duration: 0.2 }, 2.8); tl.to(x1, { autoAlpha: 0, duration: 0.2 }, 3.5);
  tl.to(req, { attr: { fill: C.book, y: rowY(1) + 3 }, duration: 0.5, ease: 'power2.inOut' }, 3.6);
  tl.to(req, { attr: { fill: C.bad }, duration: 0.3 }, 4.2);
  tl.to(x1, { autoAlpha: 1, x: 0, y: '+=90', duration: 0.2 }, 4.2); tl.to(x1, { autoAlpha: 0, duration: 0.2 }, 4.9);
  tl.to(req, { attr: { fill: C.book, y: rowY(2) + 3 }, duration: 0.5, ease: 'power2.inOut' }, 5.0);
  tl.to(req, { attr: { fill: C.ok }, duration: 0.4 }, 5.6);
  const okp = pill(L, 520, 598, 'free → use this resource', C.ok, { size: 20, solid: true });
  pop(tl, okp, 5.8, 0.4);

  // overlap rule
  const rl = grp(L, 90, 650);
  txt(rl, 0, 0, 'Period.overlaps', { size: 24, anchor: 'start', fill: C.ink2, mono: true });
  const a = rect(rl, 260, -16, 300, 30, { r: 15, fill: C.book });
  const b = rect(rl, 420, 24, 300, 30, { r: 15, fill: C.line });
  const ov = rect(rl, 420, -16, 140, 70, { r: 6, fill: C.bad }); ov.setAttribute('opacity', 0.35);
  txt(rl, 260 - 12, -1, 'new', { size: 18, anchor: 'end', fill: C.book, mono: true });
  txt(rl, 420 - 12, 39, 'booked', { size: 18, anchor: 'end', fill: C.ink2, mono: true });
  const code = txt(rl, 0, 110, 'starts_at < other.ends_at   and   other.starts_at < ends_at', { size: 22, anchor: 'start', mono: true, fill: C.warn });
  tl.from([a, b], { attr: { width: 0 }, duration: 0.7, stagger: 0.3 }, 6.8);
  tl.from(ov, { autoAlpha: 0, duration: 0.4 }, 8.0); fade(tl, code, 8.4); fade(tl, txt(rl, 0, 0, '', {}), 6.5);
  fade(tl, rl, 6.6);

  // right: overnight
  const Rr = grp(R, 0, 0);
  pill(Rr, 1010, 175, 'booking_rules.mode = overnight', C.fol, { size: 22, mono: true, anchor: 'start' });
  const nights = ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'];
  const cap = [[3, 3, 2, 2, 3, 3], [1, 1, 0, 1, 1, 1]];
  const rn = ['Deluxe', 'Suite'];
  nights.forEach((n, i) => txt(Rr, 1130 + i * 120, 262, n, { size: 21, fill: C.ink2 }));
  const cells = [];
  rn.forEach((r, ri) => {
    txt(Rr, 1030, 330 + ri * 100, r, { size: 21, fill: C.ink2, anchor: 'end' });
    cap[ri].forEach((c, ci) => {
      const cl = rect(Rr, 1075 + ci * 120, 295 + ri * 100, 110, 70, { r: 14, fill: C.panel, stroke: c === 0 ? C.bad : C.line });
      const num = txt(Rr, 1130 + ci * 120, 330 + ri * 100, String(c), { size: 32, mono: true, fill: c === 0 ? C.bad : C.ink });
      cells.push([cl, num, ri, ci, c]);
      tl.from([cl, num], { autoAlpha: 0, duration: 0.3 }, 1.2 + (ri * 6 + ci) * 0.07);
    });
  });
  const sel = rect(Rr, 1075, 285, 350, 90, { r: 16, stroke: C.fol, sw: 4 }); sel.setAttribute('fill', C.fol + '22');
  tl.from(sel, { autoAlpha: 0, duration: 0.4 }, 9.0);
  const nt = pill(Rr, 1430, 520, '3 nights · Deluxe ×1', C.fol, { size: 22 });
  rise(tl, nt, 9.2, 0.4, 10);
  cells.filter((c) => c[2] === 0 && c[3] < 3).forEach((c, i) => {
    tl.call(() => { c[1].textContent = String(c[4] - 1); }, null, 10.0 + i * 0.25);
    tl.call(() => { c[1].textContent = String(c[4]); }, null, 9.9 + i * 0.25);
  });
  const sel2 = rect(Rr, 1075, 385, 350, 90, { r: 16, stroke: C.bad, sw: 4 }); sel2.setAttribute('fill', C.bad + '22');
  tl.from(sel2, { autoAlpha: 0, duration: 0.4 }, 12.0);
  const bad = pill(Rr, 1430, 590, 'Suite, Sun = 0 → no_capacity', C.bad, { size: 21, mono: true });
  rise(tl, bad, 12.2, 0.4, 10);
  tl.to(sel2, { attr: { x: 1315 }, duration: 0.6, ease: 'power2.inOut' }, 13.6);
  tl.to(sel2, { attr: { stroke: C.ok, fill: C.ok + '22' }, duration: 0.3 }, 14.2);
  const alt = pill(Rr, 1430, 660, 'alternative: start Mon', C.ok, { size: 21 });
  rise(tl, alt, 14.3, 0.4, 10);
  tl.to(bad, { autoAlpha: 0, duration: 0.3 }, 13.6);

  // rule chips
  const ch = ['party_size ≤ capacity', 'nights', 'closed days', 'min notice', 'max advance', 'slot grid'];
  let px = 90;
  ch.forEach((c, i) => {
    const p = pill(R, px, 860, c, C.book, { size: 20, mono: true, anchor: 'start' });
    px += p._w + 18;
    rise(tl, p, 15.0 + i * 0.25, 0.4, 10);
  });
  const nb = txt(R, 90, 925, 'All of it is one pure module: change a rule there, never in a prompt', { size: 26, anchor: 'start', fill: C.ink2 });
  fade(tl, nb, 16.8);
  modTag(R, 90, 995, 'bookings/availability.py · AvailabilityChecker', C.dim);
});

/* ---------- 12. Change and cancel ---------- */
scene({ title: 'Change · cancel · audit trail', dur: 17, color: C.book }, (R, tl) => {
  const card = box(R, 90, 200, 560, 300, { color: C.book, fill: C.panel2, r: 24 });
  txt(card, 280, 50, 'Booking', { size: 26, fill: C.ink2 });
  txt(card, 280, 112, 'BK-7F3A', { size: 64, mono: true, weight: 800 });
  const stc = pill(card, 280, 190, 'confirmed', C.ok, { size: 26, mono: true });
  txt(card, 280, 250, 'Sat · 8 PM · party of 4', { size: 24, fill: C.ink2 });
  pop(tl, card, 0.5, 0.6);
  tl.call(() => { stc.querySelector('text').textContent = 'cancelled'; stc.querySelector('rect').setAttribute('stroke', C.bad); stc.querySelector('rect').setAttribute('fill', C.bad + '26'); stc.querySelector('text').setAttribute('fill', C.bad); }, null, 12.2);
  tl.call(() => { stc.querySelector('text').textContent = 'confirmed'; stc.querySelector('rect').setAttribute('stroke', C.ok); stc.querySelector('rect').setAttribute('fill', C.ok + '26'); stc.querySelector('text').setAttribute('fill', C.ok); }, null, 12.1);

  // verification
  const v1 = box(R, 90, 580, 270, 90, { icon: '🔖', title: 'reference', row: true, color: C.fol, tsize: 22, r: 16 });
  const v2 = box(R, 380, 580, 270, 90, { icon: '📞', title: 'matching phone', row: true, color: C.fol, tsize: 21, r: 16 });
  pop(tl, v1, 1.5, 0.4); pop(tl, v2, 1.8, 0.4);
  const vm = txt(R, 370, 735, '✔ both match', { size: 30, fill: C.ok, weight: 700 });
  const vx = txt(R, 370, 735, '✖ wrong phone → refused', { size: 30, fill: C.bad, weight: 700 });
  gsap.set(vx, { autoAlpha: 0 });
  tl.from(vm, { autoAlpha: 0, duration: 0.3 }, 3.0); tl.to(vm, { autoAlpha: 0, duration: 0.2 }, 4.6);
  tl.to(vx, { autoAlpha: 1, duration: 0.2 }, 4.6); tl.to(vx, { autoAlpha: 0, duration: 0.2 }, 6.2);
  tl.from(vx, { x: '+=0' }, 4.6);

  // notice window timeline
  const T = grp(R, 760, 260);
  txt(T, 0, -30, 'Cancellation notice window', { size: 26, anchor: 'start', fill: C.ink2 });
  rect(T, 0, 20, 1060, 12, { r: 6, fill: C.line });
  const win = rect(T, 640, 10, 360, 32, { r: 8, fill: C.bad }); win.setAttribute('opacity', 0.28);
  txt(T, 1000, 98, '⏰ booking start', { size: 22, anchor: 'end', fill: C.book });
  rect(T, 998, 4, 4, 44, { r: 2, fill: C.book });
  const nowm = grp(T, 100, 0);
  el('circle', { cx: 0, cy: 26, r: 16, fill: C.orch, filter: 'url(#glow)' }, nowm);
  txt(nowm, 0, 80, 'now', { size: 20, fill: C.orch, mono: true });
  const winLbl = txt(T, 820, -2, 'notice period (profile policy)', { size: 18, fill: C.bad });
  tl.from([win, winLbl], { autoAlpha: 0, duration: 0.5 }, 5.8);
  tl.from(nowm, { autoAlpha: 0, duration: 0.3 }, 6.0);
  tl.to(nowm, { x: 560, duration: 1.6, ease: 'power1.inOut' }, 6.4);
  const ok = pill(T, 330, 150, 'outside window → customer may cancel', C.ok, { size: 21 });
  pop(tl, ok, 7.8, 0.4);
  tl.to(nowm, { x: 800, duration: 1.2, ease: 'power1.inOut' }, 8.6);
  tl.to(ok, { autoAlpha: 0, duration: 0.25 }, 8.5);
  const no = pill(T, 740, 150, '🚫 inside window → customer refused', C.bad, { size: 21 });
  pop(tl, no, 9.8, 0.4);
  const op = box(T, 560, 215, 450, 90, { icon: '⚙️', title: 'Operator can override', row: true, color: C.fol, tsize: 24, r: 18 });
  pop(tl, op, 10.6, 0.5);
  tl.to(no, { autoAlpha: 0, duration: 0.3 }, 11.8);

  // events
  const ev = grp(R, 760, 640);
  txt(ev, 0, -20, 'booking_events: one row for every change', { size: 24, anchor: 'start', fill: C.ink2 });
  [['created', C.ok], ['modified', C.warn], ['cancelled', C.bad]].forEach((e, i) => {
    const r = box(ev, i * 270, 20, 245, 80, { title: e[0], row: true, color: e[1], tsize: 25, r: 16, mono: true });
    const dot = el('circle', { cx: 28, cy: 40, r: 9, fill: e[1] }, r);
    gsap.set(r.querySelectorAll('text'), { x: 22 });
    rise(tl, r, 12.4 + i * 0.4, 0.4, 20);
  });
  const fu = box(R, 1360, 790, 470, 110, { icon: '🔔', title: 'Follow-Up worker', sub: 'consumes the events', row: true, color: C.fol, tsize: 25, r: 20 });
  const fa = flow(R, [[1180, 760], [1180, 845], [1356, 845]], { color: C.fol, w: 3 });
  drawIn(tl, fa, 14.2, 0.7); pop(tl, fu, 14.7, 0.5);
  modTag(R, 90, 995, 'bookings/service.py · BookingService  ·  FR-04', C.dim);
});
