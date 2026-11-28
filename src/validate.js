/*
 * BriefLens Hybrid — deterministic validation layer.
 *
 * This is the product's differentiator: a large language model can misread or
 * invent a date, an amount or a quantity, and a freelancer who quotes from a
 * wrong number loses money. So every hard fact the AI reports is cross-checked
 * here against the deterministic rule engine (src/engine.js), which extracts
 * dates, money and quantities from the same raw brief with plain patterns —
 * no model involved. Each AI claim ends up in exactly one state:
 *
 *   confirmed   — the rule engine extracted the same fact from the text.
 *   unverified  — the value appears in the brief text, but the engine did not
 *                 classify it (compare manually before quoting).
 *   conflict    — the value is NOT supported by the brief text at all.
 *                 Treat as a possible model hallucination; do not quote it.
 *
 * Pure and dependency-free: unit-tested in Node with the shipped code.
 */
(function (global) {
  'use strict';

  function digitsOf(s) { return String(s == null ? '' : s).replace(/[^\d.]/g, ''); }
  function firstAmount(s) {
    var m = String(s == null ? '' : s).match(/\d[\d,]*(?:\.\d+)?/);
    return m ? m[0].replace(/,/g, '') : null;
  }
  function extractIsoDate(s) {
    var m = String(s == null ? '' : s).match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
    return m ? m[0] : null;
  }
  function numbersIn(arr) {
    var out = [];
    (arr || []).forEach(function (x) {
      var m = String(x).match(/\d[\d,]*(?:\.\d+)?/g);
      if (m) m.forEach(function (n) { out.push(n.replace(/,/g, '')); });
    });
    return out;
  }
  function normText(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\s\p{P}]+/gu, '');
  }
  // Loose "same deliverable" test for the coverage note: containment, or a
  // shared 4-character chunk (works for CJK strings that have no spaces).
  function sharesChunk(a, b) {
    var x = normText(a), y = normText(b);
    if (!x || !y) return false;
    if (x.indexOf(y) !== -1 || y.indexOf(x) !== -1) return true;
    var shorter = x.length <= y.length ? x : y;
    var longer = x.length <= y.length ? y : x;
    if (shorter.length < 4) return false;
    for (var i = 0; i + 4 <= shorter.length; i++) {
      if (longer.indexOf(shorter.slice(i, i + 4)) !== -1) return true;
    }
    return false;
  }

  function validateAiOutput(ai, engineResult, rawText) {
    if (!ai || !engineResult) {
      return { skipped: true, checks: [], notes: ['No AI output to validate.'], summary: { confirmed: 0, unverified: 0, conflict: 0 } };
    }
    var text = String(rawText || '');
    var checks = [];
    var notes = [];

    // ---- deadline -------------------------------------------------------
    if (ai.deadline) {
      var iso = extractIsoDate(ai.deadline);
      if (iso) {
        if (engineResult.dates.indexOf(iso) !== -1) {
          checks.push({ field: 'deadline', value: ai.deadline, status: 'confirmed', detail: 'Rule engine extracted the same date (' + iso + ') from the brief.' });
        } else {
          checks.push({ field: 'deadline', value: ai.deadline, status: 'conflict', detail: 'Date ' + iso + ' is not among the dates the rule engine found in the brief' + (engineResult.dates.length ? ' (' + engineResult.dates.join(', ') + ')' : ' (none)') + '. Possible hallucination — do not quote it.' });
        }
      } else if (text.indexOf(ai.deadline.trim()) !== -1) {
        checks.push({ field: 'deadline', value: ai.deadline, status: 'unverified', detail: 'The phrase appears verbatim in the brief, but not as an ISO date. Engine dates: ' + (engineResult.dates.join(', ') || 'none') + '.' });
      } else {
        checks.push({ field: 'deadline', value: ai.deadline, status: 'conflict', detail: 'This deadline phrase does not appear in the brief text.' });
      }
    } else {
      notes.push('AI reported no deadline.');
    }

    // ---- budget ---------------------------------------------------------
    if (ai.budget) {
      var amt = firstAmount(ai.budget);
      if (amt) {
        var moneyNums = numbersIn(engineResult.money);
        if (moneyNums.indexOf(amt) !== -1) {
          checks.push({ field: 'budget', value: ai.budget, status: 'confirmed', detail: 'Rule engine extracted the same amount from the brief.' });
        } else if (text.indexOf(amt) !== -1 || text.indexOf(Number(amt).toLocaleString('en-US')) !== -1) {
          checks.push({ field: 'budget', value: ai.budget, status: 'unverified', detail: 'The amount appears in the brief text, but the rule engine did not classify it as money. Check its context before quoting.' });
        } else {
          checks.push({ field: 'budget', value: ai.budget, status: 'conflict', detail: 'Amount ' + amt + ' does not appear anywhere in the brief text. Possible hallucination — do not quote it.' });
        }
      } else {
        checks.push({ field: 'budget', value: ai.budget, status: 'unverified', detail: 'Budget mentioned without a concrete amount; nothing to cross-check.' });
      }
    } else {
      notes.push('AI reported no budget.');
    }

    // ---- quantities -----------------------------------------------------
    var engineQtyNums = numbersIn(engineResult.quantities);
    (ai.quantities || []).slice(0, 10).forEach(function (q) {
      var n = firstAmount(q);
      if (!n) {
        checks.push({ field: 'quantity', value: q, status: 'unverified', detail: 'No number in this item; nothing to cross-check.' });
      } else if (engineQtyNums.indexOf(n) !== -1) {
        checks.push({ field: 'quantity', value: q, status: 'confirmed', detail: 'Rule engine found the same quantity (' + n + ') in the brief.' });
      } else if (text.indexOf(n) !== -1) {
        checks.push({ field: 'quantity', value: q, status: 'unverified', detail: 'The number ' + n + ' appears in the brief, but the rule engine did not classify it as a quantity.' });
      } else {
        checks.push({ field: 'quantity', value: q, status: 'conflict', detail: 'The number ' + n + ' does not appear in the brief text. Possible hallucination.' });
      }
    });

    // ---- deliverable coverage (informational, not a pass/fail check) ----
    if (engineResult.deliverables && engineResult.deliverables.length) {
      var covered = 0;
      var missed = [];
      engineResult.deliverables.forEach(function (d) {
        var hit = (ai.deliverables || []).some(function (ad) { return sharesChunk(ad, d); });
        if (hit) covered++; else missed.push(d);
      });
      notes.push('Deliverable coverage: the rule engine found ' + engineResult.deliverables.length +
        ' deliverable line(s); the AI list covers ' + covered + ' of them.');
      if (missed.length) {
        notes.push('Found by rules but not echoed by AI: ' + missed.slice(0, 5).join(' | '));
      }
    }

    var summary = { confirmed: 0, unverified: 0, conflict: 0 };
    checks.forEach(function (c) { summary[c.status]++; });
    return { skipped: false, checks: checks, notes: notes, summary: summary };
  }

  var api = { validateAiOutput: validateAiOutput, _internals: { firstAmount: firstAmount, extractIsoDate: extractIsoDate, sharesChunk: sharesChunk } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.BriefLensValidate = api;
})(typeof window !== 'undefined' ? window : globalThis);
