# Devpost Submission — BriefLens Hybrid (FINAL COPY)

> Status: FINAL copy, prepared 2026-11-23. Narrative follows the copy decision
> confirmed by the entrant on 2026-11-22: first person; audience narrowed to
> sponsored-content creators; her real identity and experience as a beauty
> content creator (~34K followers, receives brand briefs weekly) written in;
> NO account name and NO social-platform links anywhere. Link fields marked
> [TODO] are filled after the 2026-11-23 live Firebase test. Submission itself
> happens only with the entrant's explicit approval (deadline 2026-12-01
> 06:00 CST).

## Project name

BriefLens Hybrid

## Tagline

An AI brief reader whose every number is fact-checked by a deterministic rule engine — Gemini Nano on-device first, cloud Gemini as fallback, via Firebase AI Logic.

## Platform

Web (Chrome)

## Inspiration

I am a beauty content creator with about 34,000 followers, and brands send me briefs every week — by email, as PDFs, as long chat documents. The money problems in my work almost never come from creating. They come from misreading a brief: a usage-rights period buried in the last paragraph, a competitor-exclusivity clause hiding under "other terms", a payment term that turns out to be 90 days, a deliverable count that changes between page one and page three. Quote from a misread brief and you have either worked for free or breached a contract.

AI extraction should fix this — but a language model that confidently invents a deadline is more dangerous than no AI at all, because the invented date goes straight into a client reply. So I built BriefLens Hybrid to get the AI's semantic reading *and* keep it honest: a deterministic, no-model rule engine re-extracts every hard fact from the same text and grades the AI's claims in public — confirmed, unverified, or conflict.

## What it does

Paste a client brief. BriefLens Hybrid reads it in three layers:

- **Layer 1 — On-device AI (Gemini Nano, via Firebase AI Logic).** For English briefs, extraction runs on the reader's own machine through Chrome's Prompt API: summary, deliverables, requirements, deadline, budget, quantities, missing information, risks. Nothing leaves the device; it works offline and costs nothing.
- **Layer 2 — Cloud AI (Gemini, via the same Firebase AI Logic call).** Chinese briefs — and anything the on-device path can't take — are read by cloud Gemini through the Gemini Developer API backend, constrained by the exact same JSON schema. (Chrome's Prompt API officially supports English, Japanese, Spanish, German and French inputs — not Chinese — so language routing is part of the architecture, not an afterthought.)
- **Layer 3 — A deterministic fact-check.** A plain pattern-matching rule engine (no model, works offline, works even from `file://`) instantly extracts the brief's hard facts on its own, then cross-checks every date, amount and quantity the AI reported and labels each one ✓ confirmed / ? unverified / ✗ conflict, with a deliverable-coverage note. The same engine produces an editable quote table and copy-ready reply drafts in Chinese and English that ask exactly what the brief left open — usage-rights period, exclusivity, revision rounds, payment terms.

The inference-source badge always tells the truth about where a result came from: **On-device · Gemini Nano** or **Cloud · Gemini**, read from the SDK's `response.inferenceSource`.

The risk flags are not generic business advice. They are the traps I have learned to check in real creator briefs: usage rights granted longer or wider than the summary admits, competitor exclusivity periods, deliverable specs that contradict themselves (one video on page one, two in the details), revision rounds that quietly become "until we're happy", and payment terms — net-60, net-90, pay-after-publication — buried where nobody reads.

## Why on-device is a professional necessity, not a gimmick

Brand briefs routinely contain unreleased products, unannounced launch dates and confidential pricing, and creators are under confidentiality obligations for exactly that material. Sending every brief to a cloud server just to extract a deadline is unnecessary exposure. With hybrid inference, the routine, standardized reading happens on-device where the data never leaves the machine; the cloud is used for reach — other languages, longer and messier documents; and the deterministic engine verifies the facts either way, because in a client reply, one wrong date is an accident, not a rounding error.

## How I built it

- **Firebase AI Logic (JS SDK v12.5.0)** with the Gemini Developer API backend (`getAI` + `GoogleAIBackend`).
- **Hybrid inference**: `getGenerativeModel` with `InferenceMode.PREFER_ON_DEVICE` by default and an explicit `InferenceMode.ONLY_IN_CLOUD` mode in the UI. `model.initializeDeviceModel()` is called on the Analyze click (user activation, per the docs) with download progress surfaced in the UI.
- **One plain JSON schema, both paths**: cloud `generationConfig.responseSchema` + `responseMimeType: "application/json"`; on-device `promptOptions.responseConstraint` — exactly the pattern in the official hybrid structured-output guide, so the fact-checker sees one shape no matter where inference ran.
- **App Check** enforced: reCAPTCHA Enterprise provider in production; the debug provider for localhost development, as the hackathon rules allow.
- **Fallback honesty**: if Gemini Nano rejects an over-long prompt, the app retries once in the cloud and labels it; over-long briefs are truncated to the on-device context budget (6,000 characters) with the truncation disclosed; non-JSON model output produces an error and *no* AI panel — there is no demo/fake AI mode.
- **Validation layer** (`src/validate.js`): pure, deterministic, unit-tested — including tests where a deliberately hallucinating "AI" invents a date, a budget and a quantity, and all three must be flagged as conflicts.
- **Zero build step**: vanilla JS ES modules + an import map pinned to the official Firebase CDN; the rule engine works from `file://`.

