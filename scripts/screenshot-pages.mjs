#!/usr/bin/env node
// Viewport screenshots of every public page at 4 widths (D5 visual baseline).
// Usage: node scripts/screenshot-pages.mjs <outDir> [baseUrl] [extraPath ...]
// Captures the first viewport only (pinned GSAP sections depend on viewport
// height, so a tall "full page" window would change the layout).
import { execFile } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [outDir = 'screenshots', baseArg = 'http://localhost:4173', ...extra] = process.argv.slice(2);
const BASE = baseArg.replace(/\/$/, '');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PAGES = ['/', '/software-solutions', '/hardware-technology', '/creative-technology',
  '/products', '/academy', '/about', '/solutions', '/contact', '/pricing', '/services', '/process', '/testimonials', ...extra];
const SIZES = [['desktop', 1440, 900], ['laptop', 1024, 768], ['tablet', 768, 1024], ['mobile', 390, 844]];

mkdirSync(outDir, { recursive: true });

function shot(path, [label, w, h]) {
  const name = `${path === '/' ? 'home' : path.slice(1).replace(/[/?=&]/g, '_')}-${label}.png`;
  const file = resolve(outDir, name);
  const profile = mkdtempSync(join(tmpdir(), 'aw-shot-'));
  return new Promise((done) => {
    execFile(CHROME, ['--headless=new', '--no-first-run', '--hide-scrollbars', `--user-data-dir=${profile}`,
      `--window-size=${w},${h}`, '--virtual-time-budget=9000', `--screenshot=${file}`, BASE + path],
    { timeout: 90000 }, (err) => {
      rmSync(profile, { recursive: true, force: true });
      console.log(`${err ? 'ERR ' : 'ok  '} ${name}`);
      done();
    });
  });
}

const jobs = PAGES.flatMap((p) => SIZES.map((s) => [p, s]));
await Promise.all(Array.from({ length: 4 }, async () => {
  while (jobs.length) { const [p, s] = jobs.shift(); await shot(p, s); }
}));
