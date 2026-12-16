import crypto from 'node:crypto';
import { id, now } from '../database.js';

export const CREATIVE_WORKSPACE_CATALOG = [
  {
    appId: 'blender',
    name: 'Blender',
    developer: 'Blender Foundation',
    category: '3D Modeling, Architecture, Materials & Rendering',
    nativeExtension: '.blend',
    phaseStatus: 'active_phase_3',
    executionModel: 'local-agent-controlled',
    tagline: 'Builds editable 3D .blend scenes, PBR shaders, lighting, cameras & renders locally via Python bpy API.',
  },
  {
    appId: 'davinci-resolve',
    name: 'DaVinci Resolve',
    developer: 'Blackmagic Design',
    category: 'Video Editing, Color Grading & Post',
    nativeExtension: '.drp',
    phaseStatus: 'adapter_ready',
    executionModel: 'local-agent-controlled',
    tagline: 'Detects Resolve and controls Studio External Scripting projects, bins, pages & Deliver workflows.',
  },
  {
    appId: 'premiere-pro',
    name: 'Adobe Premiere Pro',
    developer: 'Adobe',
    category: 'Video Editing & Sequences',
    nativeExtension: '.prproj',
    phaseStatus: 'phase_5_roadmap',
    executionModel: 'local-agent-controlled',
    tagline: 'Planned Adobe UXP / sequence orchestration adapter.',
  },
  {
    appId: 'after-effects',
    name: 'Adobe After Effects',
    developer: 'Adobe',
    category: 'Motion Graphics & VFX',
    nativeExtension: '.aep',
    phaseStatus: 'phase_5_roadmap',
    executionModel: 'local-agent-controlled',
    tagline: 'Planned ExtendScript / aerender composition automation adapter.',
  },
  {
    appId: 'houdini',
    name: 'SideFX Houdini',
    developer: 'SideFX',
    category: 'Procedural 3D & Simulations',
    nativeExtension: '.hip',
    phaseStatus: 'phase_5_roadmap',
    executionModel: 'local-agent-controlled',
    tagline: 'Planned HOM Python procedural node-graph & render adapter.',
  },
];

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw || '')).digest('hex');
}

