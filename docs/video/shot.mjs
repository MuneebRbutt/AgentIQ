// Usage: node shot.mjs <outDir> <t1> <t2> ...   → PNG screenshots of the film at those seconds
import puppeteer from 'puppeteer-core';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const [out, ...times] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
await page.goto(pathToFileURL(path.resolve('index.html')).href);
await page.waitForFunction('window.TOTAL > 0');
console.log('TOTAL', await page.evaluate('window.TOTAL'));
for (const t of times) {
  await page.evaluate((x) => window.seek(x), Number(t));
  await page.screenshot({ path: path.join(out, `t${String(t).padStart(6, '0')}.png`) });
}
await browser.close();
