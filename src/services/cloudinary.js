import { auth } from '../firebase';

const SIGN_ENDPOINT = import.meta.env.VITE_CLOUDINARY_SIGN_ENDPOINT || '/.netlify/functions/cloudinary-sign';

async function requestUploadSignature(resourceType) {
  const user = auth?.currentUser;
  if (!user) throw new Error('Sign in before uploading a file.');

  const idToken = await user.getIdToken();
  const response = await fetch(SIGN_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ resourceType }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || 'Unable to authorize the Cloudinary upload.');
  }
  return payload;
}

export async function uploadCloudinaryFile({ file, resourceType = 'image', onProgress }) {
  if (!file) throw new Error('Choose a file first.');
  if (!['image', 'raw'].includes(resourceType)) throw new Error('Unsupported Cloudinary resource type.');

  const signed = await requestUploadSignature(resourceType);
  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', signed.apiKey);
  formData.append('timestamp', String(signed.timestamp));
  formData.append('signature', signed.signature);

  Object.entries(signed.params || {}).forEach(([key, value]) => {
    if (key !== 'timestamp' && value !== undefined && value !== null && value !== '') {
      formData.append(key, String(value));
    }
  });

  const endpoint = `https://api.cloudinary.com/v1_1/${signed.cloudName}/${resourceType}/upload`;

  const result = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);
    xhr.upload.addEventListener('progress', (event) => {
      if (!event.lengthComputable) return;
      onProgress?.(Math.round((event.loaded / event.total) * 100));
    });
    xhr.addEventListener('load', () => {
      const payload = (() => {
        try { return JSON.parse(xhr.responseText || '{}'); } catch { return {}; }
      })();
      if (xhr.status >= 200 && xhr.status < 300) resolve(payload);
      else reject(new Error(payload?.error?.message || 'Cloudinary rejected the file upload.'));
    });
    xhr.addEventListener('error', () => reject(new Error('Network error while uploading to Cloudinary.')));
    xhr.addEventListener('abort', () => reject(new Error('Cloudinary upload was cancelled.')));
    xhr.send(formData);
  });

  return {
    downloadUrl: result.secure_url || result.url || '',
    cloudinaryPublicId: result.public_id || '',
    cloudinaryResourceType: result.resource_type || resourceType,
    cloudinaryVersion: result.version || null,
    fileName: file.name || result.original_filename || '',
    fileSize: Number(result.bytes || file.size || 0),
  };
}
