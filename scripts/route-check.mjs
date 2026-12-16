#!/usr/bin/env node
// Route regression check (D5 of docs/assets-weber-plan).
// Loads every public URL in headless Chrome and asserts which page App.jsx
// rendered, read from the `data-page` attribute on `.site-shell`.
//
// Usage:
//   npm run build && npx vite preview --port 4173 &   (or: npm start, for Express)
//   node scripts/route-check.mjs [baseUrl]            default http://localhost:4173
//
// Needs Google Chrome installed (CHROME_PATH overrides the default macOS path).
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = (process.argv[2] || 'http://localhost:4173').replace(/\/$/, '');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// [path, expected data-page value]
const CASES = [
  // Primary 7 Nav Routes + Core Ecosystem Pages
  ['/', 'home'],
  ['/software-technology', 'software-technology'],
  ['/hardware-technology', 'hardware-technology'],
  ['/creative-technology', 'creative-technology'],
  ['/creative-workspace', 'creative-workspace'],
  ['/work', 'work'],
  ['/academy', 'academy'],
  ['/about', 'about'],
  ['/products', 'products'],
  ['/products/demo-product', 'product-detail'],
  ['/work/demo-work', 'work-detail'],
  ['/contact', 'contact'],
  ['/definitely-not-a-page', '404'],
  ['/industries', '404'],
  ['/services/does-not-exist', '404'],
  // Preserved aliases & query routes
  ['/software-solutions', 'software-technology'],
  ['/solutions', 'software-technology'],
  ['/portfolio', 'work'],
  ['/learning', 'academy'],
  ['/courses', 'academy'],
  ['/start-project', 'contact'],
  ['/login', 'home'],
  ['/?page=software-technology', 'software-technology'],
  ['/?page=software-solutions', 'software-technology'],
  ['/?page=hardware-technology', 'hardware-technology'],
  ['/?page=creative-technology', 'creative-technology'],
  ['/?page=work', 'work'],
  ['/?page=portfolio', 'work'],
  ['/?page=products', 'products'],
  ['/?page=academy', 'academy'],
  ['/?page=learning', 'academy'],
  ['/?page=about', 'about'],
  ['/?page=contact', 'contact'],
  ['/?page=start-project', 'contact'],
  ['/?page=learning&courseId=abc&lessonId=def', 'academy'],
  ['/?courseId=abc', 'academy'],
  ['/%20Watch%20this%20video', 'academy'],
];

function dumpDom(url) {
  const profile = mkdtempSync(join(tmpdir(), 'aw-route-'));
  return new Promise((resolve) => {
    execFile(
      CHROME,
      ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${profile}`,
        '--virtual-time-budget=6000', '--dump-dom', url],
      { maxBuffer: 64 * 1024 * 1024, timeout: 60000 },
      (err, stdout) => {
        rmSync(profile, { recursive: true, force: true });
        resolve(err && !stdout ? '' : stdout);
      },
    );
  });
}

async function run() {
  const results = [];
  const queue = [...CASES];
  const workers = Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const [path, expected] = queue.shift();
      const html = await dumpDom(BASE + path);
      const actual = (html.match(/data-page="([^"]*)"/) || [])[1] ?? '(no data-page)';
      results.push({ path, expected, actual, ok: actual === expected });
    }
  });
  await Promise.all(workers);
  results.sort((a, b) => CASES.findIndex((c) => c[0] === a.path) - CASES.findIndex((c) => c[0] === b.path));
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.path.padEnd(46)} expected ${r.expected.padEnd(20)} got ${r.actual}`);
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} passed against ${BASE}`);
  process.exitCode = failed ? 1 : 0;
}

run();
