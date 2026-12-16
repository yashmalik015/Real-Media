import crypto from 'node:crypto';
import { id, now } from '../database.js';

export const DAVINCI_APP_SPEC = {
  appId: 'davinci-resolve',
  name: 'DaVinci Resolve',
  developer: 'Blackmagic Design',
  tagline: 'Real Blackmagic Design DaVinci Resolve executing natively on your own Mac/PC, controlled cleanly from Assets Weber.',
  category: 'Video Editing, Color Grading, VFX & Audio',
  version: '21.1.0',
  integrationState: 'integrated',
  executionModel: 'local-user-workstation-connector',
  defaultLocalEndpoint: 'http://127.0.0.1:4848',
  supportedPlatforms: [
    'macOS 15+ (Apple Silicon / Intel) via Assets Weber Creative Connector',
  ],
  installationNotes:
    'Connects to DaVinci Resolve installed locally on your own computer. Video decoding, GPU effects, RAM cache and rendering use your local machine.',
  licenseRequirements:
    'Requires your own legitimately installed copy of DaVinci Resolve on your computer. Full external scripting API automation requires DaVinci Resolve Studio with Preferences > System > General > External scripting set to Local.',
  visibility: 'public',
  enabled: true,
  sortOrder: 1,
};

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw || '')).digest('hex');
}

