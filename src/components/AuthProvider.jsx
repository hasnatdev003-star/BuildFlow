import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { auth, firebaseConfigured } from '../firebase';
import { provisionUser, subscribeUser } from '../services/firestore';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    let unsubscribeProfile;
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setProfile(null);
      setAuthError('');
      unsubscribeProfile?.();

      if (!user) {
        setLoading(false);
        return;
      }

      setLoading(true);
      unsubscribeProfile = subscribeUser(
        user.uid,
        (record) => {
          setProfile(record);
          setLoading(false);
        },
        (error) => {
          setAuthError(error.message || 'Unable to load your user profile.');
          setLoading(false);
        },
      );
    });

    return () => {
      unsubscribeAuth();
      unsubscribeProfile?.();
    };
  }, []);

  const value = useMemo(() => ({
    firebaseUser,
    profile,
    loading,
    authError,
    isAuthenticated: Boolean(firebaseUser),
    isActive: profile?.status === 'active',
    isAdmin: profile?.role === 'admin',
    canUploadBuilds: ['admin', 'developer'].includes(profile?.role) && profile?.status === 'active',
    canReviewBuilds: ['admin', 'qa'].includes(profile?.role) && profile?.status === 'active',
    async login(email, password) {
      if (!auth) throw new Error('Firebase is not configured.');
      return signInWithEmailAndPassword(auth, email.trim(), password);
    },
    async register(name, email, password) {
      if (!auth) throw new Error('Firebase is not configured.');
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(credential.user, { displayName: name.trim() });
      await provisionUser(credential.user, name);
      return credential;
    },
    async resetPassword(email) {
      if (!auth) throw new Error('Firebase is not configured.');
      return sendPasswordResetEmail(auth, email.trim());
    },
    async logout() {
      if (!auth) return;
      return signOut(auth);
    },
  }), [firebaseUser, profile, loading, authError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
