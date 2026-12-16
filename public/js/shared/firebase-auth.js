// Shared Firebase Authentication helpers.
// The Firebase SDK is loaded from the official gstatic CDN (modular build).
// Every import below must use the SAME SDK version.
import { getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  linkWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { apiFetch } from './api.js';
import { firebaseConfig, isFirebaseConfigured } from './firebase-config.js';

let app = null;
let auth = null;

// A provider credential kept in memory when the email already belongs to the
// account created with another sign-in method. It is linked automatically
// after the user signs in with the original method (same page session).
let pendingCredential = null;

export function getFirebaseAuth() {
  if (!isFirebaseConfigured()) return null;
  if (!auth) {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    auth = getAuth(app);
  }
  return auth;
}

export function isFirebaseReady() {
  return isFirebaseConfigured();
}

function createProvider(name) {
  if (name !== 'google') {
    throw new Error('Unsupported sign-in provider.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function credentialFromError(error) {
  try {
    if (error?.code === 'auth/account-exists-with-different-credential') {
      return GoogleAuthProvider.credentialFromError(error) || error.credential || null;
    }
  } catch {
    // Ignore: linking is best-effort.
  }
  return null;
}

export function hasPendingCredential() {
  return Boolean(pendingCredential);
}

// Tries to attach the Google credential that failed earlier because
// the email was already registered with a different method.
export async function linkPendingCredential(user) {
  if (!pendingCredential || !user) return false;
  try {
    await linkWithCredential(user, pendingCredential);
    pendingCredential = null;
    return true;
  } catch {
    return false;
  }
}

// Completes a sign-in that was started with signInWithRedirect (popup
// fallback). Returns the user, or null when there is nothing to complete.
export async function completeRedirectSignIn() {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) return null;
  try {
    const result = await getRedirectResult(firebaseAuth);
    return result?.user || null;
  } catch (error) {
    if (error?.code === 'auth/account-exists-with-different-credential') {
      pendingCredential = credentialFromError(error);
    }
    throw error;
  }
}

export async function signInWithProvider(name) {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) throw new Error('Firebase is not configured yet.');

  const provider = createProvider(name);
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

  try {
    if (isMobile) {
      await signInWithRedirect(firebaseAuth, provider);
      return null; // The page reloads and completeRedirectSignIn() finishes it.
    }
    const result = await signInWithPopup(firebaseAuth, provider);
    return result.user;
  } catch (error) {
    if (
      error?.code === 'auth/popup-blocked' ||
      error?.code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(firebaseAuth, provider);
      return null;
    }
    if (error?.code === 'auth/account-exists-with-different-credential') {
      pendingCredential = credentialFromError(error);
    }
    throw error;
  }
}

export async function signInWithEmail(email, password) {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) throw new Error('Firebase is not configured yet.');
  const result = await signInWithEmailAndPassword(firebaseAuth, email, password);
  return result.user;
}

// Creates the account, sets the display name, sends the verification email
// and signs the user out so they must verify + sign in.
export async function registerWithEmail(name, email, password) {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) throw new Error('Firebase is not configured yet.');
  const result = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  const user = result.user;
  await updateProfile(user, { displayName: name });
  await sendEmailVerification(user);
  await signOut(firebaseAuth);
  return user;
}

export async function resendVerificationEmail(user) {
  await sendEmailVerification(user);
}

export async function sendResetEmail(email) {
  const firebaseAuth = getFirebaseAuth();
  if (!firebaseAuth) throw new Error('Firebase is not configured yet.');
  await sendPasswordResetEmail(firebaseAuth, email);
}

export async function signOutFirebase() {
  const firebaseAuth = getFirebaseAuth();
  if (firebaseAuth) {
    await signOut(firebaseAuth).catch(() => {});
  }
}

// Exchanges a Firebase ID token for the existing ApnaDoc server session,
// so server-rendered pages keep working exactly as before.
export async function exchangeTokenForSession(user) {
  const idToken = await user.getIdToken(true);
  return apiFetch('/api/auth/firebase', { method: 'POST', body: { idToken } });
}

export function friendlyAuthError(error) {
  const code = String(error?.code || '');
  const messages = {
    'auth/invalid-email': 'That email address does not look valid.',
    'auth/missing-password': 'Please enter your password.',
    'auth/weak-password': 'Password should be at least 6 characters.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in instead.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/user-not-found': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Check your connection and try again.',
    'auth/popup-closed-by-user': 'The sign-in window was closed before finishing.',
    'auth/cancelled-popup-request': 'The sign-in window was closed before finishing.',
    'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups and try again.',
    'auth/account-exists-with-different-credential':
      'This email is already registered with a different sign-in method. Sign in the way you originally did (password or Google), and this method will be linked automatically.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled yet.',
    'auth/configuration-not-found':
      'Sign-in is not enabled for this project yet. Enable Email/Password (and Google) in the Firebase console under Authentication → Sign-in method.',
    'auth/unauthorized-domain':
      'This domain is not authorized in Firebase. Add it under Authentication → Settings → Authorized domains.',
    'auth/requires-recent-login': 'Please sign in again to continue.',
  };
  if (code && messages[code]) return messages[code];
  if (error?.message === 'Firebase is not configured yet.') {
    return 'Sign-in is not set up yet. Add your Firebase project keys in public/js/shared/firebase-config.js.';
  }
  return 'Something went wrong signing in. Please try again.';
}
