import rateLimit from 'express-rate-limit';
import { getAgentConfigStatus, runCreativeAgentTurn } from './creativeAgent.js';
import { createWorkspaceService, CREATIVE_WORKSPACE_CATALOG } from './sessionManager.js';

export function registerWorkspaceRoutes(app, { repository, requireAuth }) {
  const workspaceService = repository?.db ? createWorkspaceService({ db: repository.db }) : null;

  const agentLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Creative Agent rate limit reached. Please wait a minute.' },
  });

  const requireWorkspaceDb = (req, res, next) => {
    if (!workspaceService) return res.status(503).json({ message: 'Workspace database unavailable.' });
    next();
  };

  app.get('/api/workspace/catalog', async (req, res) => {
    try {
      if (!workspaceService) {
        return res.json({ executionModel: 'local-agent-controlled', apps: CREATIVE_WORKSPACE_CATALOG });
      }
      const apps = await workspaceService.getAppsCatalog();
      res.json({ executionModel: 'local-agent-controlled', apps });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Catalog error.' });
    }
  });

  app.get('/api/workspace/overview', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const [apps, connectors, projects, logs] = await Promise.all([
        workspaceService.getAppsCatalog(),
        workspaceService.listUserConnectors(userId),
        workspaceService.listUserProjects(userId),
        workspaceService.listAgentLogs(userId, 25),
      ]);
      res.json({
        executionModel: 'local-agent-controlled',
        apps,
        connectors,
        projects,
        agentConfig: getAgentConfigStatus(),
        recentAgentLogs: logs,
      });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Failed to load workspace overview.' });
    }
  });

  // Pairing & Multi-User Isolation
  app.post('/api/workspace/connector/pairing-code', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const out = await workspaceService.createPairingChallenge(userId, { deviceName: req.body?.deviceName });
      res.json(out);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not generate pairing code.' });
    }
  });

  app.post('/api/workspace/connector/pair', requireWorkspaceDb, async (req, res) => {
    try {
      const out = await workspaceService.completePairing({
        code: req.body?.pairingCode || req.body?.code,
        deviceName: req.body?.deviceName,
        platform: req.body?.platform,
      });
      res.json(out);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Pairing failed.' });
    }
  });

  app.post('/api/workspace/connector/token', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const out = await workspaceService.issueDirectToken(userId, {
        deviceName: req.body?.deviceName,
        platform: req.body?.platform,
      });
      res.json(out);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not issue token.' });
    }
  });

  app.delete('/api/workspace/connector/:id', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const out = await workspaceService.revokeConnector(userId, req.params.id);
      res.json(out);
    } catch (err) {
      res.status(err.message === 'FORBIDDEN_CONNECTOR' ? 403 : 400).json({ message: err.message });
    }
  });

  // Project Records
  app.get('/api/workspace/projects', requireAuth, requireWorkspaceDb, async (req, res) => {
    const userId = req.user.id || req.user.sub;
    const projects = await workspaceService.listUserProjects(userId);
    res.json({ projects });
  });

  app.post('/api/workspace/projects/sync', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const project = await workspaceService.saveProjectRecord(userId, req.body || {});
      res.json({ project });
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not save project record.' });
    }
  });

  app.delete('/api/workspace/projects/:id', requireAuth, requireWorkspaceDb, async (req, res) => {
    const userId = req.user.id || req.user.sub;
    res.json(await workspaceService.deleteProjectRecord(userId, req.params.id));
  });

  // Gemini Creative Agent Orchestration
  app.post('/api/workspace/agent/message', requireAuth, requireWorkspaceDb, agentLimiter, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const { projectSlug = '', selectedAppId = 'auto', prompt, references = [], agentHealth = {}, localManifest = null } = req.body || {};
      const response = await runCreativeAgentTurn({
        userId,
        projectSlug,
        selectedAppId,
        prompt,
        references,
        agentHealth,
        localManifest,
        workspaceService,
      });
      res.json(response);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Creative Agent planning failed.' });
    }
  });

  app.post('/api/workspace/agent/confirm', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      await workspaceService.logAgentAction({
        userId,
        projectSlug: req.body?.projectSlug || '',
        type: 'local-agent-verification',
        executedResults: Array.isArray(req.body?.executedResults) ? req.body.executedResults.slice(0, 40) : [],
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  });

  app.get('/api/workspace/agent/logs', requireAuth, requireWorkspaceDb, async (req, res) => {
    const userId = req.user.id || req.user.sub;
    res.json({ logs: await workspaceService.listAgentLogs(userId) });
  });

  // Admin Registry
  app.get('/api/workspace/admin/registry', requireAuth, requireWorkspaceDb, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' });
    const [apps, pairedCount] = await Promise.all([
      workspaceService.getAppsCatalog({ includeHidden: true }),
      repository.db.collection('workspace_connectors').countDocuments({ revoked: { $ne: true } }),
    ]);
    res.json({
      executionModel: 'local-agent-controlled',
      apps,
      pairedDevicesCount: pairedCount,
      agentConfig: getAgentConfigStatus(),
    });
  });

  app.put('/api/workspace/admin/registry/:appId', requireAuth, requireWorkspaceDb, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' });
    try {
      const updated = await workspaceService.updateAdminApp(req.params.appId, req.body || {});
      res.json({ app: updated });
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  });
}
