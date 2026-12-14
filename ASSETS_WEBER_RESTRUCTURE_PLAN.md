# ASSETS WEBER — PLATFORM RESTRUCTURE PLAN

**Date:** 2026-12-14  
**Website:** https://assetsweber.com  
**Repository Base Commit:** `393c7b8` (branch `main`)

---

## 1. EXECUTIVE SUMMARY OF PHASE 1 AUDIT

Inspection of the current repository (`src/`, `server/index.js`, `server/v2Routes.js`, `server/database.js`) reveals a transitional codebase mixing three eras of the business:
1. **Legacy Freelance / Agency Skill-Selling Era (`Site v1`):** Fixed-price skill tiers (`Video Editing`, `Web Development`, etc.), `PackageProjectModal` (for-sale skill packages, FAQs, instant Razorpay package purchase), standalone legacy `Services`, `Pricing`, `Process`, `Testimonials` routes, `SkillManager.jsx`, `PricingManager.jsx`, and hardcoded `SERVICES` + review counts inside `ClientPortal.jsx`.
2. **Transitional Redesign (`Site v2`):** Interactive Three.js 3D division scenes (`SoftwareStackScene3D`, `ProductsScene3D`, `CreativeScene3D`, `AcademyScene3D`, etc.), `DivisionPage.jsx` interim static views for `/software-solutions`, `/hardware-technology`, `/creative-technology`, and `ProductsManager.jsx` for Assets Weber built products.
3. **Academy & Portals (`v2`):** Real MongoDB authentication (`users` with `role: 'team' | 'client' | 'learner'`), Razorpay order + HMAC-SHA256 verification (`server/index.js`), Google Drive + local chunked uploads (`/api/upload/chunk`), `courses`, `learning_progress`, `learner_profiles`, `projects`, `inquiries`, `portfolio_items`, and `products`.

---

## 2. WHAT CURRENTLY EXISTS (VERIFIED INVENTORY)

| Layer | File(s) | Current State |
|---|---|---|
| **Routing** | `src/routes.js`, `src/App.jsx` | Custom history router (`syncRoute`, `requestPage`). Currently routes `/`, `/software-solutions`, `/hardware-technology`, `/creative-technology`, `/products`, `/academy`, `/about`, `/solutions`, `/pricing`, `/services`, `/process`, `/testimonials`, `/contact`. `/work` currently returns `404`. |
| **Navbar & Footer** | `FuturisticNavbar.jsx`, `FuturisticFooter.jsx` | Navbar renders `Home`, `Software Tech`, `Hardware Tech`, `Creative Tech`, `Products`, `Academy`, `About`. Missing `Work` portfolio link; uses `/software-solutions` path instead of `/software-technology`. |
| **Divisions** | `src/data/divisions.js`, `DivisionPage.jsx` | `DivisionPage.jsx` is an interim static text page without per-division product catalogues, product detail views, or division-specific custom project quotation flows. Hardware and Creative share the exact same generic template. |
| **Products vs Work** | `ProductsPage.jsx`, `ProductsManager.jsx`, `PortfolioManager.jsx` | `products` collection exists with `division`, store links, UI video. `portfolio_items` exists with legacy `service`-based categories (`Video Editing`, etc.) and lacks full case-study fields (`slug`, `gallery`, `liveUrl`, `completionDate`, `published`) and `WorkPage.jsx`. |
| **Quotation / Enquiry** | `PackageProjectModal` in `src/App.jsx` (`L398`), `server/v2Routes.js` (`L377`) | `PackageProjectModal` forces legacy skill pills (`Web Development`, `App Development`, `Game Development`) and `AVAILABLE PACKAGES` UI on every "Start a Project" CTA. `inquiries` collection only stores flat fields (`name`, `email`, `phone`, `company`, `service`, `budget`, `description`) with no unique `AW-ENQ-...` ID, no division separation (`software` / `hardware` / `creative`), no hardware specs/components, no software stack/timeline, and no attachments or quotation workflow. |
| **Student Profile & Academy** | `LearnerProfilePage` in `src/App.jsx` (`L1177`), `AcademyPage.jsx` | `LearnerProfilePage` shows a legacy single-card form, counts completed courses only as an integer (`completedCourses: 0`), lacks Dedicated Completed Courses cards, Enrolments, Course Progress tracking, Certificates table/verification, and Learning History. Still contains copy saying *"purchase creative/software skills"*. |
| **Client Portal** | `src/components/ClientPortal.jsx` (`1222 lines`) | Contains hardcoded legacy `SERVICES` array (`342 reviews`, `Reel Pack`, etc.), displays *"Explore More Skills"* button, mixes orders & chat without dedicated `Quotations` (Approve/Reject), `Invoices`, `Payments`, `Deliverables`, `Profile`, and `Notifications` tabs. |
| **Admin Dashboard** | `src/components/dashboard/TeamDashboard.jsx` & `pages/*` | Has `DashboardOverview`, `ProductsManager`, `PortfolioManager`, `CourseManager`, `TestimonialManager`, `SkillManager` (legacy), `RequestCRM`, `CustomOrdersManager`, `MediaLibrary`, `SettingsPanel`. Missing dedicated **Clients CRM**, **Unified Enquiries & Quotations**, **Students & Certificates Management**, **Orders & Verified Payments**, **Division-split Products CMS**, and real DB overview charts. |
| **Backend Database** | `server/database.js`, `server/index.js`, `server/v2Routes.js` | Native MongoDB driver (`assetsweber` DB). Collections: `users`, `sessions`, `refresh_tokens`, `projects`, `project_files`, `project_messages`, `notifications`, `portfolio_items`, `testimonials`, `team_chat_messages`, `learner_profiles`, `courses`, `teachers`, `comments`, `subscriptions`, `mentorship_packages`, `mentorship_bookings`, `inquiries`, `site_settings`, `learner_projects`, `learning_progress`, `lesson_likes`, `pricing`, `skills`, `media`, `activities`, `client_chat_messages`, `products`. |

