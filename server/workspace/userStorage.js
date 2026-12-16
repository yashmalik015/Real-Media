import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { uploadsDirectory } from '../fileStorage.js';

function sanitizeId(raw, fallback = 'default') {
  const clean = String(raw || '').replace(/[^a-zA-Z0-9._-]+/g, '_');
  return clean || fallback;
}

export function getWorkspaceStorageRoot() {
  const root = path.resolve(uploadsDirectory(), 'workspaces');
  fs.mkdirSync(root, { recursive: true });
  return root;
}

export function getUserWorkspaceDir(userId) {
  const safeUser = sanitizeId(userId, 'anonymous');
  const dir = path.join(getWorkspaceStorageRoot(), safeUser);
  fs.mkdirSync(path.join(dir, 'projects'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'media'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'exports'), { recursive: true });
  return dir;
}

export function getProjectWorkspaceDir(userId, projectId) {
  const userDir = getUserWorkspaceDir(userId);
  const safeProj = sanitizeId(projectId, 'proj');
  const projDir = path.join(userDir, 'projects', safeProj);
  fs.mkdirSync(path.join(projDir, 'media'), { recursive: true });
  fs.mkdirSync(path.join(projDir, 'exports'), { recursive: true });
  return projDir;
}

export function getSessionScratchDir(sessionId) {
  // Kept strictly separate from persistent project storage
  const safeSess = sanitizeId(sessionId, 'sess');
  const scratchDir = path.join(os.tmpdir(), 'aw-workspace-scratch', safeSess);
  fs.mkdirSync(scratchDir, { recursive: true });
  return scratchDir;
}

export function resolveSafeUserFile(userId, relativeOrSubpath) {
  const userDir = path.resolve(getUserWorkspaceDir(userId));
  const candidate = path.resolve(userDir, String(relativeOrSubpath || '').replace(/^\/+/, ''));
  if (!candidate.startsWith(userDir + path.sep) && candidate !== userDir) {
    throw new Error('Access denied: path escapes isolated user workspace.');
  }
  return candidate;
}

export function listUserWorkspaceFiles(userId, projectId = '') {
  const targetRoot = projectId
    ? getProjectWorkspaceDir(userId, projectId)
    : getUserWorkspaceDir(userId);

  const collect = (dir, prefix = '') => {
    if (!fs.existsSync(dir)) return [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const out = [];
    for (const ent of entries) {
      if (ent.name.startsWith('.')) continue;
      const full = path.join(dir, ent.name);
      const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) {
        out.push(...collect(full, rel));
      } else {
        const st = fs.statSync(full);
        out.push({
          name: ent.name,
          relativePath: rel,
          fullPath: full,
          size: st.size,
          updatedAt: st.mtime.toISOString(),
          folder: prefix.split('/')[0] || 'root',
        });
      }
    }
    return out;
  };

  return {
    workspaceRoot: targetRoot,
    files: collect(targetRoot),
  };
}
