/*
 * BriefLens Hybrid — Firebase configuration (CONFIGURED 2026-11-28).
 *
 * Real config from the Firebase console (project brieflens-d9fb3,
 * Web app brieflens-hybrid-web, registered 2026-11-28).
 *   1. Create the Firebase project in the Firebase console.
 *   2. In the console, open "AI Logic" and run the guided setup; choose the
 *      Gemini Developer API as the Gemini API provider (free to start).
 *      This automatically enforces Firebase App Check for AI Logic.
 *   3. Register a Web app in the project and copy its firebaseConfig here.
 *   4. (Production) Put the reCAPTCHA Enterprise site key in appCheckSiteKey.
 *      (Localhost) Leave it empty: the app then enables the App Check debug
 *      provider; register the printed debug token in the console under
 *      Security > App Check > Apps > Manage debug tokens.
 * ============================================================================
 *
 * Until a real config is present, `isFirebaseConfigured()` returns false and
 * the app runs in engine-only mode: the deterministic rule engine works fully
 * offline and NO AI result is produced or shown. Nothing in this project
 * fabricates AI output.
 *
 * The three fields checked below (apiKey, projectId, appId) are exactly the
 * fields the Firebase AI Logic SDK requires to be non-empty before it will
 * construct a model (it throws ai/no-api-key, ai/no-project-id, ai/no-app-id
 * otherwise), so they are the right "is it configured?" test.
 */
(function (global) {
  'use strict';

  // Real config from the Firebase console (project brieflens-d9fb3,
  // Web app brieflens-hybrid-web, registered 2026-11-28).
  var firebaseConfig = {
    apiKey: 'AIzaSyDoxQE4UCpITWwSiSS3F7xcMfDqHgvI_5I',
    authDomain: 'brieflens-d9fb3.firebaseapp.com',
    projectId: 'brieflens-d9fb3',
    storageBucket: 'brieflens-d9fb3.firebasestorage.app',
    messagingSenderId: '780758571192',
    appId: '1:780758571192:web:672269491d228beabebc4d',
    measurementId: 'G-XZ4J6TN44E'
  };

  // reCAPTCHA Enterprise site key for App Check in production.
  // Empty string = not set (localhost debug-provider flow is used instead).
  var appCheckSiteKey = '';

  function isFirebaseConfigured(cfg) {
    var c = cfg === undefined ? firebaseConfig : cfg;
    return !!(c && typeof c.apiKey === 'string' && c.apiKey.length > 0 &&
      typeof c.projectId === 'string' && c.projectId.length > 0 &&
      typeof c.appId === 'string' && c.appId.length > 0);
  }

  var api = {
    firebaseConfig: firebaseConfig,
    appCheckSiteKey: appCheckSiteKey,
    isFirebaseConfigured: isFirebaseConfigured
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.BriefLensFirebase = api;
})(typeof window !== 'undefined' ? window : globalThis);
