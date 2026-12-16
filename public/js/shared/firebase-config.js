// Firebase project configuration.
//
// Values come from:
//   Firebase console -> Project settings -> General -> Your apps -> Web app -> SDK setup and configuration
//
// These values are public by design (they ship to the browser).
// NEVER put secrets here: no service account key and no Firebase Admin
// credentials.
export const firebaseConfig = {
  apiKey: 'AIzaSyDFSSeMda-Omd113_BxDwnsgKVWhaLqexI',
  authDomain: 'apnadoc-6591c.firebaseapp.com',
  projectId: 'apnadoc-6591c',
  storageBucket: 'apnadoc-6591c.firebasestorage.app',
  messagingSenderId: '1026950199896',
  appId: '1:1026950199896:web:dc0f82e1c4ab71391fa82d',
};

// True once the placeholders above have been replaced with real values.
export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      !firebaseConfig.apiKey.startsWith('YOUR_') &&
      !firebaseConfig.projectId.startsWith('YOUR_')
  );
}
