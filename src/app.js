/* BriefLens Hybrid browser UI.
 *
 * Two layers, always honest about which one produced what:
 *  1. The deterministic rule engine (window.BriefLens) runs locally and
 *     instantly, online or offline. Its results are labelled as rule-based.
 *  2. The AI layer (Firebase AI Logic hybrid inference) runs only when a
 *     real Firebase config exists. Every hard fact it reports is then
 *     cross-checked by the validation layer (window.BriefLensValidate) and
 *     the checks are displayed separately.
 * When Firebase is not configured, the AI controls stay disabled with an
 * explanation — the app never fabricates an "AI result".
 */
(function () {
'use strict';
var $ = function (id) { return document.getElementById(id); };
var lastEngine = null;
var lastAi = null;        // { extraction, inferenceSource, requestedMode, truncated, retriedInCloud }
var lastValidation = null;
var lastText = '';

var SAMPLES = { en: null, zh: null, risky: null };

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function list(items, fmt) {
  if (!items.length) return '<p class="none">Not found</p>';
  return '<ul>' + items.map(function (x) { return '<li>' + esc(fmt ? fmt(x) : x) + '</li>'; }).join('') + '</ul>';
}

/* ------------------------------------------------------------ engine UI */
function renderEngine(a) {
  var html = '';
  html += '<div class="grid">';
  html += '<section><h3>📦 Deliverables</h3>' + list(a.deliverables) + '</section>';
  html += '<section><h3>📋 Requirements</h3>' + list(a.requirements) + '</section>';
  html += '<section><h3>🗓 Dates / deadlines</h3>' + list(a.dates.concat(a.relativeDeadlines)) + '</section>';
  html += '<section><h3>🔢 Quantities</h3>' + list(a.quantities) + '</section>';
  html += '<section><h3>📐 Specs</h3>' + list(a.specs) + '</section>';
  html += '<section><h3>💰 Money mentions</h3>' + list(a.money) + '</section>';
  html += '</div>';
  html += '<section class="wide"><h3>❓ Missing info (ask before quoting)</h3>' +
    (a.missingInfo.length
      ? list(a.missingInfo, function (mi) { return mi.label + ' — ' + mi.question; })
      : '<p class="ok">Key information looks complete; you can quote directly.</p>') + '</section>';
  html += '<section class="wide"><h3>⚠️ Rule-based risk flags</h3>' +
    (a.risks.length
      ? list(a.risks, function (r) { return '[' + r.level.toUpperCase() + '] ' + r.text; })
      : '<p class="ok">No obvious risk wording detected.</p>') + '</section>';

  html += '<section class="wide"><h3>🧾 Quote items (fill in unit prices)</h3>';
  if (a.quoteItems.length) {
    html += '<table id="quote"><thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Unit</th><th>Unit price</th><th>Subtotal</th></tr></thead><tbody>';
    a.quoteItems.forEach(function (q, i) {
      html += '<tr><td>' + q.id + '</td><td>' + esc(q.name) + '</td>' +
        '<td><input type="number" min="0" step="1" value="' + q.qty + '" data-i="' + i + '" data-f="qty"></td>' +
        '<td>' + esc(q.unit) + '</td>' +
        '<td><input type="number" min="0" step="0.01" value="' + q.unitPrice + '" data-i="' + i + '" data-f="unitPrice"></td>' +
        '<td class="sub" id="sub' + i + '">0</td></tr>';
    });
    html += '</tbody></table><p class="total">Total: <b id="grand">0</b></p>';
  } else {
    html += '<p class="none">No billable items detected; confirm the deliverable list with the client first.</p>';
  }
  html += '</section>';

  html += '<div class="grid">';
  html += '<section><h3>✉️ Reply draft (中文)</h3><pre>' + esc(a.replyDraftZh) + '</pre><button data-copy="zh">复制中文草稿</button></section>';
  html += '<section><h3>✉️ Reply draft (English)</h3><pre>' + esc(a.replyDraftEn) + '</pre><button data-copy="en">Copy English draft</button></section>';
  html += '</div>';
  $('results').innerHTML = html;
  $('results').style.display = 'block';
  wireQuote();
  wireCopy();
  recalc();
}

function wireQuote() {
  document.querySelectorAll('#quote input').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var i = +inp.getAttribute('data-i'), f = inp.getAttribute('data-f');
      lastEngine.quoteItems[i][f] = parseFloat(inp.value) || 0;
      recalc();
    });
  });
}
function recalc() {
  if (!lastEngine) return;
  var total = 0;
  lastEngine.quoteItems.forEach(function (q, i) {
    var sub = q.qty * q.unitPrice;
    total += sub;
    var cell = $('sub' + i);
    if (cell) cell.textContent = sub.toFixed(2);
  });
  var g = $('grand');
  if (g) g.textContent = total.toFixed(2);
}
function wireCopy() {
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var txt = btn.getAttribute('data-copy') === 'zh' ? lastEngine.replyDraftZh : lastEngine.replyDraftEn;
      if (navigator.clipboard) navigator.clipboard.writeText(txt);
      var old = btn.textContent;
      btn.textContent = 'Copied ✓';
      setTimeout(function () { btn.textContent = old; }, 1500);
    });
  });
}

