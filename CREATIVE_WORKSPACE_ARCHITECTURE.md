# ASSETS WEBER CREATIVE WORKSPACE — TECHNICAL ARCHITECTURE

**Platform:** `assetsweber.com`  
**Route:** `/creative-workspace`  
**First Software Integration:** Blackmagic Design DaVinci Resolve (`21.1.0`, inspected locally at `/Applications/DaVinci Resolve/DaVinci Resolve.app`)

---

## 1. Executive Purpose

Assets Weber Creative Workspace enables users—even on low-end laptops or Chromebooks—to operate real desktop creative applications executing on dedicated GPU workstations directly inside the browser.

This architecture does **not** re-implement desktop software in React, bundle proprietary software binaries into web assets, or fake application views with prerecorded video. Heavy compute (decoding, timeline playback, Fusion compositing, color grading, and export rendering) executes exclusively on the remote workstation while the browser receives a live remote desktop display and transmits authenticated keyboard/mouse/scroll input.

---

## 2. Five-Layer Modular System

```
┌─────────────────────────────────────────────────────────────────────────┐
│ A. BROWSER CLIENT (/creative-workspace)                                 │
│    • Chrome Web Store-style App Registry (DaVinci Resolve v1)           │
│    • Left Panel: Installed / Available Apps, Running Sessions, Projects │
│    • Center Viewport: Live Desktop Display + Keyboard/Mouse/Clipboard   │
│    • Right Panel: Assets Weber Creative Agent (Claude API UI)           │
│    • Top Bar: Session State, Latency/FPS, Resolution, Save, Fullscreen  │
└───────────────────────────────▲───────────────────────▲─────────────────┘
                                │ WSS + Auth Token      │ HTTPS REST
┌───────────────────────────────▼───────────────────────▼─────────────────┐
│ B. ASSETS WEBER CONTROL PLANE (Express + MongoDB)                       │
│    • Workspace Registry (`workspace_apps`)                              │
│    • Session Lifecycle Manager (`workspace_sessions`)                   │
│    • Per-User Isolated Project & Media Index (`workspace_projects`)     │
│    • Restricted Action Broker & Audit Log (`workspace_agent_logs`)      │
│    • Anthropic Claude Proxy (`CREATIVE AGENT` — key stays server-side)  │
└───────────────────────────────▲─────────────────────────────────────────┘
                                │ Internal RPC / Workstation Token
┌───────────────────────────────▼─────────────────────────────────────────┐
│ C. WORKSTATION PROVIDER ABSTRACTION (`workstationProvider.js`)          │
│    • Interface: allocate(), getReadiness(), startApp(), stopSession(),  │
│      suspendSession(), resumeSession(), release()                       │
│    • Dev Provider: LocalMacDevWorkstationProvider (dev/localhost only)  │
│    • Cloud Provider: LinuxGPUCloudWorkstationProvider (Selkies/GStreamer│
│      + Sunshine/Moonlight or NICE DCV WebRTC; ready for vendor binding) │
└───────────────────────────────▲─────────────────────────────────────────┘
                                │ Local Loopback / Private VPC
┌───────────────────────────────▼─────────────────────────────────────────┐
│ D. APPLICATION ADAPTER LAYER (`adapters/DaVinciResolveAdapter.js`)      │
│    • Installation, binary & version inspection                          │
│    • Lifecycle launch / process health / graceful close                 │
│    • ResolvePython (`fuscript` / `DaVinciResolveScript`) bridge         │
│    • OS-level accessibility / input fallback only when API lacks action │
└───────────────────────────────▲─────────────────────────────────────────┘
                                │
┌───────────────────────────────▼─────────────────────────────────────────┐
│ E. PERSISTENT USER STORAGE & EPHEMERAL SCRATCH SEPARATION               │
│    • Persistent per-user workspace root: `workspaces/<userId>/...`      │
│      (projects, `.drp` exports, uploaded source media, final renders)   │
│    • Remote scratch/cache (`/tmp` / Resolve CacheClip) stays local to   │
│      workstation NVMe and is not treated as durable backup storage      │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Application Registry & Install Lifecycle

Inspired by a software marketplace / Chrome Web Store model inside Creative Workspace:

- **Application States:** `not_installed`, `installing`, `installed`, `ready`, `running`, `suspended`, `error`.
- **Actions:** `INSTALL TO WORKSPACE`, `LAUNCH APPLICATION`, `RESUME SESSION`, `STOP SESSION`.
- **Crucial Semantics:** "Install to Workspace" provisions/verifies the software inside the user's assigned remote workstation image or persistent volume—it never downloads desktop binaries into Chrome.
- **v1 Catalogue Scope:** Only **DaVinci Resolve** is exposed as integrated. Other creative apps are intentionally withheld until real adapters exist.

---

## 4. Browser Streaming Architecture (Dev Prototype vs Production Cloud)

### Target Production Stack (Remote GPU Workstation)
- **Preferred Transport:** Low-latency **WebRTC** over WSS signaling (`DTLS-SRTP` encrypted media, `<60ms` LAN/regional latency target, dynamic adaptive bitrate, H.264/HEVC NVENC hardware encode on workstation GPU, Opus audio forwarding, DataChannel keyboard/mouse/clipboard).
- **Recommended Cloud Stack:** Linux headless X11/Wayland container/VM with NVIDIA L4/RTX A4000+ GPU + **Selkies-GStreamer** (open-source WebRTC desktop streamer) or **Sunshine / NICE DCV** behind a short-lived authenticated WebSocket reverse proxy.
- **Security Invariant:** Workstation VNC/RDP/WebRTC signaling ports are **never** exposed directly on public IPs. Clients connect strictly through Assets Weber session-authenticated signaling/relay tokens scoped to `session.userId`.

### Local Development Prototype (macOS Stage D)
- Bound strictly to loopback (`127.0.0.1` / authenticated team-or-user session on dev server) to validate real browser interaction with `/Applications/DaVinci Resolve/DaVinci Resolve.app` on the developer's Mac.
- Uses **Socket.IO authenticated binary display stream** (`screencapture -x` window/display JPEG frames at configurable resolution & adaptive frame rate, changing FPS/quality smoothly) paired with a local **Swift CoreGraphics (`CGEvent`) input helper** for real mouse move, left/right click, double-click, scroll wheel, key events, shortcuts, and Resolve window inspection.
- **Never** treated as a multi-user production server; disabled automatically if `WORKSPACE_ALLOW_LOCAL_DEV !== 'true'` in non-local production deployments.

---

## 5. Persistent Storage & Multi-Tenant Isolation

- Every project, uploaded source clip, `.drp` project export, and rendered deliverable is scoped under `userId` (`workspaces/<userId>/projects/<projectId>/...`) with strict path-traversal prevention and ownership checks on every route.
- Google Drive / cloud bucket sync hooks reuse Assets Weber's existing storage pipeline so exports remain downloadable even after a workstation instance terminates.

---

## 6. Creative AI Agent (`ASSETS WEBER CREATIVE AGENT`)

- **LLM Provider:** Official Anthropic Messages API (`ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, server-side only).
- **Execution Loop:**
  1. Read user prompt -> inspect isolated project files & live `DaVinciResolveAdapter` state (running status, active project, page, timeline, media pool).
  2. Build structured step plan (separating deterministic `DaVinciResolveScript` calls from GUI-assisted actions).
  3. Require explicit user confirmation via the UI before destructive operations (deleting media/projects, overwriting exports, closing unsaved projects).
  4. Record every prompt, token/cost estimate, planned step, and broker execution result in `workspace_agent_logs`.
