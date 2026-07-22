import crypto from 'node:crypto';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

function json(statusCode, body) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(body),
  };
}

function getAdminApp() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON is missing.');
  let serviceAccount;
  try {
    serviceAccount = JSON.parse(raw);
  } catch {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON must contain valid one-line JSON.');
  }
  return initializeApp({ credential: cert(serviceAccount) });
}

function sign(params, apiSecret) {
  const serialized = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${Array.isArray(params[key]) ? params[key].join(',') : params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
}

async function authorize(event, resourceType) {
  const header = event.headers.authorization || event.headers.Authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw Object.assign(new Error('Authentication required.'), { statusCode: 401 });

  getAdminApp();
  const decoded = await getAuth().verifyIdToken(token);
  const profile = await getFirestore().collection('users').doc(decoded.uid).get();
  if (!profile.exists || profile.data()?.status !== 'active') {
    throw Object.assign(new Error('Your dashboard account is not active.'), { statusCode: 403 });
  }

  const role = profile.data()?.role;
  const allowed = resourceType === 'image'
    ? role === 'admin'
    : ['admin', 'developer'].includes(role);
  if (!allowed) throw Object.assign(new Error('Your role cannot upload this file type.'), { statusCode: 403 });
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed.' });

  try {
    const { resourceType = 'image' } = JSON.parse(event.body || '{}');
    if (!['image', 'raw'].includes(resourceType)) return json(400, { error: 'Invalid resource type.' });

    if (resourceType === 'raw' && process.env.CLOUDINARY_ALLOW_APK_UPLOAD !== 'true') {
      return json(403, {
        error: 'Direct APK upload is disabled. Use a secure APK link, or enable it only after Cloudinary approves APK delivery for your account.',
      });
    }

    await authorize(event, resourceType);

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      return json(500, { error: 'Cloudinary server environment variables are incomplete.' });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = resourceType === 'image'
      ? (process.env.CLOUDINARY_IMAGE_FOLDER || 'buildflow/app-icons')
      : (process.env.CLOUDINARY_BUILD_FOLDER || 'buildflow/builds');

    const params = {
      timestamp,
      folder,
      use_filename: true,
      unique_filename: true,
    };

    return json(200, {
      cloudName,
      apiKey,
      timestamp,
      params,
      signature: sign(params, apiSecret),
    });
  } catch (error) {
    console.error('Cloudinary signing error:', error);
    return json(error.statusCode || 500, { error: error.message || 'Unable to authorize upload.' });
  }
}
