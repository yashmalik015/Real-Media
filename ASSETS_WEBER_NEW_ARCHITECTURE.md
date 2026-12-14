# ASSETS WEBER — NEW PLATFORM ARCHITECTURE SPECIFICATION

**Date:** 2026-12-14  
**Platform:** https://assetsweber.com

---

## 1. NAVIGATION & PUBLIC PAGE HIERARCHY

### Primary Navigation Bar (`FuturisticNavbar.jsx`)
1. **Home** → `/`
2. **Software Technology** → `/software-technology` *(legacy alias: `/software-solutions`, `/solutions`)*
3. **Hardware Technology** → `/hardware-technology`
4. **Creative Technology** → `/creative-technology`
5. **Work** → `/work` *(legacy alias: `/portfolio`)*
6. **Academy** → `/academy` *(legacy aliases: `/learning`, `/courses`)*
7. **About** → `/about`

Right-side Utility Actions:
- Sound toggle
- Account / Portal switcher (`Client Portal`, `Student Portal`, `Team / Admin`) or `Login`
- `Start a Project` CTA → opens Unified Division Selector (`/start-project` or quotation launcher for Software, Hardware, or Creative project briefs)

### Sub-Routes & Detail Views
- **Product Detail View:** `/products/:id` (renders Software, Hardware, or Creative product details cleanly with screenshots, UI demo video, features, tech stack, pricing/plans, status, Purchase/Enquiry CTA, and related `Work` projects)
- **Work Case Study View:** `/work/:id` (renders completed project gallery, video demo, case study narrative, technologies/tools, completion date, status, live link)
- **Certificate Verification:** `/academy?cert=AW-CERT-...` or `GET /api/certificates/verify/:code`
- **Portals:** `/client-portal`, `/profile` (Student Profile), `/team` (Unified Admin Dashboard)

---

## 2. THREE ARCHITECTURAL PRINCIPLES

1. **Work ≠ Products:**
   - `portfolio_items` (**Work**) represents completed client/studio work (`slug`, `title`, `coverImage`, `category`, `shortDescription`, `caseStudy`, `technologies`, `galleryImages`, `liveUrl`, `videoUrl`, `completionDate`, `projectStatus`, `published`).
   - `products` (**Products**) represents software, hardware, and creative products built and offered by Assets Weber (`id`, `slug`, `name`, `division: 'software' | 'hardware' | 'creative'`, `category`, `logo`, `thumbnail`, `screenshots`, `videoUrl`, `tagline`, `description`, `features`, `techStack`, `pricingType`, `price`, `plans`, `status`, `published`, `specs`, `docsUrl`, `productUrl`, `appStoreUrl`, `playStoreUrl`, `relatedWorkIds`).
2. **One Enquiry Engine, Different Project Types:**
   - Separate frontend quotation UIs tailored specifically for:
     - **Software Technology Custom Project:** Project type (`Website`, `Web Application`, `Mobile App`, `SaaS`, `AI`, `LLM`, `Automation`, `Other`), client info, title, description, required features, preferred tech, estimated budget, expected timeline, reference links, attachments, additional requirements.
     - **Hardware Technology Custom Project:** Hardware category, client info, project concept, intended application, technical specifications, required components, estimated budget, expected timeline, reference images/documents, additional requirements.
     - **Creative Technology Custom Project:** Creative track (Games / Visual Workspace / 3D / VFX / Video), client info, title, concept, deliverables, budget, timeline, reference links/files.
   - Single backend engine (`enquiries` collection + `POST /api/enquiries`, `/api/enquiries/:id`, `/api/quotations`) assigning `AW-ENQ-YYYYMMDD-XXXX`, storing uploaded attachments, triggering notifications, enabling Admin review, team assignment, quotation preparation, and one-click conversion into an active `project`.
3. **One Admin, Separate Management Modules:**
   - Single `/team` SaaS Admin Dashboard housing dedicated modules:
     - `overview` (Real DB KPIs + SVG analytics charts)
     - `clients` (CRM, status: `New | Active | Inactive | VIP`, notes, team assignment, orders/projects/quotations/payments view)
     - `enquiries` (Unified inbox for Software / Hardware / Creative / General + Quotation builder + Convert to Project)
     - `projects` (Software / Hardware / Creative project tracking across `New Enquiry → Under Review → Quotation Prepared → Awaiting Approval → Approved → In Progress → Review → Completed → Cancelled`)
     - `orders` (Orders, Payments with Razorpay verification status, Invoices)
     - `products` (Sub-tabs for **Software Products**, **Hardware Products**, **Creative Products**, publish/unpublish/archive)
     - `work` (Portfolio & Case Studies across 11 categories, publish/unpublish)
     - `students` (Profiles, enrolments, progress %, completed courses verification, certificates issue/revoke, internal notes)
     - `academy` (Courses, modules, lessons, assignments, enrolments, certificates)
     - `settings` (Profile, team & RBAC roles, website/payment/division settings, audit logs)

---

## 3. DATABASE COLLECTIONS & RELATIONSHIPS

