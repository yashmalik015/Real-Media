# ASSETS WEBER — REDESIGN & ARCHITECTURE AUDIT

**Audit Date:** December 8, 2026  
**Project Root:** `/Users/yashmalik/Desktop/Real-Media`  
**Scope:** Phase 1 codebase audit prior to implementing the Assets Weber Technology Company transformation. No application source files were altered during this audit.

---

## 1. Environment & Dependency Inventory

### Installed Core Stack (`package.json`)
- **Frontend:** React `19.2.5`, React DOM `19.2.5`, Vite `8.0.10` (`@vitejs/plugin-react` `6.0.1`), Tailwind CSS `4.3.0` (`@tailwindcss/vite`).
- **Graphics & Animation (already installed):** `three` (`0.185.1`), `gsap` (`3.15.0`), `framer-motion` (`12.43.0`), `canvas-confetti` (`1.9.4`), `lucide-react` (`1.27.0`).
  - *Note:* `@react-three/fiber` and `@react-three/drei` are **not** currently installed. Because the project uses React `19.2.5`, either vanilla `three` (imperative WebGL canvas components, which also avoids React 19 peer-dependency friction and reduces bundle weight) or React-19-compatible `@react-three/fiber` v9+ should be evaluated before adding new packages.
- **Backend:** Express `5.2.1`, Node.js ESM (`"type": "module"`), `mongodb` (`7.4.0`), `socket.io` (`4.8.3`), `multer` (`2.1.1`), `helmet` (`8.1.0`), `cors` (`2.8.6`), `express-rate-limit` (`8.5.2`), `cookie-parser` (`1.4.7`), `dotenv` (`17.4.2`).
- **Auth, Payments & Notifications:** `firebase` (`12.14.0`), `firebase-admin` (`14.2.0`), `razorpay` (`2.9.6`), `nodemailer` (`10.0.9`), `twilio` (`6.1.1`), `jsonwebtoken` (via `server/utils/jwt.js`).
- **Storage / Media:** `cloudinary` (`2.10.0`, `streamifier` `0.1.1` — legacy/disabled), custom Google Drive resumable upload client (`server/googleDrive.js`), local `/uploads` with HTTP `206` byte-range streaming (`server/index.js`), `ffmpeg` video/image compression (`server/videoCompressor.js`).

### Local System Tools Verified
- `node`: `/usr/local/bin/node` (v24.11.1)
- `npm`: `/usr/local/bin/npm`
- `python3`: `/opt/homebrew/bin/python3`
- `ffmpeg`: `/opt/homebrew/bin/ffmpeg`
- `git-lfs`: `/opt/homebrew/bin/git-lfs`
- `blender`: **not installed** (`blender not found`) — procedural Three.js / WebGL geometry, shaders, SVG engineering schematics, and Python/Canvas/FFmpeg procedural textures or AI image generation (if enabled) must be used instead of local Blender CLI rendering.

---

## 2. Existing Architecture Overview

### Runtime & Deployment Topology
- **Development (`npm run dev:full`):** Concurrently runs Express API (`node server/index.js` on port `4000`) and Vite dev server (`127.0.0.1:5173`), with Vite proxying `/api` and `/uploads` to `http://localhost:4000` (`vite.config.js`).
- **Production (`npm start`):** `server/index.js` serves both `/api/*`, `/uploads/*` (with HTTP 206 byte-range video streaming), `/assets/*`, and the compiled SPA from `dist/` (`express.static(distDir)` + GET fallback to `dist/index.html`).
- **GitHub Actions (`.github/workflows/deploy.yml`):** Builds `dist/` on push to `main` and deploys static frontend to `gh-pages` (`peaceiris/actions-gh-pages@v4`).
- **Database Failure Guard:** If MongoDB fails to connect at startup (or `FRONTEND_ONLY=true`), `server/index.js` stays alive and returns `503` (or `404` in frontend-only mode) on `/api/*` except `/api/health`.

