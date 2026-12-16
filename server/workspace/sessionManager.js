import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { id, now } from '../database.js';
import { davinciAdapter } from './adapters/DaVinciResolveAdapter.js';
import { getProjectWorkspaceDir, getSessionScratchDir, getUserWorkspaceDir, listUserWorkspaceFiles } from './userStorage.js';
import { selectWorkstationProvider } from './workstationProvider.js';

const DEFAULT_DAVINCI_APP = {
  id: 'davinci-resolve',
  appId: 'davinci-resolve',
  name: 'DaVinci Resolve',
  developer: 'Blackmagic Design',
  tagline: 'Hollywood-grade editing, color correction, Fusion VFX & Fairlight audio on remote GPU.',
  category: 'Video Editing & Color Grading',
  version: '21.1.0',
  supportedPlatforms: ['macOS (Apple Silicon / Intel - Dev Prototype)', 'Linux x86_64 (NVIDIA GPU Cloud)'],
  installationNotes:
    'Provisions DaVinci Resolve inside your dedicated remote workstation image from Blackmagic Design official installers.',
  resourceRequirements: {
    minCpuCores: 8,
    minRamGb: 32,
    recommendedRamGb: 64,
    minGpuVramGb: 16,
    gpuNote: 'Dedicated GPU required (NVIDIA L4 / RTX A4000+ in cloud; Apple Silicon Metal locally)',
  },
  licenseRequirements:
    'Dedicated single-user session allocation per licensed workstation VM/host (respects Blackmagic Design EULA & Studio activation).',
  launchCommand: '/opt/resolve/bin/resolve',
  localDevPath: '/Applications/DaVinci Resolve/DaVinci Resolve.app',
  automationCapabilities: davinciAdapter.reportCapabilities(),
  workerCompatibility: ['local-mac-dev', 'cloud-gpu-webrtc'],
  visibility: 'public',
  enabled: true,
  sortOrder: 1,
};

