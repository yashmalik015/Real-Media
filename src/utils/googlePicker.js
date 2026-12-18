/**
 * Google Picker launcher using Google Identity Services (GIS) client-side
 * per-file authorization (`drive.file`). Only uses public clientId & apiKey
 * from /api/storage/gdrive/picker-config — never touches backend OAuth tokens.
 */

let gapiLoadedPromise = null;
let gisLoadedPromise = null;

function loadExternalScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

async function ensureGooglePickerScripts() {
  if (!gapiLoadedPromise) {
    gapiLoadedPromise = loadExternalScript('https://apis.google.com/js/api.js').then(
      () =>
        new Promise((resolve, reject) => {
          if (!window.gapi) return reject(new Error('Google API script unavailable.'));
          window.gapi.load('picker', { callback: resolve, onerror: reject });
        })
    );
  }
  if (!gisLoadedPromise) {
    gisLoadedPromise = loadExternalScript('https://accounts.google.com/gsi/client');
  }
  await Promise.all([gapiLoadedPromise, gisLoadedPromise]);
}

export async function openGoogleDriveVideoPicker(pickerConfig) {
  if (!pickerConfig?.enabled || !pickerConfig?.clientId || !pickerConfig?.apiKey) {
    throw new Error('Google Picker requires Client ID and Google Picker / Firebase API Key configured on server.');
  }

  await ensureGooglePickerScripts();

  const accessToken = await new Promise((resolve, reject) => {
    if (!window.google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services did not initialize.'));
      return;
    }
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: pickerConfig.clientId,
      scope: pickerConfig.scope || 'https://www.googleapis.com/auth/drive.file',
      callback: (resp) => {
        if (resp?.error) {
          reject(new Error(resp.error_description || resp.error));
        } else if (!resp?.access_token) {
          reject(new Error('No Google authorization token returned by Picker popup.'));
        } else {
          resolve(resp.access_token);
        }
      },
      error_callback: (err) => reject(new Error(err?.message || 'Google Picker popup closed or blocked.')),
    });
    client.requestAccessToken({ prompt: '' });
  });

  return new Promise((resolve, reject) => {
    if (!window.google?.picker) {
      reject(new Error('Google Picker library did not load.'));
      return;
    }
    const docsView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS_VIDEOS)
      .setIncludeFolders(true)
      .setMimeTypes('video/mp4,video/webm,video/quicktime,video/x-matroska,video/x-msvideo');

    const builder = new window.google.picker.PickerBuilder()
      .addView(docsView)
      .setOAuthToken(accessToken)
      .setDeveloperKey(pickerConfig.apiKey)
      .setTitle('Select Product Demo Video from Google Drive')
      .setCallback((data) => {
        if (data.action === window.google.picker.Action.PICKED) {
          const doc = data.docs?.[0];
          if (!doc?.id) {
            reject(new Error('No Google Drive file selected.'));
            return;
          }
          resolve({
            fileId: doc.id,
            name: doc.name || '',
            mimeType: doc.mimeType || 'video/mp4',
            url: doc.url || `https://drive.google.com/file/d/${doc.id}/view`,
          });
        } else if (data.action === window.google.picker.Action.CANCEL) {
          resolve(null);
        }
      });

    if (pickerConfig.appId) {
      builder.setAppId(pickerConfig.appId);
    }

    builder.build().setVisible(true);
  });
}
