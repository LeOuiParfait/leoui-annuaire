'use client';

import PageLoader from '@/components/loaders/PageLoader';
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut as firebaseSignOut,
  signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider, updateProfile,
  User,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import { getDocument, getDocuments, setDocument, addDocument } from '@/lib/db';
import { notifySignup } from '@/lib/notify-signup';

const GOOGLE_REDIRECT_KEY = 'leoui_google_redirect';

/** Message utilisateur pour une erreur de connexion Google, ou null si l'annulation est volontaire. */
export function googleAuthErrorMessage(err: any): string | null {
  const code = err?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') return null;
  if (code === 'auth/account-exists-with-different-credential') return 'Un compte existe déjà avec cet email. Connectez-vous par email et mot de passe.';
  if (code === 'auth/network-request-failed') return 'Problème de réseau. Vérifiez votre connexion et réessayez.';
  if (code === 'auth/too-many-requests') return 'Trop de tentatives. Patientez quelques instants avant de réessayer.';
  if (code === 'auth/user-disabled') return 'Ce compte a été désactivé. Contactez le support.';
  if (code === 'auth/unauthorized-domain') return 'Ce domaine n’est pas autorisé pour la connexion Google. Contactez le support.';
  if (code === 'auth/operation-not-allowed') return 'La connexion Google est momentanément indisponible. Utilisez votre email et mot de passe.';
  return 'Erreur lors de la connexion avec Google. Veuillez réessayer.';
}

interface AuthUser {
  uid: string;
  email: string | null;
  role?: 'client' | 'planner' | 'admin' | 'vendor';
  vendorType?: string;
  displayName?: string | null;
  photoURL?: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  /** Le compte possède un projet mariage (doc `events`) → accès Espace couple. */
  hasCoupleSpace: boolean;
  signIn: (email: string, password: string, redirectTo?: string) => Promise<void>;
  signInWithGoogle: (redirectTo?: string) => Promise<{ isNew: boolean }>;
  signOut: () => Promise<void>;
  signOutTo: (path: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  hasCoupleSpace: false,
  signIn: async () => {},
  signInWithGoogle: async () => ({ isNew: false }),
  signOut: async () => {},
  signOutTo: async () => {},
  refreshUser: async () => {},
});

