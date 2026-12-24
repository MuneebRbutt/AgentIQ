/* deterministic pseudo-random so every render is identical */
function rng(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

/* ---------- 13. Knowledge: ingestion ---------- */
scene({ title: 'Knowledge agent · ingestion', dur: 19, color: C.know }, (R, tl) => {
  // files
  const files = [['📕', 'menu.pdf'], ['📘', 'policies.docx'], ['📄', 'faq.txt'], ['🗒️', 'rooms.md']];
  const fb = files.map((f, i) => box(R, 90, 230 + i * 92, 250, 76, { icon: f[0], title: f[1], row: true, color: C.know, tsize: 21, r: 14, mono: true }));
  fb.forEach((b, i) => { tl.from(b, { autoAlpha: 0, x: '-=60', duration: 0.5, ease: 'power2.out' }, 0.4 + i * 0.2); });
  txt(R, 215, 190, 'upload', { size: 22, fill: C.ink2, mono: true });
  const sup = pill(R, 215, 625, '.pdf · .docx · .txt · .md', C.know, { size: 18, mono: true }); fade(tl, sup, 1.4);

  const ex = box(R, 440, 300, 230, 150, { icon: '🔍', title: 'Extract', sub: 'text from the file', color: C.know, tsize: 26, r: 20 });
  const pg = box(R, 440, 540, 230, 130, { icon: '🐘', title: 'Postgres', sub: 'keeps the text', color: C.data, tsize: 24, r: 20 });
  const ch = box(R, 760, 300, 230, 150, { icon: '✂️', title: 'Chunk', sub: 'overlapping passages', color: C.know, tsize: 26, r: 20 });
  const em = box(R, 1080, 300, 230, 150, { icon: '🧮', title: 'Embed', sub: 'minilm vectors', color: C.know, tsize: 26, r: 20 });
  const cr = box(R, 1400, 200, 430, 420, { color: C.know, fill: C.panel2, r: 26 });
  txt(cr, 215, 44, '🔷 Chroma collection', { size: 27 });
  pill(cr, 215, 92, 'tenant_8f3a…', C.know, { size: 19, mono: true });
  [ex, pg, ch, em, cr].forEach((n, i) => pop(tl, n, 1.2 + i * 0.35, 0.5));
  const f = [
    flow(R, [[344, 360], [436, 375]], { color: C.know }), flow(R, [[555, 454], [555, 536]], { color: C.data }),
    flow(R, [[674, 375], [756, 375]], { color: C.know }), flow(R, [[994, 375], [1076, 375]], { color: C.know }), flow(R, [[1314, 375], [1396, 375]], { color: C.know }),
  ];
  f.forEach((x, i) => drawIn(tl, x, 2.0 + i * 0.3, 0.4));
  // documents travel
  const dp = packet(R, C.know, 12);
  travel(tl, dp, f[0], 4.2, 0.8, { keep: false });
  pulse(tl, ex, 4.9);
  travel(tl, dp, f[2], 6.0, 0.8);
  // chunk staircase
  const st = grp(R, 745, 480);
  const segs = [0, 1, 2, 3].map((i) => {
    const r = rect(st, i * 62, i * 38, 190, 28, { r: 14, fill: [C.know, C.orch, C.know, C.orch][i] });
    r.setAttribute('opacity', 0.85);
    tl.from(r, { attr: { width: 0 }, duration: 0.45 }, 6.9 + i * 0.35);
    return r;
  });
  const ov = pill(st, 140, 185, 'overlap keeps context', C.warn, { size: 18 }); fade(tl, ov, 8.6);
  // embedding dots
  const rnd = rng(7);
  const emb = grp(R, 1080, 470);
  const eg = [];
  for (let i = 0; i < 20; i++) { const d = el('circle', { cx: 8 + rnd() * 215, cy: 6 + rnd() * 120, r: 5, fill: C.know, opacity: 0.9 }, emb); eg.push(d); }
  tl.from(eg, { scale: 0, transformOrigin: '50% 50%', stagger: 0.05, duration: 0.3 }, 8.0);
  travel(tl, dp, f[3], 9.2, 0.8);
  // store vectors in chroma
  const cg = [];
  const r2 = rng(21);
  for (let i = 0; i < 34; i++) { const d = el('circle', { cx: 1415 + r2() * 400, cy: 300 + r2() * 290, r: 6, fill: C.know, opacity: 0.85 }, R); cg.push(d); }
  tl.from(cg, { scale: 0, transformOrigin: '50% 50%', stagger: 0.05, duration: 0.3 }, 10.0);
  travel(tl, dp, f[4], 10.2, 0.7);
  const pf = pill(R, 1615, 660, 'filter: profile_id on every query', C.ok, { size: 18, mono: true });
  fade(tl, pf, 11.6);
  // replace
  const rp = grp(R, 90, 760);
  const old = box(rp, 0, 0, 340, 90, { icon: '📄', title: 'faq.txt  (old)', row: true, color: C.bad, tsize: 22, r: 16, mono: true });
  const nw = box(rp, 450, 0, 340, 90, { icon: '📄', title: 'faq.txt  (new)', row: true, color: C.ok, tsize: 22, r: 16, mono: true });
  const arr = flow(rp, [[346, 45], [446, 45]], { color: C.ink2 });
  const rl = pill(rp, 395, 130, 'same name → replaced', C.warn, { size: 19 });
  const cli = pill(rp, 1150, 45, 'new embedder or chunking?  python -m app.cli reindex-knowledge', C.fol, { size: 19, mono: true });
  tl.from(rp, { autoAlpha: 0, y: '+=20', duration: 0.6 }, 12.4);
  tl.to(old, { autoAlpha: 0.25, duration: 0.5 }, 14.0);
  tl.to(cg.slice(0, 10), { fill: C.bad, duration: 0.3 }, 14.0);
  tl.to(cg.slice(0, 10), { autoAlpha: 0, scale: 0, transformOrigin: '50% 50%', duration: 0.4 }, 14.5);
  tl.from(rp, {}, 14.5);
  fade(tl, cli, 15.6);
  modTag(R, 90, 985, 'knowledge/extraction.py · chunking.py · embeddings.py · store.py (ChromaVectorStore)', C.dim);
});

/* ---------- 14. Knowledge: answering ---------- */
scene({ title: 'Knowledge agent · grounded answers', dur: 22, color: C.know }, (R, tl) => {
  const mkCase = (t0, q, scores, answered, reply) => {
    const G = grp(R, 0, 0);
    tl.from(G, { autoAlpha: 0, duration: 0.4 }, t0);
    tl.to(G, { autoAlpha: 0, duration: 0.4 }, t0 + 9.8);
    const qb = box(G, 90, 190, 560, 90, { icon: '🗣️', title: q, row: true, color: C.ink2, tsize: 26, r: 45 });
    rise(tl, qb, t0 + 0.4);
    const eb = box(G, 90, 330, 560, 90, { icon: '🧮', title: 'embed the question', row: true, color: C.know, tsize: 25, r: 45 });
    rise(tl, eb, t0 + 1.0);
    const fq = flow(G, [[370, 284], [370, 326]], { color: C.ink2 }); drawIn(tl, fq, t0 + 0.9, 0.3);
    const flt = box(G, 90, 470, 560, 110, { icon: '🛂', title: 'search · same tenant · same profile', sub: 'one collection per tenant', row: true, color: C.ok, tsize: 22, ssize: 17, r: 20 });
    rise(tl, flt, t0 + 1.6);
    const f2 = flow(G, [[370, 424], [370, 466]], { color: C.ink2 }); drawIn(tl, f2, t0 + 1.5, 0.3);
    // vector space
    const sp = box(G, 720, 190, 520, 470, { color: C.line, r: 22, tint: false });
    txt(sp, 260, 30, 'vector space', { size: 20, fill: C.dim, mono: true });
    const rnd = rng(q.length * 13 + 5);
    const qx = 270, qy = 250;
    const pts = [];
    for (let i = 0; i < 30; i++) {
      const near = i < 3 ? true : false;
      const a = rnd() * Math.PI * 2, r = near ? 40 + rnd() * 60 : 130 + rnd() * 100;
      const x = Math.max(30, Math.min(490, qx + Math.cos(a) * r * 1.15)), y = Math.max(60, Math.min(440, qy + Math.sin(a) * r));
      pts.push([el('circle', { cx: x, cy: y, r: 7, fill: C.dim, opacity: 0.8 }, sp), x, y, near]);
    }
    tl.from(pts.map((p) => p[0]), { scale: 0, transformOrigin: '50% 50%', stagger: 0.04, duration: 0.3 }, t0 + 2.0);
    const star = txt(sp, qx, qy, '⭐', { size: 36, weight: 400 });
    pop(tl, star, t0 + 3.2, 0.5);
    const ring = el('circle', { cx: qx, cy: qy, r: 0, fill: 'none', stroke: C.know, 'stroke-width': 3, opacity: 0.8 }, sp);
    tl.to(ring, { attr: { r: 130 }, duration: 0.9, ease: 'power2.out' }, t0 + 3.6);
    pts.filter((p) => p[3]).forEach((p, i) => {
      const ln = el('line', { x1: qx, y1: qy, x2: p[1], y2: p[2], stroke: scores[i] > 0.3 ? C.know : C.bad, 'stroke-width': 2.5, opacity: 0.8 }, sp);
      tl.from(ln, { autoAlpha: 0, duration: 0.3 }, t0 + 4.6 + i * 0.25);
      tl.to(p[0], { attr: { fill: scores[i] > 0.3 ? C.know : C.bad, r: 10 }, duration: 0.3 }, t0 + 4.6 + i * 0.25);
    });
    // scores
    const sc = box(G, 1310, 190, 520, 470, { color: C.line, r: 22, tint: false });
    txt(sc, 260, 30, 'passage scores', { size: 20, fill: C.dim, mono: true });
    const bx = 40, bw = 440, thr = 0.3;
    scores.forEach((s, i) => {
      const y = 100 + i * 100;
      rect(sc, bx, y, bw, 34, { r: 17, fill: C.panel });
      const bar = rect(sc, bx, y, Math.max(16, bw * s), 34, { r: 17, fill: s > thr ? C.know : C.bad });
      tl.from(bar, { attr: { width: 0 }, duration: 0.7, ease: 'power2.out' }, t0 + 5.4 + i * 0.25);
      txt(sc, bx + 4, y + 62, 'passage ' + (i + 1), { size: 17, fill: C.dim, mono: true, anchor: 'start' });
    });
    const tx = bx + bw * thr;
    const tln = rect(sc, tx - 2, 80, 4, 320, { r: 2, fill: C.warn });
    tl.from(tln, { autoAlpha: 0, scaleY: 0, transformOrigin: '50% 0%', duration: 0.5 }, t0 + 6.4);
    const tlb = pill(sc, tx, 425, 'KNOWLEDGE_MIN_SCORE', C.warn, { size: 15, mono: true });
    fade(tl, tlb, t0 + 6.6);
    // outcome
    const out = grp(G, 0, 0);
    if (answered) {
      const llm = box(out, 90, 700, 560, 120, { icon: '🤖', title: 'model answers only from the passages', sub: 'says INSUFFICIENT_INFORMATION otherwise', row: true, color: C.know, tsize: 22, ssize: 16, r: 20 });
      const bub = box(out, 720, 710, 1110, 100, { icon: '💬', title: reply, row: true, color: C.ok, tsize: 27, r: 50 });
      pop(tl, llm, t0 + 7.2, 0.5); rise(tl, bub, t0 + 8.0);
      const cite = pill(out, 1620, 840, 'cites passage 1', C.ok, { size: 19 }); fade(tl, cite, t0 + 8.5);
    } else {
      const bad = box(out, 90, 700, 560, 120, { icon: '✋', title: 'nothing above the threshold', sub: 'INSUFFICIENT_INFORMATION', row: true, color: C.bad, tsize: 24, ssize: 18, r: 20, smono: true });
      const chip = pill(out, 960, 755, 'no_answer', STATUS.no_answer, { size: 30, solid: true, mono: true });
      const bub = box(out, 1100, 710, 730, 100, { icon: '💬', title: reply, row: true, color: C.warn, tsize: 25, r: 50 });
      pop(tl, bad, t0 + 7.2, 0.5); pop(tl, chip, t0 + 7.8, 0.4); rise(tl, bub, t0 + 8.3);
    }
    return G;
  };
  mkCase(0.5, '"Is there parking?"', [0.82, 0.55, 0.12], true, '"Yes, free parking is behind the building."');
  mkCase(11.0, '"Price of a heart transplant?"', [0.14, 0.11, 0.09], false, '"I don\'t have that information. I can pass you to staff."');
  const fb = pill(R, 960, 900, 'no model key, or the model fails → quote the matching sentences', C.dim, { size: 20 });
  fade(tl, fb, 17.0);
  const pf = pill(R, 960, 950, '📋 also answers from the profile itself: hours · contact · services · policies · FAQs', C.fol, { size: 20 });
  fade(tl, pf, 18.0);
  modTag(R, 90, 1000, 'agents/knowledge/agent.py · knowledge/profile_facts.py · prompts/*.md', C.dim);
});

/* ---------- 15. Sentiment agent ---------- */
scene({ title: 'Sentiment agent · every message', dur: 25, color: C.sent }, (R, tl) => {
  const msgs = [
    { t: '"Thanks, that was helpful."', c: C.ok, bars: [0.86, 0.1, 0.04], t0: 2.0 },
    { t: '"This is the second time it\'s wrong."', c: C.warn, bars: [0.05, 0.3, 0.65], t0: 6.0 },
    { t: '"Get me the manager. I want a refund!"', c: C.bad, bars: [0.03, 0.27, 0.7], t0: 10.0 },
  ];
  const mb = msgs.map((m, i) => box(R, 90, 190 + i * 110, 560, 88, { icon: '👤', title: m.t, row: true, color: C.line, tsize: 22, r: 44 }));
  mb.forEach((b, i) => rise(tl, b, msgs[i].t0 - 1.0, 0.5));
  // classifier
  const cl = box(R, 740, 220, 330, 210, { icon: '🧠', title: 'Classifier', sub: 'DistilBERT · ONNX', color: C.sent, tsize: 28, ssize: 18, r: 22 });
  const fb = pill(R, 905, 465, 'lexicon fallback', C.dim, { size: 17 });
  pop(tl, cl, 0.6, 0.6); fade(tl, fb, 1.2);
  const fa = flow(R, [[654, 330], [736, 325]], { color: C.sent, w: 3 }); drawIn(tl, fa, 1.2, 0.4);
  // bars
  const bp = box(R, 1160, 190, 420, 280, { color: C.line, r: 22, tint: false });
  const labels = [['positive', C.ok], ['neutral', C.ink2], ['negative', C.bad]];
  const bars = labels.map((l, i) => {
    txt(bp, 24, 56 + i * 76, l[0], { size: 19, anchor: 'start', fill: l[1], mono: true });
    rect(bp, 140, 38 + i * 76, 250, 32, { r: 16, fill: C.panel });
    return rect(bp, 140, 38 + i * 76, 8, 32, { r: 16, fill: l[1] });
  });
  pop(tl, bp, 0.9, 0.5);
  const fb2 = flow(R, [[1074, 325], [1156, 325]], { color: C.sent, w: 3 }); drawIn(tl, fb2, 1.4, 0.4);
  // gate
  const gate = box(R, 1650, 220, 200, 210, { icon: '🎚️', title: 'confidence', sub: '≥ minimum?', color: C.warn, tsize: 23, ssize: 18, r: 20 });
  pop(tl, gate, 1.3, 0.5);
  const fg = flow(R, [[1584, 330], [1646, 330]], { color: C.warn, w: 3 }); drawIn(tl, fg, 1.6, 0.3);

  // detectors
  const D1 = box(R, 90, 560, 540, 290, { color: C.sent, r: 22 });
  txt(D1, 270, 36, 'confident negative reading', { size: 24 });
  rect(D1, 40, 120, 460, 40, { r: 20, fill: C.panel });
  const d1bar = rect(D1, 40, 120, 8, 40, { r: 20, fill: C.sent });
  const thrX = 40 + 460 * 0.6;
  rect(D1, thrX - 2, 100, 4, 80, { r: 2, fill: C.warn });
  txt(D1, thrX, 205, 'threshold', { size: 17, fill: C.warn, mono: true });
  const d1st = pill(D1, 270, 258, 'below threshold', C.dim, { size: 19, w: 280 });

  const D2 = box(R, 690, 560, 540, 290, { color: C.sent, r: 22 });
  txt(D2, 270, 36, 'profile keywords', { size: 24 });
  const kws = ['manager', 'refund', 'lawyer', 'cancel'];
  const kp = kws.map((k, i) => pill(D2, 60 + (i % 2) * 230, 120 + Math.floor(i / 2) * 70, k, C.ink2, { size: 24, anchor: 'start', mono: true }));
  const d2st = pill(D2, 270, 258, 'no keyword', C.dim, { size: 19, w: 200 });

  const D3 = box(R, 1290, 560, 540, 290, { color: C.sent, r: 22 });
  txt(D3, 270, 36, 'negative turns in a row', { size: 24 });
  const dots = [0, 1, 2].map((i) => el('circle', { cx: 130 + i * 140, cy: 140, r: 42, fill: C.panel, stroke: C.line, 'stroke-width': 4 }, D3));
  txt(D3, 130, 140, '1', { size: 30, mono: true, fill: C.dim }); txt(D3, 270, 140, '2', { size: 30, mono: true, fill: C.dim }); txt(D3, 410, 140, '3', { size: 30, mono: true, fill: C.dim });
  const d3st = pill(D3, 270, 258, 'streak: 0', C.dim, { size: 19, w: 260 });
  [D1, D2, D3].forEach((d, i) => pop(tl, d, 1.6 + i * 0.3, 0.5));

  const setPill = (p, s, color, at) => {
    tl.call(() => { p.querySelector('text').textContent = s; p.querySelector('text').setAttribute('fill', color); p.querySelector('rect').setAttribute('stroke', color); p.querySelector('rect').setAttribute('fill', color + '26'); }, null, at);
  };
  // message sequence
  msgs.forEach((m, i) => {
    const t0 = m.t0;
    tl.to(mb[i].querySelector('rect'), { attr: { stroke: m.c, 'stroke-width': 4 }, duration: 0.3 }, t0);
    if (i > 0) tl.to(mb[i - 1].querySelector('rect'), { attr: { stroke: C.line, 'stroke-width': 2 }, duration: 0.3 }, t0);
    const pk = packet(R, C.sent, 10);
    travel(tl, pk, fa, t0 + 0.2, 0.5);
    bars.forEach((b, k) => tl.to(b, { attr: { width: 8 + 242 * m.bars[k] }, duration: 0.7, ease: 'power2.out' }, t0 + 0.9));
    tl.to(d1bar, { attr: { width: 8 + 452 * m.bars[2] }, duration: 0.7 }, t0 + 1.4);
  });
  // detector states
  setPill(d1st, 'below threshold', C.dim, 6.5); setPill(d1st, 'negative, still below', C.warn, 7.6); setPill(d1st, 'negative, still below', C.warn, 11.6);
  tl.to(dots[0], { attr: { fill: C.warn + '55', stroke: C.warn }, duration: 0.3 }, 7.8);
  setPill(d3st, 'streak: 1', C.warn, 7.8);
  tl.to(dots[1], { attr: { fill: C.sent + '55', stroke: C.sent }, duration: 0.3 }, 11.8);
  setPill(d3st, 'streak: 2  → fires', C.sent, 11.8);
  const kmanager = kp[0], krefund = kp[1];
  [kmanager, krefund].forEach((k, i) => {
    tl.to(k.querySelector('rect'), { attr: { fill: C.sent, stroke: C.sent }, duration: 0.3 }, 11.8 + i * 0.2);
    tl.to(k.querySelector('text'), { attr: { fill: C.bg }, duration: 0.3 }, 11.8 + i * 0.2);
  });
  setPill(d2st, 'keywords hit', C.sent, 11.9);
  // outcome
  const esc = pill(R, 960, 925, '🚨  ESCALATE', C.bad, { size: 34, solid: true, mono: true });
  gsap.set(esc, { autoAlpha: 0 });
  tl.fromTo(esc, { autoAlpha: 0, scale: 0.5, transformOrigin: '50% 50%' }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, 12.8);
  tl.to(esc, { autoAlpha: 0, duration: 0.4 }, 16.0);
  const why = pill(R, 1380, 925, 'reasons: keyword · repeated_negative', C.bad, { size: 19, mono: true });
  fade(tl, why, 13.2); tl.to(why, { autoAlpha: 0, duration: 0.4 }, 16.0);

  // low-confidence case
  const lc = grp(R, 0, 0);
  tl.from(lc, { autoAlpha: 0, duration: 0.4 }, 17.0);
  const cover = rect(lc, 60, 160, 1800, 380, { r: 24, fill: C.bg });
  const lmsg = box(lc, 90, 190, 560, 88, { icon: '👤', title: '"…ok I guess."', row: true, color: C.warn, tsize: 24, r: 44 });
  const lcl = box(lc, 740, 220, 330, 210, { icon: '🧠', title: 'Classifier', sub: 'DistilBERT · ONNX', color: C.sent, tsize: 28, ssize: 18, r: 22 });
  const lbp = box(lc, 1160, 190, 420, 280, { color: C.line, r: 22, tint: false });
  labels.forEach((l, i) => { txt(lbp, 24, 56 + i * 76, l[0], { size: 19, anchor: 'start', fill: l[1], mono: true }); rect(lbp, 140, 38 + i * 76, 250, 32, { r: 16, fill: C.panel }); rect(lbp, 140, 38 + i * 76, 90, 32, { r: 16, fill: l[1] }); });
  const lgate = box(lc, 1650, 220, 200, 210, { icon: '🎚️', title: 'confidence', sub: 'too low', color: C.warn, tsize: 23, ssize: 18, r: 20 });
  const rev = box(lc, 90, 330, 560, 120, { icon: '🚩', title: 'needs_review', sub: 'flagged for the operator', row: true, color: C.warn, tsize: 28, ssize: 18, r: 22 });
  gsap.set(rev, { x: 90, y: 345 });
  const nonesc = pill(lc, 1000, 520, 'never escalates on sentiment alone', C.warn, { size: 21 });
  const kwn = pill(lc, 1000, 560, 'keywords still apply', C.sent, { size: 19 });
  rise(tl, rev, 19.6, 0.5); fade(tl, nonesc, 20.2); fade(tl, kwn, 20.8);
  tl.to(lc, { autoAlpha: 0, duration: 0.4 }, 24.0);
  modTag(R, 90, 995, 'agents/sentiment/agent.py · assess()  ·  providers/sentiment.py', C.dim);
});

/* ---------- 16. Escalation ---------- */
scene({ title: 'Escalation and hand-off', dur: 16, color: C.sent }, (R, tl) => {
  const trig = box(R, 710, 180, 500, 110, { icon: '🚨', title: 'Escalation rule fires', color: C.bad, tsize: 30, r: 26 });
  pop(tl, trig, 0.5, 0.6);
  const cards = [
    { e: '🔀', t: 'Conversation', s: 'open → handed_off', c: C.sent },
    { e: '🗃️', t: 'escalations row', s: 'reason · who · when', c: C.data },
    { e: '🔔', t: 'Notifier', s: 'after the commit', c: C.fol },
    { e: '💬', t: 'Customer hears', s: "profile's hand-off text", c: C.ok },
  ];
  cards.forEach((c, i) => {
    const x = 90 + i * 450;
    const b = box(R, x, 440, 400, 150, { icon: c.e, title: c.t, sub: c.s, color: c.c, tsize: 26, ssize: 18, r: 22 });
    const f = flow(R, [[960, 294], [960, 340], [x + 200, 340], [x + 200, 436]], { color: c.c });
    drawIn(tl, f, 1.5 + i * 0.25, 0.7); pop(tl, b, 2.1 + i * 0.3, 0.5);
    const pk = packet(R, c.c, 10); travel(tl, pk, f, 2.5 + i * 0.1, 0.9);
  });
  // state machine detail
  const sm = grp(R, 90, 650);
  [['open', C.ok, 0], ['handed_off', C.sent, 1], ['closed', C.dim, 2]].forEach((s, i) => {
    const p = pill(sm, 90 + i * 230, 40, s[0], s[1], { size: 22, mono: true, anchor: 'start', solid: i === 1 });
    if (i < 2) { const a = flow(sm, [[90 + i * 230 + p._w + 6, 40], [90 + (i + 1) * 230 - 6, 40]], { color: C.ink2, w: 2.5 }); drawIn(tl, a, 4.8 + i * 0.4, 0.3); }
    rise(tl, p, 4.4 + i * 0.3, 0.4, 10);
  });
  const nm = pill(sm, 90, 100, 'handed_off conversations answer 409 to new messages', C.warn, { size: 18, anchor: 'start' });
  fade(tl, nm, 6.5);
  // notifier detail
  const nf = grp(R, 1000, 650);
  const ph = box(nf, 0, 0, 330, 120, { icon: '📱', title: 'Operator alerted', sub: 'SMS · email', row: true, color: C.fol, tsize: 23, ssize: 17, r: 20 });
  const rt = box(nf, 400, 0, 400, 120, { icon: '🔁', title: 'Send failed?', sub: 'worker retries once', row: true, color: C.warn, tsize: 23, ssize: 17, r: 20 });
  const a = flow(nf, [[334, 60], [396, 60]], { color: C.fol });
  tl.from(nf, { autoAlpha: 0, y: '+=20', duration: 0.6 }, 6.0); drawIn(tl, a, 6.6, 0.3);
  // dashboard
  const db = box(R, 90, 830, 1740, 120, { icon: '🖥️', title: 'Dashboard · Escalations', color: C.fol, tsize: 28, r: 22, row: true });
  const row = [['status', 'open'], ['reason', 'keyword'], ['conversation', 'Open'], ['assign', 'Operator'], ['action', 'Resolve']];
  row.forEach((r, i) => {
    const p = pill(db, 450 + i * 250, 60, r[1], [C.warn, C.sent, C.ink2, C.ink2, C.ok][i], { size: 22 });
    rise(tl, p, 9.2 + i * 0.25, 0.35, 8);
  });
  pop(tl, db, 8.6, 0.5);
  const rs = pill(db, 1650, 60, 'resolved', C.ok, { size: 22, solid: true });
  gsap.set(rs, { autoAlpha: 0 }); tl.to(rs, { autoAlpha: 1, duration: 0.3 }, 12.4);
  tl.to(db.querySelectorAll('g')[4] || db, { autoAlpha: 1, duration: 0.01 }, 12.4);
  modTag(R, 90, 995, 'escalations/service.py · orchestrator/graph.py (escalate node)  ·  FR-06-04', C.dim);
});

/* ---------- 17. Follow-up agent ---------- */
scene({ title: 'Follow-Up agent · event driven', dur: 26, color: C.fol }, (R, tl) => {
  // sources
  const sA = box(R, 90, 190, 330, 110, { icon: '📅', title: 'booking_events', sub: 'created · changed · cancelled', row: true, color: C.book, tsize: 22, ssize: 15, r: 20 });
  const sB = box(R, 90, 330, 330, 110, { icon: '💬', title: 'ended conversations', sub: 'quiet for N minutes → closed', row: true, color: C.orch, tsize: 21, ssize: 15, r: 20 });
  pop(tl, sA, 0.5); pop(tl, sB, 0.8);
  // worker
  const wk = box(R, 520, 170, 430, 290, { color: C.fol, fill: C.panel2, r: 26 });
  txt(wk, 215, 40, '⏱️ FollowUpWorker', { size: 28 });
  txt(wk, 215, 82, 'polls Postgres on a timer', { size: 18, fill: C.ink2 });
  const ag = box(wk, 40, 120, 350, 140, { icon: '🧮', title: 'FollowUpAgent', sub: 'pure function · no model', color: C.fol, tsize: 25, ssize: 17, r: 18 });
  pop(tl, wk, 1.2, 0.6); pop(tl, ag, 1.9, 0.5);
  const spin = grp(wk, 395, 44);
  el('circle', { cx: 0, cy: 0, r: 16, fill: 'none', stroke: C.fol, 'stroke-width': 4, 'stroke-dasharray': '24 12' }, spin);
  tl.to(spin, { rotation: 360 * 5, duration: 26, ease: 'none' }, 1.2);
  const fa = flow(R, [[424, 245], [516, 245]], { color: C.book }), fb = flow(R, [[424, 385], [470, 385], [470, 300], [516, 300]], { color: C.orch });
  drawIn(tl, fa, 2.2, 0.4); drawIn(tl, fb, 2.3, 0.4);
  const pa = packet(R, C.book, 10), pb = packet(R, C.orch, 10);
  travel(tl, pa, fa, 3.2, 0.7); travel(tl, pb, fb, 3.8, 0.8);
  pulse(tl, ag, 4.6);
  // templates
  const tp = grp(R, 90, 480);
  txt(tp, 0, 0, 'wording = profile templates', { size: 20, anchor: 'start', fill: C.ink2 });
  let tpx = 0;
  ['{customer_name}', '{when}', '{service}', '{reference}'].forEach((k, i) => { const p = pill(tp, tpx, 44, k, C.fol, { size: 16, anchor: 'start', mono: true }); tpx += p._w + 10; rise(tl, p, 5.0 + i * 0.15, 0.35, 8); });
  const nomod = pill(R, 510, 575, '🚫🤖 no model writes these messages', C.bad, { size: 18, anchor: 'start' }); fade(tl, nomod, 6.0);

  // plan timeline
  const TL = grp(R, 90, 680);
  rect(TL, 40, 40, 940, 8, { r: 4, fill: C.line });
  const ev = [
    { x: 80, e: '📅', l: 'booked', c: C.book }, { x: 230, e: '✅', l: 'confirmation', c: C.ok },
    { x: 580, e: '⏰', l: 'reminder', c: C.warn }, { x: 790, e: '🍽️', l: 'visit', c: C.ink2 }, { x: 960, e: '⭐', l: 'feedback', c: C.fol },
  ];
  const evg = ev.map((e, i) => {
    const g = grp(TL, e.x, 44);
    el('circle', { r: 24, fill: C.panel, stroke: e.c, 'stroke-width': 3 }, g);
    ico(g, 0, 2, e.e, 26);
    txt(g, 0, 56, e.l, { size: 19, fill: e.c });
    pop(tl, g, 5.6 + i * 0.3, 0.4);
    return g;
  });
  txt(TL, 40, -10, 'planned from the profile · timing and channel included', { size: 20, anchor: 'start', fill: C.ink2 });
  // injected clock
  const clk = grp(TL, 80, 44);
  el('circle', { r: 11, fill: C.orch, filter: 'url(#glow)' }, clk);
  txt(clk, 0, -42, 'clock', { size: 17, mono: true, fill: C.orch });
  tl.from(clk, { autoAlpha: 0, duration: 0.3 }, 8.0);
  tl.to(clk, { x: 230, duration: 1.0, ease: 'power1.inOut' }, 8.4);
  tl.to(clk, { x: 580, duration: 2.2, ease: 'power1.inOut' }, 10.6);
  tl.to(clk, { x: 960, duration: 2.8, ease: 'power1.inOut' }, 13.8);
  txt(TL, 520, 170, 'injected Clock: tests advance time', { size: 18, fill: C.dim, mono: true });

  // queue
  const q = box(R, 1040, 170, 400, 400, { color: C.fol, r: 24 });
  txt(q, 200, 36, '📋 follow_up_tasks', { size: 25, mono: true });
  txt(q, 200, 76, 'Postgres is the queue', { size: 18, fill: C.ink2 });
  const rows = [['confirmation', C.ok], ['reminder', C.warn], ['feedback', C.fol]];
  const qr = rows.map((r, i) => {
    const y = 120 + i * 82;
    const b = box(q, 28, y, 344, 64, { title: r[0], row: true, color: r[1], tsize: 22, r: 14, mono: true, tint: true });
    gsap.set(b.querySelectorAll('text'), { 'text-anchor': 'start' });
    const st = pill(q, 292, y + 32, 'pending', C.dim, { size: 15 });
    return { b, st };
  });
  pop(tl, q, 1.8, 0.6);
  qr.forEach((r, i) => { tl.from([r.b, r.st], { autoAlpha: 0, x: '+=24', duration: 0.4 }, [9.0, 11.8, 16.6][i]); });
  const sk = pill(q, 200, 385, 'FOR UPDATE SKIP LOCKED', C.fol, { size: 16, mono: true });
  fade(tl, sk, 6.4);
  // notifier
  const nt = box(R, 1520, 250, 310, 160, { icon: '📣', title: 'Notifier', sub: 'chosen by settings', color: C.fol, tsize: 28, ssize: 17, r: 22 });
  pop(tl, nt, 2.0, 0.6);
  const fq = flow(R, [[1444, 330], [1516, 330]], { color: C.fol }); drawIn(tl, fq, 2.6, 0.3);
  // outputs
  const o1 = box(R, 1100, 650, 220, 120, { icon: '📱', title: 'SMS', sub: 'Twilio', color: C.ok, tsize: 24, ssize: 17, r: 18 });
  const o2 = box(R, 1360, 650, 220, 120, { icon: '✉️', title: 'Email', sub: 'SMTP', color: C.ok, tsize: 24, ssize: 17, r: 18 });
  const o3 = box(R, 1620, 650, 210, 120, { icon: '📝', title: 'LogNotifier', sub: 'status: logged', color: C.dim, tsize: 21, ssize: 17, r: 18 });
  [o1, o2, o3].forEach((o, i) => pop(tl, o, 6.8 + i * 0.25, 0.4));
  [[1210, C.ok], [1470, C.ok], [1725, C.dim]].forEach(([x, c], i) => {
    const f = flow(R, [[1675, 414], [1675, 590], [x, 590], [x, 646]], { color: c, w: 2.5 });
    drawIn(tl, f, 7.2 + i * 0.2, 0.5);
    const pk = packet(R, c, 9);
    travel(tl, pk, f, [10.9, 13.6, 18.4][i], 0.8);
  });
  // flying task from timeline to queue rows
  // failure path
  const fl = grp(R, 1000, 810);
  const f1 = box(fl, 0, 0, 220, 90, { icon: '⚠️', title: 'send fails', row: true, color: C.bad, tsize: 21, r: 16 });
  const f2 = box(fl, 270, 0, 330, 90, { icon: '🔁', title: 'retry once, later', row: true, color: C.warn, tsize: 21, r: 16 });
  const f3 = box(fl, 650, 0, 180, 90, { icon: '❌', title: 'failed', row: true, color: C.bad, tsize: 21, r: 16 });
  [[222, 268], [602, 648]].forEach((p, i) => { const a = flow(fl, [[p[0], 45], [p[1], 45]], { color: C.ink2, w: 2.5 }); drawIn(tl, a, 20.6 + i * 0.6, 0.3); });
  [f1, f2, f3].forEach((f, i) => pop(tl, f, 20.0 + i * 0.6, 0.4));
  // status transitions in the queue
  qr.forEach((r, i) => {
    const t = [12.4, 15.2, 19.6][i];
    tl.call(() => { const tx = r.st.querySelector('text'), rc = r.st.querySelector('rect'); tx.textContent = i < 2 ? 'sent' : 'sent'; tx.setAttribute('fill', C.ok); rc.setAttribute('stroke', C.ok); rc.setAttribute('fill', C.ok + '26'); }, null, t);
  });
  const idle = pill(R, 960, 960, 'conversations quiet for CONVERSATION_IDLE_MINUTES are closed first', C.dim, { size: 19 });
  fade(tl, idle, 22.5);
  modTag(R, 90, 1005, 'agents/followup/agent.py · workers/followups.py · providers/notifications', C.dim);
});

/* ---------- 18. Memory and persistence ---------- */
scene({ title: 'Memory · timings · restart-proof', dur: 16, color: C.data }, (R, tl) => {
  const api = box(R, 90, 260, 400, 260, { color: C.orch, r: 26 });
  txt(api, 200, 50, '🖥️ API process', { size: 28 });
  txt(api, 200, 100, 'Orchestrator · agents', { size: 20, fill: C.ink2 });
  const led = el('circle', { cx: 200, cy: 170, r: 24, fill: C.ok, filter: 'url(#glow)' }, api);
  const ledT = txt(api, 200, 218, 'running', { size: 22, fill: C.ok, mono: true });
  pop(tl, api, 0.5, 0.6);
  // db
  const db = box(R, 700, 200, 760, 520, { color: C.data, fill: C.panel2, r: 28 });
  txt(db, 380, 40, '🐘 PostgreSQL · source of truth', { size: 28 });
  const t1 = box(db, 30, 90, 700, 210, { color: C.data, r: 18 });
  txt(t1, 30, 30, 'interactions.memory', { size: 22, anchor: 'start', mono: true, fill: C.data });
  const mem = [['booking draft', 'table · 4 · Sat 8 PM', C.book], ['awaiting_confirmation', 'true', C.orch], ['clarification_count', '1', C.warn]];
  mem.forEach((m, i) => {
    const p = pill(t1, 40, 82 + i * 46, m[0], m[2], { size: 18, anchor: 'start', mono: true });
    const v = txt(t1, 40 + p._w + 20, 82 + i * 46, m[1], { size: 20, anchor: 'start', mono: true });
    rise(tl, [p, v], 2.4 + i * 0.4, 0.4, 10);
  });
  const t2 = box(db, 30, 325, 700, 170, { color: C.data, r: 18 });
  txt(t2, 30, 30, 'turns', { size: 22, anchor: 'start', mono: true, fill: C.data });
  [['👤 customer', 'text', ''], ['🤖 assistant', 'reply', 'timings'], ['👤 customer', 'text', '']].forEach((r, i) => {
    const y = 66 + i * 34;
    txt(t2, 40, y, r[0], { size: 19, anchor: 'start', mono: true, fill: C.ink2 });
    rect(t2, 220, y - 9, 200 + (i % 2) * 90, 18, { r: 9, fill: C.line });
    if (r[2]) pill(t2, 620, y, 'timings ms', C.orch, { size: 15, mono: true });
    rise(tl, t2.lastChild, 3.4 + i * 0.3, 0.3, 6);
  });
  pop(tl, db, 1.0, 0.6); pop(tl, t1, 1.8, 0.5); pop(tl, t2, 2.2, 0.5);
  // redis
  const rd = box(R, 1560, 260, 280, 200, { icon: '⚡', title: 'Redis', sub: 'cache only', color: C.warn, tsize: 28, ssize: 19, r: 22 });
  pop(tl, rd, 1.4, 0.5);
  const fx = flow(R, [[494, 390], [696, 390]], { color: C.data, w: 4 }); drawIn(tl, fx, 1.6, 0.5);
  const fy = flow(R, [[696, 440], [494, 440]], { color: C.data, w: 4, opacity: 0.6 }); drawIn(tl, fy, 1.8, 0.5);
  const pk = packet(R, C.data, 10);
  travel(tl, pk, fx, 3.2, 0.6); travel(tl, pk, fx, 4.6, 0.6);
  // restart story
  const crash = txt(R, 290, 600, '⚡ crash', { size: 36, fill: C.bad });
  gsap.set(crash, { autoAlpha: 0 });
  tl.to(crash, { autoAlpha: 1, duration: 0.2 }, 6.6); tl.to(crash, { autoAlpha: 0, duration: 0.3 }, 8.4);
  tl.to(led, { attr: { fill: C.bad }, duration: 0.2 }, 6.6); tl.to(api, { opacity: 0.4, duration: 0.3 }, 6.6);
  tl.call(() => { ledT.textContent = 'stopped'; ledT.setAttribute('fill', C.bad); }, null, 6.6);
  tl.call(() => { ledT.textContent = 'running'; ledT.setAttribute('fill', C.ok); }, null, 8.6);
  tl.to(led, { attr: { fill: C.ok }, duration: 0.2 }, 8.6); tl.to(api, { opacity: 1, duration: 0.3 }, 8.6);
  tl.to(db, { filter: 'url(#glowStrong)', duration: 0.01 }, 6.6); tl.to(db, { filter: 'none', duration: 0.01 }, 7.2);
  const rbk = txt(R, 290, 600, '↻ restarted', { size: 36, fill: C.ok });
  gsap.set(rbk, { autoAlpha: 0 });
  tl.to(rbk, { autoAlpha: 1, duration: 0.2 }, 8.6); tl.to(rbk, { autoAlpha: 0, duration: 0.3 }, 10.4);
  travel(tl, pk, fy, 9.4, 0.6);
  const rsm = box(R, 90, 700, 400, 90, { icon: '💬', title: '"Yes, please."', row: true, color: C.ok, tsize: 26, r: 45 });
  const rs2 = pill(R, 290, 840, 'conversation continues', C.ok, { size: 24 });
  rise(tl, rsm, 10.2, 0.5); pop(tl, rs2, 11.0, 0.4);
  const tc = pill(R, 960, 780, 'no LangGraph checkpointer: the conversation state is our own', C.data, { size: 20 });
  fade(tl, tc, 12.0);
  const rn = pill(R, 1700, 500, 'never the only copy', C.warn, { size: 18 });
  fade(tl, rn, 3.4);
  modTag(R, 90, 1000, 'conversations/ · orchestrator/memory.py  ·  FR-09-05 · NFR04-03', C.dim);
});