### High-Level Directory Map
- `index.html`: Entry HTML; loads Razorpay checkout script (`https://checkout.razorpay.com/v1/checkout.js`) and `/assets/assetweberlogo.png` favicon.
- `src/main.jsx`: Mounts `<App />` inside `<StrictMode>` with `src/index.css`.
- `src/App.jsx` (~3,482 lines): Monolithic root application containing state-based routing, URL path/query sync, session restoration, modals (`LoginModal`, `VerificationModal`, `PackageProjectModal`, `GlobalSearch`, `NotificationsPanel`), `ServiceDetail`, `LearningPage`, `LessonPlayer`, `LearnerProfilePage`, `LegacyTeamDashboard` (unused legacy copy), `PortfolioCard`, and the 9-section homepage assembly.
- `src/api.js`: Fetch wrapper with `sessionStorage` JWT injection (`realmedia_token`), automatic `/api/auth/refresh` retry on `401`, Google Drive URL/ID/thumbnail helpers, chunked 5MB upload client (`uploadFileInChunks`), and `localStorage` mock fallbacks for `skills` and `pricing`.
- `src/data/siteData.js`: Static constants (`COMPANY_NAME`, `LOGO_URL`, `SERVICES`, `PUBLIC_SERVICES`, `ESTIMATOR_CONFIG`, `ESTIMATE_MAP`, `PROCESS_STEPS`, `WHY_US`, `INDUSTRIES`, `SERVICE_OPTIONS`).
- `src/styles/globalStyles.js` & `src/index.css`: Hybrid styling — `globalStyles.js` injects a large `<style>` string (Bebas Neue + DM Sans Google Fonts, CSS vars `--red: #e53935`, layout classes), alongside Tailwind v4 (`@import "tailwindcss";`) and mobile overrides in `src/index.css` plus extensive inline `style={{...}}` objects in `src/components/futuristic/*` and `src/components/dashboard/*`.
- `src/utils/audio.js` & `src/utils/format.js`: Web Audio API UI sound effects (`playClickSound`, `playHoverSound`, `playBootSound`, mute toggle) and formatting helpers.
- `src/components/futuristic/*`: Current "FUI OS 2045" presentation layer (`OSBootLoader`, `FuturisticCursor`, `FuturisticBackground`, `FuturisticNavbar`, `FuturisticHero`, `CinematicTypography`, `HolographicServices`, `FuturisticPortfolio`, `LearningPlatformHUD`, `FuturisticPipeline`, `HolographicTestimonials`, `FuturisticPricing`, `CommandCenterContact`, `FuturisticFooter`, `FuturisticCard`).
- `src/components/ui/FuturisticVideoPlayer.jsx`: Custom HTML5 + YouTube + Google Drive video player with quality switching, playback rate, keyboard shortcuts, and share action.
- `src/components/ClientPortal.jsx`: Client workspace with skill catalog browser, active/archived order tracking, real-time Socket.IO client-to-team chat (text, voice notes, file attachments), and Razorpay checkout.
- `src/components/dashboard/TeamDashboard.jsx` + `src/components/dashboard/pages/*`: Full Admin/Team CMS with 9 sections (`DashboardOverview`, `PortfolioManager`, `CourseManager`, `TestimonialManager`, `SkillManager`, `RequestCRM`, `CustomOrdersManager`, `MediaLibrary`, `SettingsPanel`, plus `PricingManager`).
- `server/*`: Express server (`index.js`, `v2Routes.js`), MongoDB repository (`database.js`), JWT & Firebase auth (`middleware/auth.js`, `utils/jwt.js`, `firebaseAdmin.js`), storage (`fileStorage.js`, `googleDrive.js`, `cloudinary.js`, `firebaseStorage.js`, `videoCompressor.js`), notifications (`utils/notifications.js`).

---

## 3. Existing Frontend Features & Routing

### Navigation & Pages (`src/App.jsx`)
Routing is **state-driven** (`page` state in `App`) synchronized manually via `window.location.pathname` and `?page=...` query parameters (`popstate` listener in `App.jsx` lines 3022–3098):
- `home` (`/`): 9-section vertical flow:
  1. `FuturisticHero` (2D Canvas rotating torus ring + mouse tilt + `canvas-confetti` CTA)
  2. `HolographicServices` (renders `PUBLIC_SERVICES` cards)
  3. `FuturisticPortfolio` (home showcase of up to 4 items, prioritizing `featured: true`)
  4. `LearningPlatformHUD` (horizontal course card slider)
  5. `FuturisticPipeline` (interactive 5-step clickable node detail viewer)
  6. `HolographicTestimonials` (approved client reviews)
  7. `FuturisticPricing` (INR/USD toggle + DB-driven `skills` tiers / `pricing`)
  8. `CommandCenterContact` (inquiry form → `POST /api/inquiries`)
  9. `FuturisticFooter`
