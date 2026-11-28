# BriefLens Hybrid

**An AI brief reader whose every number is fact-checked by a deterministic rule engine.**

Sponsored-content creators lose money the same way over and over: a brand brief that hides the traps — a usage-rights period buried in the fine print, competitor exclusivity, "revise until you're happy", net-90 payment terms — or a quote built on a misread date or quantity. BriefLens Hybrid attacks both problems at once:

1. **A hybrid AI reading** (Firebase AI Logic): Gemini Nano on-device when available — private, offline, free — with cloud Gemini as the seamless fallback. It extracts deliverables, requirements, deadline, budget, quantities, missing information and a semantic risk assessment. Routing follows the language of the brief: Chrome's Prompt API officially supports English (plus Japanese, Spanish, German and French) inputs, so English briefs are read on-device, while Chinese briefs are read by cloud Gemini through the same call and the same schema (see "Language routing" below).
2. **A deterministic fact-check**: the AI's hard facts (every date, amount and quantity) are re-extracted from the same text by a plain pattern-matching rule engine — no model — and each claim is labelled **confirmed / unverified / conflict**. A hallucinated deadline cannot slip into a quote unnoticed.
3. **Quote-ready output**: an editable quote table and copy-paste reply drafts (Chinese + English) that ask exactly the questions the brief left unanswered.

> Entry for **Google #BuildHybridAI 2026** (Web / Chrome platform).

## Why hybrid inference is the right architecture here

Client briefs are commercially sensitive — pricing, deadlines, unreleased campaigns. Sending every brief to the cloud just to extract a deadline is unnecessary exposure. With Firebase AI Logic's hybrid inference:

- **On-device first** (`InferenceMode.PREFER_ON_DEVICE`): on desktop Chrome 139+ with Gemini Nano, extraction runs through Chrome's Prompt API. Nothing leaves the machine; it works offline and costs nothing.
- **Language routing**: the on-device Prompt API's officially supported input/output languages are English, Japanese, Spanish, German and French — Chinese is not among them. So the three layers divide the work by language: **English briefs are read on-device, Chinese briefs are read in the cloud, and the deterministic engine fact-checks both.** The demo briefs in `demo/` follow exactly this split.
- **Cloud fallback**: on any other browser or device, the same call transparently runs on cloud Gemini through the Gemini Developer API backend. The UI badge is driven by the SDK's `response.inferenceSource`, so the app always states truthfully where a result was produced.
- **Cloud-only mode** is one click away for users who prefer it (`InferenceMode.ONLY_IN_CLOUD`).

One plain JSON schema drives structured output on both paths — as `generationConfig.responseSchema` for the cloud model and as `promptOptions.responseConstraint` for the on-device model — so downstream code (including the fact-checker) sees one shape regardless of where inference ran.

## How Firebase AI Logic is used

All APIs below follow the official hybrid-inference documentation (see links at the end):

| Step | API |
| --- | --- |
| Backend | `getAI(app, { backend: new GoogleAIBackend() })` |
| Model (hybrid) | `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams, onDeviceParams })` |
| Model (cloud-only) | `getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, ... })` |
| On-device init | `model.initializeDeviceModel(onDownloadProgress)` — called after the user's click, before the first prompt, per the docs |
| Inference | `model.generateContent(prompt)` (single-turn; on-device does not support chat) |
| Source badge | `result.response.inferenceSource` → `ON_DEVICE` / `IN_CLOUD` |
| Structured output | one JSON schema: cloud `responseMimeType: "application/json"` + `responseSchema`; on-device `responseConstraint` |
| App Check | `initializeAppCheck` with `ReCaptchaEnterpriseProvider` in production; the **debug provider** (`self.FIREBASE_APPCHECK_DEBUG_TOKEN`) for localhost, as the rules allow |

The Firebase JS SDK is loaded as ES modules through an import map pinned to **v12.5.0** (the first version with web on-device support) on the official CDN. The same import specifiers work unchanged with `npm install firebase` in a bundled build.

Robustness details:

- If Gemini Nano rejects an over-long prompt (quota error), the app retries exactly once in the cloud and labels the result as a cloud retry — it never silently relabels.
- Briefs longer than the on-device context budget are truncated before prompting, and the truncation is disclosed in the UI.
- If the model returns non-JSON output, the app shows an error and **no** AI result. There is no fake/demo AI mode anywhere in this project.

