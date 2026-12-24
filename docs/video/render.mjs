// Renders the film to MP4. Usage: node render.mjs [--out file.mp4] [--fps 30] [--workers 6] [--from 0] [--to 999]
// Frames are screenshots of index.html at t = frame / fps, piped straight into ffmpeg (no frames on disk).
import puppeteer from 'puppeteer-core';
import ffmpegPath from 'ffmpeg-static';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import path from 'node:path';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const FPS = Number(arg('fps', 30)), WORKERS = Number(arg('workers', 6));
const OUT = path.resolve(arg('out', 'agentiq-architecture.mp4'));
const TMP = path.resolve('.render-tmp');
rmSync(TMP, { recursive: true, force: true }); mkdirSync(TMP, { recursive: true });

const ARGS = ['--allow-file-access-from-files', '--force-device-scale-factor=1', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'];
const launch = () => puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 120000, args: ARGS });
const probeBrowser = await launch();
const probe = await probeBrowser.newPage();
await probe.goto(pathToFileURL(path.resolve('index.html')).href);
await probe.waitForFunction('window.TOTAL > 0');
const TOTAL = await probe.evaluate('window.TOTAL');
await probeBrowser.close();
const from = Math.floor(Number(arg('from', 0)) * FPS), to = Math.min(Math.floor(Number(arg('to', TOTAL)) * FPS), Math.floor(TOTAL * FPS));
const n = to - from;
console.log(`total ${TOTAL}s, rendering frames ${from}..${to} (${n}) with ${WORKERS} workers`);

let done = 0; const t0 = Date.now();
const chunk = Math.ceil(n / WORKERS);
const segs = [];
await Promise.all(Array.from({ length: WORKERS }, async (_, w) => {
  const a = from + w * chunk, b = Math.min(from + (w + 1) * chunk, to);
  if (a >= b) return;
  const seg = path.join(TMP, `seg${String(w).padStart(2, '0')}.mp4`); segs[w] = seg;
  const ff = spawn(ffmpegPath, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((res) => ff.on('close', res));
  const browser = await launch();
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.resolve('index.html')).href);
  await page.waitForFunction('window.TOTAL > 0');
  for (let f = a; f < b; f++) {
    await page.evaluate((t) => window.seek(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (++done % 300 === 0) {
      const el = (Date.now() - t0) / 1000;
      console.log(`${done}/${n} frames  ${(done / el).toFixed(1)} fps  eta ${Math.round((n - done) / (done / el))}s`);
    }
  }
  ff.stdin.end(); await closed; await browser.close();
}));
const list = path.join(TMP, 'list.txt');
writeFileSync(list, segs.filter(Boolean).map((s) => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
await new Promise((res, rej) => spawn(ffmpegPath, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', OUT], { stdio: 'inherit' }).on('close', (c) => (c ? rej(new Error('concat failed')) : res())));
rmSync(TMP, { recursive: true, force: true });
console.log('wrote', OUT, ((Date.now() - t0) / 1000).toFixed(0) + 's');