- `services` (`/services`, `?page=services`): `HolographicServices`
- `service` (`/services/:slug`): `ServiceDetail` with `PUBLIC_SERVICES`/`skills` matching, INR/USD tier pricing, and related portfolio items
- `portfolio` (`/portfolio`, `?page=portfolio`): `FuturisticPortfolio` (`isStandalone={true}`) with category filter & search
- `learning` (`/learning`, `/courses`, `?page=learning&courseId=...&lessonId=...`): `LearningPage` & `LessonPlayer` (course search, category tabs, teacher filters, module/lesson playlist, video playback, likes, threaded comments, progress tracking, shareable deep links)
- `process` (`/process`, `/pipeline`, `?page=process`): `FuturisticPipeline`
- `testimonials` (`/testimonials`, `/reviews`, `?page=testimonials`): `HolographicTestimonials`
- `pricing` (`/pricing`, `?page=pricing`): `FuturisticPricing`
- `contact` (`/contact`, `?page=contact`): `CommandCenterContact`
- `client-portal` / `orders`: `ClientPortal` (requires login; admins can switch between Admin, Client Portal, and Student Profile views)
- `profile`: `LearnerProfilePage` (learner bio, skills, GitHub/LinkedIn/portfolio links, photo & resume upload, personal projects, completed courses count)
- `team`: `TeamDashboard` (requires `role === 'team'`)
- `404`: `NotFound`

---

## 4. Existing Database Structure (`server/database.js`)

Primary database: **MongoDB Atlas** (`MONGODB_DB=assetsweber`). All collections and their indexes created in `createDatabase()`:

| Collection | Key Fields & Purpose | Indexes |
|---|---|---|
| `users` | `id`, `role` (`client` \| `learner` \| `team`), `name`, `email`, `phone`, `password_hash`, `team_id`, `google_id`, `avatar`, `provider`, `is_email_verified`, `is_phone_verified`, OTP fields | `(email, role)` unique sparse; `(team_id, role)` unique partial |
| `sessions` | Legacy session tokens (`token`) | `token` unique |
| `refresh_tokens` | Hashed JWT refresh tokens (`token_hash`, `user_id`, `expires_at`) | — |
| `projects` | Client orders/custom projects (`id`, `client_id`, `service`, `title`, `description`, `answers_json`, `status`, `service_plan`, `payment_status`, `total_amount`, `amount_paid`, `project_state`, `delivery_link`, `razorpay_order_id`, `razorpay_payment_id`) | `client_id`, `service`, `project_state` |
| `project_files` | Uploaded files linked to `project_id` (`original_name`, `filename`, `size`, `mimetype`, `url`) | `project_id` |
| `project_messages` | Per-project message thread (`project_id`, `sender_id`, `sender_name`, `sender_role`, `text`) | `(project_id, created_at)` |
| `notifications` | Per-user notifications (`user_id`, `project_id`, `title`, `message`, `read`) | `(user_id, created_at)` |
| `portfolio_items` | Portfolio entries (`id`, `title`, `service`, `category`, `description`, `client`, `outcome`, `media_url`, `video_url`, `thumbnail`, `media_public_id`, `media_type`, `media_name`, `gallery_images`, `technologies`, `tags`, `cta`, `featured`, `sort_order`). Currently **20 documents** in DB (17 videos, 3 logos). | `service`, `created_at` |
| `testimonials` | Client reviews (`id`, `user_id`, `project_id`, `name`, `biz`, `quote`, `tag`, `result`, `initials`, `photo`, `rating`, `approved`) | `(approved, created_at)`, `project_id` |
| `team_chat_messages` | Internal team chat messages & file attachments | `created_at` |
| `learner_profiles` | `user_id`, `photo`, `bio`, `skills`, `github`, `linkedin`, `portfolio_link`, `resume_url` | `user_id` unique |
| `courses` | LMS courses (`id`, `title`, `instructor`, `teacher_id`, `teacher_name`, `category`, `difficulty`, `duration`, `price`, `is_free`, `description`, `thumbnail`, `tags`, `published`, `views`, `sort_order`, embedded `modules[]` → `lessons[]`). Currently **1 published course** with 1 lesson. | `(published, created_at)`, `category` |
| `teachers` | Instructor profiles (`user_id`, `name`, `photo`, `bio`, `skills`, `experience`, `social_links`, `subscribers`) | `user_id` unique sparse |
| `comments` | Lesson comments & nested replies (`lesson_id`, `course_id`, `user_id`, `text`, `parent_id`, `likes`, `liked_by`) | `(lesson_id, created_at)` |
| `subscriptions` | Learner-to-teacher subscriptions (`learner_id`, `teacher_id`) | `(learner_id, teacher_id)` unique |
| `mentorship_packages` | Teacher mentorship offerings (`teacher_id`, `title`, `duration`, `price`, `description`, `features`) | `teacher_id` |
| `mentorship_bookings` | Mentorship booking requests & `payment_status` | `(teacher_id, created_at)` |
| `inquiries` | Contact/custom quote submissions (`name`, `email`, `phone`, `company`, `service`, `budget`, `description`, `status`) | `(status, created_at)` |
| `site_settings` | Singleton `id: 'default'` (`whatsapp_number`, `booking_url`, `contact_email`) | — |
| `learner_projects` | Student showcase projects (`user_id`, title, image, links) | `user_id` |
| `learning_progress` | Completed lesson IDs per `user_id` + `course_id` | `(user_id, course_id)` unique |
| `lesson_likes` | Per-user lesson likes (`user_id`, `lesson_id`) | `(user_id, lesson_id)` unique |
| `pricing` | Service pricing plans (`service`, `category`, `name`, `price`, `features`, `inclusions`, `highlight`) | `category` |
| `skills` | Dynamic services & tiered packages (`id`, `title`, `category`, `icon`, `desc`, `startingPrice`, `turnaround`, `features`, `popular`, `tiers[]`) | `category` |
| `media` | Uploaded media asset records (`name`, `url`, `type`, `size`, `folder`, `usedBy`) | — |
| `activities` | Admin activity audit log | — |
| `client_chat_messages` | WhatsApp-style client support chat (`user_id`, `sender_id`, `sender_role`, `text`, `audio_url`, `file_url`, `is_voice`, `read`) + automated bot replies for status/call/revision keywords | `(user_id, created_at)` |

