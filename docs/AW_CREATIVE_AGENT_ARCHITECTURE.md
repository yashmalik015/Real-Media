# AW CREATIVE AGENT — SYSTEM ARCHITECTURE
## AI-Powered Creative Software Automation Platform

**Platform:** Assets Weber (`https://assetsweber.com/creative-workspace`)  
**Primary Interface Mode:** `AW Creative Agent` (embedded cleanly alongside existing Assets Weber Workspace & Auth)

---

## 1. Core Design Philosophy

AW Creative Agent is an **AI creative orchestration platform that controls real native desktop applications installed on the user's computer**. It is NOT a browser toy replacement for Blender or DaVinci Resolve:

- **Final deliverables are genuine editable native project files** (`.blend`, Resolve project DB / `.drp`, future `.prproj`, `.aep`, `.hip`) that open directly inside the original desktop software alongside rendered previews (`.png`, `.mp4`) and a portable project manifest.
- **Computational processing executes on the user's own hardware** (e.g., Apple Silicon Metal GPU / multi-core CPU in Blender 5.3.0 & DaVinci Resolve 21.1.0).

---

## 2. Three-Tier Architecture

### Tier A: AW Creative Workspace (`src/components/aw/pages/CreativeWorkspacePage.jsx`)
- Integrated into existing Assets Weber auth (`JWT` / `requireAuth`) and dark visual identity (`#050505`, `#0A0A0D`, `#FF174F`).
- 3-column studio workspace:
  - **Left Sidebar:** `+ New Project`, Recent Projects, Installed & Supported Applications (`Blender`, `DaVinci Resolve`, `Premiere Pro`, `After Effects`, `Houdini`), Connected Computers / Local Agent Pairing, Local Project Assets, Settings.
  - **Center Workspace:** Natural-language agent conversation + follow-ups, multi-file upload/reference bin (`images`, `videos`, `audio`, `3D models`, `documents`), live execution steps, real rendered previews/screenshots from native apps, Pause/Stop controls, and destructive approval prompts.
  - **Right Panel:** Selected application + version, connection status, project folder manifest (`AW_Creative_Projects/<Project>/`), live Task Plan, Execution Log (completed vs failed operations), and Output Deliverables (`.blend`, `.png`, etc.).

### Tier B: AW Local Agent (`local_agent/`)
- Standalone Python desktop companion binding strictly to `127.0.0.1:4949` on macOS Apple Silicon (architected with pluggable OS abstractions for future Windows support).
- Manages strictly scoped local project folders:
  ```text
  ~/AW_Creative_Projects/
    <Project_Slug>/
      Input_Assets/
      Working_Files/
      Generated_Assets/
      Native_Projects/
      Exports/
      Previews/
      Logs/
      manifest.json
  ```
- Inspects installed applications cleanly, dispatches strictly typed allowlisted adapter operations (no raw shell execution from LLM output), captures real screenshots/renders, verifies deliverable files exist before returning success, and enforces Pause / Emergency Stop + explicit confirmation gates for destructive actions.

### Tier C: AW AI Orchestration Backend (`server/workspace/`)
- Hosted on Hostinger / Express + MongoDB.
- Reads `GEMINI_API_KEY` (never exposed in client bundles, logs, or repository) and calls Gemini (`gemini-2.5-flash` configurable via `GEMINI_MODEL`).
- Validates Gemini tool selection against documented JSON schemas for each software adapter.
- Drives the inspect → plan → execute → verify state loop across multi-turn workflows and records full audit telemetry (`workspace_agent_logs`).