export function createWorkspaceService({ db, JWT_SECRET, jwt }) {
  if (!db) {
    throw new Error('MongoDB db instance required for Creative Workspace service.');
  }

  const appsCol = db.collection('workspace_apps');
  const installsCol = db.collection('workspace_user_installs');
  const sessionsCol = db.collection('workspace_sessions');
  const projectsCol = db.collection('workspace_projects');
  const agentLogsCol = db.collection('workspace_agent_logs');

  async function ensureSeededRegistry() {
    const existing = await appsCol.findOne({ appId: 'davinci-resolve' });
    const liveInstall = await davinciAdapter.checkInstallation().catch(() => null);
    if (!existing) {
      await appsCol.insertOne({
        ...DEFAULT_DAVINCI_APP,
        version: liveInstall?.version || DEFAULT_DAVINCI_APP.version,
        createdAt: now(),
        updatedAt: now(),
      });
    } else if (liveInstall?.version && existing.version !== liveInstall.version) {
      await appsCol.updateOne(
        { appId: 'davinci-resolve' },
        { $set: { version: liveInstall.version, updatedAt: now() } }
      );
    }
  }

  function signSessionStreamToken(session) {
    return jwt.sign(
      {
        purpose: 'workspace_stream',
        sessionId: session.id,
        userId: session.userId,
        appId: session.appId,
      },
      JWT_SECRET,
      { expiresIn: '2h' }
    );
  }

  function verifySessionStreamToken(token, expectedSessionId = null) {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded?.purpose !== 'workspace_stream') {
      throw new Error('Invalid workspace stream token.');
    }
    if (expectedSessionId && decoded.sessionId !== expectedSessionId) {
      throw new Error('Token does not match requested workspace session.');
    }
    return decoded;
  }

  return {
    ensureSeededRegistry,
    signSessionStreamToken,
    verifySessionStreamToken,

    async getAppsForUser(userId, { includeHidden = false } = {}) {
      await ensureSeededRegistry();
      const filter = includeHidden ? {} : { enabled: true, visibility: { $ne: 'hidden' } };
      const [apps, userInstalls, activeSessions, providerReadiness] = await Promise.all([
        appsCol.find(filter).sort({ sortOrder: 1 }).toArray(),
        userId ? installsCol.find({ userId }).toArray() : [],
        userId ? sessionsCol.find({ userId, status: { $in: ['running', 'suspended', 'disconnected'] } }).toArray() : [],
        selectWorkstationProvider('auto').getReadiness(),
      ]);

      return apps.map((app) => {
        const inst = userInstalls.find((u) => u.appId === app.appId);
        const sess = activeSessions.find((s) => s.appId === app.appId);
        let effectiveState = inst?.status || 'not_installed';
        if (sess?.status === 'running') effectiveState = 'running';
        else if (sess?.status === 'suspended' || sess?.status === 'disconnected') effectiveState = 'suspended';
        else if (inst?.status === 'installed') effectiveState = 'ready';

        return {
          id: app.id || app.appId,
          appId: app.appId,
          name: app.name,
          developer: app.developer,
          tagline: app.tagline,
          category: app.category,
          version: app.version,
          supportedPlatforms: app.supportedPlatforms,
          installationNotes: app.installationNotes,
          resourceRequirements: app.resourceRequirements,
          licenseRequirements: app.licenseRequirements,
          automationCapabilities: app.automationCapabilities,
          workerCompatibility: app.workerCompatibility,
          visibility: app.visibility,
          enabled: app.enabled !== false,
          userState: effectiveState,
          installedAt: inst?.installedAt || null,
          activeSessionId: sess?.id || null,
          hostReady: Boolean(providerReadiness.ready),
          streamingProtocol: providerReadiness.streamingProtocol,
          installError: inst?.error || null,
        };
      });
    },

    async updateAdminApp(appId, patch = {}) {
      await ensureSeededRegistry();
      const safePatch = {};
      if (patch.version !== undefined) safePatch.version = String(patch.version).trim();
      if (patch.enabled !== undefined) safePatch.enabled = Boolean(patch.enabled);
      if (patch.visibility !== undefined && ['public', 'beta', 'hidden'].includes(patch.visibility)) {
        safePatch.visibility = patch.visibility;
      }
      if (patch.installationNotes !== undefined) safePatch.installationNotes = String(patch.installationNotes);
      if (patch.licenseRequirements !== undefined) safePatch.licenseRequirements = String(patch.licenseRequirements);
      if (patch.supportedPlatforms !== undefined && Array.isArray(patch.supportedPlatforms)) {
        safePatch.supportedPlatforms = patch.supportedPlatforms.map((s) => String(s).trim()).filter(Boolean);
      }
      if (patch.resourceRequirements && typeof patch.resourceRequirements === 'object') {
        safePatch.resourceRequirements = patch.resourceRequirements;
      }
      safePatch.updatedAt = now();
      await appsCol.updateOne({ appId }, { $set: safePatch });
      return appsCol.findOne({ appId });
    },

    async installAppToWorkspace(userId, appId, preferredMode = 'auto') {
      await ensureSeededRegistry();
      const app = await appsCol.findOne({ appId, enabled: true });
      if (!app) throw new Error(`Application "${appId}" is not available in the registry.`);

      await installsCol.updateOne(
        { userId, appId },
        { $set: { userId, appId, status: 'installing', updatedAt: now() } },
        { upsert: true }
      );

      const provider = selectWorkstationProvider(preferredMode);
      const readiness = await provider.getReadiness();

      if (!readiness.ready) {
        const errMsg =
          provider.providerId === 'cloud-gpu-webrtc'
            ? `Cloud GPU workstation not provisioned (${(readiness.missingRequirements || []).join(', ')}).`
            : 'DaVinci Resolve is not installed at expected local path.';
        await installsCol.updateOne(
          { userId, appId },
          { $set: { status: 'error', error: errMsg, updatedAt: now() } }
        );
        throw new Error(errMsg);
      }

      // Initialize isolated persistent user workspace directory
      getUserWorkspaceDir(userId);

      const record = {
        userId,
        appId,
        status: 'installed',
        providerId: provider.providerId,
        installedVersion: readiness.resolveInstall?.version || app.version,
        error: null,
        installedAt: now(),
        updatedAt: now(),
      };
      await installsCol.updateOne({ userId, appId }, { $set: record }, { upsert: true });
      return { ...record, userState: 'ready', readiness };
    },

    async listUserProjects(userId) {
      const rows = await projectsCol.find({ userId }).sort({ updatedAt: -1 }).toArray();
      return rows.map((p) => ({
        id: p.id,
        name: p.name,
        appId: p.appId,
        status: p.status || 'active',
        notes: p.notes || '',
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }));
    },

    async createUserProject(userId, { name, appId = 'davinci-resolve', notes = '' }) {
      const cleanName = String(name || '').trim();
      if (!cleanName) throw new Error('Project name is required.');
      const pid = id('wproj');
      const dir = getProjectWorkspaceDir(userId, pid);
      const projectDoc = {
        id: pid,
        _id: pid,
        userId,
        appId,
        name: cleanName,
        notes: String(notes || '').trim(),
        storageDir: dir,
        status: 'active',
        createdAt: now(),
        updatedAt: now(),
      };
      await projectsCol.insertOne(projectDoc);
      fs.writeFileSync(
        path.join(dir, 'project.json'),
        JSON.stringify({ id: pid, name: cleanName, appId, userId, createdAt: projectDoc.createdAt }, null, 2)
      );
      return projectDoc;
    },

    async deleteUserProject(userId, projectId) {
      const existing = await projectsCol.findOne({ id: projectId, userId });
      if (!existing) throw new Error('Project not found.');
      await projectsCol.deleteOne({ id: projectId, userId });
      return true;
    },

    async getUserFiles(userId, projectId = '') {
      if (projectId) {
        const proj = await projectsCol.findOne({ id: projectId, userId });
        if (!proj) throw new Error('Project not found or access denied.');
      }
      return listUserWorkspaceFiles(userId, projectId);
    },

    async listSessionsForUser(userId) {
      return sessionsCol.find({ userId }).sort({ createdAt: -1 }).limit(25).toArray();
    },

    async getSessionForUser(sessionId, userId, { isAdmin = false } = {}) {
      const sess = await sessionsCol.findOne({ id: sessionId });
      if (!sess) return null;
      if (!isAdmin && sess.userId !== userId) {
        throw new Error('FORBIDDEN_SESSION');
      }
      return sess;
    },

    async launchSession(userId, { appId = 'davinci-resolve', projectId = null, resolution = '1280x720', providerMode = 'auto' } = {}) {
      await ensureSeededRegistry();
      const inst = await installsCol.findOne({ userId, appId });
      if (!inst || inst.status === 'error' || inst.status === 'not_installed') {
        throw new Error('Install DaVinci Resolve to your workspace before launching a session.');
      }

      // License compliance: enforce 1 dedicated session at a time on single-host dev or per allocated VM
      const existingUserSession = await sessionsCol.findOne({
        userId,
        appId,
        status: { $in: ['running', 'suspended', 'disconnected'] },
      });
      if (existingUserSession) {
        return this.resumeSession(existingUserSession.id, userId, { resolution });
      }

      const provider = selectWorkstationProvider(providerMode);
      if (provider.providerId === 'local-mac-dev') {
        const otherActive = await sessionsCol.findOne({
          providerId: 'local-mac-dev',
          userId: { $ne: userId },
          status: 'running',
        });
        if (otherActive) {
          throw new Error(
            'License & isolation rule: Local dev workstation currently has an active single-user session. Stop that session before starting another user session.'
          );
        }
      }

      const sid = id('wsess');
      const allocation = await provider.allocateWorkstation({ userId, sessionId: sid, appId });
      const scratchDir = getSessionScratchDir(sid);
      const userRoot = getUserWorkspaceDir(userId);
      const launchInfo = await provider.startApplication({ appId, projectId });

      const sessionDoc = {
        id: sid,
        _id: sid,
        userId,
        appId,
        projectId: projectId || null,
        workstationId: allocation.workstationId,
        providerId: allocation.providerId,
        streamingProtocol: allocation.streamingProtocol,
        singleUserLocked: true,
        resolution,
        userWorkspaceRoot: userRoot,
        scratchDir,
        appPid: launchInfo?.pid || null,
        status: 'running',
        durationSeconds: 0,
        startedAt: now(),
        lastHeartbeatAt: now(),
        stoppedAt: null,
        createdAt: now(),
        updatedAt: now(),
      };

      await sessionsCol.insertOne(sessionDoc);
      const streamToken = signSessionStreamToken(sessionDoc);
      return { session: sessionDoc, streamToken, launchInfo };
    },

    async suspendSession(sessionId, userId) {
      const sess = await this.getSessionForUser(sessionId, userId);
      if (!sess) throw new Error('Session not found.');
      const elapsed = Math.max(0, Math.round((Date.now() - new Date(sess.lastHeartbeatAt || sess.startedAt).getTime()) / 1000));
      const nextDuration = (sess.durationSeconds || 0) + Math.min(elapsed, 3600);
      await sessionsCol.updateOne(
        { id: sessionId },
        { $set: { status: 'suspended', durationSeconds: nextDuration, updatedAt: now() } }
      );
      return sessionsCol.findOne({ id: sessionId });
    },

    async resumeSession(sessionId, userId, { resolution } = {}) {
      const sess = await this.getSessionForUser(sessionId, userId);
      if (!sess) throw new Error('Session not found.');
      if (sess.status === 'stopped') {
        throw new Error('Stopped session cannot be resumed. Launch a fresh session.');
      }
      const provider = selectWorkstationProvider(sess.providerId === 'cloud-gpu-webrtc' ? 'cloud' : 'local');
      await provider.startApplication({ appId: sess.appId, projectId: sess.projectId });
      await sessionsCol.updateOne(
        { id: sessionId },
        {
          $set: {
            status: 'running',
            ...(resolution ? { resolution } : {}),
            lastHeartbeatAt: now(),
            updatedAt: now(),
          },
        }
      );
      const updated = await sessionsCol.findOne({ id: sessionId });
      return {
        session: updated,
        streamToken: signSessionStreamToken(updated),
      };
    },

    async stopSession(sessionId, userId, { isAdmin = false } = {}) {
      const sess = await this.getSessionForUser(sessionId, userId, { isAdmin });
      if (!sess) throw new Error('Session not found.');
      const elapsed = Math.max(0, Math.round((Date.now() - new Date(sess.lastHeartbeatAt || sess.startedAt).getTime()) / 1000));
      const nextDuration = (sess.durationSeconds || 0) + Math.min(elapsed, 3600);
      await sessionsCol.updateOne(
        { id: sessionId },
        { $set: { status: 'stopped', durationSeconds: nextDuration, stoppedAt: now(), updatedAt: now() } }
      );
      return sessionsCol.findOne({ id: sessionId });
    },

    async markDisconnected(sessionId) {
      await sessionsCol.updateOne(
        { id: sessionId, status: 'running' },
        { $set: { status: 'disconnected', updatedAt: now() } }
      );
    },

    async recordHeartbeat(sessionId, userId) {
      const sess = await this.getSessionForUser(sessionId, userId);
      if (!sess || sess.status !== 'running') return sess;
      const elapsed = Math.max(0, Math.round((Date.now() - new Date(sess.lastHeartbeatAt || sess.startedAt).getTime()) / 1000));
      const nextDuration = (sess.durationSeconds || 0) + Math.min(elapsed, 120);
      await sessionsCol.updateOne(
        { id: sessionId },
        { $set: { durationSeconds: nextDuration, lastHeartbeatAt: now(), updatedAt: now() } }
      );
      return { ...sess, durationSeconds: nextDuration };
    },

    async logAgentAction(entry) {
      const doc = {
        id: id('wlog'),
        _id: crypto.randomUUID(),
        ...entry,
        createdAt: now(),
      };
      await agentLogsCol.insertOne(doc);
      return doc;
    },

    async listAgentLogs(userId, limit = 30) {
      return agentLogsCol.find({ userId }).sort({ createdAt: -1 }).limit(limit).toArray();
    },
  };
}