export function createWorkspaceService({ db }) {
  if (!db) {
    throw new Error('MongoDB db instance required for AW Creative Agent workspace service.');
  }

  const appsCol = db.collection('workspace_apps');
  const connectorsCol = db.collection('workspace_connectors');
  const pairingCodesCol = db.collection('workspace_pairing_codes');
  const projectsCol = db.collection('workspace_projects');
  const agentLogsCol = db.collection('workspace_agent_logs');

  let seedPromise = null;

  async function ensureSeededRegistry() {
    if (seedPromise) return seedPromise;
    seedPromise = (async () => {
      const validIds = CREATIVE_WORKSPACE_CATALOG.map((a) => a.appId);
      await appsCol.deleteMany({ appId: { $nin: validIds } });
      for (let i = 0; i < CREATIVE_WORKSPACE_CATALOG.length; i += 1) {
        const spec = CREATIVE_WORKSPACE_CATALOG[i];
        await appsCol.updateOne(
          { appId: spec.appId },
          {
            $set: { ...spec, visibility: 'public', enabled: true, sortOrder: i + 1, updatedAt: now() },
            $setOnInsert: { createdAt: now() },
          },
          { upsert: true }
        );
      }
    })();
    try {
      await seedPromise;
    } catch (err) {
      seedPromise = null;
      throw err;
    }
  }

  return {
    ensureSeededRegistry,

    async getAppsCatalog({ includeHidden = false } = {}) {
      await ensureSeededRegistry();
      const filter = includeHidden ? {} : { visibility: { $ne: 'hidden' } };
      return appsCol.find(filter).sort({ sortOrder: 1 }).toArray();
    },

    async createPairingChallenge(userId, { deviceName = 'Workstation' } = {}) {
      const code = `AWP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      await pairingCodesCol.insertOne({
        id: id('awpair'),
        userId,
        code,
        deviceName: String(deviceName || 'Workstation').trim().slice(0, 80),
        used: false,
        expiresAt,
        createdAt: now(),
      });
      return { pairingCode: code, expiresAt };
    },

    async completePairing({ code, deviceName = '', platform = 'macOS' }) {
      const clean = String(code || '').trim().toUpperCase();
      const challenge = await pairingCodesCol.findOne({ code: clean, used: false });
      if (!challenge) throw new Error('Invalid or already-used pairing code.');
      if (new Date(challenge.expiresAt).getTime() < Date.now()) {
        throw new Error('Pairing code expired.');
      }
      await pairingCodesCol.updateOne({ id: challenge.id }, { $set: { used: true, usedAt: now() } });

      const rawToken = `awagent_${crypto.randomBytes(24).toString('hex')}`;
      const conn = {
        id: id('awconn'),
        userId: challenge.userId,
        deviceName: String(deviceName || challenge.deviceName || 'Local Computer').slice(0, 80),
        platform: String(platform || 'macOS').slice(0, 50),
        secretHash: hashToken(rawToken),
        revoked: false,
        pairedAt: now(),
        lastSeenAt: now(),
      };
      await connectorsCol.insertOne(conn);
      return {
        connectorId: conn.id,
        deviceName: conn.deviceName,
        connectorToken: rawToken,
        pairedAt: conn.pairedAt,
      };
    },

    async issueDirectToken(userId, { deviceName = 'Local Workstation', platform = 'macOS' } = {}) {
      const rawToken = `awagent_${crypto.randomBytes(24).toString('hex')}`;
      const conn = {
        id: id('awconn'),
        userId,
        deviceName: String(deviceName || 'Local Workstation').slice(0, 80),
        platform: String(platform || 'macOS').slice(0, 50),
        secretHash: hashToken(rawToken),
        revoked: false,
        pairedAt: now(),
        lastSeenAt: now(),
      };
      await connectorsCol.insertOne(conn);
      return {
        connectorId: conn.id,
        deviceName: conn.deviceName,
        connectorToken: rawToken,
        pairedAt: conn.pairedAt,
      };
    },

    async listUserConnectors(userId) {
      const rows = await connectorsCol.find({ userId, revoked: { $ne: true } }).sort({ pairedAt: -1 }).toArray();
      return rows.map(({ secretHash: _omit, ...safe }) => safe);
    },

    async revokeConnector(userId, connectorId) {
      const doc = await connectorsCol.findOne({ id: connectorId });
      if (!doc) return { revoked: false };
      if (doc.userId !== userId) throw new Error('FORBIDDEN_CONNECTOR');
      await connectorsCol.updateOne({ id: connectorId, userId }, { $set: { revoked: true, revokedAt: now() } });
      return { revoked: true, id: connectorId };
    },

    async listUserProjects(userId) {
      return projectsCol.find({ userId }).sort({ updatedAt: -1 }).limit(60).toArray();
    },

    async saveProjectRecord(userId, payload = {}) {
      const projId = String(payload.id || id('awproj')).trim();
      const doc = {
        id: projId,
        userId,
        slug: String(payload.slug || projId).slice(0, 80),
        name: String(payload.name || 'Untitled Creative Project').slice(0, 140),
        appId: String(payload.appId || 'blender'),
        localManifest: payload.localManifest || null,
        messagesCount: Number(payload.messagesCount || 0),
        deliverables: Array.isArray(payload.deliverables) ? payload.deliverables.slice(0, 30) : [],
        updatedAt: now(),
      };
      await projectsCol.updateOne({ id: projId, userId }, { $set: doc, $setOnInsert: { createdAt: now() } }, { upsert: true });
      return projectsCol.findOne({ id: projId, userId });
    },

    async deleteProjectRecord(userId, projId) {
      await projectsCol.deleteOne({ id: projId, userId });
      return { deleted: true, id: projId };
    },

    async logAgentAction(entry) {
      await agentLogsCol.insertOne({ id: id('awlog'), ...entry, createdAt: now() });
    },

    async listAgentLogs(userId, limit = 40) {
      return agentLogsCol.find({ userId }).sort({ createdAt: -1 }).limit(limit).toArray();
    },

    async updateAdminApp(appId, patch = {}) {
      await ensureSeededRegistry();
      const allowed = {};
      for (const k of ['name', 'tagline', 'category', 'phaseStatus', 'visibility', 'enabled']) {
        if (patch[k] !== undefined) allowed[k] = patch[k];
      }
      allowed.updatedAt = now();
      await appsCol.updateOne({ appId }, { $set: allowed });
      return appsCol.findOne({ appId });
    },
  };
}