---

## 3. WHAT MUST BE REMOVED OR ARCHIVED (WITHOUT DESTROYING DATA)

### Remove from Active Frontend UX & Routes
1. **Old Quote Modal (`PackageProjectModal`):** Remove skill-package purchasing cards, tier selection, and "Target Skill / Discipline" UI from custom project enquiries.
2. **Legacy Skill-Selling UI & Copy:** Remove `"Explore More Skills"` / *"purchase creative/software skills"* in `ClientPortal.jsx` and `LearnerProfilePage`, remove hardcoded `SERVICES` array (`342 reviews`, etc.) in `ClientPortal.jsx`, and hide legacy `/services` & `/pricing` links from public navigation and footers.
3. **Outdated Admin UI Tabs:** Remove `SkillManager` and `PricingManager` from active `TeamDashboard` sidebar (replaced by **Products**, **Work**, **Enquiries & Quotations**, **Orders & Payments**, **Clients**, **Students**, **Academy**, **Settings**).
4. **Old Standalone Products-vs-Work Conflict:** `/products` stops serving as a generic top-level nav page and instead division-specific Product Catalogues live inside **Software Technology**, **Hardware Technology**, and **Creative Technology** (with shared detail route `/products/:id`), while **Work** (`/work`) becomes the dedicated completed-project Portfolio nav item!

### Preserved Intact in Database (Zero Data Loss)
- All `users` accounts (Admin/Team, Client, Learner/Student, dual-role accounts)
- All `projects`, `project_files`, `project_messages`, `notifications` (existing client orders, quote history, Razorpay payment IDs, receipts)
- All `courses`, `learning_progress`, `learner_profiles`, `comments` (historical student course progress & completion records)
- Legacy `pricing` and `skills` MongoDB collections remain untouched on disk as read-only historical archive.
- Razorpay `/api/payment/create-order` and HMAC-SHA256 `/api/payment/verify` cryptographic verification stay enforced on server.

---

## 4. MIGRATION & IMPLEMENTATION STRATEGY

1. **Database Safe Expansion (Additive Migrations Only):**
   - Extend `products` schema (`slug`, `logo`, `screenshots`, `techStack`, `pricingType`, `priceAmount`, `currency`, `plans`, `published`, `relatedWorkIds`, `subCategory`). Existing docs default cleanly via `productRow()`.
   - Upgrade `portfolio_items` (`Work`) schema (`slug`, `galleryImages`, `caseStudy`, `liveUrl`, `completionDate`, `projectStatus`, `published`, `featured`). Legacy items map seamlessly via normalized `portfolioRow()`.
   - Introduce **Unified Enquiry & Quotation** models (`enquiries` / expanded `inquiries` with `enquiryCode: AW-ENQ-...`, `division: 'software' | 'hardware' | 'creative'`, structured `details` JSON for software vs hardware vs creative fields, `attachments`, `assignedTo`, `convertedProjectId`; and `quotations` collection linked to `enquiryId`, `projectId`, `clientId`, line items, `status: 'Prepared' | 'Sent' | 'Approved' | 'Rejected'`).
   - Add **Academy Enrolments, Assignments & Certificates** collections (`enrolments`, `assignments`, `certificates` with unique `certificateCode: AW-CERT-...` + verification endpoint `/api/certificates/verify/:code`), **Invoices** (`invoices`), **Client CRM notes/status** on `users`/`client_profiles`, and **Audit Logs** (`audit_logs`).
2. **Backend API Consolidation (`server/v2Routes.js` & `server/database.js`):**
   - Add RBAC helper `requireRole('team' | 'admin')`, safe audit logging, pagination/filtering params, unified `/api/enquiries` + `/api/quotations`, `/api/products` division filtering & publish toggles, `/api/work` (aliased to `/api/portfolio` so CMS data stays intact), `/api/academy` enrolment/completion/certificate endpoints, `/api/clients`, `/api/orders`, and `/api/admin/overview` real-DB analytics.
3. **Incremental UI Replacement:**
   - Update navigation (`/`, `/software-technology`, `/hardware-technology`, `/creative-technology`, `/work`, `/academy`, `/about` + legacy aliases).
   - Build division landing pages + product catalog + product detail view + dedicated Software / Hardware / Creative custom project quotation flows.
   - Build editorial `WorkPage` with all 11 filters and full case study detail modal/view.
   - Rebuild Student Profile + Academy LMS enhancements (real backend-confirmed completed courses & verifiable certificates).
   - Rebuild Client Portal (multi-section SaaS workspace with Orders, Projects, Quotations Approve/Reject, Payments, Invoices, Deliverables, Chat, Profile, Notifications).
   - Rebuild Admin Dashboard with all 10 management modules and live database visualizations.