---

## 5. Existing Backend API Routes

### `server/index.js` (V1 Core + Payments + Projects)
- **Health:** `GET /api/health`
- **Auth & Session:** `POST /api/auth/client`, `POST /api/auth/team`, `POST /api/auth/refresh`, `POST /api/auth/logout`, `GET /api/me`
- **Service Questions:** `GET /api/questions/:service`
- **Portfolio (V1):** `GET /api/portfolio` (auth), `GET /api/portfolio/public`, `POST /api/portfolio` (team), `DELETE /api/portfolio/:id` (team)
- **Projects / Orders:** `POST /api/projects` (supports guest or auth + auto account creation + file uploads), `GET /api/projects`, `GET /api/projects/:id`, `POST /api/projects/:id/messages`, `PATCH /api/projects/:id/status`, `PATCH /api/projects/:id/delivery-link`, `PATCH /api/projects/:id/price`, `POST /api/projects/:id/stop`, `POST /api/projects/:id/finish`, `DELETE /api/projects/:id`, `POST /api/projects/:id/files`
- **Razorpay Payments:** `GET /api/payment/key`, `POST /api/create-order`, `POST /api/payment/create-package-order`, `POST /api/verify-payment`, `POST /api/payment/verify-package`, `POST /api/payment/create-order`, `POST /api/payment/verify`
- **Notifications:** `GET /api/notifications`, `PATCH /api/notifications/read`
- **Testimonials (Client):** `GET /api/testimonials`, `POST /api/testimonials/verify`, `POST /api/testimonials`
- **Team Chat:** `GET /api/team-chat`, `POST /api/team-chat`, `POST /api/team-chat/files`

