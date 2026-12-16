import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const MAC_BUNDLE_PATH = '/Applications/DaVinci Resolve/DaVinci Resolve.app';
const MAC_EXECUTABLE = path.join(MAC_BUNDLE_PATH, 'Contents/MacOS/Resolve');
const MAC_INFO_PLIST = path.join(MAC_BUNDLE_PATH, 'Contents/Info.plist');
const MAC_RESOLVE_PYTHON = path.join(MAC_BUNDLE_PATH, 'Contents/Applications/ResolvePython');
const MAC_FUSCRIPT = path.join(MAC_BUNDLE_PATH, 'Contents/Libraries/Fusion/fuscript');
const MAC_SUPPORT_DIR = '/Library/Application Support/Blackmagic Design/DaVinci Resolve';
const MAC_SCRIPTING_DOC = path.join(MAC_SUPPORT_DIR, 'Developer/Scripting/DaVinciResolveScript.pyi');
const MAC_LICENSE_FILE = path.join(MAC_SUPPORT_DIR, '.license/blackmagic.lic');

const LINUX_EXECUTABLE = '/opt/resolve/bin/resolve';
const LINUX_RESOLVE_PYTHON = '/opt/resolve/bin/ResolvePython';
const LINUX_FUSCRIPT = '/opt/resolve/libs/Fusion/fuscript';

function getPlatformPaths() {
  const overrideBundle = process.env.DAVINCI_RESOLVE_APP_PATH;
  if (process.platform === 'darwin') {
    const bundle = overrideBundle || MAC_BUNDLE_PATH;
    return {
      platform: 'macos',
      bundlePath: bundle,
      executablePath: path.join(bundle, 'Contents/MacOS/Resolve'),
      infoPlistPath: path.join(bundle, 'Contents/Info.plist'),
      resolvePythonPath: path.join(bundle, 'Contents/Applications/ResolvePython'),
      fuscriptPath: path.join(bundle, 'Contents/Libraries/Fusion/fuscript'),
      scriptingStubPath: MAC_SCRIPTING_DOC,
      licenseArtifactPath: MAC_LICENSE_FILE,
    };
  }
  return {
    platform: process.platform === 'win32' ? 'windows' : 'linux',
    bundlePath: overrideBundle || '/opt/resolve',
    executablePath: process.env.DAVINCI_RESOLVE_BIN || LINUX_EXECUTABLE,
    infoPlistPath: null,
    resolvePythonPath: LINUX_RESOLVE_PYTHON,
    fuscriptPath: LINUX_FUSCRIPT,
    scriptingStubPath: '/opt/resolve/Developer/Scripting/DaVinciResolveScript.pyi',
    licenseArtifactPath: '/opt/resolve/.license/blackmagic.lic',
  };
}

export class DaVinciResolveAdapter {
  constructor() {
    this.appId = 'davinci-resolve';
    this.name = 'DaVinci Resolve';
    this.developer = 'Blackmagic Design';
  }

