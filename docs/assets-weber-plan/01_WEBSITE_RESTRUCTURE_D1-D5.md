# Website Restructuring — D1 to D5

Status: **plan only, awaiting founder approval.** Line references are to commit `36eb09a`.

---

## D1 — Final sitemap

```mermaid
graph TD
  HOME["/ Home"]
  HOME --> SOL["/solutions — Solutions overview (kept)"]
  SOL --> SW["/software-solutions  NEW"]
  SOL --> HW["/hardware-technology  NEW"]
  SOL --> CT["/creative-technology  NEW"]
  HOME --> PR["/products"]
  HOME --> AC["/academy (LMS)"]
  HOME --> WK["/work"]
  WK --> CS["/work/:slug — case study  NEW"]
  HOME --> IN["/industries"]
  HOME --> AB["/about"]
  HOME --> SP["/start-project — inquiry form  NEW (Q2)"]
  SP -.alias.-> CO["/contact (kept, same form)"]
  HOME --> LG["/login — opens existing modal  NEW (Q7)"]
  HOME --> LEGAL["/privacy · /terms · /refunds  NEW, content NEEDS_FOUNDER_INPUT"]
  subgraph Kept secondary routes
    SV["/services, /services/:slug"]
    PRC["/pricing"]
    PROC["/process"]
    TST["/testimonials"]
  end
  subgraph Authenticated
    PORTAL["client portal / orders"]
    PROF["learner profile"]
    TEAM["team dashboard"]
    WS["/workspace — Creative Workspace app  (Phase 1, separate bundle)"]
  end
```

**Legacy aliases kept:** `/learning`, `/courses` go to `/academy`. `/portfolio` goes to `/work`. `/pipeline` goes to `/process`. `/reviews` goes to `/testimonials`. Every `?page=<name>` form keeps working, and so does `?page=learning&courseId=…&lessonId=…`.

**Optional, recommended:** give authenticated views URLs (`/portal`, `/profile`, `/team`) so a refresh doesn't drop users to Home. This is low risk and fixes a real usability bug. It is not required by the brief, so it is listed as optional in D12.

---

## D2 — Navigation specification

### Single route table (implementation approach)
Create `src/routes.js` exporting `ROUTES = [{ path, pageKey, aliases: [], queryAliases: [] }]`. `syncRoute`, `ROUTE_PATHS` and the navbar all read from it. Order of matching stays as today:

1. `courseId` / `?page=learning` deep links
2. other `?page=`
3. `/`
4. `/services/:slug`
5. `/work/:slug` (new)
6. exact paths and aliases
7. the existing "watch/lesson/video/course → /academy" fallback
8. 404

New paths contain none of the catch-all words, so they are safe.