### `server/v2Routes.js` (V2 LMS + CMS + Google Auth + Chat)
- **Auth & Verification:** `POST /api/auth/learner`, `POST /api/auth/send-verification`, `POST /api/auth/verify-otp`, `POST /api/auth/google`, `POST /api/auth/learner/google`, `POST /api/auth/team/login`, `POST /api/auth/logout`, `POST /api/auth/switch-mode`
- **Settings & Inquiries:** `GET /api/settings`, `PUT /api/settings`, `POST /api/inquiries` (emits Socket.IO `newInquiry` + email/SMS notification), `GET /api/inquiries`, `PATCH /api/inquiries/:id`, `DELETE /api/inquiries/:id`
- **Learner Profile & Progress:** `GET /api/learner/profile`, `PUT /api/learner/profile`, `POST /api/learner/profile/photo`, `POST /api/learner/profile/resume`, `POST /api/learner/projects`, `POST /api/learner/projects/:id/image`, `DELETE /api/learner/projects/:id`, `POST /api/learning/progress`, `GET /api/learning/progress`
- **Courses & Uploads:** `GET /api/courses`, `GET /api/courses/search`, `GET /api/courses/all`, `GET /api/courses/:id`, `POST /api/courses`, `PUT /api/courses/:id`, `DELETE /api/courses/:id`, `POST /api/courses/:id/thumbnail`, `GET /api/storage/status`, `GET /api/cloudinary/signature`, `POST /api/courses/:courseId/lessons/:lessonId/video`, `POST /api/upload/chunk` (5MB sliced upload up to 3GB), `POST /api/courses/:courseId/lessons/:lessonId/thumbnail`
- **Teachers, Mentorship & Social:** `GET /api/teachers`, `GET /api/teachers/:id`, `PUT /api/teachers/:id`, `POST /api/teachers/:id/photo`, `POST /api/subscriptions/:teacherId`, `DELETE /api/subscriptions/:teacherId`, `GET /api/subscriptions/:teacherId/status`, `GET /api/lessons/:lessonId/comments`, `POST /api/lessons/:lessonId/comments`, `DELETE /api/comments/:id`, `POST /api/comments/:id/like`, `POST /api/lessons/:lessonId/like`, `GET /api/lessons/:lessonId/like`, `GET /api/teachers/:id/mentorship`, `POST /api/teachers/:id/mentorship`, `DELETE /api/mentorship/:packageId`, `POST /api/mentorship/book`
- **Extended Portfolio & User Avatar:** `PUT /api/portfolio/:id`, `PATCH /api/portfolio/:id/feature`, `POST /api/portfolio/reorder`, `POST /api/portfolio/full`, `POST /api/user/avatar`
- **Testimonials (Admin):** `GET /api/testimonials/me`, `GET /api/testimonials/all`, `POST /api/testimonials/manage`, `PUT /api/testimonials/:id`, `DELETE /api/testimonials/manage/:id`
- **Pricing & Skills CMS:** `GET/POST/PUT/DELETE /api/pricing`, `GET/POST/PUT/DELETE /api/skills`
- **Analytics, Media, Search & Bulk:** `GET /api/analytics`, `GET/POST/DELETE /api/media`, `GET/POST /api/activities`, `GET /api/search`, `POST /api/bulk/delete`, `POST /api/bulk/publish`
- **Client Live Chat:** `GET /api/client-chat`, `POST /api/client-chat`, `POST /api/client-chat/upload` (emits Socket.IO `clientChatMessage`)

---

## 6. Authentication & Security Observations

1. **JWT + Refresh Cookie Flow:** `signAccessToken` (15m default) + `signRefreshToken` (7d default) stored hashed in `refresh_tokens`. Frontend keeps `accessToken` in `sessionStorage` (`realmedia_token`) and sends `credentials: 'include'`.
2. **Firebase Google Auth (`server/firebaseAdmin.js` + `src/firebase.js`):** Exchanges Firebase ID tokens at `/api/auth/google`. If `FIREBASE_PRIVATE_KEY` is placeholder/missing, `verifyIdToken` currently falls back to `parseJwtPayload` (decoding token claims without signature verification) — keep working in dev, harden in production with real service account credentials.
3. **Admin Elevation:** Both `verifyJwt` (`server/middleware/auth.js`) and `handleGoogleAuth` (`server/v2Routes.js`) automatically assign `role: 'team'` when `email === 'yashmalik015@gmail.com'`. Team access ID/password login is also preserved via `/api/auth/team/login`.
4. **Rate Limiting:** Global `/api` limiter (500 req / 15m) and `/api/auth` limiter (20 req / 15m).
5. **Known Media State:** Legacy Cloudinary `ulkupo3g` returns `401` (`disabled customer`). Storage was recently switched to Google Drive (`server/googleDrive.js`) + local `/uploads`; 2 portfolio items are linked to Google Drive while 15 portfolio videos, 3 Campus Adda logos, and 1 course lesson video still point to the disabled Cloudinary URLs until recovered/migrated.

