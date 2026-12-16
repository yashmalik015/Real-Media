# AW LOCAL AGENT — SECURITY & USER CONTROL SPECIFICATION

Because AW Local Agent controls privileged native software and local project directories on the user's computer, strict boundaries are enforced across every layer.

---

## 1. Zero Unrestricted Shell Access
- Gemini / backend orchestration can **never** emit arbitrary bash commands or arbitrary raw `eval()`/`os.system()` calls for execution on the user's machine.
- All communication between browser and `AW Local Agent` uses **strictly typed, allowlisted adapter actions** with validated JSON parameters (e.g., `create_modern_commercial_building`, `import_asset`, `add_mesh_object`, `set_camera`, `render_preview`, `save_project`, `capture_screenshot`).

## 2. Explicit Pairing & Loopback Token Isolation
- `AW Local Agent` binds exclusively to `127.0.0.1` (never `0.0.0.0`), preventing network access from external hosts.
- Pairing requires an authenticated Assets Weber user to either generate a one-time pairing code (`AWP-XXXXXX`, 15-minute TTL) or bind a cryptographically random `awagent_` token saved locally with `0600` POSIX permissions at `~/.assetsweber/local_agent.json`.
- CORS `Origin` validation strictly restricts browser requests to verified Assets Weber domains (`https://assetsweber.com`, `http://localhost:*`, `http://127.0.0.1:*`).
- Unpaired or mismatched tokens receive `401 Unauthorized`.

## 3. Approved Filesystem Boundaries
- Original user reference files uploaded to a project are copied/stored non-destructively inside `~/AW_Creative_Projects/<Project_Slug>/Input_Assets/` (or user-selected workspace root).
- Path traversal (`..`, symlinks escaping workspace root, system paths like `/System`, `/etc`, `/Applications`) is explicitly blocked on file writes, exports, and reads.
- Application installs in `/Applications/` are strictly **read-only targets**.

## 4. Approval Gates, Pause/Stop & Secrets Hygiene
- **Destructive Actions:** Overwriting existing deliverables, deleting assets, deleting projects, resetting scenes cleanly, or force-closing applications with unsaved state always pause in `awaiting_approval` until the user explicitly confirms in the UI.
- **Emergency Pause & Stop:** Every active agent job polls an atomic cancellation flag so the user can pause or terminate running background renders or queued operations immediately.
- **API Key Hygiene:** `GEMINI_API_KEY` lives strictly in backend environment secrets (`process.env.GEMINI_API_KEY`). Keys pasted into chat or logs must be treated as compromised and rotated; zero secrets are stored in client source or logs.
