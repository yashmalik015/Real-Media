import fs from 'node:fs';
import path from 'node:path';
import rateLimit from 'express-rate-limit';
import { davinciAdapter } from './adapters/DaVinciResolveAdapter.js';
import { getAgentConfigStatus, runCreativeAgentTurn } from './creativeAgent.js';
import { createLocalDesktopBridge } from './localDesktopBridge.js';
import { createWorkspaceService } from './sessionManager.js';
import { getProjectWorkspaceDir, getUserWorkspaceDir, resolveSafeUserFile } from './userStorage.js';
import { selectWorkstationProvider } from './workstationProvider.js';

const DESTRUCTIVE_ACTIONS = new Set(['delete_project_file', 'overwrite_export', 'remove_media', 'close_unsaved_project', 'quit']);

export function registerWorkspaceRoutes(app, { repository, upload, requireAuth, JWT_SECRET, jwt, io }) {
  const workspaceService = repository?.db
    ? createWorkspaceService({ db: repository.db, JWT_SECRET, jwt })
    : null;

  const desktopBridge = workspaceService && io
    ? createLocalDesktopBridge({ io, workspaceService })
    : null;

  const agentLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Creative Agent rate limit reached. Please wait a minute before sending another request.' },
  });

  const requireWorkspaceDb = (req, res, next) => {
    if (!workspaceService) {
      return res.status(503).json({ message: 'Creative Workspace database unavailable.' });
    }
    next();
  };

  // Public non-sensitive catalog view (shows only integrated app cards, never private keys/paths)
  app.get('/api/workspace/catalog', async (req, res) => {
    try {
      if (!workspaceService) {
        return res.json({
          apps: [
            {
              appId: 'davinci-resolve',
              name: 'DaVinci Resolve',
              developer: 'Blackmagic Design',
              version: '21.1.0',
              category: 'Video Editing & Color Grading',
              userState: 'not_installed',
            },
          ],
        });
      }
      const apps = await workspaceService.getAppsForUser(null);
      res.json({
        apps: apps.map((a) => ({
          appId: a.appId,
          name: a.name,
          developer: a.developer,
          tagline: a.tagline,
          category: a.category,
          version: a.version,
          supportedPlatforms: a.supportedPlatforms,
          resourceRequirements: a.resourceRequirements,
          licenseRequirements: a.licenseRequirements,
          automationCapabilities: a.automationCapabilities,
          visibility: a.visibility,
        })),
      });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Could not load workspace catalog.' });
    }
  });

  app.get('/api/workspace/overview', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const provider = selectWorkstationProvider('auto');
      const [apps, sessions, projects, readiness, hostPerms] = await Promise.all([
        workspaceService.getAppsForUser(userId),
        workspaceService.listSessionsForUser(userId),
        workspaceService.listUserProjects(userId),
        provider.getReadiness(),
        provider.providerId === 'local-mac-dev' && desktopBridge
          ? desktopBridge.checkLocalHostPermissions()
          : Promise.resolve(null),
      ]);
      res.json({
        apps,
        sessions,
        projects,
        providerReadiness: readiness,
        hostPermissions: hostPerms,
        agentStatus: getAgentConfigStatus(),
      });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Could not load workspace overview.' });
    }
  });

  app.post('/api/workspace/apps/:appId/install', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const result = await workspaceService.installAppToWorkspace(
        userId,
        req.params.appId,
        req.body?.providerMode || 'auto'
      );
      res.json({ install: result });
    } catch (err) {
      res.status(400).json({ message: err.message || 'Installation failed.' });
    }
  });

  // ── Per-User Isolated Projects & Files ──
  app.get('/api/workspace/projects', requireAuth, requireWorkspaceDb, async (req, res) => {
    const userId = req.user.id || req.user.sub;
    const projects = await workspaceService.listUserProjects(userId);
    res.json({ projects });
  });

  app.post('/api/workspace/projects', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const project = await workspaceService.createUserProject(userId, req.body || {});
      res.status(201).json({ project });
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not create workspace project.' });
    }
  });

  app.delete('/api/workspace/projects/:id', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      await workspaceService.deleteUserProject(userId, req.params.id);
      res.json({ deleted: true });
    } catch (err) {
      res.status(404).json({ message: err.message || 'Project not found.' });
    }
  });

  app.get('/api/workspace/files', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const filesData = await workspaceService.getUserFiles(userId, String(req.query.projectId || ''));
      res.json(filesData);
    } catch (err) {
      res.status(403).json({ message: err.message || 'Access denied.' });
    }
  });

  app.post('/api/workspace/files/upload', requireAuth, requireWorkspaceDb, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'File is required.' });
      const userId = req.user.id || req.user.sub;
      const projectId = String(req.body.projectId || '').trim();
      const targetDir = projectId
        ? path.join(getProjectWorkspaceDir(userId, projectId), 'media')
        : path.join(getUserWorkspaceDir(userId), 'media');
      fs.mkdirSync(targetDir, { recursive: true });
      const cleanName = path.basename(req.file.originalname || `asset-${Date.now()}`).replace(/[^\w.\-() ]+/g, '_');
      const destPath = path.join(targetDir, `${Date.now()}-${cleanName}`);
      if (req.file.path) {
        try {
          await fs.promises.rename(req.file.path, destPath);
        } catch {
          await fs.promises.copyFile(req.file.path, destPath);
          await fs.promises.unlink(req.file.path).catch(() => {});
        }
      } else if (req.file.buffer) {
        await fs.promises.writeFile(destPath, req.file.buffer);
      }
      const stat = fs.statSync(destPath);
      res.status(201).json({
        file: {
          name: path.basename(destPath),
          size: stat.size,
          projectId: projectId || null,
          updatedAt: new Date().toISOString(),
        },
      });
    } catch (err) {
      if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
      res.status(500).json({ message: err.message || 'Workspace file upload failed.' });
    }
  });

  app.get('/api/workspace/files/download', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const rel = String(req.query.path || '');
      const fullPath = resolveSafeUserFile(userId, rel);
      if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        return res.status(404).json({ message: 'File not found.' });
      }
      res.download(fullPath);
    } catch (err) {
      res.status(403).json({ message: err.message || 'Access denied.' });
    }
  });

  // ── Session Lifecycle Endpoints ──
  app.post('/api/workspace/sessions/launch', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const launched = await workspaceService.launchSession(userId, req.body || {});
      res.status(201).json(launched);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not launch workspace session.' });
    }
  });

  app.post('/api/workspace/sessions/:id/suspend', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      if (desktopBridge) desktopBridge.stopSessionLoop(req.params.id);
      const session = await workspaceService.suspendSession(req.params.id, userId);
      res.json({ session });
    } catch (err) {
      const code = err.message === 'FORBIDDEN_SESSION' ? 403 : 400;
      res.status(code).json({ message: err.message });
    }
  });

  app.post('/api/workspace/sessions/:id/resume', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const resumed = await workspaceService.resumeSession(req.params.id, userId, req.body || {});
      res.json(resumed);
    } catch (err) {
      const code = err.message === 'FORBIDDEN_SESSION' ? 403 : 400;
      res.status(code).json({ message: err.message });
    }
  });

  app.post('/api/workspace/sessions/:id/stop', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      if (desktopBridge) desktopBridge.stopSessionLoop(req.params.id);
      const session = await workspaceService.stopSession(req.params.id, userId, { isAdmin: req.user.role === 'team' });
      res.json({ session });
    } catch (err) {
      const code = err.message === 'FORBIDDEN_SESSION' ? 403 : 400;
      res.status(code).json({ message: err.message });
    }
  });

  app.post('/api/workspace/sessions/:id/heartbeat', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const session = await workspaceService.recordHeartbeat(req.params.id, userId);
      res.json({ session });
    } catch (err) {
      const code = err.message === 'FORBIDDEN_SESSION' ? 403 : 400;
      res.status(code).json({ message: err.message });
    }
  });

  app.get('/api/workspace/sessions/:id/state', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const session = await workspaceService.getSessionForUser(req.params.id, userId);
      if (!session) return res.status(404).json({ message: 'Session not found.' });
      const appState = await davinciAdapter.getApplicationState();
      res.json({ session, appState });
    } catch (err) {
      const code = err.message === 'FORBIDDEN_SESSION' ? 403 : 500;
      res.status(code).json({ message: err.message });
    }
  });

  app.post('/api/workspace/sessions/:id/action', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const session = await workspaceService.getSessionForUser(req.params.id, userId);
      if (!session || session.status !== 'running') {
        return res.status(400).json({ message: 'Session must be actively running before invoking app actions.' });
      }
      const { action, params = {}, confirmDestructive = false } = req.body || {};
      if (DESTRUCTIVE_ACTIONS.has(action) && !confirmDestructive) {
        return res.status(409).json({
          requiresConfirmation: true,
          action,
          message: `Action "${action}" requires explicit user confirmation before execution.`,
        });
      }
      const userRoot = getUserWorkspaceDir(userId);
      const result = await davinciAdapter.executeBrokeredAction(action, params, userRoot);
      await workspaceService.logAgentAction({
        userId,
        sessionId: session.id,
        action,
        params,
        confirmed: Boolean(confirmDestructive),
        result,
      });
      res.json({ ok: true, result });
    } catch (err) {
      const code = err.message === 'FORBIDDEN_SESSION' ? 403 : 400;
      res.status(code).json({ message: err.message });
    }
  });

  // ── Assets Weber Creative Agent (Anthropic Claude Platform API) ──
  app.post('/api/workspace/agent/message', requireAuth, requireWorkspaceDb, agentLimiter, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const { sessionId = null, projectId = '', prompt, executeSafeActions = false } = req.body || {};
      if (sessionId) {
        const sess = await workspaceService.getSessionForUser(sessionId, userId);
        if (!sess) return res.status(404).json({ message: 'Workspace session not found.' });
      }
      const response = await runCreativeAgentTurn({
        userId,
        sessionId,
        projectId,
        prompt,
        workspaceService,
        executeSafeActions: Boolean(executeSafeActions),
      });
      res.json(response);
    } catch (err) {
      const code = err.message === 'FORBIDDEN_SESSION' ? 403 : 400;
      res.status(code).json({ message: err.message || 'Creative Agent execution failed.' });
    }
  });

  app.get('/api/workspace/agent/logs', requireAuth, requireWorkspaceDb, async (req, res) => {
    const userId = req.user.id || req.user.sub;
    const logs = await workspaceService.listAgentLogs(userId);
    res.json({ logs });
  });

  // ── Admin Software Integration Registry ──
  app.get('/api/workspace/admin/registry', requireAuth, requireWorkspaceDb, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' });
    const [apps, localReadiness, cloudReadiness, activeCount] = await Promise.all([
      workspaceService.getAppsForUser(null, { includeHidden: true }),
      selectWorkstationProvider('local').getReadiness(),
      selectWorkstationProvider('cloud').getReadiness(),
      repository.db.collection('workspace_sessions').countDocuments({ status: 'running' }),
    ]);
    res.json({
      apps,
      activeRunningSessions: activeCount,
      providers: {
        localDev: localReadiness,
        cloudGpu: cloudReadiness,
      },
      agentConfig: getAgentConfigStatus(),
    });
  });

  app.put('/api/workspace/admin/registry/:appId', requireAuth, requireWorkspaceDb, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' });
    try {
      const updated = await workspaceService.updateAdminApp(req.params.appId, req.body || {});
      res.json({ app: updated });
    } catch (err) {
      res.status(400).json({ message: err.message || 'Registry update failed.' });
    }
  });
}
