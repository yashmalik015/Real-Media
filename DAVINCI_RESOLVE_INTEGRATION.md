# BLACKMAGIC DESIGN DAVINCI RESOLVE — LOCAL INSPECTION & INTEGRATION GUIDE

**Verified System Target (Development Mac Inspection):**
- **Installed Application Bundle:** `/Applications/DaVinci Resolve/DaVinci Resolve.app`
- **Bundle Identifier:** `com.blackmagic-design.DaVinciResolve`
- **Bundle Name:** `DaVinci Resolve`
- **Installed Version:** `21.1.0` (`CFBundleVersion: 21.1.00014`)
- **Executable Binary:** `/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/MacOS/Resolve`
- **macOS Minimum Requirement (`LSMinimumSystemVersion`):** `15.0`
- **Verified Host OS & Arch:** `macOS 27.2` (`Build 26B123`) • Apple Silicon (`arm64`)
- **Host Developer Tooling Verified:** `Python 3.14.2`, `Apple Swift 6.4.2`

*(Note: Multiple companion utilities exist under `/Applications/DaVinci Resolve/` — `Blackmagic Remote Monitor.app`, `DaVinci Control Panels Setup.app`, `Fairlight Studio Utility.app`, `Uninstall Resolve.app` — with `DaVinci Resolve.app` confirmed as the sole NLE application bundle.)*

---

## 1. Official Scripting Interfaces Verified on System

- **Developer Scripting Root:** `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/`
- **Python Module:** `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/Modules/DaVinciResolveScript.py`
- **Native Dynamic Library (`fusionscript.so`):** `/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/Libraries/Fusion/fusionscript.so`
- **Supported External Languages:** Python `>= 3.6` (including Python `3.14`), Lua `5.1`, and Electron Workflow Integrations.

### Environment Variables Used by Connector
```bash
RESOLVE_SCRIPT_API="/Library/Application Support/Blackmagic Design/DaVinci Resolve/Developer/Scripting/"
RESOLVE_SCRIPT_LIB="/Applications/DaVinci Resolve/DaVinci Resolve.app/Contents/Libraries/Fusion/fusionscript.so"
PYTHONPATH="$RESOLVE_SCRIPT_API/Modules/"
```

---

## 2. Scripting Capabilities vs. Studio License & Limitations

As documented verbatim in Blackmagic's installed `Scripting/README.md`:
> *In DaVinci Resolve Studio, Preferences > System > General, you can configure External scripting (None, Local, or Network).*

| Capability | Resolve Scripting API Support | Notes / Limitations |
|---|---|---|
| Detect app bundle, version, executable, running PID | **Always Supported** | Uses macOS `Info.plist` + `pgrep`/`NSRunningApplication` |
| Launch & focus native DaVinci Resolve window | **Always Supported** | Uses `open -a` / `NSWorkspace` regardless of edition |
| Local window video frame display in browser | **macOS Screen Recording Permission** | Requires user grant in System Settings > Privacy & Security > Screen Recording |
| Local mouse/keyboard forwarding to Resolve window | **macOS Accessibility Permission** | Requires user grant in System Settings > Privacy & Security > Accessibility |
| Inspect projects, active page, timelines, media pool | **External Scripting = Local** | Requires active Resolve instance + Studio External Scripting enabled; returns `None` cleanly on Free edition or disabled setting |
| Create/Load/Save project & switch Resolve page | **External Scripting = Local** | `ProjectManager.CreateProject`, `LoadProject`, `SaveProject`, `Resolve.OpenPage` |
| Import local media & append clips to timeline | **External Scripting = Local** | `MediaStorage.AddItemListToMediaPool`, `MediaPool.CreateEmptyTimeline`, `AppendToTimeline` |
| Import subtitles / captions | **Partial / Version-Dependent** | `.srt` import via `Timeline.ImportIntoTimeline` or Media Pool where supported; reported accurately if unavailable |
| Configure & trigger Deliver render jobs | **External Scripting = Local** | `Project.SetRenderSettings`, `AddRenderJob`, `StartRendering`, `GetRenderJobStatus` |
| Fine visual drag-trimming, qualifiers, Power Windows | **UI Only (No Scripting API)** | Accessed via native Resolve window or optional local Screen/Accessibility bridge |

---

## 3. Software Licensing & Compliance Boundaries

1. **No Binary Redistribution:** Blackmagic Design proprietary binaries (`DaVinci Resolve.app`, `fusionscript.so`, installers) are NEVER copied into the website Git repository or uploaded to Hostinger.
2. **User-Owned Installation & License:** Every customer connecting to `/creative-workspace` must legitimately install DaVinci Resolve on their own local workstation under Blackmagic Design's license terms. External scripting features depend on the user's installed Resolve Studio license & system settings.
3. **No License Sharing or Activation Bypass:** Assets Weber never circumvents DaVinci Resolve licensing, Dongle/Cloud checks, or activation prompts, and never exposes one customer's local Resolve machine to another user.
4. **Honest Status Reporting:** Whenever Resolve is closed, booting, or External Scripting returns `None`, the Assets Weber Creative Connector reports `{ externalScriptingAvailable: false }` truthfully instead of fabricating timelines or render outputs.