### Desktop (≥ 1024 px)
`HOME | SOLUTIONS ▼ | PRODUCTS | ACADEMY | WORK | INDUSTRIES | ABOUT` · then `[Login]` (outline/ghost) · `[Let's Build Something]` (solid #FF174F). These are the existing two elements in `FuturisticNavbar.jsx`, kept as they are.

**Solutions dropdown**
- Opens on hover *and* click, and on keyboard focus with Enter, Space or ↓.
- `aria-haspopup="menu"`, `aria-expanded`. Esc closes it and returns focus to the trigger. Closes on outside click and on route change.
- Panel: dark `#050505`/`#0A0A0C`, 1 px border, **no glassmorphism blur**, three rows:
  - `01 Software Solutions` (one-line summary) → `/software-solutions`
  - `02 Hardware Technology` → `/hardware-technology`
  - `03 Creative Technology` → `/creative-technology`
  - Footer link: "All solutions →" `/solutions`
- Active state: "SOLUTIONS" is highlighted when the current page is any of the four solution routes.

### Tablet and mobile (< 1024 px)
- Existing drawer (`FuturisticNavbar.jsx:420+`). Items in the same order.
- "Solutions" is an **accordion row**: tapping expands the three division links inline, plus "All solutions". The drawer is not replaced by a nested screen.
- Bottom of drawer: Login (outline) and Let's Build Something (solid), full width, stacked, visually distinct. This matches today's behaviour.
- Touch targets ≥ 44 px. The drawer locks body scroll (check the existing behaviour is kept).

### Footer
Four columns:
- **Company:** About, Work, Industries, Contact
- **Solutions:** the three divisions plus Products
- **Academy:** Courses, Mentorship (only once the booking UI exists)
- **Legal:** links shown only when the page content exists

Social links come from `site_settings`, not hard-coded, so the team can change them in the dashboard.

### Legacy route mapping

| Old URL | New behaviour |
|---|---|
| `/solutions`, `?page=solutions` | Solutions overview (kept) |
| `/academy`, `/learning`, `/courses`, `?page=academy`, `?page=learning` | Academy (unchanged) |
| `?page=learning&courseId=X&lessonId=Y` | Opens lesson Y of course X (unchanged) |
| `/work`, `/portfolio`, `?page=work`, `?page=portfolio` | Work (unchanged) |
| `/contact`, `?page=contact` | Same inquiry form as `/start-project` |
| `/services`, `/services/:slug`, `/pricing`, `/process`, `/pipeline`, `/testimonials`, `/reviews` | Unchanged (not in main nav; linked from footer/pages) |

---

## D3 — Homepage section plan

Principle: the two pinned 3D sections stay **first and in their current positions**. New content goes after them, so GSAP pin spacing is undisturbed (R1).

| New # | Brief section | Source component | Action |
|---|---|---|---|
| 1 | Hero | `FlagshipHero` | **Keep.** Replace only the supporting copy at `FlagshipHero.jsx:242–245` with the brief's text. CTAs already match; "Explore Solutions" → `/solutions`. |
| 2 | What We Do (4 divisions) | `CapabilitiesDivisions.jsx` (unused today) | **Adapt** to 4 numbered cards with links. Place it *after* the GPU section (see note below). |
| 3 | Hardware engineering showcase | `GPUArchitectureSection` | **Keep untouched** (protected). Add a one-line caption tying it to Hardware Technology, plus a link. |
| 4 | Software & AI solutions | `TechSolutionsSection` + `AIEngineeringSection` | **Keep both scenes.** Update the category list to the 7 requested categories; one CTA → `/software-solutions`. Merge only copy, not scenes. |
| 5 | Creative Technology showcase | `CreativeTechnologySection` | **Keep the scene.** Replace copy with the Workspace vision and an `IDEA → INSTRUCTION → AI AGENT → PROFESSIONAL SOFTWARE → EDITABLE RESULT` strip. Add an "IN DEVELOPMENT" badge and a CTA → `/creative-technology`. It currently links to `/work`; change that link. |
| 6 | Products | `SoftwareProductsSection` | **Keep the scene.** Read from a shared `src/data/products.js`; statuses normalised; progress percentages removed (Q4). Add the Creative Workspace as "In Development". |
| 7 | Industries | `IndustriesSection` | **Keep**; restrict the sector list to what founder confirms. |
| 8 | Selected Work | `FuturisticPortfolio` | **Keep** (already DB-driven, featured items). Cards link to `/work/:slug` when a case study exists. CTA "View All Work". |
| 8b | Verified testimonials | `HolographicTestimonials` | **Keep** conditional render (Q5). |
| 9 | Academy | `AcademyShowcaseSection` | **Keep**; CTA label "EXPLORE ACADEMY". |
| 10 | About (brief) | none (new, small) | **New** short text block in the existing type styles: positioning copy plus "LEARN ABOUT US". No 3D scene, for performance. |
| 11 | Final CTA | `FinalCTASection` | **Keep**; headline "HAVE AN IDEA? LET'S ENGINEER IT."; button → `/start-project`. |
| — | Engineering process | `CodeToAppShowcase` | **Move** to the Software Solutions page "Process" section (Q5). It is a pinned GSAP section, so moving it also lightens the homepage. |

**Note on "What We Do" placement.** The brief puts it at position 2, directly after the hero, before the GPU showcase. That is achievable, but inserting a non-pinned section between the two pinned sections is the most likely thing to break the scroll choreography.

- **Option A (recommended):** Hero → GPU showcase → What We Do. Lower risk, and the GPU sequence acts as a "we engineer hardware" statement before the 4 divisions.
- **Option B (brief order):** Hero → What We Do → GPU. Do it if the founder insists, with a dedicated scroll test at all breakpoints.

---

## D4 — Page-wise content and component plan

Shared building blocks to reuse:
- `AWPrimitives.jsx` (TechnicalTag, MagneticButton…)
- `ScrollShowcaseShell.jsx` (hero with pinned 3D)
- `EngineeringAnnotations.jsx`
- `awDesignSystem.css`

New pages are composed from these, so no new visual language is introduced.

New shared pieces:
- `DivisionHero` (wraps `ScrollShowcaseShell`)
- `CapabilityGrid` (numbered cards)
- `ProcessRail` (horizontal step rail, vertical on mobile)
- `StatusBadge` (`Available | Beta | In Development | Concept`, a single component and a single enum)
- `InquiryCTA` (prefills category on the start-project form)

### /software-solutions
- **Hero:** "ENGINEERING SOFTWARE THAT SOLVES REAL PROBLEMS." with `SoftwareStackScene3D` (reused).
- **Services:** 8 categories via `CapabilityGrid`, each with a description and a lucide icon in the brand colours (not illustrations). Links to existing `/services/:slug` where a matching service exists.
- **AI section:** reuse the `AIEngineeringSection` scene.
- **Process:** DISCOVERY → … → SUPPORT via `ProcessRail`, or `CodeToAppShowcase` relocated here (Q5).
- **Selected software work:** portfolio filtered by division `software`; hidden if empty.
- **CTA:** "Discuss a software project" → `/start-project?category=software`.

### /hardware-technology
- **Hero:** "ENGINEERING THE PHYSICAL FUTURE." with the **unused `MicrochipAssembly3D.js`** or `ComputationalCore3D.js` (new scene wrapper). The homepage GPU scene is **not** duplicated; it stays the homepage asset.
- Sections in brief order:
  1. Intro
  2. Capabilities (8 areas, **only those Q3 confirms**, the rest under "R&D direction")
  3. Process rail
  4. Prototype & Product Showcase: data-driven from `products` with `division: 'hardware'`. If empty, show a capabilities and R&D statement, **not** placeholder products.
  5. Research & Development: clearly labelled "Research direction"
  6. Inquiry CTA

### /creative-technology
- **Hero:** "YOUR IMAGINATION. PROFESSIONAL SOFTWARE. ONE INTELLIGENT WORKSPACE." with `CreativeScene3D` / `CreativeStudio3D` (reused) and a visible **IN DEVELOPMENT** badge next to the headline.
- **CTAs:**
  - "EXPLORE CREATIVE WORKSPACE" scrolls to the explainer. It does **not** link to `/workspace` until the app exists.
  - "DISCUSS A CREATIVE PROJECT" → `/start-project?category=creative`.
- **Capabilities grid:** split into "Services we deliver today" (video editing, VFX, motion graphics, 3D, which match existing services and portfolio) and "Workspace capabilities in development".
- **Workspace explainer:** the 5-step story as a scroll-linked sequence (GSAP, reusing the existing patterns), plus the workflow strip.
- **Application list:** "Blender — first integration, in development. Other professional applications — under technical and licensing evaluation." **No logos or claims of support for Adobe, Blackmagic, SideFX or Epic** (D10).
- **Optional:** "Join the early-access list". This is just an inquiry with category Creative Technology, with no new backend.

### /products (keep page and functionality)
- Move both hard-coded arrays into `src/data/products.js`. Later this can become a `products` collection plus a dashboard manager. Recommendation: a data file now, a DB-backed manager in a later stage.
- Fields: `id, slug, name, division, category, status, tagline, description, features[], media[], detailRoute?`.
- `StatusBadge` everywhere. Remove `previewRows` percentages unless they are real (Q4).
- Add a category filter: Software Platforms · AI Tools · Creative Workspace · Hardware. Empty categories are hidden.

### /academy (extend, don't rebuild)
- Keep `AcademyPage.jsx` and every deep link.
- Add, in order of value:
  1. A course detail panel with curriculum, prerequisites, outcomes and format. These need new optional fields on `courses`, editable in `CourseManager`.
  2. A learning-paths section (data-driven, hidden when empty).
  3. Mentorship: an info section now; booking UI only after `api.js` gets a mentorship client and packages exist (Q-gap).
  4. Login and enrolment prompts using the existing `onRequireAuth`.
- Assignments, certificates and a student dashboard are **later stages** (D12).

### /work and /work/:slug
- Extend `portfolio_items` and `PortfolioManager.jsx` with:
  - `slug`
  - `division` (software | ai | hardware | creative)
  - `problem`, `approach`, `process`
  - `results`, plus `resultsVerified` (boolean; results show only when true)
  - `relatedIds[]`
- No parallel system.
- Filters: All / Software / AI & Automation / Hardware / Creative Technology, mapped from `division`, with a fallback from today's `service` values for old items.
- Case-study page is a new `CaseStudyPage` component reading `GET /api/portfolio/public` and selecting by slug. A dedicated `GET /api/portfolio/public/:slug` endpoint comes later if needed.
- Items without case-study fields keep the current modal.

### /industries (keep)
Keep `IndustriesPage.jsx` and `IndustriesWorlds3D`. Per sector, add which divisions apply. Keep only sectors the founder confirms. No partner or client names unless real.

### /about
- Keep `AboutPage.jsx` and its scene.
- Add positioning copy, vision, mission and philosophy (from the brief), the four divisions, and engineering approach.
- **Team, milestones and contact are data-driven from `site_settings`** and hidden until filled. No size, client or "breakthrough" claims.

### /start-project (and /contact)
- One `ProjectInquiryForm` component, which is `CommandCenterContact` extended.
- **Required:** name, email, project_category (Software / Hardware / Creative / Other), project_description (with hint text: "A rough idea is fine").
- **Optional:** company, phone (Q6), budget_range (select), expected_timeline (select), attachments (≤ 5 files, ≤ 25 MB each), additional_requirements.
- **Backend:**
  - Extend `createInquiry` (`database.js:1084`) with `category, timeline, additionalRequirements, attachments[]`.
  - Make `POST /api/inquiries` accept `multipart/form-data` via the existing `upload` middleware, store files through the existing `fileStorage.js`, and apply a stricter rate limit.
  - Add the new columns and filters to `RequestCRM.jsx`.
  - Keep `service` populated for old CRM views.
- **Fix the silent-failure bug** in `PackageProjectModal` so a failed submit shows an error.

### /login
Route that renders Home and opens the existing `LoginModal`. After login, return to the `?next=` path.

### /workspace
Out of scope for website stages. Built in Workspace Phase 1 as a **separate Vite entry or app** (D7) so the marketing bundle and its 3D scenes are not loaded into the app, and vice versa.

---

## D5 — Current-feature preservation checklist

Run after **every** Stage-2 step. "Script" means the route test I will add: a Node script that loads each URL in a headless browser and asserts the rendered page key.

| Area | Item | How to verify |
|---|---|---|
| Build | `npm run build` and `npm run lint` | Exit 0; lint count not higher than the baseline captured before Stage 2 |
| Routes | `/`, `/solutions`, `/industries`, `/products`, `/academy`, `/work`, `/about`, `/contact`, `/pricing`, `/services`, `/process`, `/testimonials` | Script, plus manual refresh on each |
| Routes | `/services/<valid-slug>` renders, `/services/bogus` is a 404 | Script |
| Aliases | `/learning`, `/courses`, `/portfolio`, `/pipeline`, `/reviews`, each `?page=` value | Script |
| Deep links | `?page=learning&courseId=X&lessonId=Y` opens the right lesson; a shared link copied from the player round-trips | Manual with a real course ID |
| Deep links | Back/forward buttons after navigating 5 pages | Manual |
| New routes | `/software-solutions`, `/hardware-technology`, `/creative-technology`, `/start-project`, `/login`, `/work/:slug` | Script, including a refresh served by Express (SPA fallback) |
| 3D: hero | Workstation loads, animates, drag-rotates, labels visible, scroll behaviour unchanged | Manual at 1440, 1024, 768 and 390 px; record a short screen capture to compare with the baseline |
| 3D: GPU | 9-step exploded sequence pins, all callouts appear, rotation works, unpins cleanly into the next section | Manual at 4 widths |
| 3D: others | Each `*Scene3D` on its page mounts without console errors; WebGL-unavailable fallback still shows | Console check; Chrome flag to disable WebGL |
| Perf | Homepage LCP and JS bundle size not worse than baseline by > 10 % | Lighthouse mobile before/after; `vite build` chunk sizes |
| Auth | Email login, Google sign-in, logout, token refresh after 15 min idle | Manual |
| Client portal | Portal opens, chat sends and receives (socket.io), file upload, service catalog | Manual with a test client |
| Payments | Razorpay **test mode** package checkout and project payment both verify | Manual with Razorpay test keys only |
| LMS | Library filters (category, teacher), lesson player, progress saves, like, threaded comment and reply, subscribe to teacher | Manual with a test learner |
| Learner profile | Edit profile, photo, resume upload, projects | Manual |
| Team dashboard | Every manager opens and saves: Portfolio, Courses, Pricing, Skills, Testimonials, Requests CRM, Media, Custom Orders, Settings | Manual with a test team account |
| Inquiry | `/contact` and `/start-project` submit; a row appears in Requests CRM with all new fields; email notification fires; a failure shows an error | Manual and CRM check |
| Package modal | Custom brief creates a portal project and an inquiry; errors are shown, not swallowed | Manual |
| Integrity | No product without a valid status; no percentages unless real; no logos of unlicensed creative software; no invented team, clients or metrics | Grep plus visual review against the founder-approved content sheet |
| Design | No light backgrounds, gold/silver, blur-glass panels or stock illustrations introduced | Visual review vs. baseline screenshots |
| Responsive | Navbar dropdown (desktop), accordion (mobile), Login and CTA distinct at each width | Manual at 4 widths |

**Baseline prerequisite:** before Stage 2, install Node 22, run build and lint, and capture full-page screenshots of every current page at 1440 / 1024 / 768 / 390 px into `docs/assets-weber-plan/baseline/`.
