'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/documents',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/classroom.courses.readonly',
  'https://www.googleapis.com/auth/forms.body',
] as const;

const firebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);

const provider = new GoogleAuthProvider();
WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({ prompt: 'select_account' });

// Token stored strictly in memory — never in localStorage or sessionStorage.
let cachedAccessToken: string | null = null;
let cachedWorkspaceUser: FirebaseUser | null = null;
let isSigningIn = false;

type WorkspaceAuthListener = (state: {
  user: FirebaseUser | null;
  hasToken: boolean;
}) => void;

const listeners = new Set<WorkspaceAuthListener>();

function notifyListeners() {
  const snapshot = {
    user: cachedWorkspaceUser,
    hasToken: Boolean(cachedAccessToken),
  };
  listeners.forEach((listener) => listener(snapshot));
}

export function subscribeWorkspaceAuth(listener: WorkspaceAuthListener) {
  listeners.add(listener);
  listener({
    user: cachedWorkspaceUser,
    hasToken: Boolean(cachedAccessToken),
  });
  return () => {
    listeners.delete(listener);
  };
}

export function initWorkspaceAuth(
  onAuthSuccess?: (user: FirebaseUser, token: string) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user) => {
    cachedWorkspaceUser = user;
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
    notifyListeners();
  });
}

export async function signInWithGoogleWorkspace(): Promise<{
  user: FirebaseUser;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Não foi possível obter a credencial de acesso do Google Workspace.'
      );
    }
    cachedAccessToken = credential.accessToken;
    cachedWorkspaceUser = result.user;
    notifyListeners();
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function getWorkspaceAccessToken(): Promise<string | null> {
  return cachedAccessToken;
}

export function getCurrentWorkspaceUser(): FirebaseUser | null {
  return cachedWorkspaceUser;
}

export async function signOutGoogleWorkspace(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
  cachedWorkspaceUser = null;
  notifyListeners();
}