  async checkInstallation() {
    const paths = getPlatformPaths();
    const bundleExists = fs.existsSync(paths.bundlePath);
    const executableExists = fs.existsSync(paths.executablePath);
    const resolvePythonExists = fs.existsSync(paths.resolvePythonPath);
    const fuscriptExists = fs.existsSync(paths.fuscriptPath);
    const scriptingStubExists = fs.existsSync(paths.scriptingStubPath);
    const licenseArtifactPresent = fs.existsSync(paths.licenseArtifactPath);

    let version = null;
    let buildNumber = null;
    let bundleId = null;
    let minOsVersion = null;
    let displayName = 'DaVinci Resolve';

    if (process.platform === 'darwin' && paths.infoPlistPath && fs.existsSync(paths.infoPlistPath)) {
      try {
        const { stdout } = await execFileAsync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', paths.infoPlistPath], {
          timeout: 4000,
        });
        const plist = JSON.parse(stdout);
        version = plist.CFBundleShortVersionString || null;
        buildNumber = plist.CFBundleVersion || null;
        bundleId = plist.CFBundleIdentifier || null;
        minOsVersion = plist.LSMinimumSystemVersion || null;
        displayName = plist.CFBundleDisplayName || plist.CFBundleName || 'DaVinci Resolve';
      } catch {
        // Fallback if plutil conversion fails
      }
    }

    const installed = Boolean(bundleExists && executableExists);
    return {
      appId: this.appId,
      name: displayName,
      developer: this.developer,
      installed,
      os: `${os.type()} ${os.release()}`,
      arch: os.arch(),
      bundlePath: paths.bundlePath,
      executablePath: executableExists ? paths.executablePath : null,
      bundleIdentifier: bundleId,
      version,
      buildNumber,
      minOsVersion,
      scripting: {
        resolvePythonAvailable: resolvePythonExists,
        resolvePythonPath: resolvePythonExists ? paths.resolvePythonPath : null,
        fuscriptAvailable: fuscriptExists,
        apiStubsAvailable: scriptingStubExists,
      },
      licenseArtifactPresent,
      editionHint: licenseArtifactPresent ? 'Studio license artifact detected (.license)' : 'Standard / Unverified',
      checkedAt: new Date().toISOString(),
    };
  }

  async isRunning() {
    try {
      if (process.platform === 'darwin' || process.platform === 'linux') {
        const { stdout } = await execFileAsync('/bin/ps', ['-axo', 'pid,comm'], { timeout: 3000 });
        const lines = stdout.split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const match = trimmed.match(/^(\d+)\s+(.+)$/);
          if (!match) continue;
          const pid = Number(match[1]);
          const comm = match[2];
          if (
            comm.endsWith('/DaVinci Resolve.app/Contents/MacOS/Resolve') ||
            comm === 'Resolve' ||
            comm.endsWith('/opt/resolve/bin/resolve')
          ) {
            return { running: true, pid, command: comm };
          }
        }
      }
    } catch {
      // ignore ps failure
    }
    return { running: false, pid: null, command: null };
  }

  async launch({ headless = false } = {}) {
    const install = await this.checkInstallation();
    if (!install.installed) {
      throw new Error(`DaVinci Resolve is not installed at ${install.bundlePath}.`);
    }
    const preRunning = await this.isRunning();
    if (preRunning.running) {
      return { launched: true, alreadyRunning: true, pid: preRunning.pid };
    }

    if (process.platform === 'darwin' && !headless) {
      await execFileAsync('/usr/bin/open', ['-a', install.bundlePath], { timeout: 10000 });
    } else {
      const { spawn } = await import('node:child_process');
      const args = headless ? ['-nogui'] : [];
      const child = spawn(install.executablePath, args, {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
    }

    // Poll briefly for process initialization
    for (let i = 0; i < 10; i++) {
      await new Promise((r) => setTimeout(r, 600));
      const status = await this.isRunning();
      if (status.running) {
        return { launched: true, alreadyRunning: false, pid: status.pid };
      }
    }
    return { launched: true, alreadyRunning: false, pid: null, initializing: true };
  }

  async runResolvePython(scriptSource, argsPayload = {}, timeoutMs = 8000) {
    const paths = getPlatformPaths();
    if (!fs.existsSync(paths.resolvePythonPath)) {
      return { ok: false, scriptingAvailable: false, reason: 'ResolvePython binary not found.' };
    }
    try {
      const { stdout, stderr } = await execFileAsync(
        paths.resolvePythonPath,
        ['-c', scriptSource, JSON.stringify(argsPayload)],
        { timeout: timeoutMs, maxBuffer: 2 * 1024 * 1024 }
      );
      const parsed = JSON.parse((stdout || '').trim() || '{}');
      return { ok: true, ...parsed, stderr: stderr ? String(stderr).slice(0, 400) : '' };
    } catch (err) {
      return {
        ok: false,
        scriptingAvailable: false,
        reason: err.stderr?.trim() || err.message || 'ResolvePython execution timed out or failed.',
      };
    }
  }

  async getApplicationState() {
    const [install, proc] = await Promise.all([this.checkInstallation(), this.isRunning()]);
    if (!install.installed) {
      return {
        installed: false,
        running: false,
        scriptingAvailable: false,
        version: null,
        error: 'DaVinci Resolve installation missing.',
      };
    }
    if (!proc.running) {
      return {
        installed: true,
        running: false,
        pid: null,
        scriptingAvailable: false,
        version: install.version,
        buildNumber: install.buildNumber,
        currentPage: null,
        currentProject: null,
        currentTimeline: null,
        projectsCount: 0,
        renderInProgress: false,
        statusNote: 'DaVinci Resolve is installed and ready to launch.',
      };
    }

    const probeScript = `
import json, sys
try:
    import DaVinciResolveScript as dvr
    resolve = dvr.scriptapp("Resolve")
except Exception as exc:
    print(json.dumps({"scriptingAvailable": False, "reason": str(exc)}))
    sys.exit(0)

if resolve is None:
    print(json.dumps({
        "scriptingAvailable": False,
        "reason": "External scripting is disabled in Resolve Preferences > System > General (set to Local) or Resolve is still loading."
    }))
    sys.exit(0)

pm = resolve.GetProjectManager()
proj = pm.GetCurrentProject() if pm else None
tl = proj.GetCurrentTimeline() if proj else None
projects = []
try:
    projects = pm.GetProjectListInCurrentFolder() or []
except Exception:
    projects = []

is_studio = False
try:
    is_studio = bool(resolve.IsStudio())
except Exception:
    pass

render_active = False
try:
    render_active = bool(proj.IsRenderingInProgress()) if proj else False
except Exception:
    pass

print(json.dumps({
    "scriptingAvailable": True,
    "productName": resolve.GetProductName(),
    "liveVersion": resolve.GetVersionString(),
    "isStudio": is_studio,
    "currentPage": resolve.GetCurrentPage(),
    "currentProject": proj.GetName() if proj else None,
    "currentTimeline": tl.GetName() if tl else None,
    "projects": projects[:30],
    "projectsCount": len(projects),
    "renderInProgress": render_active,
}))
`;

    const res = await this.runResolvePython(probeScript, {}, 6500);
    return {
      installed: true,
      running: true,
      pid: proc.pid,
      version: res.liveVersion || install.version,
      buildNumber: install.buildNumber,
      scriptingAvailable: Boolean(res.scriptingAvailable),
      productName: res.productName || install.name,
      isStudio: Boolean(res.isStudio),
      currentPage: res.currentPage || null,
      currentProject: res.currentProject || null,
      currentTimeline: res.currentTimeline || null,
      projects: res.projects || [],
      projectsCount: Number(res.projectsCount) || 0,
      renderInProgress: Boolean(res.renderInProgress),
      statusNote: res.scriptingAvailable
        ? 'Connected to live DaVinci Resolve Scripting API.'
        : (res.reason || 'Running (UI mode active; external scripting not attached).'),
    };
  }

  /**
   * Executes strictly allowlisted Resolve actions scoped to a validated per-user project directory.
   */
  async executeBrokeredAction(action, params = {}, userWorkspaceRoot = '') {
    const allowedPages = ['media', 'cut', 'edit', 'fusion', 'color', 'fairlight', 'deliver'];
    const proc = await this.isRunning();
    if (!proc.running) {
      throw new Error('DaVinci Resolve is not running. Launch DaVinci Resolve first.');
    }

    const resolveAction = String(action || '').trim();
    if (!['open_page', 'list_projects', 'create_project', 'load_project', 'save_project', 'import_media', 'export_project', 'quit'].includes(resolveAction)) {
      throw new Error(`Unsupported or restricted Resolve action: ${resolveAction}`);
    }

    if (resolveAction === 'open_page') {
      const page = String(params.page || '').toLowerCase().trim();
      if (!allowedPages.includes(page)) {
        throw new Error(`Invalid Resolve page "${page}". Allowed: ${allowedPages.join(', ')}`);
      }
    }

    if (resolveAction === 'import_media') {
      const files = Array.isArray(params.filePaths) ? params.filePaths : [];
      if (files.length === 0) throw new Error('No media file paths provided.');
      if (!userWorkspaceRoot) throw new Error('User workspace boundary root missing.');
      const resolvedRoot = path.resolve(userWorkspaceRoot);
      for (const fp of files) {
        const abs = path.resolve(String(fp));
        if (!abs.startsWith(resolvedRoot + path.sep) && abs !== resolvedRoot) {
          throw new Error('Security restriction: media import path lies outside user workspace.');
        }
        if (!fs.existsSync(abs)) {
          throw new Error(`Media file does not exist: ${path.basename(abs)}`);
        }
      }
    }

    const actionScript = `
import json, sys
import DaVinciResolveScript as dvr

payload = json.loads(sys.argv[1] if len(sys.argv) > 1 else "{}")
action = payload.get("action")
params = payload.get("params") or {}

resolve = dvr.scriptapp("Resolve")
if resolve is None:
    print(json.dumps({"ok": False, "error": "External scripting API unavailable. Enable Preferences > System > General > External scripting = Local in DaVinci Resolve Studio."}))
    sys.exit(0)

pm = resolve.GetProjectManager()
if action == "list_projects":
    print(json.dumps({"ok": True, "projects": pm.GetProjectListInCurrentFolder() or []}))
elif action == "open_page":
    ok = bool(resolve.OpenPage(params.get("page", "edit")))
    print(json.dumps({"ok": ok, "currentPage": resolve.GetCurrentPage()}))
elif action == "create_project":
    name = str(params.get("name") or "").strip()
    if not name:
        print(json.dumps({"ok": False, "error": "Project name required."}))
    else:
        proj = pm.CreateProject(name)
        print(json.dumps({"ok": bool(proj), "project": proj.GetName() if proj else None}))
elif action == "load_project":
    name = str(params.get("name") or "").strip()
    proj = pm.LoadProject(name)
    print(json.dumps({"ok": bool(proj), "project": proj.GetName() if proj else None}))
elif action == "save_project":
    ok = bool(pm.SaveProject())
    print(json.dumps({"ok": ok}))
elif action == "import_media":
    ms = resolve.GetMediaStorage()
    clips = ms.AddItemListToMediaPool(params.get("filePaths") or [])
    print(json.dumps({"ok": True, "importedCount": len(clips) if clips else 0}))
elif action == "export_project":
    name = str(params.get("name") or "").strip()
    out_path = str(params.get("exportPath") or "").strip()
    ok = bool(pm.ExportProject(name, out_path, True))
    print(json.dumps({"ok": ok, "exportPath": out_path}))
elif action == "quit":
    ok = bool(resolve.Quit())
    print(json.dumps({"ok": ok}))
`;

    let finalParams = { ...params };
    if (resolveAction === 'export_project') {
      if (!userWorkspaceRoot) throw new Error('User workspace boundary root missing.');
      const resolvedRoot = path.resolve(userWorkspaceRoot);
      const safeName = String(params.name || 'project').replace(/[^a-zA-Z0-9._-]+/g, '_');
      const exportDir = path.join(resolvedRoot, 'exports');
      fs.mkdirSync(exportDir, { recursive: true });
      finalParams.exportPath = path.join(exportDir, `${safeName}-${Date.now()}.drp`);
    }

    const res = await this.runResolvePython(actionScript, { action: resolveAction, params: finalParams }, 10000);
    if (!res.ok) {
      throw new Error(res.error || res.reason || 'Resolve action failed.');
    }
    return res;
  }

  reportCapabilities() {
    return {
      appId: this.appId,
      name: this.name,
      developer: this.developer,
      supportedViaScriptingApi: [
        'Version, edition & health inspection',
        'Switch active Resolve pages (media, cut, edit, fusion, color, fairlight, deliver)',
        'List, create, load, save, and .drp export projects',
        'Import user-isolated media clips into Media Pool',
        'Start / monitor Deliver render jobs (when Studio External Scripting = Local)',
      ],
      requiresLiveUiStreaming: [
        'Freehand timeline razor, trimming, and playhead scrubbing',
        'Visual color wheels, qualifiers, Power Windows & Magic Mask',
        'Interactive Fusion node-graph wiring and Fairlight fader mixing',
        'Initial license activation or project database dialogs',
      ],
    };
  }
}

export const davinciAdapter = new DaVinciResolveAdapter();
