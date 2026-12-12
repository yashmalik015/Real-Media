# Baseline at commit 36eb09a (captured 2026-12-12, stage W0)

| File | What it is |
|---|---|
| `lint-36eb09a.txt` | ESLint summary before any Stage-2 change: **191 errors, 3 warnings** (137 are `no-unused-vars`). Later stages must not increase this count. |
| `bundle-36eb09a.txt` | Largest built JS chunks in bytes (main bundle 1,074,135 B; ThreeCanvasShell 567,552 B). |
| `routes-36eb09a.txt` | `scripts/route-check.mjs` output: all 37 existing routes, aliases and `?page=` links pass; the 9 W1 routes fail as expected (not built yet). |
| `screens-36eb09a/` | Headless Chrome viewport screenshots of the 12 public pages at 1440×900, 1024×768, 768×1024 and "390×844". |

## How to reproduce
```bash
npm run build
npx vite preview --port 4173
node scripts/route-check.mjs http://localhost:4173
node scripts/screenshot-pages.mjs <outDir> http://localhost:4173
```

## Known limits of this baseline
- **No backend was running** (no `.env` or MongoDB on this machine). Pages that load data (portfolio, courses, testimonials, pricing) show their empty or loading states.
- **Screenshots show only the first viewport.** The home hero is captured mid-intro animation.
- **The "mobile" shots are not true 390 px.** Headless Chrome enforces a minimum window width of about 500 px, so they are wider than a phone. Check mobile in a real device-mode browser instead (done in the browser pane at 375×812 for W1).
- **3D interactions were not exercised** (drag, scroll pinning). Those checks remain manual (D5).