/* --------------------------------------------------------------- AI UI */
function aiConfigured() {
  return !!(window.BriefLensFirebase && window.BriefLensFirebase.isFirebaseConfigured());
}

function initAiPanel() {
  var status = $('ai-status');
  if (aiConfigured()) {
    status.innerHTML = 'Firebase AI Logic is <b>configured</b>. Choose an inference mode and run the AI analysis. ' +
      'On-device inference needs desktop Chrome 139+ with Gemini Nano available; otherwise the SDK falls back to the cloud.';
    $('run-ai').disabled = false;
    document.querySelectorAll('input[name="aimode"]').forEach(function (r) { r.disabled = false; });
  } else {
    status.innerHTML = '<b>AI layer not configured yet.</b> Add your Firebase project config in ' +
      '<code>src/firebase-config.js</code> (planned for 2026-11-23) to enable Firebase AI Logic hybrid inference. ' +
      'Until then the rule engine above works fully offline — and no AI result is shown, because none was generated.';
    $('run-ai').disabled = true;
    document.querySelectorAll('input[name="aimode"]').forEach(function (r) { r.disabled = true; });
  }
}

function sourceBadge(source) {
  if (source === 'ON_DEVICE') return '<span class="badge device">🟢 On-device · Gemini Nano (Chrome Prompt API) — nothing left this computer</span>';
  if (source === 'IN_CLOUD') return '<span class="badge cloud">☁️ Cloud · Gemini via Firebase AI Logic</span>';
  return '<span class="badge unknown">Inference source not reported by the SDK</span>';
}

function renderAi() {
  var ai = lastAi.extraction;
  var html = '';
  html += '<p>' + sourceBadge(lastAi.inferenceSource) + '</p>';
  html += '<p class="meta">Requested mode: <b>' + esc(lastAi.requestedMode) + '</b>' +
    (lastAi.retriedInCloud ? ' · <b>Note:</b> the on-device model rejected the prompt as too large, so this result was retried in the cloud.' : '') +
    (lastAi.truncated ? ' · <b>Note:</b> the brief exceeded the on-device context budget and was truncated to ' + window.BriefLensAiSchema.MAX_BRIEF_CHARS + ' characters before prompting.' : '') +
    '</p>';
  if (ai.summary) html += '<p><b>Summary:</b> ' + esc(ai.summary) + '</p>';
  html += '<div class="grid">';
  html += '<section><h3>📦 AI deliverables</h3>' + list(ai.deliverables) + '</section>';
  html += '<section><h3>📋 AI requirements</h3>' + list(ai.requirements) + '</section>';
  html += '<section><h3>🗓 AI deadline</h3>' + (ai.deadline ? '<p>' + esc(ai.deadline) + '</p>' : '<p class="none">Not stated</p>') + '</section>';
  html += '<section><h3>💰 AI budget</h3>' + (ai.budget ? '<p>' + esc(ai.budget) + '</p>' : '<p class="none">Not stated</p>') + '</section>';
  html += '<section><h3>🔢 AI quantities</h3>' + list(ai.quantities) + '</section>';
  html += '<section><h3>❓ AI missing-info topics</h3>' + list(ai.missingInfo) + '</section>';
  html += '</div>';
  html += '<section class="wide"><h3>⚠️ AI risk reading</h3>' +
    (ai.risks.length ? list(ai.risks, function (r) { return '[' + r.level.toUpperCase() + '] ' + r.text; }) : '<p class="none">The model reported no risks.</p>') +
    (ai.riskAssessment ? '<p><b>Assessment:</b> ' + esc(ai.riskAssessment) + '</p>' : '') + '</section>';
  $('ai-results').innerHTML = html;
  $('ai-results').style.display = 'block';
}

