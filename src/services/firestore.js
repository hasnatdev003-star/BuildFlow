import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';

function ensureDb() {
  if (!db) throw new Error('Firebase is not configured. Add your VITE_FIREBASE_* variables.');
}

export async function provisionUser(user, name) {
  ensureDb();
  const bootstrapRef = doc(db, 'system', 'bootstrap');
  const userRef = doc(db, 'users', user.uid);

  await runTransaction(db, async (transaction) => {
    const [bootstrapSnap, userSnap] = await Promise.all([
      transaction.get(bootstrapRef),
      transaction.get(userRef),
    ]);

    if (userSnap.exists()) return;

    const base = {
      name: name?.trim() || user.displayName || user.email?.split('@')[0] || 'Team member',
      email: user.email || '',
      photoURL: user.photoURL || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (!bootstrapSnap.exists()) {
      transaction.set(bootstrapRef, {
        adminUid: user.uid,
        createdAt: serverTimestamp(),
      });
      transaction.set(userRef, {
        ...base,
        role: 'admin',
        status: 'active',
      });
    } else {
      transaction.set(userRef, {
        ...base,
        role: 'developer',
        status: 'pending',
      });
    }
  });
}

export function subscribeUser(uid, callback, onError) {
  ensureDb();
  return onSnapshot(doc(db, 'users', uid), (snap) => {
    callback(snap.exists() ? { id: snap.id, ...snap.data() } : null);
  }, onError);
}

export function subscribeApps(callback, onError) {
  ensureDb();
  const q = query(collection(db, 'apps'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
  }, onError);
}

export function subscribeBuilds(callback, onError) {
  ensureDb();
  const q = query(collection(db, 'builds'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
  }, onError);
}

export function subscribeUsers(callback, onError) {
  ensureDb();
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((item) => ({ id: item.id, ...item.data() })));
  }, onError);
}

export async function createAppRecord(data, actor) {
  ensureDb();
  return addDoc(collection(db, 'apps'), {
    name: data.name.trim(),
    packageName: data.packageName.trim(),
    platform: 'Android',
    color: data.color || '#5b6cff',
    iconUrl: data.iconUrl?.trim() || '',
    iconPublicId: data.iconPublicId || '',
    description: data.description?.trim() || '',
    leadDeveloperUid: data.leadDeveloperUid || '',
    leadDeveloperName: data.leadDeveloperName || '',
    createdByUid: actor.uid,
    createdByName: actor.name,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateAppRecord(id, data) {
  ensureDb();
  return updateDoc(doc(db, 'apps', id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteAppRecord(id) {
  ensureDb();
  return deleteDoc(doc(db, 'apps', id));
}

export async function createBuildRecord(data, actor) {
  ensureDb();
  const payload = {
    appId: data.appId,
    appName: data.appName,
    versionName: data.versionName.trim(),
    versionCode: Number(data.versionCode),
    buildType: data.buildType,
    releaseStage: data.releaseStage || 'qa',
    downloadUrl: data.downloadUrl?.trim() || '',
    sourceType: data.sourceType || 'link',
    cloudinaryPublicId: data.cloudinaryPublicId || '',
    cloudinaryResourceType: data.cloudinaryResourceType || '',
    cloudinaryVersion: data.cloudinaryVersion || null,
    fileName: data.fileName || '',
    fileSize: data.fileSize || 0,
    releaseNotes: data.releaseNotes?.trim() || '',
    issueRefs: data.issueRefs?.trim() || '',
    uploadedByUid: actor.uid,
    uploadedByName: actor.name,
    uploadedByEmail: actor.email,
    qaStatus: 'pending',
    qaNotes: '',
    testedByUid: '',
    testedByName: '',
    testedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  return addDoc(collection(db, 'builds'), payload);
}

export async function updateBuildRecord(id, data) {
  ensureDb();
  return updateDoc(doc(db, 'builds', id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function reviewBuild(id, data, actor) {
  ensureDb();
  return updateDoc(doc(db, 'builds', id), {
    qaStatus: data.qaStatus,
    releaseStage: data.releaseStage,
    qaNotes: data.qaNotes?.trim() || '',
    testedByUid: actor.uid,
    testedByName: actor.name,
    testedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteBuildRecord(id) {
  ensureDb();
  return deleteDoc(doc(db, 'builds', id));
}

export async function updateTeamMember(uid, data) {
  ensureDb();
  return updateDoc(doc(db, 'users', uid), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

export async function updateOwnProfile(uid, data) {
  ensureDb();
  return updateDoc(doc(db, 'users', uid), {
    name: data.name.trim(),
    updatedAt: serverTimestamp(),
  });
}

export async function getUserRecord(uid) {
  ensureDb();
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function ensureUserRecord(user) {
  ensureDb();
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    await setDoc(userRef, {
      name: user.displayName || user.email?.split('@')[0] || 'Team member',
      email: user.email || '',
      photoURL: user.photoURL || '',
      role: 'developer',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
}
