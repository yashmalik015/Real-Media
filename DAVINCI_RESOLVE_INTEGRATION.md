# DAVINCI RESOLVE INTEGRATION SPECIFICATION

**Inspected Target:** `/Applications/DaVinci Resolve/DaVinci Resolve.app`  
**Inspection Date:** Observed directly on host during Stage A local audit.

---

## 1. Local Installation Inspection Findings

| Attribute | Observed Value |
|---|---|
| Bundle Path | `/Applications/DaVinci Resolve/DaVinci Resolve.app` (macOS `APPL` bundle) |
| Bundle Identifier | `com.blackmagic-design.DaVinciResolve` |
| Version (`CFBundleShortVersionString` / `CFBundleVersion`) | `21.1.0` (`21.1.00014`) |
| Minimum OS (`LSMinimumSystemVersion`) | macOS `15.0` |
| Host OS & Architecture | macOS `27.2` (`Build 26B123`), Apple Silicon (`arm64`) |
| Primary Executable | `/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/MacOS/Resolve` (~1.05 GB Mach-O universal binary: `x86_64` + `arm64`) |
| Edition / Licensing Artifacts | `.license/blackmagic.lic` present in `/Library/Application Support/Blackmagic Design/DaVinci Resolve/.license/`; `IsStudio()` API supported via Resolve Scripting |
| Embedded Python Runtime | `/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/Applications/ResolvePython` (**Python 3.14.4** with `DaVinciResolveScript` built-in) |
| Embedded LuaJIT Scripting Binary | `/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/Libraries/Fusion/fuscript` + `fusionscript.so` |
| Developer SDK Docs & Stubs | `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/` (`README.md`, `DaVinciResolveScript.pyi` 116 KB, `Examples/`, `Modules/`) |
| Workflow Integrations SDK | `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Workflow Integrations/` (`README.txt`, Electron/JS plugin hooks) |
| Document Associations | `.drp` (Project), `.drb` (Bin), `.drt` (Timeline), `.drfx` (Template), `.resolvedbkey` (Database Access) |
| Apple Events Entitlement Prompt | `NSAppleEventsUsageDescription`, `NSCameraUsageDescription`, `NSMicrophoneUsageDescription` |

### Key Portability Finding
A local macOS `.app` bundle **cannot** be copied onto a Linux/Windows GPU cloud node. Cloud deployment requires installing the **official Linux x86_64** (Rocky Linux 8/9 or Ubuntu with CUDA/NVENC) or **Windows x64** installer obtained directly from Blackmagic Design inside the golden workstation VM/container image. The macOS `.app` inspected here is strictly for Stage A–D local inspection and single-user dev testing.

---

## 2. Official Automation Capabilities (`DaVinciResolveScript` v21.1)

Confirmed present in `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/DaVinciResolveScript.pyi`:

- **Application & Version Control (`Resolve`):** `GetVersionString()`, `GetProductName()`, `IsStudio()`, `OpenPage(pageName)` (`media`, `cut`, `edit`, `fusion`, `color`, `fairlight`, `deliver`), `GetCurrentPage()`, `Quit()`.
- **Project Lifecycle (`ProjectManager`, `Project`):** `GetProjectListInCurrentFolder()`, `CreateProject()`, `LoadProject()`, `SaveProject()`, `ImportProject(.drp)`, `ExportProject(.drp)`, `GetCurrentTimeline()`, `SetSetting()`, `GetRenderPresets()`.
- **Media & Timeline (`MediaStorage`, `MediaPool`, `Timeline`, `TimelineItem`):** `AddItemListToMediaPool()`, `CreateEmptyTimeline()`, `CreateTimelineFromClips()`, `AppendToTimeline()`, `Export()`, `CreateSubtitlesFromAudio()` (Studio neural feature), `SetCDL()`, `SetLUT()`, `ApplyArriCdlLut()`.
- **Rendering (`Project`):** `SetRenderSettings()`, `AddRenderJob()`, `StartRendering()`, `GetRenderJobStatus()`, `IsRenderingInProgress()`.
- **External Scripting Requirements:** Preferences -> System -> General -> External scripting (`Local` or `Network`, Studio listens on TCP port `1144`; headless `-nogui` mode is supported for script automation).

---

## 3. Operations Requiring Desktop Input / GUI Control (No Full Scripting API)

The official Python/Lua scripting API does **not** expose direct programmatic hooks for every interactive Resolve feature. Notably limited or absent:
- Fine timeline scrubbing, razor/blade edits at arbitrary canvas points, interactive Fusion node wiring outside Lua expressions, Fairlight interactive mixer automation/fader drags, complex visual color wheel / qualifier / Magic Mask strokes, first-run onboarding popups, and modal project-manager dialogs when Studio External Scripting is set to `None`.
- Accordingly, `DaVinciResolveAdapter` cleanly separates:
  1. **Structured Scripting Actions** via `ResolvePython` (`state`, `projects`, `openPage`, `importMedia`, `createTimeline`, `addRenderJob`, `exportProject`).
  2. **Controlled Desktop Streaming + Input** (mouse, keyboard shortcuts, scroll) rendered live in the browser viewport so the user (or confirmed AI actions) can operate the full UI directly.

---

## 4. `DaVinciResolveAdapter` Contract (`server/workspace/adapters/DaVinciResolveAdapter.js`)

Responsibilities implemented:
1. `checkInstallation()` — inspects bundle path, `Info.plist`, version (`21.1.0`), executable binary, `ResolvePython`, `fuscript`, Scripting SDK availability, and `.license` metadata presence without modifying any app files.
2. `isRunning()` — detects running `Resolve` process cleanly.
3. `launch({ headless })` — launches DaVinci Resolve cleanly without bypassing activation or prompts.
4. `getApplicationState()` — runs bounded `ResolvePython` script to inspect scripting reachability, live version, product name, `IsStudio()`, current project name, current page, timeline name/count, and render status; falls back cleanly to process-level state if external scripting preference is disabled (`None`) or app is still initializing.
5. `executeBrokeredAction(action, params)` — executes strictly allowlisted Resolve operations (`open_page`, `list_projects`, `create_project`, `load_project`, `save_project`, `import_media`, `export_project`, `quit`) inside the authenticated user's isolated folder; never allows arbitrary shell execution.
6. `reportCapabilities()` — returns honest JSON capability matrix reflecting live scripting availability and UI input capabilities.