export function createWorkspaceService({ db }) {
  if (!db) {
    throw new Error('MongoDB db instance required for Creative Workspace service.');
  }

  const appsCol = db.collection('workspace_apps');
  const connectorsCol = db.collection('workspace_connectors');
  const pairingCodesCol = db.collection('workspace_pairing_codes');
  const agentLogsCol = db.collection('workspace_agent_logs');

  let seedPromise = null;

  async function ensureSeededRegistry() {
    if (seedPromise) return seedPromise;
    seedPromise = (async () => {
      // Remove any obsolete AW Studio replacement or roadmap placeholders
      await appsCol.deleteMany({ appId: { $ne: 'davinci-resolve' } });

      const existing = await appsCol.findOne({ appId: 'davinci-resolve' });
      if (!existing) {
        await appsCol.insertOne({
          ...DAVINCI_APP_SPEC,
          createdAt: now(),
          updatedAt: now(),
        });
      } else if (existing.executionModel !== 'local-user-workstation-connector') {
        await appsCol.updateOne(
          { appId: 'davinci-resolve' },
          {
            $set: {
              ...DAVINCI_APP_SPEC,
              updatedAt: now(),
            },
          }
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

    async getAppsForUser(userId, { includeHidden = false } = {}) {
      await ensureSeededRegistry();
      const filter = includeHidden
        ? { appId: 'davinci-resolve' }
        : { appId: 'davinci-resolve', visibility: { $ne: 'hidden' } };
      const [apps, userConnectors] = await Promise.all([
        appsCol.find(filter).sort({ sortOrder: 1 }).toArray(),
        userId ? connectorsCol.find({ userId, revoked: { $ne: true } }).toArray() : Promise.resolve([]),
      ]);

      return apps.map((app) => ({
        ...app,
        pairedConnectorCount: userConnectors.length,
        userState: userConnectors.length > 0 ? 'paired_ready' : 'connector_required',
      }));
    },

    // Issue a short-lived user-scoped pairing code + direct loopback token so user can pair their Mac connector
    async createPairingChallenge(userId, { deviceName = 'My Workstation' } = {}) {
      const code = `AWP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      const challenge = {
        id: id('wspair'),
        userId,
        code,
        deviceName: String(deviceName || 'My Workstation').trim().slice(0, 80),
        used: false,
        expiresAt,
        createdAt: now(),
      };
      await pairingCodesCol.insertOne(challenge);
      return {
        pairingCode: code,
        expiresAt,
        deviceName: challenge.deviceName,
      };
    },

    // Exchanges pairing code (called by local connector or browser) -> issues isolated connectorSecret bound strictly to userId
    async completePairing({ code, deviceName = '', platform = 'macOS', appVersion = '' }) {
      const cleanCode = String(code || '').trim().toUpperCase();
      if (!cleanCode) throw new Error('Pairing code is required.');

      const challenge = await pairingCodesCol.findOne({ code: cleanCode, used: false });
      if (!challenge) {
        throw new Error('Invalid or already-used pairing code.');
      }
      if (new Date(challenge.expiresAt).getTime() < Date.now()) {
        throw new Error('Pairing code has expired. Generate a fresh code inside Creative Workspace.');
      }

      await pairingCodesCol.updateOne(
        { id: challenge.id },
        { $set: { used: true, usedAt: now() } }
      );

      const rawSecret = `awconn_${crypto.randomBytes(24).toString('hex')}`;
      const connector = {
        id: id('wsconn'),
        userId: challenge.userId,
        deviceName: String(deviceName || challenge.deviceName || 'Local Mac').trim().slice(0, 80),
        platform: String(platform || 'macOS').slice(0, 40),
        resolveVersion: String(appVersion || '').slice(0, 40),
        secretHash: hashToken(rawSecret),
        revoked: false,
        pairedAt: now(),
        lastSeenAt: now(),
      };
      await connectorsCol.insertOne(connector);

      return {
        connectorId: connector.id,
        userId: connector.userId,
        deviceName: connector.deviceName,
        connectorToken: rawSecret,
        pairedAt: connector.pairedAt,
      };
    },

    // Allows authenticated user in browser to mint a direct connector token for quick 1-click local setup
    async issueDirectConnectorToken(userId, { deviceName = 'Local Workstation', platform = 'macOS' } = {}) {
      const rawSecret = `awconn_${crypto.randomBytes(24).toString('hex')}`;
      const connector = {
        id: id('wsconn'),
        userId,
        deviceName: String(deviceName || 'Local Workstation').trim().slice(0, 80),
        platform: String(platform || 'macOS').slice(0, 40),
        secretHash: hashToken(rawSecret),
        revoked: false,
        pairedAt: now(),
        lastSeenAt: now(),
      };
      await connectorsCol.insertOne(connector);
      return {
        connectorId: connector.id,
        deviceName: connector.deviceName,
        connectorToken: rawSecret,
        pairedAt: connector.pairedAt,
      };
    },

    async verifyConnectorToken(connectorToken) {
      if (!connectorToken) return null;
      const secretHash = hashToken(connectorToken);
      const doc = await connectorsCol.findOne({ secretHash, revoked: { $ne: true } });
      if (!doc) return null;
      await connectorsCol.updateOne({ id: doc.id }, { $set: { lastSeenAt: now() } });
      return doc;
    },

    async listUserConnectors(userId) {
      const rows = await connectorsCol
        .find({ userId, revoked: { $ne: true } })
        .sort({ pairedAt: -1 })
        .toArray();
      return rows.map(({ secretHash: _omit, ...safe }) => safe);
    },

    async revokeConnector(userId, connectorId) {
      const doc = await connectorsCol.findOne({ id: connectorId });
      if (!doc) return { revoked: false };
      if (doc.userId !== userId) throw new Error('FORBIDDEN_CONNECTOR');
      await connectorsCol.updateOne(
        { id: connectorId, userId },
        { $set: { revoked: true, revokedAt: now() } }
      );
      return { revoked: true, id: connectorId };
    },

    async logAgentAction(entry) {
      await agentLogsCol.insertOne({
        id: id('wslog'),
        ...entry,
        createdAt: now(),
      });
    },

    async listAgentLogs(userId, limit = 40) {
      return agentLogsCol.find({ userId }).sort({ createdAt: -1 }).limit(limit).toArray();
    },

    async updateAdminApp(appId, patch = {}) {
      await ensureSeededRegistry();
      const allowed = {};
      for (const key of ['name', 'tagline', 'version', 'installationNotes', 'licenseRequirements', 'visibility', 'enabled', 'sortOrder']) {
        if (patch[key] !== undefined) allowed[key] = patch[key];
      }
      allowed.updatedAt = now();
      await appsCol.updateOne({ appId }, { $set: allowed });
      return appsCol.findOne({ appId });
    },
  };
}
