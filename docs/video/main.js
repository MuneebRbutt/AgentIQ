/* Assemble every registered scene into one master timeline. */
gsap.registerPlugin(MotionPathPlugin, DrawSVGPlugin);

const master = gsap.timeline({ paused: true });
const scenesLayer = document.getElementById('scenes');
const chrome = document.getElementById('chrome');
const bg = document.getElementById('bg');

const total = SCENES.reduce((s, sc) => s + sc.dur, 0);

/* Drifting colour blobs so the backdrop is never static. */
const blobA = el('circle', { cx: 300, cy: 200, r: 520, fill: 'url(#blobA)' }, bg);
const blobB = el('circle', { cx: 1600, cy: 900, r: 560, fill: 'url(#blobB)' }, bg);
master.to(blobA, { x: 900, y: 500, duration: total, ease: 'sine.inOut' }, 0);
master.to(blobB, { x: -900, y: -500, duration: total, ease: 'sine.inOut' }, 0);

/* Progress rail + one dot per content scene. */
const content = SCENES.filter((s) => !s.bare);
const railY = 1038;
el('rect', { x: 80, y: railY - 2, width: 1760, height: 4, rx: 2, fill: '#1A2447' }, chrome);
const prog = el('rect', { x: 80, y: railY - 2, width: 0, height: 4, rx: 2, fill: C.orch }, chrome);
master.to(prog, { attr: { width: 1760 }, duration: total, ease: 'none' }, 0);
const dots = [];
content.forEach((s, i) => {
  const x = 80 + (1760 * (i + 0.5)) / content.length;
  const d = el('circle', { cx: x, cy: railY, r: 6, fill: '#26335F' }, chrome);
  dots.push(d);
});

let cursor = 0, ci = 0;
SCENES.forEach((sc, idx) => {
  const root = el('g', { opacity: 0 }, scenesLayer);
  const tl = gsap.timeline();
  tl.fromTo(root, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power1.out' }, 0);

  if (!sc.bare) {
    const n = String(++ci).padStart(2, '0');
    const hdr = grp(root, 80, 70);
    const num = pill(hdr, 0, 0, n, sc.color || C.orch, { anchor: 'start', size: 22, mono: true, solid: true });
    const title = txt(hdr, num._w + 22, 2, sc.title, { size: 46, weight: 700, anchor: 'start' });
    const bar = rect(hdr, 0, 40, 10, 4, { r: 2, fill: sc.color || C.orch });
    tl.from(title, { autoAlpha: 0, x: '-=30', duration: 0.6, ease: 'power3.out' }, 0.15);
    tl.fromTo(bar, { attr: { width: 0 } }, { attr: { width: num._w + 22 + sc.title.length * 24 }, duration: 0.8, ease: 'power3.out' }, 0.2);
    tl.fromTo(dots[ci - 1], { attr: { fill: '#26335F', r: 6 } }, { attr: { fill: sc.color || C.orch, r: 10 }, duration: 0.3 }, 0);
    tl.to(dots[ci - 1], { attr: { r: 6 }, duration: 0.3 }, sc.dur - 0.3);
  }

  sc.build(root, tl);
  tl.to(root, { autoAlpha: 0, duration: 0.5, ease: 'power1.in' }, sc.dur - 0.5);
  // pin the scene timeline to its declared length
  tl.set({}, {}, sc.dur);
  master.add(tl, cursor);
  cursor += sc.dur;
});

window.TOTAL = total;
window.seek = (t) => { master.time(Math.min(t, total - 0.001), false); return t; };
window.seek(0);
