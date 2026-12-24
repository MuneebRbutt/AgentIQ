/* Drawing + animation helpers for the AgentIQ architecture film.
   Everything is a pure function of the master timeline's time, so frames can be
   rendered in any order and in parallel (render.mjs). */
const NS = 'http://www.w3.org/2000/svg';
const C = {
  bg: '#070B18', panel: '#10172E', panel2: '#18224A', line: '#2C3A72',
  ink: '#EAF0FF', ink2: '#9FB0DC', dim: '#5B6A99',
  orch: '#38BDF8', book: '#FBBF24', know: '#34D399', sent: '#FB7185', fol: '#A78BFA',
  data: '#60A5FA', ok: '#34D399', bad: '#F43F5E', warn: '#FBBF24',
};
const F = {
  sans: '"Segoe UI","Segoe UI Emoji",system-ui,sans-serif',
  mono: 'Consolas,"Cascadia Mono","Segoe UI Emoji",monospace',
};

function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function grp(parent, x = 0, y = 0) {
  const e = el('g', {}, parent);
  gsap.set(e, { x, y });
  return e;
}
function txt(parent, x, y, s, o = {}) {
  const t = el('text', {
    x, y, 'font-family': o.mono ? F.mono : F.sans, 'font-size': o.size || 28,
    'font-weight': o.weight || 600, fill: o.fill || C.ink,
    'text-anchor': o.anchor || 'middle', 'dominant-baseline': 'central',
  }, parent);
  t.textContent = s;
  return t;
}
function ico(parent, x, y, emoji, size = 48) {
  return txt(parent, x, y, emoji, { size, weight: 400 });
}
function rect(parent, x, y, w, h, o = {}) {
  return el('rect', {
    x, y, width: w, height: h, rx: o.r ?? 12, fill: o.fill || C.panel,
    stroke: o.stroke || 'none', 'stroke-width': o.sw || 2,
  }, parent);
}

/* A card: rounded panel with optional emoji, title and sub line. */
function box(parent, x, y, w, h, o = {}) {
  const g = grp(parent, x, y);
  const col = o.color || C.line;
  el('rect', {
    width: w, height: h, rx: o.r ?? 18, fill: o.fill || C.panel,
    stroke: col, 'stroke-width': o.sw || 2,
  }, g);
  if (o.color && o.tint !== false) {
    el('rect', { width: w, height: h, rx: o.r ?? 18, fill: col, opacity: 0.1 }, g);
  }
  const ts = o.tsize || 26;
  if (o.row) {
    if (o.icon) ico(g, h * 0.5, h / 2, o.icon, o.isize || h * 0.42);
    const tx = o.icon ? h * 0.95 : 22;
    if (o.title) txt(g, tx, o.sub ? h / 2 - 13 : h / 2, o.title, { size: ts, anchor: 'start', fill: o.tfill || C.ink, mono: o.mono });
    if (o.sub) txt(g, tx, h / 2 + 16, o.sub, { size: o.ssize || 19, anchor: 'start', fill: C.ink2, weight: 500, mono: o.smono });
  } else {
    let ty = h / 2;
    if (o.icon) {
      ico(g, w / 2, h * (o.sub ? 0.3 : 0.36), o.icon, o.isize || Math.min(h * 0.34, 64));
      ty = h * (o.sub ? 0.62 : 0.74);
    } else if (o.sub) ty = h * 0.42;
    if (o.title) txt(g, w / 2, ty, o.title, { size: ts, fill: o.tfill || C.ink, mono: o.mono });
    if (o.sub) txt(g, w / 2, ty + ts * 0.95, o.sub, { size: o.ssize || 19, fill: C.ink2, weight: 500, mono: o.smono });
  }
  g._w = w; g._h = h; g._x = x; g._y = y;
  return g;
}

/* Small rounded label. */
function pill(parent, x, y, s, color = C.orch, o = {}) {
  const size = o.size || 20;
  const w = o.w || Math.round(s.length * size * (o.mono ? 0.6 : 0.55) + 34);
  const h = Math.round(size * 1.8);
  const g = grp(parent, x - (o.anchor === 'start' ? 0 : w / 2), y - h / 2);
  el('rect', { width: w, height: h, rx: h / 2, fill: o.solid ? color : color + '26', stroke: color, 'stroke-width': 1.5 }, g);
  txt(g, w / 2, h / 2 + 1, s, { size, fill: o.solid ? C.bg : (o.fill || color), weight: 700, mono: o.mono });
  g._w = w; g._h = h;
  return g;
}

