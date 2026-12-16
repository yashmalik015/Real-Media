# DOCUMENTATION, PRODUCTION REQUIREMENTS & CURRENT LIMITATIONS

This document states honestly what is verified on this local development machine, what external cloud infrastructure is still needed for public production, and exact licensing/legal constraints for Assets Weber Creative Workspace.

---

## 1. Local Development Prototype vs. Production Cloud Scope

| Capability | Current Local Status | Production Cloud Requirement |
|---|---|---|
| Local DaVinci Resolve Inspection | **Completed & Verified** (`21.1.0`, `arm64`, `/Applications/DaVinci Resolve/DaVinci Resolve.app`) | Linux GPU VM/container image with Blackmagic official Linux installer |
| Resolve Adapter (`DaVinciResolveAdapter`) | **Implemented** (process detection, version/bundle inspection, `ResolvePython` state & brokered actions) | Runs inside each remote GPU workstation worker daemon |
| Application Registry & Session Lifecycle | **Implemented** in Express + MongoDB (`workspace_apps`, `workspace_sessions`, `workspace_projects`) | Same control plane + remote worker scheduler |
| Browser Streaming (Local Dev Prototype) | **Implemented** via authenticated WebSocket frame capture (`screencapture` / adaptive resolution & FPS) + Swift `CGEvent` keyboard/mouse input | Production **WebRTC** GPU hardware streamer (e.g. Selkies-GStreamer / Sunshine + NVENC + Opus audio) |
| Creative AI Agent (`ASSETS WEBER CREATIVE AGENT`) | **Architecture & State Inspection Implemented** via official Anthropic Messages API (`/v1/messages`, server-side `ANTHROPIC_API_KEY`) | Set `ANTHROPIC_API_KEY` + `ANTHROPIC_MODEL` on backend environment; tune multi-step workflow confirmations |
| Admin Integration Registry | **Implemented** inside Team Dashboard (without exposing private secrets/keys) | Add cloud node pool & image provisioning webhooks once GPU provider is chosen |

---

## 2. Explicit Technical Limitations (Current Local Stage D Prototype)

1. **Single-Host Local Prototype (Not Multi-User Production):**
   - The local macOS provider drives the developer's single desktop display. Two users cannot simultaneously stream separate independent DaVinci Resolve GUI windows on one local Mac login session.
   - Therefore, local macOS streaming (`LocalMacDevWorkstationProvider`) is restricted to localhost / explicit dev enablement (`WORKSPACE_ALLOW_LOCAL_DEV !== 'false'` locally) and **must not** be enabled as a multi-tenant public host on Hostinger.
2. **External Scripting Preference Requirement in Resolve:**
   - DaVinci Resolve (`ResolvePython` / `DaVinciResolveScript`) only accepts external script connections when **DaVinci Resolve -> Preferences -> System -> General -> External scripting using** is set to **Local** (or **Network**), AND requires DaVinci Resolve Studio for external network scripting (`IsStudio()`).
   - If set to `None` or if Resolve Free limits an API call, `getApplicationState()` reports `scriptingAvailable: false` honestly with actionable instructions instead of failing silently.
3. **macOS TCC Permissions:**
   - Capturing the Mac display (`screencapture`) and injecting keyboard/mouse input (`CGEvent`) during Stage D local development requires macOS **Screen Recording** and **Accessibility** permission granted to the terminal / Node host process. When blocked, the local bridge surfaces a structured permission status message rather than crashing or faking frames.
4. **Audio Streaming & True WebRTC:**
   - macOS headless `screencapture` prototype streams desktop video frames over Socket.IO; interactive system audio forwarding + sub-frame WebRTC NVENC encoding require the Linux GPU workstation streaming worker (Selkies-GStreamer / PulseAudio / PipeWire).
5. **AI Autonomous Editing Scope:**
   - In v1, the Creative Agent inspects real project files + Resolve state via `DaVinciResolveAdapter`, drafts executable action plans, executes safe brokered Resolve API calls, and gates destructive operations behind user confirmation. Complex creative judgment steps still require user review via the live streamed desktop.

---

## 3. Production Cloud Workstation Requirements (Missing Infrastructure)

Before opening `/creative-workspace` to public paid customers on `assetsweber.com`:

1. **GPU Cloud Provider & Region** (AWS G5/G6, RunPod/Lambda/Vast Dedicated GPU VM, CoreWeave, GCP L4, etc. — **not provisioned yet pending explicit approval**):
   - OS: Rocky Linux 8/9 or Ubuntu 22.04/24.04 x86_64 with NVIDIA proprietary driver + CUDA/OpenCL/Vulkan.
   - Minimum per-session spec: 8+ vCPU, 32 GB RAM (64 GB recommended for 4K Fusion), 16 GB+ VRAM GPU (NVIDIA L4 / RTX A4000 / A5000), fast NVMe scratch (`/tmp/resolve-cache`), persistent NFS/S3-backed user project volume.
2. **Official Blackmagic Design Cloud Workstation Installer:**
   - Download official Linux x86_64 **DaVinci Resolve Studio** installer from Blackmagic Design Support for baking into the workstation golden image.
3. **WebRTC Workstation Agent Sidecar:**
   - Deploy `workstation-agent` + Selkies-GStreamer inside the GPU VM, bound strictly to private VPC / mTLS + short-lived Assets Weber session tokens.
4. **Environment Secrets Required (Backend Only):**
   - `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` (e.g. `claude-sonnet-4-20250514` or latest Claude Platform API model).
   - Cloud provider API token (`WORKSPACE_CLOUD_PROVIDER`, `WORKSPACE_WORKER_SECRET`).

---

## 4. DaVinci Resolve Licensing & SaaS Compliance Notes

- Notice inspected locally: `/Library/Application Support/Blackmagic Design/DaVinci Resolve/.license/blackmagic.lic` and `DaVinciResolve.mcpb` carry proprietary Blackmagic Design copyright terms.
- Blackmagic Design's DaVinci Resolve license restricts copying/redistributing application binaries and governs virtualized / hosted / commercial SaaS deployments.
- **Architectural Enforcement Planned & Implemented:**
  - **1-to-1 Session Isolation:** One active Resolve instance per dedicated workstation/VM and one authenticated user session at a time (`session_mode: 'dedicated_single_user'`). No shared simultaneous UI sessions across multiple customers.
  - **Activation Integrity:** License keys/dongles/cloud licenses are never exposed to client browsers or stored in frontend code; license checks only read status flags.
  - **Legal Review Required Before Public Paid SaaS Launch:** Assets Weber must confirm appropriate Blackmagic Design commercial / multi-seat Studio licensing or cloud/partner authorization before billing external end-users for hosted Resolve access.