| Collection | Key Fields & Relationships |
|---|---|
| `users` | `id`, `email`, `name`, `phone`, `role` (`'team' \| 'client' \| 'learner'`), `roles[]`, `client_status` (`'New' \| 'Active' \| 'Inactive' \| 'VIP'`), `assigned_team_id`, `internal_notes`, `avatar` |
| `products` | `id`, `slug`, `name`, `division` (`'software' \| 'hardware' \| 'creative'`), `category`, `sub_group` (`'games' \| 'visual-workspace' \| null`), `logo`, `thumbnail`, `screenshots[]`, `video_url`, `tagline`, `description`, `features[]`, `tech_stack[]`, `specs[]`, `docs_url`, `pricing_type`, `price`, `plans[]`, `status` (`'Live' \| 'Beta' \| 'In Development' \| 'Concept' \| 'Coming Soon' \| 'Archived'`), `published` (`boolean`), `related_work_ids[]` |
| `portfolio_items` | `id`, `slug`, `title`, `category` (11 Work categories), `description`, `case_study`, `technologies[]`, `thumbnail`, `gallery_images[]`, `video_url`, `live_url`, `completion_date`, `project_status`, `published` (`boolean`), `featured` (`boolean`) |
| `inquiries` | `id`, `enquiry_code` (`AW-ENQ-...`), `division` (`'software' \| 'hardware' \| 'creative' \| 'general'`), `project_type`, `user_id`, `name`, `email`, `phone`, `company`, `title`, `description`, `features[]`, `preferred_tech`, `specs`, `intended_application`, `components`, `budget`, `timeline`, `reference_links[]`, `attachments[]`, `additional_notes`, `assigned_to`, `status` (`'New Enquiry' \| 'Under Review' \| 'Quotation Prepared' \| 'Awaiting Approval' \| 'Approved' \| 'In Progress' \| 'Review' \| 'Completed' \| 'Cancelled'`), `converted_project_id` |
| `quotations` | `id`, `quote_code` (`AW-QT-...`), `enquiry_id`, `project_id`, `client_id`, `client_email`, `division`, `title`, `scope_summary`, `items[]`, `total_amount`, `currency`, `timeline`, `notes`, `status` (`'Prepared' \| 'Sent' \| 'Approved' \| 'Rejected'`), `approved_at`, `rejected_at` |
| `projects` | `id`, `enquiry_id`, `enquiry_code`, `division`, `client_id`, `title`, `service`, `description`, `status` (normalized pipeline states), `total_amount`, `amount_paid`, `payment_status`, `assigned_to`, `deadline`, `delivery_link`, `deliverables[]`, `internal_notes` |
| `payments` / `invoices` | `id`, `invoice_number` (`AW-INV-...`), `order_id`, `project_id`, `client_id`, `amount`, `currency`, `method`, `razorpay_order_id`, `razorpay_payment_id`, `verified` (`boolean`), `status`, `issued_at`, `paid_at` |
| `courses` / `enrolments` / `learning_progress` / `certificates` / `assignments` | Structured course modules & lessons; explicit `enrolments` (`user_id`, `course_id`, `status`); `learning_progress` (`completed_lessons[]`, `completed_at`); `certificates` (`certificate_code: AW-CERT-...`, `user_id`, `course_id`, `verified: true`, `issued_at`, `instructor`); `assignments` (`course_id`, `title`, `instructions`, `due_info`, `submissions[]`) |
| `audit_logs` | `id`, `actor_id`, `actor_role`, `action`, `target_type`, `target_id`, `summary`, `created_at` |

---

## 4. API ROUTE ARCHITECTURE

- **Public Divisions, Catalog & Work:**
  - `GET /api/products/public?division=software|hardware|creative&category=...`
  - `GET /api/products/:idOrSlug`
  - `GET /api/work` & `GET /api/work/:idOrSlug` (with `/api/portfolio/public` compatibility)
- **Unified Enquiry & Quotation Engine:**
  - `POST /api/enquiries` (multipart/JSON, generates `AW-ENQ-...`, links/creates client user if signed in or tracks email, saves attachments)
  - `GET /api/enquiries` *(Admin/Team: filter/search by division/status)*
  - `PATCH /api/enquiries/:id` *(Admin/Team: status, assign team member, convert to project)*
  - `POST /api/quotations` & `GET /api/quotations` *(Client sees own quotations; Team sees all)*
  - `PATCH /api/quotations/:id/respond` *(Client Approve / Reject -> updates linked enquiry & project budget/status)*
- **Orders, Payments & Invoices:**
  - `POST /api/payment/create-order` & `POST /api/payment/verify` (strict server-side Razorpay HMAC-SHA256 verification; creates verified `invoices` record on verification success)
  - `GET /api/orders` & `GET /api/invoices` *(Client sees own, Team sees all)*
- **Academy, Student Profile & Certificates:**
  - `POST /api/academy/enrol` & `GET /api/academy/enrolments`
  - `POST /api/progress` (marks lesson complete; when 100% lessons completed + confirmed, updates completion status cleanly)
  - `GET /api/learner/profile` (returns profile, real enrolled courses + progress %, backend-verified `completedCoursesList`, `certificates`, `learningHistory`, `learnerProjects`)
  - `POST /api/academy/certificates` & `GET /api/certificates/verify/:code`
- **Admin Unified Endpoints:**
  - `GET /api/admin/overview` (real counts & time-series/category aggregates)
  - `GET /api/admin/clients` & `PATCH /api/admin/clients/:id`
  - `GET /api/admin/students` & `PATCH /api/admin/students/:id/enrolments`
  - `GET /api/admin/audit-logs` & `PATCH /api/admin/team/:id/role`