function renderValidation(v) {
  var html = '';
  html += '<h3>🧐 Fact-check — AI claims vs. the deterministic rule engine</h3>';
  html += '<p class="meta">Every date, amount and quantity the AI reported was re-extracted from the same brief by plain pattern matching (no model). ' +
    '<b>' + v.summary.confirmed + ' confirmed</b> · <b>' + v.summary.unverified + ' unverified</b> · <b>' + v.summary.conflict + ' conflict(s)</b>.</p>';
  if (v.checks.length) {
    html += '<table><thead><tr><th>Field</th><th>AI reported</th><th>Status</th><th>Evidence</th></tr></thead><tbody>';
    v.checks.forEach(function (c) {
      var chip = c.status === 'confirmed' ? '<span class="chip ok">✓ confirmed</span>'
        : c.status === 'conflict' ? '<span class="chip bad">✗ conflict</span>'
        : '<span class="chip warn">? unverified</span>';
      html += '<tr><td>' + esc(c.field) + '</td><td>' + esc(c.value) + '</td><td>' + chip + '</td><td>' + esc(c.detail) + '</td></tr>';
    });
    html += '</tbody></table>';
  } else {
    html += '<p class="none">The AI reported no hard facts (dates, amounts, quantities) to cross-check.</p>';
  }
  if (v.notes.length) html += list(v.notes);
  $('validation').innerHTML = html;
  $('validation').style.display = 'block';
}

function setAiProgress(msg) { $('ai-progress').textContent = msg || ''; }

function runAi() {
  if (!aiConfigured()) return;
  var text = $('input').value;
  if (!text.trim()) { alert('Paste a client brief first.'); return; }
  if (!lastEngine || lastText !== text) runEngineOnly();
  var mode = document.querySelector('input[name="aimode"]:checked').value;
  var btn = $('run-ai');
  btn.disabled = true;
  setAiProgress('Running Firebase AI Logic (' + (mode === 'cloud-only' ? 'cloud only' : 'prefer on-device') + ')…');
  import('./ai-client.js').then(function (mod) {
    return mod.analyzeWithAi(
      { config: window.BriefLensFirebase.firebaseConfig, appCheckSiteKey: window.BriefLensFirebase.appCheckSiteKey, schemaModule: window.BriefLensAiSchema },
      text, mode, setAiProgress);
  }).then(function (res) {
    lastAi = res;
    lastValidation = window.BriefLensValidate.validateAiOutput(res.extraction, lastEngine, text);
    setAiProgress('');
    renderAi();
    renderValidation(lastValidation);
  }).catch(function (err) {
    lastAi = null; lastValidation = null;
    $('ai-results').style.display = 'none';
    $('validation').style.display = 'none';
    setAiProgress('AI analysis failed: ' + (err && err.message ? err.message : String(err)) + ' — the rule-engine results above are unaffected.');
  }).finally(function () {
    btn.disabled = !aiConfigured();
  });
}

/* -------------------------------------------------------------- actions */
function runEngineOnly() {
  var text = $('input').value;
  if (!text.trim()) { alert('Paste a client brief first, or load a sample.'); return; }
  lastText = text;
  lastEngine = window.BriefLens.analyze(text, {});
  lastAi = null; lastValidation = null;
  $('ai-results').style.display = 'none';
  $('validation').style.display = 'none';
  renderEngine(lastEngine);
}

