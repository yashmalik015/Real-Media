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
  // Primary routes
  ['/', 'home'],
  ['/solutions', 'solutions'],
  ['/products', 'products'],
  ['/academy', 'learning'],
  ['/about', 'about'],
  ['/contact', 'contact'],
  ['/pricing', 'pricing'],
  ['/services', 'services'],
  ['/process', 'process'],
  ['/testimonials', 'testimonials'],
  ['/services/does-not-exist', '404'],
  ['/definitely-not-a-page', '404'],
  // Removed routes (Work & Industries) must not resolve as pages
  ['/work', '404'],
  ['/portfolio', '404'],
  ['/industries', '404'],
  // Legacy aliases
  ['/learning', 'learning'],
  ['/courses', 'learning'],
  ['/pipeline', 'process'],
  ['/reviews', 'testimonials'],
  // Query-parameter routes and shared course links
  ['/?page=solutions', 'solutions'],
  ['/?page=products', 'products'],
  ['/?page=academy', 'learning'],
  ['/?page=learning', 'learning'],
  ['/?page=work', '404'],
  ['/?page=portfolio', '404'],
  ['/?page=industries', '404'],
  ['/?page=about', 'about'],
  ['/?page=contact', 'contact'],
  ['/?page=pricing', 'pricing'],
  ['/?page=services', 'services'],
  ['/?page=process', 'process'],
  ['/?page=pipeline', 'process'],
  ['/?page=testimonials', 'testimonials'],
  ['/?page=reviews', 'testimonials'],
  ['/?page=learning&courseId=abc&lessonId=def', 'learning'],
  ['/?courseId=abc', 'learning'],
  ['/%20Watch%20this%20video', 'learning'],
  // New routes (W1)
  ['/software-solutions', 'software-solutions'],
  ['/hardware-technology', 'hardware-technology'],
  ['/creative-technology', 'creative-technology'],
  ['/start-project', 'contact'],
  ['/login', 'home'],
  ['/?page=software-solutions', 'software-solutions'],
  ['/?page=hardware-technology', 'hardware-technology'],
  ['/?page=creative-technology', 'creative-technology'],
  ['/?page=start-project', 'contact'],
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
