# ASSETS WEBER — CREATIVE WORKSPACE ARCHITECTURE
## Local Native DaVinci Resolve Execution + Paired Companion Connector

**Platform:** https://assetsweber.com  
**Workspace Entry Route:** `/creative-workspace`  
**First Integrated Application:** **Blackmagic Design DaVinci Resolve** (Local User Computer)

---

## 1. Fundamental Architectural Correction (No Replacement Editor / No Cloud GPU Streaming)

Assets Weber Creative Workspace connects a user's logged-in browser session to **their own locally installed native creative software** running on **their own computer**.

- **We DO NOT build or simulate a video editor inside React.**
- **We DO NOT install DaVinci Resolve on Hostinger.**
- **We DO NOT stream remote cloud GPU desktops.**

### Division of Responsibilities

| Component | Host / Owner | Responsibilities |
|---|---|---|
| **Blackmagic Design DaVinci Resolve** | **User's Computer** | Executes 100% natively using the user's CPU, GPU (Apple Metal / NVIDIA / AMD), RAM, and local disks. |
| **Assets Weber Creative Connector** | **User's Computer** (`127.0.0.1:4848`) | Lightweight macOS companion (`aw_connector.py` + Swift `aw_window_helper`). Detects Resolve, launches/focuses Resolve, runs official `DaVinciResolveScript` commands, captures only Resolve's local window (with Screen Recording permission), and forwards approved mouse/keyboard input (with Accessibility permission). |
| **Assets Weber Web Interface** | **User's Browser** | Renders `/creative-workspace`, manages multi-device pairing tokens, talks over `127.0.0.1` loopback directly to the user's own paired connector, displays live Resolve window & connection telemetry, and relays Claude AI plans. |
| **Hostinger Control Plane** | **Hostinger Server + MongoDB** | Serves SPA assets, handles user JWT authentication, stores per-user connector pairing tokens (`workspace_connectors`), proxies Anthropic Claude API (`ANTHROPIC_API_KEY` stays strictly server-side), and audits agent action confirmations (`workspace_agent_logs`). |

---

## 2. Multi-User Security & Pairing Isolation

Because Assets Weber serves many independent customers while DaVinci Resolve runs locally on each customer's own computer:

1. **Strict Account Pairing (`workspace_connectors`):**
   - A logged-in user generates a short-lived one-time pairing code (`AWP-XXXXXX`) in `/creative-workspace` (`POST /api/workspace/connector/pairing-code`).
   - The user pastes or passes that pairing code when starting the **Assets Weber Creative Connector** on their Mac (`python3 connector/macos/aw_connector.py --pair AWP-XXXXXX --server https://assetsweber.com`).
   - The backend verifies the pairing code, binds a cryptographically random `connectorSecret` strictly to that `userId` and device name, and expires the pairing code immediately.
   - Alternatively, for single-machine local workflows, the connector verifies an authenticated user's session token directly against `GET /api/workspace/connector/list`.
2. **Loopback Token Verification:**
   - Every command from `/creative-workspace` -> `http://127.0.0.1:4848` includes `X-AW-Connector-Token`.
   - The local connector rejects requests from unauthenticated origins or mismatched tokens (`401 Unauthorized`).
   - No user can ever access or control another user's local DaVinci Resolve instance; all connections bind exclusively to `127.0.0.1` on each user's local machine.
3. **Hostinger Never Receives Footage or Application Binaries:**
   - Source video, Resolve `.drp`/database files, caches, and rendered exports remain strictly on the user's local storage.
   - Resolve binaries are never copied to Hostinger or Git.

---

## 3. Local Browser Display & Input Loopback Architecture

- **When macOS Screen Recording + Accessibility permissions are granted to Terminal / Connector binary:**
  - `aw_window_helper` locates the exact `DaVinci Resolve` CGWindowID via `CGWindowListCopyWindowInfo`.
  - Captures JPEG frames of that specific window locally (`CGWindowListCreateImage` / `ScreenCaptureKit` helper) over authenticated loopback (`http://127.0.0.1:4848/api/local/screen`) directly into the browser stage at interactive frame rates (with fullscreen mode).
  - Forwards mouse clicks, drags, wheel scrolls, and keyboard shortcuts from the browser canvas to exact transformed window coordinates via `CGEvent` (Accessibility permission required).
- **When macOS Permissions Are Not Yet Granted (Or User Prefers Native Monitor):**
  - The connector honestly reports `{ screenRecordingGranted: false, accessibilityGranted: false }`.
  - Browser embedding never fakes a video player or fake UI screenshot; instead, the user gets **Native Window Mode** (**Launch & Focus DaVinci Resolve on macOS**) plus **Direct Scripting Automation** and **Claude Creative Agent**, alongside clear macOS System Settings steps to enable permissions.

---

## 4. Claude Creative Agent Execution & Verification Pipeline

1. User asks Claude in `/creative-workspace`: *"Create a project 'Launch Cut', switch to Edit page, and tell me what's in my Media Pool."*
2. Browser queries `http://127.0.0.1:4848/api/local/state` for the live real Resolve state (`installed`, `version`, `running`, `externalScriptingAvailable`, `activePage`, `currentProject`, `projects`, `mediaPoolCount`, `timeline`, `renderJobs`).
3. Browser sends the prompt + live Resolve state snapshot to `POST /api/workspace/agent/message` on Hostinger.
4. Backend calls Anthropic Claude (`ANTHROPIC_API_KEY`) strictly server-side, producing a structured plan + allowlisted operations (`safeOperations` vs `pendingConfirmations`).
5. **Client Browser -> Local Connector** executes approved operations on the user's real DaVinci Resolve instance via `http://127.0.0.1:4848/api/local/execute`.
6. **Connector verifies** actual Resolve return values & post-action state, reports back to `POST /api/workspace/agent/confirm`, and displays honest outcome status in the UI.
7. Destructive operations (`delete_project`, `overwrite_render`, `remove_media_pool_clips`, `quit_resolve`) always stop for explicit user confirmation before the connector runs them.
