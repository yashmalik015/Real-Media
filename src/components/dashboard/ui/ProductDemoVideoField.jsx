import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  FolderOpen,
  Link2,
  Play,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import {
  api,
  extractGoogleDriveId,
  getProductDemoVideoUrl,
  isGoogleDriveUrl,
  mediaUrl,
} from '../../../api.js';
import { openGoogleDriveVideoPicker } from '../../../utils/googlePicker.js';
import { FuturisticVideoPlayer } from '../../ui/FuturisticVideoPlayer.jsx';
import { GoogleDriveConnectCard } from './GoogleDriveConnectCard.jsx';

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n <= 0) return '';
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function ProductDemoVideoField({
  productId = null,
  value = {},
  onChange,
  onUploadingChange,
  onNotify,
}) {
  const [storageStatus, setStorageStatus] = useState(null);
  const [pickerConfig, setPickerConfig] = useState(null);
  const [showDriveSetup, setShowDriveSetup] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [validatingLink, setValidatingLink] = useState(false);
  const [pickingDrive, setPickingDrive] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const linkInput = value.driveWebViewLink || value.videoUrl || '';

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getStorageStatus().catch(() => null),
      api.getDrivePickerConfig().catch(() => null),
    ]).then(([st, pk]) => {
      if (!active) return;
      if (st) setStorageStatus(st);
      if (pk) setPickerConfig(pk);
    });
    return () => {
      active = false;
    };
  }, []);

  const setBusyUpload = (busy) => {
    setUploading(busy);
    if (onUploadingChange) onUploadingChange(busy);
  };

  const applyVideoPatch = (patch) => {
    onChange({
      ...value,
      ...patch,
    });
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!storageStatus?.gdriveConfigured || storageStatus?.connectionState === 'error') {
      setShowDriveSetup(true);
      const errMsg = 'Connect Google Drive first — product demo videos can only be stored in Google Drive (Assets Weber / Products / Demo Videos).';
      setFeedback({ ok: false, text: errMsg });
      onNotify?.(errMsg);
      return;
    }

    setFeedback(null);
    setBusyUpload(true);
    setUploadProgress(1);

    try {
      const uploaded = await api.uploadFileInChunks(file, {
        folder: 'Products/Demo Videos',
        requireDrive: true,
        onProgress: (pct) => setUploadProgress(pct),
      });

      if (!uploaded?.fileId) {
        throw new Error('Google Drive did not return a confirmed file ID.');
      }

      const streamUrl = uploaded.url || `/api/storage/gdrive/stream/${encodeURIComponent(uploaded.fileId)}`;
      applyVideoPatch({
        videoUrl: streamUrl,
        driveFileId: uploaded.fileId,
        driveFileName: uploaded.filename || file.name,
        driveMimeType: uploaded.mimeType || file.type || 'video/mp4',
        driveFileSize: uploaded.size || file.size || 0,
        driveResourceKey: uploaded.resourceKey || '',
        driveWebViewLink: uploaded.webViewLink || '',
        videoStorageProvider: 'gdrive',
        videoStatus: 'ready',
        videoError: '',
        ...(uploaded.thumbnailUrl && !value.thumbnailUrl ? { thumbnailUrl: uploaded.thumbnailUrl } : {}),
      });
      setFeedback({
        ok: true,
        text: `Uploaded & verified on Google Drive: ${uploaded.filename || file.name} (${uploaded.fileId})`,
      });
      onNotify?.('Demo video uploaded to Google Drive.');
    } catch (err) {
      const msg = err.message || 'Google Drive upload failed.';
      setFeedback({ ok: false, text: msg });
      onNotify?.(msg);
    } finally {
      setBusyUpload(false);
    }
  };

  const handleValidateLink = async (overrideUrl = null, overrideRk = '') => {
    const raw = String(overrideUrl ?? linkInput ?? '').trim();
    if (!raw) {
      setFeedback({ ok: false, text: 'Paste a Google Drive video file link first.' });
      return;
    }
    if (raw.startsWith('/uploads/')) {
      setFeedback({
        ok: false,
        text: 'Local /uploads/ paths are disabled. Upload the video to Google Drive or paste a Google Drive file link.',
      });
      return;
    }
    if (isGoogleDriveUrl(raw) && !extractGoogleDriveId(raw)) {
      setFeedback({
        ok: false,
        text: 'Folder URL detected — paste a Google Drive file link (/file/d/FILE_ID/view or ?id=FILE_ID).',
      });
      return;
    }

    setValidatingLink(true);
    setFeedback(null);
    try {
      const meta = await api.validateDriveVideoLink(raw, overrideRk);
      const streamUrl = `/api/storage/gdrive/stream/${encodeURIComponent(meta.fileId)}${
        meta.resourceKey ? `?resourceKey=${encodeURIComponent(meta.resourceKey)}` : ''
      }`;
      applyVideoPatch({
        videoUrl: streamUrl,
        driveFileId: meta.fileId,
        driveFileName: meta.fileName,
        driveMimeType: meta.mimeType,
        driveFileSize: meta.size,
        driveResourceKey: meta.resourceKey || '',
        driveWebViewLink: meta.webViewLink || raw,
        videoStorageProvider: 'gdrive',
        videoStatus: 'ready',
        videoError: '',
        ...(meta.thumbnailUrl && !value.thumbnailUrl ? { thumbnailUrl: meta.thumbnailUrl } : {}),
      });
      setFeedback({
        ok: true,
        text: `Verified Drive file: ${meta.fileName} (${formatBytes(meta.size) || meta.mimeType})`,
      });
    } catch (err) {
      setFeedback({ ok: false, text: err.message || 'Could not verify Google Drive file access.' });
    } finally {
      setValidatingLink(false);
    }
  };

  const handleOpenPicker = async () => {
    setPickingDrive(true);
    setFeedback(null);
    try {
      const cfg = pickerConfig || (await api.getDrivePickerConfig());
      const picked = await openGoogleDriveVideoPicker(cfg);
      if (!picked?.fileId) return;
      await handleValidateLink(picked.url || picked.fileId);
    } catch (err) {
      setFeedback({ ok: false, text: err.message || 'Google Picker failed.' });
    } finally {
      setPickingDrive(false);
    }
  };

  const handleClear = () => {
    setFeedback(null);
    setShowPreview(false);
    applyVideoPatch({
      videoUrl: '',
      driveFileId: '',
      driveFileName: '',
      driveMimeType: '',
      driveFileSize: 0,
      driveResourceKey: '',
      driveWebViewLink: '',
      videoStorageProvider: 'none',
      videoStatus: 'none',
      videoError: '',
    });
  };

  const isHealthyDrive = Boolean(storageStatus?.gdriveConfigured && storageStatus?.connectionState !== 'error');
  const isMissingLegacy = value.videoStatus === 'missing_legacy';
  const hasConfirmedDrive = Boolean(value.driveFileId && value.videoStorageProvider === 'gdrive' && !isMissingLegacy);
  const previewSrc = value.driveFileId
    ? (productId && !linkInput.includes('/api/storage/gdrive/stream/')
        ? getProductDemoVideoUrl({ ...value, id: productId })
        : mediaUrl(
            `/api/storage/gdrive/stream/${encodeURIComponent(value.driveFileId)}${
              value.driveResourceKey ? `?resourceKey=${encodeURIComponent(value.driveResourceKey)}` : ''
            }`
          ))
    : (value.videoUrl && !String(value.videoUrl).startsWith('/uploads/') ? mediaUrl(value.videoUrl) : '');

  return (
    <div
      style={{
        padding: 16,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 23, 79, 0.04)',
        border: '1px solid rgba(255, 23, 79, 0.28)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Video size={15} color="#FF174F" />
          <span style={{ color: '#FF174F', fontFamily: "'JetBrains Mono', monospace", fontSize: '0.72rem', fontWeight: 700 }}>
            PRODUCT DEMO VIDEO // GOOGLE DRIVE ONLY
          </span>
          <span
            style={{
              padding: '2px 8px',
              borderRadius: 4,
              backgroundColor: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              color: '#D4D4DC',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '0.62rem',
            }}
          >
            {storageStatus?.productVideosFolderPath || 'Assets Weber / Products / Demo Videos'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowDriveSetup((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 11px',
            borderRadius: 6,
            border: isHealthyDrive
              ? '1px solid rgba(52,211,153,0.4)'
              : '1px solid rgba(255,150,61,0.5)',
            background: isHealthyDrive ? 'rgba(52,211,153,0.1)' : 'rgba(255,150,61,0.14)',
            color: isHealthyDrive ? '#34D399' : '#FF963D',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '0.66rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <Cloud size={12} />
          {isHealthyDrive
            ? `DRIVE: ${storageStatus.connectedEmail || 'CONNECTED'}`
            : storageStatus?.gdriveConfigured
              ? 'RECONNECT GOOGLE DRIVE'
              : 'CONNECT GOOGLE DRIVE'}
        </button>
      </div>

      {showDriveSetup && (
        <GoogleDriveConnectCard compact onStatusChange={(s) => setStorageStatus(s)} />
      )}

      {isMissingLegacy && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 8,
            backgroundColor: 'rgba(255,150,61,0.12)',
            border: '1px solid rgba(255,150,61,0.4)',
            color: '#FFB469',
            fontSize: '0.8rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
          }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Re-upload Required:</strong>{' '}
            {value.videoError || 'Legacy local video file no longer exists on the server. Upload a replacement video to Google Drive.'}
            {value.videoLegacyUrl ? ` (${value.videoLegacyUrl})` : ''}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
        {/* Direct Upload to Google Drive */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '0.7rem',
              fontFamily: "'JetBrains Mono', monospace",
              color: 'rgba(255,255,255,0.72)',
              marginBottom: 6,
            }}
          >
            UPLOAD VIDEO FILE TO GOOGLE DRIVE
          </label>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 12px',
              borderRadius: 8,
              backgroundColor: '#0A0A0E',
              border: '1px dashed rgba(255,23,79,0.48)',
              color: '#FFFFFF',
              fontSize: '0.82rem',
              cursor: uploading ? 'wait' : 'pointer',
            }}
          >
            <UploadCloud size={16} color="#FF174F" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {uploading ? `Uploading to Drive... ${uploadProgress}%` : 'Choose UI video file (MP4/WebM/MOV)...'}
            </span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/x-matroska,video/x-msvideo,.mp4,.m4v,.webm,.mov,.mkv,.avi"
              disabled={uploading}
              style={{ display: 'none' }}
              onChange={handleFileSelect}
            />
          </label>
        </div>

        {/* Paste & Verify Drive Link OR Pick */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <label
              style={{
                fontSize: '0.7rem',
                fontFamily: "'JetBrains Mono', monospace",
                color: 'rgba(255,255,255,0.72)',
              }}
            >
              OR PASTE GOOGLE DRIVE LINK
            </label>
            {(linkInput || value.driveFileId || value.videoUrl) && (
              <button
                type="button"
                onClick={handleClear}
                style={{ background: 'none', border: 'none', color: '#FF7096', fontSize: '0.68rem', cursor: 'pointer' }}
              >
                Clear Video
              </button>
            )}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              type="text"
              value={linkInput}
              onChange={(e) => {
                const nextVal = e.target.value;
                if (!nextVal.trim()) {
                  handleClear();
                } else {
                  applyVideoPatch({ videoUrl: nextVal, driveFileId: '', driveWebViewLink: '' });
                }
              }}
              placeholder="https://drive.google.com/file/d/.../view"
              style={{
                flex: 1,
                minWidth: 0,
                padding: '9px 11px',
                borderRadius: 8,
                backgroundColor: '#0A0A0E',
                border: '1px solid rgba(255,255,255,0.14)',
                color: '#FFFFFF',
                fontSize: '0.84rem',
                outline: 'none',
              }}
            />
            <button
              type="button"
              disabled={validatingLink || !linkInput.trim()}
              onClick={() => handleValidateLink()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '0 12px',
                borderRadius: 8,
                border: '1px solid rgba(255,23,79,0.45)',
                background: 'rgba(255,23,79,0.14)',
                color: '#FFFFFF',
                fontSize: '0.75rem',
                fontWeight: 600,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            >
              <Link2 size={13} />
              <span>{validatingLink ? 'Verifying...' : 'Verify'}</span>
            </button>
            {pickerConfig?.enabled && (
              <button
                type="button"
                disabled={pickingDrive}
                onClick={handleOpenPicker}
                title="Select from Google Drive"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '0 11px',
                  borderRadius: 8,
                  border: '1px solid rgba(255,255,255,0.16)',
                  background: '#14141C',
                  color: '#FFFFFF',
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <FolderOpen size={13} />
                <span>{pickingDrive ? '...' : 'Picker'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {uploading && (
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.72rem', color: '#FF174F' }}>
          Streaming to Google Drive ({storageStatus?.productVideosFolderPath || 'Assets Weber / Products / Demo Videos'})... {uploadProgress}%
          <div style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: 5, overflow: 'hidden' }}>
            <div style={{ width: `${uploadProgress}%`, height: '100%', backgroundColor: '#FF174F', transition: 'width 0.15s ease' }} />
          </div>
        </div>
      )}

      {feedback && (
        <div
          style={{
            padding: '9px 12px',
            borderRadius: 7,
            fontSize: '0.78rem',
            backgroundColor: feedback.ok ? 'rgba(52,211,153,0.1)' : 'rgba(255,23,79,0.14)',
            border: `1px solid ${feedback.ok ? 'rgba(52,211,153,0.38)' : 'rgba(255,23,79,0.45)'}`,
            color: feedback.ok ? '#34D399' : '#FF7096',
          }}
        >
          {feedback.text}
        </div>
      )}

      {hasConfirmedDrive && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 8,
            backgroundColor: 'rgba(52,211,153,0.08)',
            border: '1px solid rgba(52,211,153,0.3)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <CheckCircle2 size={16} color="#34D399" style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFFFFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {value.driveFileName || 'Confirmed Google Drive Video'}
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.66rem', color: '#9BE7C4' }}>
                Drive ID: {value.driveFileId}
                {value.driveMimeType ? ` • ${value.driveMimeType}` : ''}
                {value.driveFileSize ? ` • ${formatBytes(value.driveFileSize)}` : ''}
              </div>
            </div>
          </div>

          {previewSrc && (
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 6,
                backgroundColor: '#FF174F',
                border: 'none',
                color: '#FFFFFF',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '0.68rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {showPreview ? <X size={12} /> : <Play size={12} fill="currentColor" />}
              <span>{showPreview ? 'Hide Preview' : 'Preview Playback'}</span>
            </button>
          )}
        </div>
      )}

      {showPreview && previewSrc && (
        <div style={{ aspectRatio: '16 / 9', borderRadius: 10, overflow: 'hidden', backgroundColor: '#000', border: '1px solid rgba(255,255,255,0.12)' }}>
          <FuturisticVideoPlayer
            src={previewSrc}
            title={value.driveFileName || 'Demo Video Preview'}
            autoPlay
          />
        </div>
      )}
    </div>
  );
}

export default ProductDemoVideoField;
