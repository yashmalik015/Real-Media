# Assets Weber — Stage 0 Audit, Honest Assessment & Decisions Needed

**Date:** 2026-12-12 · **Commit audited:** `36eb09a` (branch `main`) · **Code changed in this stage:** none

This folder answers `ASSETS_WEBER_MASTER_PROMPT.json`, Stages 0 and 1:

| File | Contents |
|---|---|
| `00_AUDIT_AND_DECISIONS.md` (this file) | Audit summary, honest assessment, risks, open questions, NEEDS_FOUNDER_INPUT list |
| `01_WEBSITE_RESTRUCTURE_D1-D5.md` | D1 sitemap · D2 navigation spec · D3 homepage plan · D4 page plans · D5 preservation checklist |
| `02_CREATIVE_WORKSPACE_D6-D12.md` | D6 PRD · D7 architecture · D8 compatibility matrix · D9 MVP POC · D10 security & licensing · D11 cost model · D12 roadmap |

Labels: **[Fact]** = verified in code or a cited source. **[Estimate]** = my number, with reasoning. **[Assumption]** = needs confirmation.

---

## 1. Audit limits (what I could NOT verify)

1. **No Node.js on this machine.** `node`, `npm` and `npx` are not installed or not on PATH. I could not run `npm run build`, `eslint`, or the dev server. The previous audit (`ASSETS_WEBER_REDESIGN_AUDIT.md`) was done on a different machine that had Node v24. **No baseline build or lint result exists for `36eb09a`.**
2. **No screenshot baseline.** I could not run the site locally. The live site `assetsweber.com` responded once (HTTP 200, served by `hcdn`, Hostinger's CDN) and then refused further requests. The desktop, tablet and mobile screenshots the brief asks for are a **prerequisite for Stage 2** and still need to be taken.
3. **Runtime behaviour** (3D interactions, Razorpay test checkout, LMS deep links, socket chat) was reviewed by reading code, not by running it.

---

## 2. Audit summary [Fact unless marked]

### 2.1 Architecture
- **Frontend:** React 19.2, Vite 8, Tailwind 4, Three.js 0.185 (vanilla, no R3F), GSAP 3.15 with ScrollTrigger, framer-motion, lucide-react.
- **Routing:** there is no router library. `src/App.jsx` (3,610 lines) holds a `page` state:
  - `syncRoute()` at `App.jsx:3038–3118` maps `pathname` and `?page=` to a page key.
  - `ROUTE_PATHS` and `requestPage()` at `App.jsx:3225–3250` push URLs.
  - A large ternary at `App.jsx:3304–3515` renders the page.
  - Adding a route means editing all three places.
- **Catch-all quirk:** any unknown path containing `watch`, `lesson`, `video` or `course` is redirected to `/academy` (`App.jsx:3110–3114`). New route names must avoid these words, or be matched before this rule runs.
- **Authenticated views have no URL.** `team`, `client-portal`, `orders` and `profile` exist only in state, so a page refresh drops the user back to Home. Login is a modal (`showAuth`); there is no `/login` route.
- **Hosting:**
  - Express has a working SPA fallback (`server/index.js:188–194`), so new paths will resolve when served by Express.
  - `.github/workflows/deploy.yml` also deploys `dist/` to **GitHub Pages**, which has no `404.html` fallback. Deep links would 404 there.
  - The live domain is served through Hostinger (`hcdn`).
  - **[Assumption] Which host serves production is unclear** (see Q1).

### 2.2 Navbar and homepage
- **Navbar:** the item array is at `src/components/futuristic/FuturisticNavbar.jsx:28–34` and reads Home · Solutions · Industries · Products · Academy · Work · About. There is no dropdown. Desktop nav is at line 184, the mobile drawer at line 444. Login and the CTA are already separate elements.
- **Actual homepage order** (`App.jsx:3448–3510`):
  1. FlagshipHero
  2. GPUArchitectureSection
  3. TechSolutionsSection
  4. AIEngineeringSection
  5. SoftwareProductsSection
  6. CreativeTechnologySection
  7. AcademyShowcaseSection
  8. CodeToAppShowcase
  9. IndustriesSection
  10. **FuturisticPortfolio (Selected Work)**
  11. HolographicTestimonials (only rendered when testimonials exist)
  12. FinalCTASection
  13. FuturisticFooter

  The brief's snapshot left out **FuturisticPortfolio**, which already gives the homepage a Selected Work section driven by the database.
- **Hero:** the headline renders as `WE ENGINEER THE DIGITAL FUTURE.` ✔. The supporting copy at `FlagshipHero.jsx:242–245` still uses the old positioning ("reliable software, smart AI tools, and creative digital products…"). The CTAs are already EXPLORE SOLUTIONS / START A PROJECT ✔.
- **`CapabilitiesDivisions.jsx`** (322 lines) exists but is not rendered anywhere. It is the best starting point for the "What We Do" section.

### 2.3 3D scenes
- **12 scene wrappers** in `src/components/three/*Scene3D.jsx` and **13 asset builders** in `three/assets/`.
- Homepage and page sections load them with `React.lazy`. `ThreeCanvasShell.jsx` (756 lines) is the shared renderer.
- The protected files are:
  - Hero: `HeroWorkstation3D.js`, `HeroScene3D.jsx`, `FlagshipHero.jsx`
  - Exploded GPU: `ExplodedGPU3D.js`, `GPUDisassemblyScene3D.jsx`, `GPUArchitectureSection.jsx`, a 9-step pinned scroll sequence
- `MicrochipAssembly3D.js` and `ComputationalCore3D.js` are not referenced by any scene I checked. They are candidates for the Hardware Technology page.

### 2.4 Products: integrity problem
- **Product data is hard-coded twice and disagrees:**
  - `SoftwareProductsSection.jsx:11–40` uses `In Development / In Development / Planned / In Design`.
  - `ProductsPage.jsx:8–63` uses `In Development / In Development / Concept / Concept`.
- **Integrity risk.** `ProductsPage.jsx` shows **progress percentages and build-stage tags**, for example "Client Intake Pipeline · ACTIVE SPEC · 84%", "Automated Quote Generator · UI COMPLETE · 92%", "Multi-Step Tool Router · INTERNAL ALPHA · 80%" and "Academy LMS Foundation · LIVE IN ACADEMY · 90%". Unless these numbers come from real tracking, they are fabricated metrics under the brief's integrity rules. **NEEDS_FOUNDER_INPUT** (Q4).

### 2.5 Inquiry pipeline
There are two front-end forms:
- `CommandCenterContact.jsx` on `/contact` posts to `/api/inquiries`.
- `PackageProjectModal` (`App.jsx:470–520`) calls `POST /api/projects` (creates a client-portal project) and then `/api/inquiries`.

Problems:
- `createInquiry` (`server/database.js:1084–1100`) **keeps only** name, email, phone, company, service, budget and description. Any new field (category, timeline, attachments, additional requirements) is silently dropped until this function is extended.
- `PackageProjectModal` **requires phone** (`App.jsx:472`). The brief's form does not list phone as a field. This conflicts with the brief (Q6).
- **Pre-existing bug:** in the modal, both API calls swallow errors (`.catch(() => {})` at `App.jsx:513` and a `console.warn` fallback at line 499). The user sees "Brief Transmitted" even when nothing was saved.
- `/api/inquiries` accepts JSON only, with no file upload. Attachments currently go through `/api/projects` (multer, up to 20 files).

### 2.6 Portfolio and Work
- `portfolioRow` (`database.js:1519–1546`) already has: title, service, description, client, outcome, category, media, gallery, video, technologies, completionDate, tags, featured and sortOrder.
- It is missing **slug, problem, approach, process, verified-results flag and related projects**.
- There is no case-study route. The project "inspection" view is a modal inside `FuturisticPortfolio`.
- The Work filters derive from `service`/`category` values and do not match the requested All / Software / AI & Automation / Hardware / Creative Technology.

### 2.7 Academy
- `AcademyPage.jsx` (1,355 lines) is the LMS: library, filters, lesson player, progress, likes, comments, deep links through `?page=learning&courseId&lessonId`.
- **Mentorship is not functional on the frontend.**
  - The server has `POST /api/mentorship/book` and `DELETE /api/mentorship/…`, and the `mentorship_packages` / `mentorship_bookings` collections exist.
  - `src/api.js` has **no mentorship client**, and no booking UI exists. The Academy only has a "Practical Mentorship" filter chip.
  - Until a booking UI exists, the site must not imply that mentorship can be booked online.

### 2.8 Dead or legacy code (do not delete without approval)
- `VIDEO_FILE_META` in `src/data/siteData.js:35–104` is unused and contains unverified outcome claims ("10K+ views in first 48 hours", "Viral reach across multiple platforms"). I recommend removing it.
- `src/components/index.jsx` (1,720 lines) is mostly legacy; App imports only `Hero, Footer, Toast, ProcessSection`.
- Other leftovers: `*.bak` files, `patch_app.cjs`, `scratch_test_course_upload.js`, `test-razorpay.js`, `package.json.bak`.

### 2.9 Footer
- It links to Instagram, YouTube, a **personal LinkedIn profile** (`/in/yash-malik-…`) and `assetsweber@assetsweber.com`.
- **No legal pages exist** (privacy, terms, refund). Razorpay merchant onboarding normally expects these, so this is a business gap as well as a design one.

---

## 3. Honest assessment

### Website restructuring (W1): feasible, low-to-medium risk
- Everything requested is ordinary front-end work on a codebase that already has the visual system, 3D scenes and CMS.
- The real risks are:
  - **Regressions in the 3,600-line `App.jsx`.**
  - **The pinned GSAP scroll sequences**, which break easily when sections are reordered because ScrollTrigger pin spacing depends on what comes before.
- **Estimate: 3–5 focused weeks for one engineer**, including verification. This assumes the founder supplies real content quickly.
- **Recommendation: do not migrate to React Router now.** Add a small route table (path → page key) so the three routing places share one source. That removes most of the routing risk without a framework change. Revisit React Router if/when `/workspace` becomes a separate app.

### Content is the real bottleneck, not code
- The Hardware page, Products, Work case studies, About team and milestones, and legal pages all depend on **real content that does not exist in the repo**.
- Without it, those sections are honest placeholders or hidden. A Hardware page with no real prototype is mainly a capabilities statement.
- **Recommendation:** decide what hardware work Assets Weber can actually take on today (Q3).

### Creative Workspace (W2): technically feasible as a Blender-only MVP, commercially unproven
- **Feasible now:**
  - Blender is GPL ([blender.org/about/license](https://www.blender.org/about/license/)).
  - Blender runs on Linux GPU machines and has a complete Python API.
  - Mature open-source WebRTC streaming exists ([Selkies](https://github.com/selkies-project/selkies), [docker-nvidia-egl-desktop](https://www.github.com/selkies-project/docker-nvidia-egl-desktop)).
  - An LLM agent driving `bpy` through a tool interface is a known, workable pattern.
  - A Blender MVP is realistic.
- **Needs research:**
  - Agent *quality*: can it reliably produce an acceptable product animation from an arbitrary user model? Expect a lot of iteration on templates and verification. The first useful version will probably be **template-guided**, for example a "product turntable / studio shot" workflow, not open-ended "do anything in Blender."
- **Expensive:**
  - GPU sessions cost roughly $0.53–$1.01 per hour of raw compute on AWS ([g4dn.xlarge](https://www.doit.com/compute/spot/us-east-1/g4dn.xlarge), [g5.xlarge](https://www.doit.com/compute/spot/us-east-1/g5.xlarge)) before storage, egress, LLM tokens and idle waste.
  - Pricing for users has to be per-minute or per-credit from day one.
- **Postpone, and probably the hardest business problem:**
  - **Adobe Premiere and After Effects.** Adobe's software terms say you must not "host or stream the Software" or "allow third parties to access the Software remotely" unless the terms permit it ([Adobe Software Additional Terms](https://wwwimages2.adobe.com/content/dam/cc/en/legal/servicetou/Software-Additional-Terms_en_US_20210531.pdf)). Treat hosted Adobe apps as **not permitted** without a written agreement with Adobe.
  - **DaVinci Resolve.** Scripting appears to be Studio-only, and reportedly moved fully to Studio in 21.1 ([Puget Systems](https://www.pugetsystems.com/?p=49790), [Blackmagic forum](https://forum.blackmagicdesign.com/viewtopic.php?p=677825)). Hosted use for third parties needs Blackmagic's confirmation.
  - **Houdini and Unreal.** Both have licensing paths for one's own cloud use, but nothing I found authorises offering them to the public as a service ([SideFX cloud FAQ](https://www.sidefx.com/faq/question/cloud), [Unreal EULA](https://www.unrealengine.com/eula/unrealengine)).
- **Unrealistic as written:**
  - "Phase 4: Blender → Houdini → After Effects → Resolve in one project" for anonymous public users is **not something to plan on**. It depends on four separate vendor agreements, two of which (Adobe, Blackmagic) may never be granted.
  - The realistic long-term shape is **open or permissively licensed tools hosted by us** (Blender, possibly Natron, Kdenlive or Shotcut for editing, FFmpeg), plus **bring-your-own-license** or **official partner APIs** for commercial tools.
- **The marketing site must not list Premiere, After Effects, Resolve, Houdini or Unreal as "supported"** until each one clears licensing. Say "Blender (in development); other professional applications under evaluation."

---

## 4. Risk register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Reordering homepage sections breaks GSAP pin spacing | High | Medium | Keep Hero and GPU sections first and in place; add new sections *after* the pinned pair; call `ScrollTrigger.refresh()` after lazy scenes mount; test each breakpoint |
| R2 | New routes break legacy aliases or LMS deep links | Medium | High | Single route table and a scripted route test (see D5) |
| R3 | Fabricated or unverified content goes live | Medium | High (trust, legal) | Data-driven sections that hide when empty; remove progress percentages until real; founder sign-off on every product status |
| R4 | GitHub Pages deep links 404 | Medium | Medium | Confirm production host; add a `404.html` SPA fallback for Pages or retire the Pages deploy |
| R5 | Creative Workspace licensing blocks the commercial apps | High | High | Blender-first; written vendor confirmation before any Adobe, Resolve, Houdini or Unreal work |
| R6 | GPU cost runs away (idle sessions) | High | High | Hard idle timeout, per-user quotas, prepaid credits, budget alarms |
| R7 | Agent output quality too low for paying users | Medium-High | High | Template-guided workflows first, human take-over always available, honest "Beta" label |
| R8 | Security of running user-supplied `.blend` files (embedded Python) | High | High | Disable auto-run scripts, one isolated VM/container per session, no credentials inside the session |
| R9 | No Node on this machine, no baseline | Certain | Medium | Install Node 22 LTS (matches CI) before Stage 2 and capture the build, lint and screenshot baseline |

---

## 5. Open questions (decisions only the founder can make)

| # | Question | Why it matters | My recommendation |
|---|---|---|---|
| Q1 | Where does production run: Hostinger (static or Node?), GitHub Pages, or Express on a VPS? | Decides whether new deep links work and where `/api` lives | Express on one host serves both; retire the Pages deploy or add a `404.html` fallback |
| Q2 | Inquiry page: keep `/contact`, add `/start-project`, or both? | Routing and CTAs | Add `/start-project` as the form page; keep `/contact` as an alias rendering the same component |
| Q3 | What hardware work can Assets Weber genuinely deliver today (team skills, tools, past builds)? | Without it the Hardware page can only promise capabilities | List real capabilities; label everything else "R&D direction" |
| Q4 | Real status of CRM, AI Studio, Business OS and Campus Manager? Are the progress percentages real? | Integrity rule | Remove percentages; one status each (I'd guess CRM and AI Studio = In Development, the other two = Concept) |
| Q5 | Where do CodeToAppShowcase and HolographicTestimonials go? | Brief asks you to decide | CodeToApp → Software Solutions page "Process" section; Testimonials stay on homepage after Selected Work, shown only when verified ones exist |
| Q6 | Phone number on the inquiry form: required, optional or removed? | `PackageProjectModal` requires it today; the brief doesn't list it | Optional on the new form; keep it required only for paid package checkout (Razorpay needs a contact) |
| Q7 | Should `/login` be a real page, or a URL that opens the existing modal? | Scope | `/login` opens the existing modal over Home, so no second login UI to maintain |
| Q8 | Is `/solutions` kept as an overview page or redirected to `/software-solutions`? | The navbar item becomes a dropdown | Keep `/solutions` as a 3-division overview; "Solutions" label click opens the dropdown on desktop and the overview page on mobile |
| Q9 | Creative Workspace budget for Phase 0 and 1 (cloud spend cap per month)? | Spending rule | Cap at about $300/month during POC (see D11) |
| Q10 | Which cloud? (AWS, GCP, Azure, or an Indian provider such as E2E Networks for INR billing and latency) | Cost, latency, payments | Run the POC on one provider with spot/on-demand GPUs; compare later |
| Q11 | The footer links a personal LinkedIn profile. Should it be a company page? | Brand | Company page if one exists |
| Q12 | Remove the unused `VIDEO_FILE_META` claims and other dead files (`*.bak`, scratch scripts)? | Hygiene, integrity | Yes, in a separate cleanup commit |

## 6. NEEDS_FOUNDER_INPUT: content gaps

Each gap gets a data-driven section that is hidden, or shows a labelled placeholder, until filled:

- **Products:** real status, real feature list, screenshots for each of the 4 products. Any hardware products?
- **Hardware:** real prototypes and builds (photos, specs, status), real tools and lab capability, any past hardware client work.
- **Work:** case-study fields for existing portfolio items (problem, approach, technologies, *verified* results).
- **About:** founder and team names, roles and photos (with consent), founding date, real milestones, registered company name and address.
- **Industries:** which sectors you have *actually* delivered to (current list includes gyms, cafes, coaching, real estate in `siteData.js:119+`).
- **Legal:** Privacy Policy, Terms of Service, Refund/Cancellation Policy. These need a lawyer or at least founder-approved text; I will not invent legal terms.
- **Contact:** phone, address, business hours, company LinkedIn.
- **Academy:** instructor bios, learning paths, mentorship package names, prices and the booking process.
- **Creative Workspace:** none needed for the page itself; it will be labelled In Development.