---

## 7. Reusable Components & Assets to Preserve

- **Preserve intact:**
  - `src/api.js` (API client, auth token refresh, Google Drive helpers, chunked uploader)
  - `src/firebase.js` & `server/firebaseAdmin.js`
  - `src/components/ui/FuturisticVideoPlayer.jsx` (HTML5 + YouTube + Google Drive `/preview` player)
  - `src/components/ClientPortal.jsx` (real-time chat, Razorpay checkout, service catalog)
  - `src/components/dashboard/TeamDashboard.jsx` & all `src/components/dashboard/pages/*` + `ui/*` (`GlassModal`, `DataTable`, `StatCard`)
  - `src/components/ErrorBoundary.jsx` & `src/components/NotFound.jsx`
  - `src/utils/audio.js` & `src/utils/format.js`
  - Existing `public/assets/assetweberlogo.png` & `src/assets/assetweberlogo.png`

---

## 8. Potential Breaking Changes & Risks

1. **Routing & Deep Links:** External links and shares rely on `?page=learning&courseId=...&lessonId=...`, `/learning`, `/courses`, `/portfolio`, `/services/:slug`, `/pricing`, `/contact`, `/process`. Redesigning navigation to `Home | Solutions | Industries | Products | Academy | Work | About` must map both new routes (`/solutions`, `/industries`, `/products`, `/academy`, `/work`, `/about`) **and** preserve all legacy aliases (`/services`, `/learning`, `/courses`, `/portfolio`, `/pricing`, `/process`) so bookmarks and course share URLs never break.
2. **Monolithic `src/App.jsx` (~3,482 lines):** Currently mixes root state, auth modals, inquiry/Razorpay checkout modal, LMS pages, learner profile, `LegacyTeamDashboard` (dead code), and `ServiceDetail`. Extracting these cleanly into modular page/feature files without altering state contracts or API payloads is critical to avoid regressions.
3. **CSS Collision Risk:** `src/styles/globalStyles.js` injects global `.nav`, `.section`, `.hero`, `.btn-primary`, and `button` resets while `src/index.css` uses Tailwind v4 (`@import "tailwindcss";`) plus `!important` rules on `section[id]` horizontal padding and `div[style*="minmax(...)"]`. Introducing a clean token-based design system must preserve dashboard/ClientPortal/LearningPage class styling (`.workspace`, `.est-opt`, `.field`, `.btn-primary`, `.btn-ghost`, `.login-page`) until those sub-views are unified.
4. **3D / Animation Performance & React 19:** `three` `0.185.1` and `gsap` `3.15.0` are installed, while `FuturisticBackground.jsx` and `FuturisticHero.jsx` currently only use 2D Canvas. Introducing WebGL Three.js scenes requires lazy loading (`React.lazy` + `Suspense`), IntersectionObserver visibility pausing, mobile quality scaling, `prefers-reduced-motion` support, and a clean non-WebGL fallback so older GPUs or headless environments never crash.
5. **No `blender` Binary Installed:** Since `blender` is unavailable on this machine, 3D chips, processors, AI neural cores, holographic interfaces, and product mockups should be built as procedural Three.js / WebGL scenes (`THREE.Group` meshes with PBR `MeshStandardMaterial` / `MeshPhysicalMaterial`, metallic roughness, emissive accents, custom GLSL shaders, procedural canvas textures) combined with precision SVG technical diagrams and GSAP ScrollTrigger timelines.
6. **Admin CMS & Dynamic Content:** Currently `PUBLIC_SERVICES`, `INDUSTRIES`, `PROCESS_STEPS` are partly hardcoded in `src/data/siteData.js`. New collections (`products`, `industries`, `solutions`, `case_studies`, `faqs`, `site_content` / hero copy) should be added **additively** to `server/database.js` and `server/v2Routes.js` with non-destructive seeding and admin-only mutations—never dropping or altering existing `portfolio_items`, `courses`, `projects`, `users`, `skills`, or `pricing`.
7. **No Fake Data Rule:** Never fabricate testimonials, client metrics, project counts, or present planned proprietary software (`CRM`, `Business Management`, `School Management`, etc.) as launched products—always label proprietary products with explicit DB-driven status (`Concept`, `In Development`, `Beta`, `Live`).

