# Devpost Submission Draft — BriefLens Hybrid

> Status: DRAFT (prepared 2026-11-22). Final submission happens only after the
> live Firebase test on 2026-11-23 and explicit approval. Fields marked
> [TODO] need the live demo URL / video link once they exist.
>
> COPY DECISION (confirmed by entrant 2026-11-22): the narrative DOES use her
> real creator identity and brief-receiving experience (beauty content creator,
> ~34K followers, receives brand briefs weekly; risk list drawn from real
> creator-brief traps — usage-rights period, competitor exclusivity, revision
> rounds, payment terms; confidentiality duty of unreleased products motivates
> on-device processing + the fact-check layer). Audience wording narrows from
> generic "freelancers" to sponsored-content creators, first person. NO account
> name (no "E11der"), NO Xiaohongshu/social links anywhere in the submission.

## Project name

BriefLens Hybrid

## Tagline

An AI brief reader whose every number is fact-checked by a deterministic rule engine — Gemini Nano on-device first, cloud Gemini as fallback, via Firebase AI Logic.

## Platform

Web (Chrome)

## Inspiration

Every freelancer and small agency has the same scar tissue: the client brief that says "pay in exposure", "revise until you're happy", "full buyout, budget TBD" — and the quote that went out with a wrong date or a missing deliverable because a human skimmed too fast. AI extraction helps, but a language model that invents a deadline is worse than no AI at all. BriefLens Hybrid was built to get the AI's semantic reading *and* keep it honest: a deterministic, no-model rule engine re-extracts every hard fact and grades the AI's claims in public — confirmed, unverified, or conflict.

## What it does

Paste a client brief (Chinese or English). BriefLens Hybrid produces:

- **Instant rule-based extraction** (offline, no network): deliverables, requirements, dates, quantities, specs, money mentions, missing information, rule-based risk flags, an editable quote table, and copy-ready reply drafts in Chinese and English that ask exactly what the brief left open.
- **AI extraction via Firebase AI Logic hybrid inference**: a semantic reading of the brief — summary, deliverables, requirements, deadline, budget, quantities, missing-info topics, risks and a short risk assessment — as schema-constrained JSON.
- **A fact-check panel**: every date, amount and quantity from the AI is cross-checked against the rule engine's extraction of the same text and labelled ✓ confirmed / ? unverified / ✗ conflict, plus a deliverable-coverage note.

The inference-source badge always tells the truth about where a result came from: **On-device · Gemini Nano** or **Cloud · Gemini**, read from the SDK's `response.inferenceSource`.

## How we built it

- **Firebase AI Logic (JS SDK v12.5.0)** with the Gemini Developer API backend (`getAI` + `GoogleAIBackend`).
- **Hybrid inference**: `getGenerativeModel` with `InferenceMode.PREFER_ON_DEVICE` by default and an explicit `InferenceMode.ONLY_IN_CLOUD` mode in the UI. `model.initializeDeviceModel()` is called on the Analyze click (user activation, per the docs) with download progress surfaced in the UI.
- **One plain JSON schema, both paths**: cloud `generationConfig.responseSchema` + `responseMimeType: "application/json"`; on-device `promptOptions.responseConstraint` — exactly the pattern in the official hybrid structured-output guide, so the fact-checker sees one shape no matter where inference ran.
- **App Check** enforced: reCAPTCHA Enterprise provider in production; the debug provider for localhost development, as the hackathon rules allow.
- **Fallback honesty**: if Gemini Nano rejects an over-long prompt, the app retries once in the cloud and labels it; over-long briefs are truncated to the on-device context budget with the truncation disclosed; non-JSON model output produces an error and *no* AI panel — there is no demo/fake AI mode.
- **Validation layer** (`src/validate.js`): pure, deterministic, unit-tested — including tests where a deliberately hallucinating "AI" invents a date, a budget and a quantity, and all three must be flagged as conflicts.
- **Zero build step**: vanilla JS ES modules + an import map pinned to the official Firebase CDN; the rule engine works from `file://`.

## Challenges we ran into

- On-device and cloud structured output are configured in two different places (`responseConstraint` vs `responseSchema`); using one shared plain-JSON schema for both keeps the contract identical.
- Gemini Nano's context window is small next to cloud models, so prompt budgeting (and honest truncation) is part of the product, not an afterthought.
- `PREFER_ON_DEVICE` does not catch every on-device failure (e.g. quota errors on long prompts), so the app implements one labelled cloud retry.

## What was built during the contest period

New for #BuildHybridAI 2026: the Firebase AI Logic hybrid integration, the AI schema/prompt/parser, the deterministic validation layer and its test suite, the hybrid UI (mode switch, inference-source badge, fact-check panel), and all submission materials.

Pre-existing and disclosed: the deterministic extraction engine (`src/engine.js`, with its fixtures and original tests) was built on 2026-11-21 for the original offline BriefLens MVP and is reused unchanged as the validation layer and offline fallback; the three sample briefs in the demo were carried over from that MVP.

## Accomplishments that we're proud of

- A hybrid app where the "which model ran?" question is never hand-waved — it is read from the SDK and displayed.
- An AI feature with a built-in adversary: the fact-check panel makes hallucinated numbers visible instead of quotable.
- 81 automated tests, all passing, covering engine, parser, validator, config contract and integration.

## What we learned

Hybrid inference changes product design, not just plumbing: privacy-sensitive commercial text is a natural on-device workload, the cloud is the right place for reach, and a deterministic checker turns "trust the model" into "verify the model" — a pattern that generalizes far beyond briefs.

## What's next for BriefLens Hybrid

- Hosted public demo + Chrome Web Store packaging as a companion to the paid desktop BriefLens.
- Streaming responses (`generateContentStream`) and per-field confidence in the fact-check panel.
- Android (Gemini Nano) and iOS (Apple Foundation Models) through the same Firebase AI Logic hybrid SDK.

## Built with

Firebase AI Logic · Gemini Nano (Chrome Prompt API) · Gemini (cloud, Gemini Developer API) · Firebase App Check · JavaScript (ES modules) · Node.js (tests)

## Try it out

- Live demo: [TODO — add hosted URL after 2026-11-23 Firebase setup]
- Repository: [TODO — add public GitHub URL when pushed]
- Demo video: [TODO — YouTube link, see video-script.md]
