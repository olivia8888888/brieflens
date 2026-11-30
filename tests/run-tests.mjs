/* BriefLens Hybrid test suite.
 * Usage: node tests/run-tests.mjs   (exit code 0 = all pass)
 *
 * Covers:
 *  A. The reused deterministic engine (pre-existing code) against the
 *     original fixtures — same checks as the BriefLens MVP suite.
 *  B. The AI schema / prompt / parser module (pure functions).
 *  C. The deterministic validation layer (AI-vs-engine fact-check).
 *  D. The Firebase config placeholder contract (unconfigured => no AI).
 *  E. Engine + validation integration, incl. a hallucinating "AI".
 *  F. Static guards on the browser-only Firebase module (it cannot run in
 *     Node: it imports the Firebase SDK through the page import map), so we
 *     assert it references exactly the documented API surface.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const BriefLens = require('../src/engine.js');
const AiSchema = require('../src/ai-schema.js');
const Validate = require('../src/validate.js');
const FirebaseCfg = require('../src/firebase-config.js');
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const fx = (name) => readFileSync(join(here, 'fixtures', name), 'utf8');

let pass = 0, fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (detail ? '  -> ' + detail : '')); }
}
function has(arr, sub) { return arr.some((x) => String(x).includes(sub)); }
function missingKeys(a) { return a.missingInfo.map((m) => m.key); }
function byField(v, field) { return v.checks.filter((c) => c.field === field); }

// ================= A. Engine (pre-existing code, original checks) =====
const en = BriefLens.analyze(fx('brief-en-design.txt'), { today: '2026-11-21' });
check('EN: finds ISO date 2027-03-15', en.dates.includes('2027-03-15'), JSON.stringify(en.dates));
check('EN: finds money $2,500', has(en.money, '2,500'), JSON.stringify(en.money));
check('EN: finds quantity "6 social"', has(en.quantities, '6'), JSON.stringify(en.quantities));
check('EN: finds spec 1080x1080', has(en.specs, '1080'), JSON.stringify(en.specs));
check('EN: finds formats PNG/PSD', en.specs.includes('PNG') && en.specs.includes('PSD'), JSON.stringify(en.specs));
check('EN: extracts >=3 deliverables', en.deliverables.length >= 3, JSON.stringify(en.deliverables));
check('EN: extracts requirements', en.requirements.length >= 1, JSON.stringify(en.requirements));
check('EN: complete brief misses nothing critical',
  !missingKeys(en).includes('deadline') && !missingKeys(en).includes('budget') &&
  !missingKeys(en).includes('revisions') && !missingKeys(en).includes('rights') &&
  !missingKeys(en).includes('payment'), JSON.stringify(missingKeys(en)));
check('EN: no false high risks on a clean brief', !en.risks.some((r) => r.level === 'high'), JSON.stringify(en.risks));
check('EN: quote items built from deliverables', en.quoteItems.length >= 3, String(en.quoteItems.length));
check('EN: reply draft mentions deliverables', en.replyDraftEn.includes('deliverables'));
check('EN: markdown report renders', BriefLens.toMarkdown(en).includes('BriefLens'));

const zh = BriefLens.analyze(fx('brief-zh-video.txt'), { today: '2026-11-21' });
check('ZH: finds quantity 3 条视频', has(zh.quantities, '3'), JSON.stringify(zh.quantities));
check('ZH: finds relative deadline 两周内', has(zh.relativeDeadlines, '周'), JSON.stringify(zh.relativeDeadlines));
check('ZH: finds spec 1080×1920', has(zh.specs, '1080'), JSON.stringify(zh.specs));
check('ZH: finds format MP4', zh.specs.includes('MP4'), JSON.stringify(zh.specs));
check('ZH: flags missing budget', missingKeys(zh).includes('budget'), JSON.stringify(missingKeys(zh)));
check('ZH: flags missing payment terms', missingKeys(zh).includes('payment'), JSON.stringify(missingKeys(zh)));
check('ZH: flags missing revisions', missingKeys(zh).includes('revisions'), JSON.stringify(missingKeys(zh)));
check('ZH: flags missing rights', missingKeys(zh).includes('rights'), JSON.stringify(missingKeys(zh)));
check('ZH: deadline NOT flagged (relative counts)', !missingKeys(zh).includes('deadline'));
check('ZH: reply draft asks about budget', zh.replyDraftZh.includes('预算'), zh.replyDraftZh);

const bad = BriefLens.analyze(fx('brief-vague-risky.txt'), { today: '2026-11-21' });
check('RISK: unlimited revisions flagged high', bad.risks.some((r) => r.level === 'high' && r.text.includes('无限修改')), JSON.stringify(bad.risks));
check('RISK: pay-in-exposure flagged high', bad.risks.some((r) => r.level === 'high' && r.text.includes('曝光')), JSON.stringify(bad.risks));
check('RISK: free trial work flagged', bad.risks.some((r) => r.text.includes('免费试做')), JSON.stringify(bad.risks));
check('RISK: buyout without budget flagged', bad.risks.some((r) => r.text.includes('买断')), JSON.stringify(bad.risks));
check('RISK: open-ended 等等 flagged', bad.risks.some((r) => r.text.includes('等等')), JSON.stringify(bad.risks));
check('RISK: missing deadline flagged', missingKeys(bad).includes('deadline'));
check('RISK: missing quantity flagged', missingKeys(bad).includes('quantity'));
check('RISK: missing specs flagged', missingKeys(bad).includes('specs'));

const empty = BriefLens.analyze('', { today: '2026-11-21' });
check('EDGE: empty input does not crash and is flagged empty', empty.empty === true && empty.deliverables.length === 0);
const junk = BriefLens.analyze('asdf qwer !!! 12345', { today: '2026-11-21' });
check('EDGE: junk input returns structured result', Array.isArray(junk.missingInfo) && junk.missingInfo.length >= 5);

// ================= B. AI schema / prompt / parser =====================
check('SCHEMA: is a plain JSON schema object', AiSchema.BRIEF_SCHEMA.type === 'object' && !!AiSchema.BRIEF_SCHEMA.properties.deadline);
check('SCHEMA: required core fields present', ['summary', 'deliverables', 'requirements', 'quantities', 'missingInfo', 'risks'].every((k) => AiSchema.BRIEF_SCHEMA.required.includes(k)));

const built = AiSchema.buildExtractionPrompt('Deliver 2 videos by Friday.');
check('PROMPT: embeds the brief text', built.prompt.includes('Deliver 2 videos by Friday.'));
check('PROMPT: demands JSON-only output', /JSON only/.test(built.prompt));
check('PROMPT: forbids inventing facts', /Never invent/.test(built.prompt));
check('PROMPT: short brief not truncated', built.truncated === false && built.sentChars === 'Deliver 2 videos by Friday.'.length);
const longBuilt = AiSchema.buildExtractionPrompt('x'.repeat(AiSchema.MAX_BRIEF_CHARS + 500));
check('PROMPT: long brief truncated at cap and flagged', longBuilt.truncated === true && longBuilt.sentChars === AiSchema.MAX_BRIEF_CHARS);

const goodJson = JSON.stringify({
  summary: 'Design package for a spring campaign.',
  deliverables: ['Design 1 landing page (desktop + mobile)', 'Create 6 social media banners'],
  requirements: ['Follow brand guidelines'],
  deadline: '2027-03-15', budget: '$2,500',
  quantities: ['6 social media banners', '1 landing page'],
  missingInfo: [], risks: [{ level: 'HIGH', text: 'Tight timeline' }],
  riskAssessment: 'Low overall risk.'
});
const parsed = AiSchema.parseAiResponse(goodJson);
check('PARSE: valid JSON parses', !!parsed && parsed.deadline === '2027-03-15' && parsed.budget === '$2,500');
check('PARSE: risk level normalized to lowercase enum', parsed.risks[0].level === 'high');
check('PARSE: fenced JSON parses', !!AiSchema.parseAiResponse('```json\n' + goodJson + '\n```'));
check('PARSE: JSON embedded in prose parses', !!AiSchema.parseAiResponse('Here is the result: ' + goodJson + ' done.'));
check('PARSE: garbage returns null (never a fake empty result)', AiSchema.parseAiResponse('the model said something unhelpful') === null);
check('PARSE: empty string returns null', AiSchema.parseAiResponse('') === null);
check('PARSE: missing arrays default to []', (() => { const p = AiSchema.parseAiResponse('{"summary":"x"}'); return p && Array.isArray(p.deliverables) && p.deadline === null; })());

// ================= C. Validation layer ================================
const enText = fx('brief-en-design.txt');
const faithfulAi = {
  summary: 'x', deliverables: en.deliverables.slice(), requirements: [],
  deadline: '2027-03-15', budget: '$2,500',
  quantities: ['6 social media banners', '1 landing page'],
  missingInfo: [], risks: [], riskAssessment: null
};
const vGood = Validate.validateAiOutput(faithfulAi, en, enText);
check('VAL: faithful AI deadline confirmed', byField(vGood, 'deadline')[0].status === 'confirmed', JSON.stringify(vGood.checks));
check('VAL: faithful AI budget confirmed', byField(vGood, 'budget')[0].status === 'confirmed', JSON.stringify(vGood.checks));
check('VAL: faithful AI quantities confirmed', byField(vGood, 'quantity').every((c) => c.status === 'confirmed'), JSON.stringify(vGood.checks));
check('VAL: faithful AI has zero conflicts', vGood.summary.conflict === 0, JSON.stringify(vGood.summary));
check('VAL: deliverable coverage note present', vGood.notes.some((n) => n.includes('coverage')), JSON.stringify(vGood.notes));

const hallucinatingAi = Object.assign({}, faithfulAi, { deadline: '2027-01-01', budget: '$9,999', quantities: ['42 explainer videos'] });
const vBad = Validate.validateAiOutput(hallucinatingAi, en, enText);
check('VAL: invented date flagged as conflict', byField(vBad, 'deadline')[0].status === 'conflict', JSON.stringify(vBad.checks));
check('VAL: invented budget flagged as conflict', byField(vBad, 'budget')[0].status === 'conflict', JSON.stringify(vBad.checks));
check('VAL: invented quantity flagged as conflict', byField(vBad, 'quantity')[0].status === 'conflict', JSON.stringify(vBad.checks));
check('VAL: hallucination summary counts 3 conflicts', vBad.summary.conflict === 3, JSON.stringify(vBad.summary));

const phraseAi = Object.assign({}, faithfulAi, { deadline: 'March 15, 2027', budget: 'a fixed fee for the whole package' });
const vPhrase = Validate.validateAiOutput(phraseAi, en, enText);
check('VAL: verbatim deadline phrase is unverified, not conflict', byField(vPhrase, 'deadline')[0].status === 'unverified', JSON.stringify(vPhrase.checks));
check('VAL: amount-less budget is unverified', byField(vPhrase, 'budget')[0].status === 'unverified', JSON.stringify(vPhrase.checks));

const vNone = Validate.validateAiOutput(null, en, enText);
check('VAL: null AI output is skipped, never crashes', vNone.skipped === true && vNone.checks.length === 0);
const vSilent = Validate.validateAiOutput(Object.assign({}, faithfulAi, { deadline: null, budget: null, quantities: [] }), en, enText);
check('VAL: AI reporting no facts yields notes, zero checks', vSilent.checks.length === 0 && vSilent.notes.some((n) => n.includes('no deadline')));

// ================= D. Firebase config contract ========================
check('CFG: shipped config IS configured (real firebaseConfig wired 2026-11-28)', FirebaseCfg.isFirebaseConfigured() === true);
check('CFG: null config is not configured', FirebaseCfg.isFirebaseConfigured(null) === false);
check('CFG: partial config is not configured', FirebaseCfg.isFirebaseConfigured({ apiKey: 'x' }) === false);
check('CFG: complete config is configured', FirebaseCfg.isFirebaseConfigured({ apiKey: 'k', projectId: 'p', appId: 'a' }) === true);

// ================= E. Integration: engine + validation ================
[fx('brief-en-design.txt'), fx('brief-zh-video.txt'), fx('brief-vague-risky.txt')].forEach(function (text, i) {
  const a = BriefLens.analyze(text, { today: '2026-11-21' });
  const echoAi = {
    summary: '', deliverables: a.deliverables.slice(), requirements: a.requirements.slice(),
    deadline: a.dates[0] || null,
    budget: a.money[0] || null,
    quantities: a.quantities.slice(0, 3),
    missingInfo: [], risks: [], riskAssessment: null
  };
  const v = Validate.validateAiOutput(echoAi, a, text);
  check('INT fixture ' + (i + 1) + ': an AI echoing the engine produces zero conflicts', v.summary.conflict === 0, JSON.stringify(v.checks));
});

// ================= F. Static guards on browser-only modules ==========
const aiClient = readFileSync(join(root, 'src', 'ai-client.js'), 'utf8');
['getAI', 'GoogleAIBackend', 'getGenerativeModel', 'InferenceMode.PREFER_ON_DEVICE', 'InferenceMode.ONLY_IN_CLOUD',
 'initializeDeviceModel', 'inferenceSource', 'responseSchema', 'responseConstraint', 'initializeAppCheck',
 'ReCaptchaEnterpriseProvider', 'FIREBASE_APPCHECK_DEBUG_TOKEN'].forEach(function (token) {
  check('API: ai-client uses documented ' + token, aiClient.includes(token));
});
check('API: ai-client never hardcodes a Firebase config', !/apiKey:\s*"AIza/.test(aiClient));
const indexHtml = readFileSync(join(root, 'index.html'), 'utf8');
check('API: index.html import map pins SDK 13.4.0', indexHtml.includes('firebasejs/13.4.0/firebase-ai.js') && indexHtml.includes('firebasejs/13.4.0/firebase-app.js'));
const configJs = readFileSync(join(root, 'src', 'firebase-config.js'), 'utf8');
check('CFG: config file no longer carries the 2026-11-23 fill-in marker', !configJs.includes('2026-11-23'));

console.log('\n==== ' + pass + ' passed, ' + fail + ' failed ====');
process.exit(fail ? 1 : 0);
