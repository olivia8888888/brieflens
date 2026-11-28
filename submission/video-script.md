# Demo Video Script — BriefLens Hybrid (≤ 3 minutes)

Target length: **2:45**. Narration ≈ 400 words at a calm pace. English voiceover
(or English subtitles over narration). All screens are the real app — no mockups.
Both inference paths are demonstrated for real, on camera.

## Production setup (read first)

- **Machine A — on-device path**: desktop Chrome 139+, flag
  `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` enabled,
  Gemini Nano model already downloaded (open DevTools console once and check
  `await LanguageModel.availability()` returns `available` before recording).
- **Machine B — cloud path**: any browser *without* on-device availability
  (e.g. Chrome with the flag off, or Firefox/Safari) on the same hosted URL —
  the SDK falls back to the cloud and the badge proves it.
- App must be running with the real Firebase config filled in
  (`src/firebase-config.js`) and, for localhost recording, the App Check debug
  token registered in the console.
- Record at 1080p, browser zoom 110%, cursor highlights on clicks.

## Shot list

### 0:00–0:18 — The problem (hook)
- **Visual**: A messy client chat/brief on screen; quick zoom on the phrases
  "pay in exposure", "revise until you're happy", "full buyout".
- **VO**: "Every freelancer knows this brief. No budget. Unlimited revisions.
  Paid in 'exposure'. Quote from it wrong, and you lose money. This is
  BriefLens Hybrid — it reads the brief with AI, then fact-checks the AI."

### 0:18–0:45 — Rule engine: instant, offline (Machine A)
- **Visual**: Paste the "brief full of traps" sample → click
  **Analyze with rule engine**. Results appear instantly: risk flags
  (exposure-as-payment HIGH, unlimited revisions HIGH, free trial work),
  missing-info list, quote items, reply drafts.
- **VO**: "First, a deterministic rule engine — no model, no network — pulls
  out deliverables, dates, quantities, what's missing, and the traps, and
  drafts the reply that asks the right questions. This layer works offline,
  always."

### 0:45–1:35 — AI path 1: on-device (Machine A)
- **Visual**: In the AI panel, mode = **Prefer on-device** → click
  **Run AI analysis**. (If the model download progress appears, keep it —
  it proves the on-device flow.) Result renders; zoom on the badge:
  **🟢 On-device · Gemini Nano**. Pan over AI deliverables, deadline, budget,
  risk reading.
- **VO**: "Now the AI layer, through Firebase AI Logic hybrid inference. On
  this machine, Gemini Nano is built into Chrome — so the brief never leaves
  the computer. The badge isn't decoration: it's the SDK's own
  inferenceSource. Client pricing and deadlines stay private, offline, and
  free to process."

### 1:35–2:05 — The fact-check (Machine A)
- **Visual**: Scroll to the amber **Fact-check** panel. Show confirmed rows;
  then (pre-arranged second run or the same run's panel) point at an
  *unverified* or *conflict* row and its evidence text.
- **VO**: "Here's the part we care about most. Every date, amount and
  quantity the AI reported is re-extracted from the same text by the rule
  engine — no model — and graded: confirmed, unverified, or conflict. A
  hallucinated deadline gets caught here, before it reaches a quote."

### 2:05–2:35 — AI path 2: cloud fallback (Machine B)
- **Visual**: Same hosted URL on Machine B. Run the same brief, mode still
  **Prefer on-device**. Result renders with badge **☁️ Cloud · Gemini**.
  Then flip the mode to **Cloud only**, run once more, badge stays cloud.
- **VO**: "Same app, a browser without Gemini Nano. Nothing breaks — Firebase
  AI Logic falls back to cloud Gemini automatically, and the badge says so.
  One SDK, one schema, both paths. And if a user prefers it, cloud-only is a
  single click."

### 2:35–2:50 — Close
- **Visual**: Back on Machine A: fill a unit price in the quote table, total
  updates; click **Export Markdown report**; show the report header with the
  inference source and fact-check summary.
- **VO**: "BriefLens Hybrid: AI that reads the brief — and a rule engine that
  keeps it honest. Built with Firebase AI Logic for Build Hybrid AI 2026."

## Captions / on-screen text notes

- Burn in labels at each path switch: "PATH 1 — ON-DEVICE (Gemini Nano)" and
  "PATH 2 — CLOUD FALLBACK (Gemini)".
- Keep the inference-source badge in frame for at least 3 seconds each time.
- End card (2 s): project name, "Firebase AI Logic · Gemini Nano + Cloud
  Gemini", repo + live demo URLs.

## Honesty checklist before publishing

- [ ] Both badge shots are from real runs (no edited DOM).
- [ ] The fact-check panel shown is a real output of the displayed brief.
- [ ] No screen shows a real Firebase API key or App Check debug token.
- [ ] Video ≤ 3:00, public on YouTube, English subtitles uploaded.