document.addEventListener('DOMContentLoaded', function () {
  initAiPanel();
  $('run').addEventListener('click', runEngineOnly);
  $('run-ai').addEventListener('click', runAi);
  $('file').addEventListener('change', function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () { $('input').value = String(reader.result || ''); runEngineOnly(); };
    reader.readAsText(f);
  });
  $('export').addEventListener('click', function () {
    if (!lastEngine) { alert('Analyze a brief first.'); return; }
    var md = window.BriefLens.toMarkdown(lastEngine, 'BriefLens Hybrid');
    if (lastAi) {
      md += '\n## AI extraction (Firebase AI Logic)\n\n' +
        '- Inference source: ' + lastAi.inferenceSource + ' (requested mode: ' + lastAi.requestedMode + ')\n' +
        '- Summary: ' + (lastAi.extraction.summary || '') + '\n' +
        (lastAi.extraction.riskAssessment ? '- Risk assessment: ' + lastAi.extraction.riskAssessment + '\n' : '');
      if (lastValidation) {
        md += '\n## Fact-check (AI vs. rule engine)\n\n' +
          '- Confirmed: ' + lastValidation.summary.confirmed + ' · Unverified: ' + lastValidation.summary.unverified + ' · Conflicts: ' + lastValidation.summary.conflict + '\n';
        lastValidation.checks.forEach(function (c) { md += '- [' + c.status + '] ' + c.field + ': ' + c.value + ' — ' + c.detail + '\n'; });
      }
    }
    var blob = new Blob([md], { type: 'text/markdown' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'brieflens-hybrid-report.md';
    a.click();
    URL.revokeObjectURL(a.href);
  });
  document.querySelectorAll('[data-sample]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      $('input').value = SAMPLES[btn.getAttribute('data-sample')] || '';
      runEngineOnly();
    });
  });
});

// Samples are inlined so the demo works from file:// with zero setup.
// (Pre-existing content, carried over from the BriefLens MVP demo.)
SAMPLES.en = [
'Project: Spring campaign landing page & social kit',
'Client contact: Sarah (marketing lead) — final approval by Sarah.',
'',
'Hi! We need a designer for our spring campaign. Deliverables:',
'- Design 1 landing page (desktop + mobile)',
'- Create 6 social media banners',
'- Provide 2 logo concepts for the sub-brand',
'',
'Requirements:',
'- The design must follow our brand guidelines (attached separately).',
'- All banners should be 1080x1080, delivered as PNG and PSD.',
'- Copy will be provided by us in a Google Doc.',
'',
'Timeline: final delivery by March 15, 2027. Budget: our budget is $2,500 for the whole package. Payment: 50% deposit upfront, balance on delivery via invoice.',
'Revisions: the quote should include 2 rounds of revisions.',
'Usage: we will use the designs on our website and social channels for 12 months; copyright stays with the designer, we get a license.'
].join('\n');
SAMPLES.zh = [
'',
'我们是一个新茶饮品牌，想找剪辑师长期合作。',
'需要你这边：',
'- 剪辑 3 条产品短视频，每条 30 秒左右',
'- 制作 1 条门店探店视频，1080×1920 竖屏',
'- 交付格式 MP4，带字幕',
'要求成片节奏快，前三秒要有钩子。素材我们用网盘发你。',
'希望两周内交第一批，合适的话后面每个月都有单子。',
'价格你先报一下，合适我们就开始。'
].join('\n');
SAMPLES.risky = [
'在吗？我们想做一套品牌视觉，包括 logo、海报、包装等等，具体你看着发挥。',
'钱的话我们初创公司预算有限，这次先不给钱，可以给你大量曝光，我们账号粉丝很多的，对你知名度有帮助。',
'你先做一版看看，满意了再谈后面的。修改的话改到满意为止，不要限次数。',
'要得比较急，尽快吧。另外成稿的全版权要归我们。'
].join('\n');
})();