function getRoleDashboard(role?: string) {
  if (role === 'admin') return '/gestion-627394ec';
  if (role === 'planner' || role === 'vendor') return '/espace-prestataire';
  return '/espace-couple';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [hasCoupleSpace, setHasCoupleSpace] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (!firebaseUser) {
        setUser(null);
        setHasCoupleSpace(false);
        setLoading(false);
        return;
      }

      // Lecture du profil : displayName + couple_space - un seul doc read, AVANT
      // setLoading(false) → pas de flash dans le menu.
      let displayName = firebaseUser.displayName;
      let coupleSpaceFromProfile = false;
      try {
        const profile = (await getDocument('profiles', firebaseUser.uid)) as {
          name?: string;
          couple_space?: boolean;
        } | null;

        // displayName absent → on prend le nom du profil et on répare Firebase.
        if (!displayName && profile?.name) {
          displayName = profile.name;
          updateProfile(firebaseUser, { displayName }).catch(() => {});
        }

        if (profile?.couple_space === true) {
          coupleSpaceFromProfile = true;
        } else if (profile && !('couple_space' in profile)) {
          // Ancien compte (créé avant le flag) : on vérifie les events et on migre
          // silencieusement pour que la prochaine connexion soit instantanée.
          const events = await getDocuments('events', [
            { field: 'client_id', operator: '==', value: firebaseUser.uid },
          ]);
          coupleSpaceFromProfile = events.length > 0;
          if (coupleSpaceFromProfile) {
            setDocument('profiles', firebaseUser.uid, { couple_space: true }).catch(() => {});
          }
        }
      } catch {
        /* profil inaccessible : pas d'espace couple par défaut */
      }
      setHasCoupleSpace(coupleSpaceFromProfile);

      try {
        const tokenResult = await firebaseUser.getIdTokenResult(true);
        const role = (tokenResult.claims.role as string) || 'client';
        const vendorType = (tokenResult.claims.vendorType as string) || undefined;
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          role: role as AuthUser['role'],
          vendorType,
          displayName,
          photoURL: firebaseUser.photoURL,
        });
      } catch {
        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          role: 'client',
          displayName,
          photoURL: firebaseUser.photoURL,
        });
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signIn = async (email: string, password: string, redirectTo?: string) => {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const firebaseUser = credential.user;

    try {
      const tokenResult = await firebaseUser.getIdTokenResult(true);
      const role = (tokenResult.claims.role as string) || 'client';
      router.push(redirectTo && redirectTo.startsWith('/') ? redirectTo : getRoleDashboard(role));
    } catch {
      router.push(redirectTo && redirectTo.startsWith('/') ? redirectTo : getRoleDashboard('client'));
    }
  };

  const signOut = async () => {
    setSigningOut(true);
    try {
      await firebaseSignOut(auth);
      router.push('/login');
    } finally {
      setTimeout(() => setSigningOut(false), 1200);
    }
  };

  const signOutTo = async (path: string) => {
    setSigningOut(true);
    try {
      await firebaseSignOut(auth);
      router.push(path.startsWith('/') ? path : '/login');
    } finally {
      setTimeout(() => setSigningOut(false), 1200);
    }
  };

  // Recharge nom / photo après une modification de profil (onAuthStateChanged ne se redéclenche pas).
  const refreshUser = async () => {
    const fu = auth.currentUser;
    if (!fu) return;
    await fu.reload();
    setUser((prev) => (prev ? { ...prev, displayName: fu.displayName, photoURL: fu.photoURL } : prev));
  };

  const handleSocialLogin = async (firebaseUser: User, redirectTo?: string): Promise<{ isNew: boolean }> => {
    let isNew = false;
    let role = 'client';
    try {
      const existing = await getDocument('profiles', firebaseUser.uid);
      if (!existing) {
        isNew = true;
        await setDocument('profiles', firebaseUser.uid, {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          name: firebaseUser.displayName || '',
          role: 'client',
          created_at: new Date(),
        });
        await setDocument('users', firebaseUser.uid, {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          role: 'client',
          created_at: new Date().toISOString(),
        });
        const marketOnly = !!redirectTo && (redirectTo.startsWith('/occasions-mariage') || redirectTo.startsWith('/market') || redirectTo.startsWith('/app/market'));
        if (!marketOnly) {
          await addDocument('events', {
            client_id: firebaseUser.uid,
            couple_names: firebaseUser.displayName || '',
            event_date: null,
            created_at: new Date().toISOString(),
          });
        }
      }
      const tokenResult = await firebaseUser.getIdTokenResult(true);
      role = (tokenResult.claims.role as string) || 'client';
      router.push(redirectTo && redirectTo.startsWith('/') ? redirectTo : getRoleDashboard(role));
    } catch {
      router.push(redirectTo && redirectTo.startsWith('/') ? redirectTo : getRoleDashboard(role));
    }
    return { isNew };
  };

  const signInWithGoogle = async (redirectTo?: string): Promise<{ isNew: boolean }> => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const result = await signInWithPopup(auth, provider);
      return await handleSocialLogin(result.user, redirectTo);
    } catch (err: any) {
      const code = err?.code || '';
      if (code !== 'auth/popup-blocked' && code !== 'auth/operation-not-supported-in-this-environment') throw err;
      try { sessionStorage.setItem(GOOGLE_REDIRECT_KEY, JSON.stringify({ redirectTo: redirectTo || null })); } catch { /* stockage indisponible */ }
      await signInWithRedirect(auth, provider);
      return new Promise<{ isNew: boolean }>(() => {});
    }
  };

  useEffect(() => {
    let stored: { redirectTo?: string | null } | null = null;
    try {
      const raw = sessionStorage.getItem(GOOGLE_REDIRECT_KEY);
      if (raw) stored = JSON.parse(raw);
    } catch { /* ignore */ }
    if (!stored) return;
    try { sessionStorage.removeItem(GOOGLE_REDIRECT_KEY); } catch { /* ignore */ }
    getRedirectResult(auth)
      .then(async (result) => {
        if (!result) return;
        const { isNew } = await handleSocialLogin(result.user, stored?.redirectTo || undefined);
        if (isNew) notifySignup();
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, hasCoupleSpace, signIn, signInWithGoogle, signOut, signOutTo, refreshUser }}>
      {children}
      {signingOut && <PageLoader variant="toast" fullscreen label="À bientôt sur LeOui.net…" />}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export default AuthContext;
