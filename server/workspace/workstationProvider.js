import os from 'node:os';
import { davinciAdapter } from './adapters/DaVinciResolveAdapter.js';

/**
 * Provider-independent workstation abstraction.
 * Allows plugging any dedicated GPU cloud provider (AWS G5/G6, CoreWeave, RunPod, Lambda, custom Linux VM)
 * without rewriting the Creative Workspace session lifecycle or frontend.
 */

export class LocalMacDevWorkstationProvider {
  constructor() {
    this.providerId = 'local-mac-dev';
    this.label = 'Local macOS Development Prototype (Single-User Dev Only)';
    this.streamingProtocol = 'socket-desktop-dev';
    this.isProductionSafe = false;
  }

  isAvailable() {
    const disabled = process.env.WORKSPACE_ALLOW_LOCAL_DEV === 'false';
    return process.platform === 'darwin' && !disabled;
  }

  async getReadiness() {
    const resolveInstall = await davinciAdapter.checkInstallation();
    const resolveRunning = await davinciAdapter.isRunning();
    return {
      providerId: this.providerId,
      ready: this.isAvailable() && resolveInstall.installed,
      isProductionSafe: false,
      streamingProtocol: this.streamingProtocol,
      host: {
        platform: process.platform,
        arch: os.arch(),
        cpus: os.cpus().length,
        totalMemGb: Math.round((os.totalmem() / (1024 ** 3)) * 10) / 10,
      },
      installedApps: resolveInstall.installed ? ['davinci-resolve'] : [],
      resolveInstall,
      resolveRunning,
      warning:
        'Development prototype bound to local macOS desktop display. Single-user testing only — do not expose as multi-user production.',
    };
  }

  async allocateWorkstation({ userId, sessionId, appId }) {
    if (!this.isAvailable()) {
      throw new Error('Local macOS dev workstation provider is disabled or unavailable on this OS.');
    }
    if (appId !== 'davinci-resolve') {
      throw new Error(`Application "${appId}" is not integrated yet.`);
    }
    const install = await davinciAdapter.checkInstallation();
    if (!install.installed) {
      throw new Error('DaVinci Resolve was not found on this local workstation.');
    }
    return {
      workstationId: `local-mac-${os.hostname().toLowerCase().replace(/[^a-z0-9-]+/g, '-')}`,
      providerId: this.providerId,
      streamingProtocol: this.streamingProtocol,
      assignedUserId: userId,
      sessionId,
      singleUserLocked: true,
      specs: {
        cpu: `${os.cpus().length} cores (${os.arch()})`,
        ramGb: Math.round(os.totalmem() / (1024 ** 3)),
        gpu: 'Apple Silicon Unified GPU (Local Dev)',
        os: `${os.type()} ${os.release()}`,
      },
    };
  }

  async startApplication({ appId }) {
    if (appId !== 'davinci-resolve') {
      throw new Error(`Unsupported app: ${appId}`);
    }
    return davinciAdapter.launch({ headless: false });
  }

  async stopApplication() {
    // Attempt graceful scripting quit only if desired; otherwise session stops streaming
    return { stoppedStream: true };
  }
}

export class CloudGPUWorkstationProvider {
  constructor() {
    this.providerId = 'cloud-gpu-webrtc';
    this.label = 'Remote GPU Workstation (WebRTC / Selkies Cloud)';
    this.streamingProtocol = 'webrtc';
    this.isProductionSafe = true;
  }

  getConfigurationStatus() {
    const endpoint = String(process.env.WORKSPACE_CLOUD_ENDPOINT || '').trim();
    const secret = String(process.env.WORKSPACE_WORKER_SECRET || '').trim();
    const cloudVendor = String(process.env.WORKSPACE_CLOUD_PROVIDER || '').trim();
    const configured = Boolean(endpoint && secret);
    return {
      configured,
      vendor: cloudVendor || 'unconfigured',
      hasEndpoint: Boolean(endpoint),
      hasWorkerSecret: Boolean(secret),
      missingRequirements: [
        ...(!endpoint ? ['WORKSPACE_CLOUD_ENDPOINT (private/VPC GPU workstation orchestrator URL)'] : []),
        ...(!secret ? ['WORKSPACE_WORKER_SECRET (internal mTLS / HMAC authentication key)'] : []),
        ...(!cloudVendor ? ['GPU VM / container host (e.g., Linux x86_64 NVIDIA L4 / RTX A4000+ with Selkies-GStreamer WebRTC & official DaVinci Resolve Studio installer)'] : []),
      ],
    };
  }

  async getReadiness() {
    const cfg = this.getConfigurationStatus();
    return {
      providerId: this.providerId,
      ready: cfg.configured,
      isProductionSafe: true,
      streamingProtocol: this.streamingProtocol,
      configuration: cfg,
      missingRequirements: cfg.missingRequirements,
    };
  }

  async allocateWorkstation() {
    const cfg = this.getConfigurationStatus();
    if (!cfg.configured) {
      throw new Error(
        `Cloud GPU workstation infrastructure is not provisioned yet. Missing: ${cfg.missingRequirements.join('; ')}`
      );
    }
    // Live orchestration call to configured VPC worker endpoint
    const endpoint = String(process.env.WORKSPACE_CLOUD_ENDPOINT).replace(/\/$/, '');
    const res = await fetch(`${endpoint}/internal/workstations/allocate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Workspace-Worker-Secret': process.env.WORKSPACE_WORKER_SECRET,
      },
      body: JSON.stringify({ appId: 'davinci-resolve' }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Remote workstation allocation failed (${res.status}).`);
    }
    return res.json();
  }
}

export function selectWorkstationProvider(preferredMode = 'auto') {
  const cloud = new CloudGPUWorkstationProvider();
  const local = new LocalMacDevWorkstationProvider();

  if (preferredMode === 'cloud') return cloud;
  if (preferredMode === 'local') return local;

  // Auto mode: prefer configured cloud GPU infrastructure, else local Mac dev prototype if available
  if (cloud.getConfigurationStatus().configured) return cloud;
  if (local.isAvailable()) return local;
  return cloud;
}