---

## 9. Recommended Implementation Strategy

1. **Phase 2 — Design System & Asset Architecture:**
   - Establish CSS design tokens matching `#050505` / `#0A0A0D` / `#111116` / `#FF174F` / `#B90E36` / `#FFFFFF` / `#92929B`, condensed display + clean sans + monospace typography, thin `1px` architectural borders, and `prefers-reduced-motion` utilities.
   - Create reusable `/src/assets/` / `/src/components/three/` / `/src/components/motion/` asset library (procedural Three.js computational core, microchips/processors, AI neural graph, software assembly primitives, WebGL fallback, magnetic buttons, custom desktop cursor, and concise boot loader).
   - Document created visual assets in `ASSETS_WEBER_VISUAL_ASSET_LIBRARY.md`.
2. **Phase 3 — Flagship Homepage Transformation:**
   - Replace the 9-section homepage with the 11-section narrative:
     1. **Hero:** "WE ENGINEER THE DIGITAL FUTURE." + interactive 3D computational core & floating chips/nodes.
     2. **System Status Strip:** Scrolling technical identity marquee (no invented stats).
     3. **Engineering Process (`IDEAS ARE NOTHING WITHOUT EXECUTION.`):** GSAP ScrollTrigger 6-stage Idea → Architecture → Code → Assembly → Intelligence → Dashboard sequence.
     4. **5 Technology Capabilities (`ENGINEERED FOR WHAT'S NEXT.`):** Interactive expanding modules for the 5 divisions (Technology Solutions, AI & Automation, Products, Creative Technology, Assets Weber Academy).
     5. **AI Engineering Experience (`INTELLIGENCE THAT GETS THINGS DONE.`):** Interactive workflow demo (`Customer Input → AI Processing → Decision Engine → Business Automation → Completed Action`) + 3D AI core.
     6. **Our Software Products (`SOFTWARE BUILT TO SCALE.`):** DB-driven proprietary product showcase with explicit `Concept` / `In Development` / `Beta` / `Live` badges.
     7. **Creative Technology (`WHERE TECHNOLOGY MEETS CREATIVITY.`):** Showcasing Video, VFX, 3D, Game Dev using real portfolio media.
     8. **Industries (`TECHNOLOGY FOR EVERY INDUSTRY.`):** 7 industry modules linking to dedicated pages.
     9. **Our Work (`BUILT WITH PURPOSE. DELIVERED WITH PRECISION.`):** Real `portfolio_items` archive preview + modal player.
     10. **Assets Weber Academy (`LEARN TODAY. BUILD TOMORROW.`):** Real `courses` integration.
     11. **Final CTA (`HAVE AN IDEA? LET'S ENGINEER IT.`) & Footer.**
   - Inspect and polish homepage in browser (desktop & mobile, WebGL fallback, reduced-motion, 60fps check) before moving to internal pages.
3. **Phase 4 & 5 — Internal Pages, Additive CMS Backend & SEO:**
   - Add additive MongoDB collections & admin-gated routes for `products`, `industries`, `solutions`, `case_studies`, `faqs`, and `homepage_content` (preserving all existing collections and routes).
   - Build dedicated redesigned views for **Solutions** (+ 8 detail pages), **Industries** (+ 7 detail pages), **Products**, **Academy**, **Work**, **About**, and **Contact**, while keeping `ClientPortal`, `LearnerProfilePage`, `TeamDashboard`, `PackageProjectModal` (Razorpay), and auth flows 100% operational.
   - Extend `TeamDashboard` with CMS tabs for Products, Solutions, Industries, Case Studies, FAQs, and Homepage Copy.
   - Add semantic HTML, Open Graph/meta tags, `robots.txt`, `sitemap.xml`, and JSON-LD structured data.
4. **Phase 6 & 7 — Performance & QA Verification:**
   - Lazy-load Three.js scenes, verify zero console errors, test all routes/buttons/forms/auth/Razorpay/Socket.IO/mobile layouts, and complete visual browser QA.
