# ASSETS WEBER — REVISED VISUAL & ARCHITECTURE PLAN

## 1. Audit of Current Implementation Gaps

1. **Monochromatic Black + Red Visual Exhaustion**
   - `awDesignSystem.css`, `ComputationalCore3D.js`, `AINeuralCore3D.js`, `AWPrimitives.jsx`, `CodeToAppShowcase.jsx`, `CapabilitiesDivisions.jsx`, and `SoftwareProductsSection.jsx` relied almost exclusively on `#FF174F` accents over `#050505` / `#111116`.
   - **Fix:** Establish a domain-mapped multi-accent system while keeping `#FF174F` as a controlled brand signature:
     - **Hardware / Infrastructure:** Metallic silver (`#D4DAE6`), graphite (`#252936`), electric blue (`#3478F6`), cyan (`#00D5FF`).
     - **Software Engineering:** Electric blue (`#3478F6`), cyan (`#00D5FF`), clean white (`#FFFFFF`).
     - **AI & Automation:** Purple (`#9164FF`), violet (`#B56BFF`), cyan (`#00D5FF`), automation green (`#45D483`).
     - **Creative Technology & Gaming:** Warm orange (`#FF963D`), purple (`#9164FF`), electric blue (`#3478F6`), controlled brand red (`#FF174F`).
     - **Academy & Coding Lab:** Cyan (`#00D5FF`), terminal green (`#45D483`), purple (`#9164FF`).

2. **Generic 3D Central Sphere (`ComputationalCore3D.js`)**
   - The previous hero rendered a faceted icosahedron sphere inside two orbital torus rings.
   - **Fix:** Replace with **exploded PC workstation hardware & software assemblies** plus bespoke 3D scenes per section:
     - **Hero (`HeroWorkstation3D.js`):** Exploded PCB motherboard, CPU silicon processor over socket, dual/triple-fan metallic GPU graphics card, twin RAM DIMM sticks, translucent glass laptop with live code/UI screen texture, and multi-colored circuit conduits reacting to mouse parallax and scroll separation.
     - **Software Architecture (`SoftwareArchitecture3D.js`):** Cloud server blade, database cylinders, API nodes, and floating code/UI window assembly (`Solutions`).
     - **AI Neural Matrix (`AINeuralCore3D.js` upgraded):** Multi-layer TPU/NPU compute wafer matrix with directional synaptic waveguides in purple/cyan/green (`AI & Automation`).
     - **Creative Studio (`CreativeStudio3D.js`):** Cinema camera with coated glass optical lens, floating color-coded NLE editing timeline clips, and 3D game controller (`Creative Technology`).
     - **Academy Lab (`AcademyLab3D.js`):** CNC-styled mechanical keyboard (`InstancedMesh` keycaps) with dual floating IDE code + preview glass panes (`Academy`).

3. **Uniform Animation Patterns**
   - Sections lacked distinct directional choreography.
   - **Fix:** Implement per-section GSAP `ScrollTrigger` entrances wrapped in `gsap.matchMedia()` for reduced-motion compliance:
     - Hero pointer parallax + scroll Z-separation camera drift.
     - Horizontal opposing sweeps (`x: -64` / `x: 64` + 3D tilt) for Solutions & Creative Tech.
     - Vertical stack assembly (`y: 48` / `y: -40`) for Products & Academy.
     - Pinned 6-stage Code-to-Application transformation with multi-chromatic blueprint previews.

4. **Navbar Scroll-to-Section Behavior vs True Pages**
   - `FuturisticNavbar.jsx` invoked `onScrollSection()` -> `scrollIntoView()` instead of navigating to separate URLs.
   - **Fix:** Update `src/App.jsx` routing (`window.history.pushState` + `popstate`) and `FuturisticNavbar.jsx` so every nav link routes directly to its own URL and page component:
     - `/` → Homepage (10-section complete overview with contextual CTAs to internal pages)
     - `/solutions` → Dedicated `SolutionsPage`
     - `/industries` → Dedicated `IndustriesPage`
     - `/products` → Dedicated `ProductsPage`
     - `/academy` → Dedicated `AcademyPage` (integrating real `LearningPage` & course deep links)
     - `/work` → Dedicated `WorkPage` (integrating real `FuturisticPortfolio` archive & Drive video player)
     - `/about` → Dedicated `AboutPage`
     - `/contact` → Dedicated `ContactPage` (integrating real `CommandCenterContact`)
   - Preserve legacy URLs (`/services`, `/services/:slug`, `/learning`, `/courses`, `/portfolio`, `?page=...`, `/pricing`, `/process`, `/testimonials`, `/client-portal`, `/team`, `/profile`).

## 2. Execution Plan

1. Upgrade `awDesignSystem.css` and `AWPrimitives.jsx` with domain color accents (`blue`, `cyan`, `purple`, `green`, `orange`, `red`, `silver`).
2. Build procedural PBR textures (`textures.js`) and all 5 distinct 3D scene modules (`HeroWorkstation3D.js`, `SoftwareArchitecture3D.js`, `AINeuralCore3D.js`, `CreativeStudio3D.js`, `AcademyLab3D.js`) + lazy canvas wrappers.
3. Implement clean URL routing in `App.jsx` and rewrite `FuturisticNavbar.jsx` for true multi-page routing.
4. Build the 7 distinct internal pages (`SolutionsPage`, `IndustriesPage`, `ProductsPage`, `AcademyPage`, `WorkPage`, `AboutPage`, `ContactPage`).
5. Rebuild the 10-section homepage with directional GSAP ScrollTrigger storytelling and distinct visual identities per section.
6. Run ESLint, Vite build, and complete desktop + mobile live browser inspection.
