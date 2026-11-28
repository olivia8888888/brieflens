/*
 * BriefLens Hybrid — Firebase AI Logic client (browser ES module).
 *
 * Every API used here is taken from the official Firebase AI Logic hybrid
 * documentation (checked 2026-11-22):
 *   Get started:        https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
 *   Configuration:      https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options
 *   Structured output:  https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output
 *   App Check debug:    https://firebase.google.com/docs/app-check/web/debug-provider
 *
 * Import specifiers ("firebase/app", "firebase/ai", "firebase/app-check")
 * resolve through the import map in index.html, pinned to the JS SDK
 * v12.5.0 CDN build — the first version that supports on-device inference
 * for web (per the get-started guide). The same specifiers work unchanged
 * with `npm install firebase` in a bundled build.
 *
 * This module is loaded lazily (dynamic import) and ONLY when a real
 * Firebase config exists. With no config it is never fetched and the app
 * runs on the rule engine alone — no AI output is ever fabricated.
 */
import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai';

let cachedApp = null;

function ensureApp(config, appCheckSiteKey) {
  if (cachedApp) return cachedApp;

  const app = initializeApp(config);

  // Firebase AI Logic enforces App Check. Two supported setups:
  //  - production: a reCAPTCHA Enterprise site key is configured;
  //  - localhost development: no site key -> enable the App Check debug
  //    provider BEFORE initializeAppCheck (per the official debug-provider
  //    guide). The debug token printed to the dev console must be registered
  //    once in the Firebase console (Security > App Check > Manage debug
  //    tokens) for cloud calls from localhost to be accepted.
  if (appCheckSiteKey) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true
    });
  } else {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(''),
      isTokenAutoRefreshEnabled: true
    });
  }

  cachedApp = app;
  return app;
}

function normalizeSource(inferenceSource) {
  // Docs: result.response.inferenceSource is ON_DEVICE or IN_CLOUD.
  // (In the shipped SDK the underlying values are "on_device" / "in_cloud";
  // normalize defensively so the badge always tells the truth.)
  const s = String(inferenceSource || '').toLowerCase();
  if (s.indexOf('device') !== -1) return 'ON_DEVICE';
  if (s.indexOf('cloud') !== -1) return 'IN_CLOUD';
  return 'UNKNOWN';
}

async function runOnce(app, schemaModule, briefText, modeKey, onProgress) {
  const ai = getAI(app, { backend: new GoogleAIBackend() });

  // One plain JSON schema drives both paths, exactly as the hybrid
  // structured-output guide prescribes:
  //   cloud:     generationConfig.responseSchema + responseMimeType
  //   on-device: promptOptions.responseConstraint
  const model = getGenerativeModel(ai, {
    mode: modeKey === 'cloud-only' ? InferenceMode.ONLY_IN_CLOUD : InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: {
      // No explicit model: the SDK's default cloud fallback model applies.
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schemaModule.BRIEF_SCHEMA
      }
    },
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: 'text', languages: ['en', 'zh'] }],
        expectedOutputs: [{ type: 'text', languages: ['en', 'zh'] }]
      },
      promptOptions: {
        responseConstraint: schemaModule.BRIEF_SCHEMA
      }
    }
  });

  // The on-device model must be initialized after a user interaction (this
  // runs inside the Analyze button's click handler chain) and before the
  // first prompt request. It may trigger the Gemini Nano download; progress
  // is surfaced to the UI. In PREFER_ON_DEVICE mode a failure here must not
  // block the run — generateContent will fall back to the cloud.
  if (modeKey !== 'cloud-only') {
    try {
      await model.initializeDeviceModel((val) => {
        if (onProgress) onProgress('Downloading on-device model: ' + Math.round(val * 100) + '%');
      });
    } catch (e) {
      if (onProgress) onProgress('On-device model not available here; the request will use the cloud if needed.');
    }
  }

  const built = schemaModule.buildExtractionPrompt(briefText);
  const result = await model.generateContent(built.prompt);
  const response = result.response;
  return {
    text: response.text(),
    inferenceSource: normalizeSource(response.inferenceSource),
    requestedMode: modeKey === 'cloud-only' ? 'ONLY_IN_CLOUD' : 'PREFER_ON_DEVICE',
    truncated: built.truncated,
    retriedInCloud: false
  };
}

/**
 * Analyze a brief with Firebase AI Logic hybrid inference.
 * @param {object} deps  { config, appCheckSiteKey, schemaModule }
 * @param {string} briefText
 * @param {string} modeKey  'prefer-on-device' | 'cloud-only'
 * @param {function} [onProgress]  status callback (e.g. model download %)
 * @returns {Promise<{extraction: object, inferenceSource: string,
 *   requestedMode: string, truncated: boolean, retriedInCloud: boolean}>}
 * Throws on SDK/network errors or when the model output is not usable JSON;
 * the caller surfaces the error and shows NO AI result in that case.
 */
export async function analyzeWithAi(deps, briefText, modeKey, onProgress) {
  const schemaModule = deps.schemaModule;
  const app = ensureApp(deps.config, deps.appCheckSiteKey);

  let raw;
  try {
    raw = await runOnce(app, schemaModule, briefText, modeKey, onProgress);
  } catch (firstError) {
    // Known on-device limitation: Gemini Nano can reject an over-long prompt
    // (QuotaExceededError) and PREFER_ON_DEVICE does not always catch that.
    // Retry exactly once in the cloud and label the result honestly.
    const msg = String((firstError && (firstError.code || firstError.message)) || '');
    if (modeKey !== 'cloud-only' && /quota|too large|exceed/i.test(msg)) {
      raw = await runOnce(app, schemaModule, briefText, 'cloud-only', onProgress);
      raw.retriedInCloud = true;
      raw.requestedMode = 'PREFER_ON_DEVICE';
    } else {
      throw firstError;
    }
  }

  const extraction = schemaModule.parseAiResponse(raw.text);
  if (!extraction) {
    throw new Error('The model returned output that is not valid structured JSON; no AI result is shown.');
  }
  return {
    extraction: extraction,
    inferenceSource: raw.inferenceSource,
    requestedMode: raw.requestedMode,
    truncated: raw.truncated,
    retriedInCloud: raw.retriedInCloud
  };
}