## The fact-checker (validation layer)

`src/validate.js` compares the AI extraction against the rule engine's extraction from the same raw text:

- **Deadline** — an ISO date must match an engine-extracted date, else it is a *conflict*; a verbatim phrase is *unverified*.
- **Budget** — the amount must appear among engine-extracted money mentions, else *conflict* / *unverified*.
- **Quantities** — each reported number must be found by the engine or in the raw text.
- **Deliverables** — a coverage note shows how many engine-found deliverables the AI echoed, and which it missed.

## Project layout

```
index.html               Single-page app (import map + UI)
src/engine.js            Deterministic rule engine (PRE-EXISTING, see disclosure)
src/firebase-config.js   Firebase config placeholder — fill in after project creation
src/ai-schema.js         JSON schema + prompt builder + response parser (pure, tested)
src/ai-client.js         Firebase AI Logic integration (browser ES module)
src/validate.js          Deterministic validation layer (pure, tested)
src/app.js               UI wiring
tests/                   Node test suite (81 checks) + brief fixtures
demo/                    Demo briefs with planted traps: English (on-device path) + Chinese (cloud path)
submission/              Devpost copy (draft + final), demo video script, wiring checklist
```

## Pre-existing code disclosure

Per the hackathon rules, the following parts of this repository existed before the submission period and are disclosed as such:

- `src/engine.js` — the deterministic extraction engine, built on 2026-11-21 for the original **BriefLens** MVP (a fully offline, no-AI product). It is copied unchanged (only a provenance comment was added) and reused here as the validation layer and offline fallback. Its original fixtures (`tests/fixtures/`) and test checks ship with it.
- The three in-app sample briefs in `src/app.js` were carried over from the MVP demo.

**Everything else was built during the contest period**: the Firebase AI Logic hybrid integration, the AI schema/prompt/parser, the validation layer and its tests, the hybrid UI (mode switch, inference-source badge, fact-check panel), and all submission materials.

## Run it locally

No build step and no dependencies for the app itself:

```bash
npm run serve          # python3 -m http.server 8080
# or: npx serve .
```

Then open `http://localhost:8080`.

- **Rule engine**: works immediately, in any browser, even from `file://`.
- **AI layer**: needs a real Firebase project (see below). Until `src/firebase-config.js` is filled in, the app detects the missing config, disables the AI controls with an explanation, and runs engine-only.
- **On-device path**: desktop Chrome 139+, with the flag `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` enabled and the Gemini Nano model downloaded (the app surfaces download progress via `initializeDeviceModel`). On any other setup the SDK falls back to the cloud and the badge says so. Demo it with the English brief (`demo/brief-en.md`); for a Chinese brief (`demo/brief-zh.md`) use the cloud path — see "Language routing" above.

### Firebase setup (once)

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. Open **AI Logic** and run the guided setup; choose the **Gemini Developer API** provider (free to start). This automatically enforces App Check for AI Logic.
3. Register a Web app and paste its `firebaseConfig` into `src/firebase-config.js`.
4. Localhost: leave `appCheckSiteKey` empty — the app enables the App Check **debug provider**; register the debug token printed in the dev console under **Security → App Check → Apps → Manage debug tokens**. Production: set the reCAPTCHA Enterprise site key instead.

## Tests

```bash
npm test               # node tests/run-tests.mjs — 81 checks, no network needed
```

The suite covers the reused engine (original MVP checks), the schema/prompt/parser, the validation layer (including a deliberately hallucinating "AI" whose invented date, budget and quantity must all be flagged as conflicts), the config contract, engine+validation integration, and static guards that the browser-only Firebase module references exactly the documented API surface. Latest output: `tests/test-output.txt`.

## Privacy

The rule engine never makes a network call. In on-device mode, brief text never leaves the user's computer. In cloud mode, the brief is sent to Google's Gemini API through Firebase AI Logic, protected by App Check. The app stores nothing.

## Official documentation used

- Get started with hybrid inference (Web): https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
- Configuration options (inference modes, `inferenceSource`, fallback model): https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options
- Structured output for hybrid experiences: https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output
- App Check debug provider (Web): https://firebase.google.com/docs/app-check/web/debug-provider

## License

Apache-2.0 — see [LICENSE](LICENSE).
