/*
 * BriefLens Hybrid — AI extraction schema, prompt builder and response parser.
 *
 * The schema is a *plain JSON schema*, exactly the form the Firebase AI Logic
 * hybrid documentation prescribes for using one schema on both paths:
 *   - cloud-hosted model:  inCloudParams.generationConfig.responseSchema
 *                          (+ responseMimeType: "application/json")
 *   - on-device model:     onDeviceParams.promptOptions.responseConstraint
 * See: https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output
 *
 * This module is pure (no network, no Firebase) so it is unit-tested in Node
 * with the exact code that ships to the browser.
 */
(function (global) {
  'use strict';

  // On-device models (Gemini Nano via Chrome's Prompt API) have a small
  // context window, so long briefs are truncated before prompting and the
  // truncation is reported — never silently hidden.
  var MAX_BRIEF_CHARS = 6000;

  var BRIEF_SCHEMA = {
    type: 'object',
    properties: {
      summary: { type: 'string', nullable: false },
      deliverables: {
        type: 'array', nullable: false,
        items: { type: 'string', nullable: false }
      },
      requirements: {
        type: 'array', nullable: false,
        items: { type: 'string', nullable: false }
      },
      deadline: { type: 'string', nullable: true },
      budget: { type: 'string', nullable: true },
      quantities: {
        type: 'array', nullable: false,
        items: { type: 'string', nullable: false }
      },
      missingInfo: {
        type: 'array', nullable: false,
        items: { type: 'string', nullable: false }
      },
      risks: {
        type: 'array', nullable: false,
        items: {
          type: 'object', nullable: false,
          properties: {
            level: { type: 'string', nullable: false },
            text: { type: 'string', nullable: false }
          },
          required: ['level', 'text']
        }
      },
      riskAssessment: { type: 'string', nullable: true }
    },
    nullable: false,
    required: ['summary', 'deliverables', 'requirements', 'quantities', 'missingInfo', 'risks']
  };

  function buildExtractionPrompt(briefText) {
    var raw = String(briefText || '');
    var truncated = raw.length > MAX_BRIEF_CHARS;
    var body = truncated ? raw.slice(0, MAX_BRIEF_CHARS) : raw;
    var prompt = [
      'You are a precise analyst for freelance and agency work. Read the client brief below and extract its commercial facts.',
      'Rules:',
      '- Copy dates, amounts, quantities and deliverable names from the brief verbatim. Never invent a date, price or quantity that is not stated.',
      '- "deadline": the stated delivery date or deadline phrase, verbatim; null if none is stated.',
      '- "budget": the stated budget or payment amount, verbatim (including currency); null if none is stated.',
      '- "missingInfo": list the topics a professional must ask about before quoting (for example: budget, deadline, revision rounds, usage rights, payment terms) ONLY when the brief does not cover them.',
      '- "risks": commercial risks a freelancer should notice (for example: unpaid trial work, unlimited revisions, pay-in-exposure, full rights buyout without a budget, vague scope). Each risk has a level: "high", "medium" or "low".',
      '- "riskAssessment": 1-3 sentences interpreting the overall risk and tone of this brief, in the language of the brief.',
      '- Keep "summary" to one sentence, in the language of the brief.',
      'Respond with JSON only, matching the provided schema.',
      '',
      'BRIEF:',
      body
    ].join('\n');
    return { prompt: prompt, truncated: truncated, sentChars: body.length };
  }

  function asStringArray(v) {
    if (!Array.isArray(v)) return [];
    return v.map(function (x) { return String(x == null ? '' : x); }).filter(function (s) { return s.length > 0; });
  }
  function asNullableString(v) {
    if (v == null) return null;
    var s = String(v).trim();
    return s.length ? s : null;
  }

  // Parse the model's text response into a normalized extraction object.
  // Returns null when the text is not usable JSON — the caller must treat
  // null as "AI produced nothing usable", never as an empty result.
  function parseAiResponse(text) {
    if (typeof text !== 'string' || !text.trim()) return null;
    var candidate = text.trim();
    // Strip a markdown code fence if the model added one despite the schema.
    candidate = candidate.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    var start = candidate.indexOf('{');
    var end = candidate.lastIndexOf('}');
    if (start === -1 || end <= start) return null;
    var obj;
    try { obj = JSON.parse(candidate.slice(start, end + 1)); }
    catch (e) { return null; }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;

    var risks = [];
    if (Array.isArray(obj.risks)) {
      obj.risks.forEach(function (r) {
        if (!r || typeof r !== 'object') return;
        var level = String(r.level || 'low').toLowerCase();
        if (['high', 'medium', 'low'].indexOf(level) === -1) level = 'low';
        var t = asNullableString(r.text);
        if (t) risks.push({ level: level, text: t });
      });
    }
    return {
      summary: asNullableString(obj.summary) || '',
      deliverables: asStringArray(obj.deliverables),
      requirements: asStringArray(obj.requirements),
      deadline: asNullableString(obj.deadline),
      budget: asNullableString(obj.budget),
      quantities: asStringArray(obj.quantities),
      missingInfo: asStringArray(obj.missingInfo),
      risks: risks,
      riskAssessment: asNullableString(obj.riskAssessment)
    };
  }

  var api = {
    BRIEF_SCHEMA: BRIEF_SCHEMA,
    MAX_BRIEF_CHARS: MAX_BRIEF_CHARS,
    buildExtractionPrompt: buildExtractionPrompt,
    parseAiResponse: parseAiResponse
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.BriefLensAiSchema = api;
})(typeof window !== 'undefined' ? window : globalThis);
