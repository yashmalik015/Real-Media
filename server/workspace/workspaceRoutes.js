import fs from 'node:fs';
import path from 'node:path';
import rateLimit from 'express-rate-limit';
import { getAgentConfigStatus, runCreativeAgentTurn } from './creativeAgent.js';
import { createWorkspaceService, DAVINCI_APP_SPEC } from './sessionManager.js';

const CONNECTOR_MACOS_DIR = path.resolve(process.cwd(), 'connector/macos');
const ALLOWED_CONNECTOR_FILES = [
  'aw_connector.py',
  'resolve_adapter.py',
  'aw_window_helper.swift',
  'start-connector.sh',
  'README.md',
];

export function registerWorkspaceRoutes(app, { repository, requireAuth }) {
  const workspaceService = repository?.db
    ? createWorkspaceService({ db: repository.db })
    : null;

  const agentLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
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

  // Downloadable lightweight macOS companion source bundle (never Blackmagic binaries)
  app.get('/api/workspace/connector/macos-files', async (req, res) => {
    try {
      const files = {};
      for (const name of ALLOWED_CONNECTOR_FILES) {
        const full = path.join(CONNECTOR_MACOS_DIR, name);
        if (fs.existsSync(full)) {
          files[name] = fs.readFileSync(full, 'utf8');
        }
      }
      res.json({
        targetOS: 'macOS',
        defaultPort: 4848,
        files,
      });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Could not load connector files.' });
    }
  });

  // Public catalog: real Blackmagic Design DaVinci Resolve (executed locally by user's computer)
  app.get('/api/workspace/catalog', async (req, res) => {
    try {
      if (!workspaceService) {
        return res.json({
          executionModel: 'local-user-workstation-connector',
          apps: [DAVINCI_APP_SPEC],
        });
      }
      const apps = await workspaceService.getAppsForUser(null);
      res.json({
        executionModel: 'local-user-workstation-connector',
        apps,
      });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Could not load workspace catalog.' });
    }
  });

  app.get('/api/workspace/overview', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const [apps, connectors, logs] = await Promise.all([
        workspaceService.getAppsForUser(userId),
        workspaceService.listUserConnectors(userId),
        workspaceService.listAgentLogs(userId, 20),
      ]);
      res.json({
        executionModel: 'local-user-workstation-connector',
        apps,
        connectors,
        agentConfig: getAgentConfigStatus(),
        recentAgentLogs: logs,
      });
    } catch (err) {
      res.status(500).json({ message: err.message || 'Failed to load workspace overview.' });
    }
  });

  // ── Multi-User Connector Pairing & Isolation ──
  app.post('/api/workspace/connector/pairing-code', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const challenge = await workspaceService.createPairingChallenge(userId, {
        deviceName: req.body?.deviceName,
      });
      res.json(challenge);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not issue pairing code.' });
    }
  });

  // Exchanges one-time pairing code from user's local connector for a user-bound secret token
  app.post('/api/workspace/connector/pair', requireWorkspaceDb, async (req, res) => {
    try {
      const result = await workspaceService.completePairing({
        code: req.body?.pairingCode || req.body?.code,
        deviceName: req.body?.deviceName,
        platform: req.body?.platform,
        appVersion: req.body?.resolveVersion,
      });
      res.json(result);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Connector pairing failed.' });
    }
  });

  // Generates a direct token for authenticated browser session -> 127.0.0.1 loopback pairing
  app.post('/api/workspace/connector/token', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const tokenResult = await workspaceService.issueDirectConnectorToken(userId, {
        deviceName: req.body?.deviceName,
        platform: req.body?.platform,
      });
      res.json(tokenResult);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not issue connector token.' });
    }
  });

  app.get('/api/workspace/connector/list', requireAuth, requireWorkspaceDb, async (req, res) => {
    const userId = req.user.id || req.user.sub;
    const connectors = await workspaceService.listUserConnectors(userId);
    res.json({ connectors });
  });

  app.delete('/api/workspace/connector/:id', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const out = await workspaceService.revokeConnector(userId, req.params.id);
      res.json(out);
    } catch (err) {
      const code = err.message === 'FORBIDDEN_CONNECTOR' ? 403 : 400;
      res.status(code).json({ message: err.message || 'Could not revoke connector.' });
    }
  });

  // ── Claude Creative Agent (Real Resolve Operations) ──
  app.post('/api/workspace/agent/message', requireAuth, requireWorkspaceDb, agentLimiter, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const { connectorId = '', prompt, resolveState = {} } = req.body || {};
      const response = await runCreativeAgentTurn({
        userId,
        connectorId,
        prompt,
        resolveState,
        workspaceService,
      });
      res.json(response);
    } catch (err) {
      res.status(400).json({ message: err.message || 'Creative Agent execution failed.' });
    }
  });

  app.post('/api/workspace/agent/confirm', requireAuth, requireWorkspaceDb, async (req, res) => {
    try {
      const userId = req.user.id || req.user.sub;
      const { connectorId = '', executedResults = [], confirmedDestructive = false } = req.body || {};
      await workspaceService.logAgentAction({
        userId,
        connectorId,
        type: 'local-resolve-verification',
        confirmedDestructive: Boolean(confirmedDestructive),
        executedResults: Array.isArray(executedResults) ? executedResults.slice(0, 50) : [],
      });
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ message: err.message || 'Could not record Resolve verification.' });
    }
  });

  app.get('/api/workspace/agent/logs', requireAuth, requireWorkspaceDb, async (req, res) => {
    const userId = req.user.id || req.user.sub;
    const logs = await workspaceService.listAgentLogs(userId);
    res.json({ logs });
  });

  // ── Admin Creative Workspace Registry ──
  app.get('/api/workspace/admin/registry', requireAuth, requireWorkspaceDb, async (req, res) => {
    if (req.user.role !== 'team') return res.status(403).json({ message: 'Team access required.' });
    const [apps, pairedCount] = await Promise.all([
      workspaceService.getAppsForUser(null, { includeHidden: true }),
      repository.db.collection('workspace_connectors').countDocuments({ revoked: { $ne: true } }),
    ]);
    res.json({
      executionModel: 'local-user-workstation-connector',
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
      res.status(400).json({ message: err.message || 'Registry update failed.' });
    }
  });
}