/* Poly-line connector with an arrow head. Pass pts as [[x,y],...]. */
function flow(parent, pts, o = {}) {
  const d = 'M' + pts.map((p) => p.join(',')).join(' L');
  const col = o.color || C.ink2;
  const path = el('path', {
    d, fill: 'none', stroke: col, 'stroke-width': o.w || 3,
    'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: o.opacity ?? 0.9,
  }, parent);
  if (o.dash) path.setAttribute('stroke-dasharray', o.dash);
  let head = null;
  if (o.arrow !== false) {
    const n = pts.length;
    const [x2, y2] = pts[n - 1], [x1, y1] = pts[n - 2];
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    head = el('path', { d: 'M-15,-8.5 L2,0 L-15,8.5 z', fill: col }, parent);
    head.setAttribute('transform', `translate(${x2} ${y2}) rotate(${ang})`);
  }
  return { path, head, pts };
}
function drawIn(tl, f, at, dur = 0.8) {
  if (f.path.getAttribute('stroke-dasharray')) tl.from(f.path, { autoAlpha: 0, duration: dur }, at);
  else tl.from(f.path, { drawSVG: '0%', duration: dur, ease: 'power2.inOut' }, at);
  if (f.head) tl.from(f.head, { autoAlpha: 0, duration: 0.2 }, at + dur * 0.85);
}

/* A glowing dot that travels along a flow. */
function packet(parent, color = C.orch, r = 9) {
  const c = el('circle', { r, cx: 0, cy: 0, fill: color, filter: 'url(#glow)' }, parent);
  gsap.set(c, { autoAlpha: 0 });
  return c;
}
function travel(tl, pk, f, at, dur, o = {}) {
  tl.set(pk, { autoAlpha: 1 }, at);
  tl.to(pk, { motionPath: { path: f.path, align: f.path, alignOrigin: [0.5, 0.5] }, duration: dur, ease: o.ease || 'none' }, at);
  if (!o.keep) tl.to(pk, { autoAlpha: 0, duration: 0.15 }, at + dur);
}

/* Entrances. */
function pop(tl, t, at, dur = 0.55) {
  tl.from(t, { autoAlpha: 0, scale: 0.72, transformOrigin: '50% 50%', duration: dur, ease: 'back.out(1.7)' }, at);
}
function rise(tl, t, at, dur = 0.55, dy = 22) {
  tl.from(t, { autoAlpha: 0, y: '+=' + dy, duration: dur, ease: 'power2.out' }, at);
}
function fade(tl, t, at, dur = 0.4) { tl.from(t, { autoAlpha: 0, duration: dur }, at); }
function fadeOut(tl, t, at, dur = 0.4) { tl.to(t, { autoAlpha: 0, duration: dur }, at); }
function pulse(tl, t, at, color, dur = 0.5) {
  // brief scale bump to draw the eye to something
  tl.fromTo(t, { scale: 1 }, { scale: 1.07, transformOrigin: '50% 50%', duration: dur / 2, yoyo: true, repeat: 1, ease: 'sine.inOut' }, at);
}
/* Highlight a card's border without redrawing it. */
function glow(tl, g, at, dur = 0.4, on = true) {
  tl.to(g, { filter: on ? 'url(#glowStrong)' : 'none', duration: 0.01 }, at);
}

/* Text that types itself. */
function type(tl, t, str, at, dur) {
  const o = { n: 0 };
  t.textContent = '';
  tl.to(o, { n: str.length, duration: dur, ease: 'none', onUpdate: () => { t.textContent = str.slice(0, Math.round(o.n)); } }, at);
}
/* Number that counts. */
function count(tl, t, from, to, at, dur, fmt = (v) => Math.round(v)) {
  const o = { v: from };
  t.textContent = fmt(from);
  tl.to(o, { v: to, duration: dur, ease: 'power2.out', onUpdate: () => { t.textContent = fmt(o.v); } }, at);
}
/* Bars that dance like audio. */
function wave(tl, parent, x, y, n, color, at, dur, o = {}) {
  const gap = o.gap || 11, bw = o.bw || 6, amp = o.amp || 40;
  const bars = [];
  for (let i = 0; i < n; i++) bars.push(el('rect', { x: x + i * gap, y: y - 4, width: bw, height: 8, rx: bw / 2, fill: color, opacity: 0 }, parent));
  const p = { t: 0 };
  tl.to(bars, { opacity: 0.9, duration: 0.2 }, at);
  tl.to(p, {
    t: 1, duration: dur, ease: 'none',
    onUpdate: () => {
      const tt = p.t * dur;
      bars.forEach((b, i) => {
        const env = Math.sin((i / (n - 1)) * Math.PI);
        const h = 6 + amp * env * (0.35 + 0.65 * Math.abs(Math.sin(tt * 7 + i * 0.7) * Math.cos(tt * 3.1 + i * 0.3)));
        b.setAttribute('height', h); b.setAttribute('y', y - h / 2);
      });
    },
  }, at);
  tl.to(bars, { opacity: 0, duration: 0.3 }, at + dur);
  return bars;
}
/* Rotating status chip colours. */
const STATUS = {
  completed: C.ok, needs_info: C.warn, needs_confirmation: C.orch,
  unavailable: C.fol, rejected: C.bad, no_answer: C.dim,
};
/* A sticky label under a scene's content showing a short "module path". */
function modTag(parent, x, y, s, color = C.dim) {
  const g = grp(parent, x, y);
  ico(g, 0, 0, '📁', 22);
  txt(g, 20, 1, s, { size: 20, anchor: 'start', fill: color, mono: true, weight: 500 });
  return g;
}

/* Scene registry: scene({title, dur, color, bare}, (root, tl) => {...}) */
const SCENES = [];
function scene(opts, build) { SCENES.push({ ...opts, build }); }
