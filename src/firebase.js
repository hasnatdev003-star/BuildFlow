import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];

export const firebaseMissingKeys = requiredKeys.filter((key) => !firebaseConfig[key]);
export const firebaseConfigured = firebaseMissingKeys.length === 0;

const app = firebaseConfigured ? initializeApp(firebaseConfig) : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

export const cloudinaryImageUploadEnabled = import.meta.env.VITE_CLOUDINARY_IMAGE_UPLOAD_ENABLED === 'true';
export const cloudinaryApkUploadEnabled = import.meta.env.VITE_CLOUDINARY_APK_UPLOAD_ENABLED === 'true';