## How to reproduce the on-device path (for judges)

The cloud path works in any modern browser at the live demo link — just paste a brief and run the AI analysis; the badge will read **Cloud · Gemini**. To see the on-device path run for real, four conditions are needed (this is Chrome's Prompt API requirement set, not something the app can waive):

1. **Desktop Chrome 139 or newer** (Windows 10/11, macOS 13+, Linux, or Chromebook Plus; mobile is not supported).
2. **Enable the flag** `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and restart Chrome.
3. **Hardware**: at least 22 GB of free disk space on the Chrome profile volume, and either a GPU with more than 4 GB VRAM or a CPU path with at least 16 GB RAM and 4+ cores.
4. **Pre-download Gemini Nano**: the model is several GB and downloads on first use — in the app, the first "Run AI analysis" click triggers `initializeDeviceModel()` and shows download progress. Wait for that first run to complete before judging responsiveness.

Then paste the English demo brief (included in the repository under `demo/brief-en.md`) and run the AI analysis in the default **Prefer on-device** mode: the badge reads **On-device · Gemini Nano**. If any condition above is missing, the same click falls back to cloud Gemini and the badge says so — that fallback is the hybrid design working as intended, not a failure. For the cloud path, the repository also includes a Chinese demo brief (`demo/brief-zh.md`) with its own buried traps — an authorization-period contradiction and a 90-day payment term.

## Challenges I ran into

- On-device and cloud structured output are configured in two different places (`responseConstraint` vs `responseSchema`); using one shared plain-JSON schema for both keeps the contract identical.
- Gemini Nano's context window is small next to cloud models, so prompt budgeting (and honest truncation) is part of the product, not an afterthought.
- `PREFER_ON_DEVICE` does not catch every on-device failure (e.g. quota errors on long prompts), so the app implements one labelled cloud retry.
- The Prompt API's supported languages do not include Chinese. Rather than pretend otherwise, the demo and the product story route by language: English briefs on-device, Chinese briefs in the cloud, the fact-check engine on both. Language-aware automatic routing is on the roadmap.

## What was built during the contest period

New for #BuildHybridAI 2026: the Firebase AI Logic hybrid integration, the AI schema/prompt/parser, the deterministic validation layer and its test suite, the hybrid UI (mode switch, inference-source badge, fact-check panel), the two demo briefs with planted traps (`demo/`), and all submission materials.

Pre-existing and disclosed: the deterministic extraction engine (`src/engine.js`, with its fixtures and original tests) was built on 2026-11-21 for the original offline BriefLens MVP and is reused unchanged as the validation layer and offline fallback; the three sample briefs built into the app were carried over from that MVP.

## Accomplishments that I'm proud of

- A hybrid app where the "which model ran?" question is never hand-waved — it is read from the SDK and displayed.
- An AI feature with a built-in adversary: the fact-check panel makes hallucinated numbers visible instead of quotable.
- 81 automated tests, all passing, covering engine, parser, validator, config contract and integration.

## What I learned

Hybrid inference changes product design, not just plumbing: commercially sensitive text is a natural on-device workload, the cloud is the right place for reach across languages, and a deterministic checker turns "trust the model" into "verify the model" — a pattern that generalizes far beyond briefs.

## What's next for BriefLens Hybrid

- Language-aware automatic routing (on-device for supported languages, cloud otherwise) instead of a manual mode switch.
- Hosted public demo + Chrome Web Store packaging as a companion to the paid desktop BriefLens.
- Streaming responses (`generateContentStream`) and per-field confidence in the fact-check panel.
- Android (Gemini Nano) and iOS (Apple Foundation Models) through the same Firebase AI Logic hybrid SDK.

## Built with

Firebase AI Logic · Gemini Nano (Chrome Prompt API) · Gemini (cloud, Gemini Developer API) · Firebase App Check · JavaScript (ES modules) · Node.js (tests)

## Try it out

- Live demo: [TODO — add hosted URL after 2026-11-23 Firebase setup]
- Repository: [TODO — add public GitHub URL when pushed]
- Demo video: [TODO — YouTube link, see video-script.md]
