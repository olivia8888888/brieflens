/*
 * BriefLens extraction engine — deterministic, offline, zero-dependency.
 * Works in the browser (window.BriefLens) and in Node (module.exports)
 * so the exact same code that ships is the code under test.
 *
 * PROVENANCE (pre-existing code disclosure): this file is copied unchanged
 * from the BriefLens MVP (built 2026-11-21, before this hackathon project),
 * where it powered the original fully-offline product. In BriefLens Hybrid
 * it is reused as the deterministic validation layer. Only this comment was
 * added; the code is identical to the MVP version and its original test
 * suite ships in tests/ as well.
 */
(function (global) {
  'use strict';

  // ---------------------------------------------------------------- utils
  function uniq(arr) {
    var seen = {}, out = [];
    arr.forEach(function (x) { if (!seen[x]) { seen[x] = 1; out.push(x); } });
    return out;
  }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function splitLines(text) {
    return String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  }
  function splitSentences(text) {
    var flat = String(text || '').replace(/\r?\n/g, ' ');
    var parts = flat.match(/[^.!?。！？;；]+[.!?。！？;；]?/g) || [];
    return parts.map(clean).filter(function (s) { return s.length > 1; });
  }

  // ------------------------------------------------------------- dates
  var MONTHS = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
    july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
    jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }
  function validDate(y, m, d) { return m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2020 && y <= 2100; }

  function extractDates(text) {
    var out = [];
    var m;
    var reIso = /\b(20\d{2})[-\/](\d{1,2})[-\/](\d{1,2})\b/g;
    while ((m = reIso.exec(text))) { if (validDate(+m[1], +m[2], +m[3])) out.push(iso(+m[1], +m[2], +m[3])); }
    var reEn = /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(20\d{2}))?/gi;
    while ((m = reEn.exec(text))) {
      var y = m[3] ? +m[3] : null;
      if (y && validDate(y, MONTHS[m[1].toLowerCase()], +m[2])) out.push(iso(y, MONTHS[m[1].toLowerCase()], +m[2]));
    }
    var reZh = /(20\d{2})年\s*(\d{1,2})月\s*(\d{1,2})[日号]/g;
    while ((m = reZh.exec(text))) { if (validDate(+m[1], +m[2], +m[3])) out.push(iso(+m[1], +m[2], +m[3])); }
    return uniq(out);
  }

  function extractRelativeDeadlines(text) {
    var out = [];
    var patterns = [
      /within\s+(\d+)\s+(day|days|week|weeks)/gi,
      /in\s+(\d+)\s+(day|days|week|weeks)\b/gi,
      /(\d+|[一二两三四五六七八九十]+)\s*(天|周|星期|个月)内/g,
      /(下周[一二三四五六日天]|本周内|月底前|下个月)/g,
      /\b(ASAP|as soon as possible|urgent|rush)\b/gi,
      /(尽快|加急|紧急)/
    ];
    patterns.forEach(function (re) {
      // Force the global flag: exec() on a non-global regex never advances
      // lastIndex and would loop forever on a match.
      var flags = re.flags.indexOf('g') === -1 ? re.flags + 'g' : re.flags;
      var r = new RegExp(re.source, flags);
      var m, guard = 0;
      while ((m = r.exec(text)) && guard++ < 50) out.push(clean(m[0]));
    });
    return uniq(out);
  }

  // ------------------------------------------------------------- money
  function extractMoney(text) {
    var out = [];
    var m;
    var reSym = /[$¥€£]\s?(\d[\d,]*(?:\.\d{1,2})?)\s?(k|K)?/g;
    while ((m = reSym.exec(text))) out.push(clean(m[0]));
    var reCode = /\b(\d[\d,]*(?:\.\d{1,2})?)\s?(USD|RMB|CNY|EUR|GBP|美元|人民币|元|块)\b/g;
    while ((m = reCode.exec(text))) out.push(clean(m[0]));
    return uniq(out);
  }

  // ------------------------------------------------- quantities & specs
  var QTY_UNITS = ['words', 'word', 'pages', 'page', 'posts', 'post', 'videos', 'video',
    'images', 'image', 'photos', 'photo', 'designs', 'design', 'banners', 'banner',
    'hours', 'hour', 'days', 'day', 'revisions', 'revision', 'rounds', 'concepts', 'concept',
    '个视频', '条视频', '个', '条', '张', '页', '篇', '字', '分钟', '秒', '小时', '轮', '版', '套', '份'];
  function extractQuantities(text) {
    var out = [];
    var re = new RegExp('(\\d[\\d,]*(?:\\.\\d+)?)\\s*(' + QTY_UNITS.join('|') + ')', 'gi');
    var m;
    while ((m = re.exec(text))) out.push(clean(m[0]));
    // English counts with up to two words between number and unit noun:
    // "6 social media banners", "1 landing page", "2 logo concepts".
    var reEn = /(\d[\d,]*\s+(?:[A-Za-z][\w-]*\s+){0,2}(?:banners?|pages?|posts?|videos?|images?|photos?|designs?|concepts?|logos?|articles?|illustrations?|mockups?|screens?))\b/gi;
    while ((m = reEn.exec(text))) out.push(clean(m[0]));
    return uniq(out).slice(0, 20);
  }

  function extractSpecs(text) {
    var out = [];
    var m;
    var reRes = /\b\d{3,4}\s?[x×*]\s?\d{3,4}\b/g;
    while ((m = reRes.exec(text))) out.push(clean(m[0]));
    var reFmt = /\b(MP4|MOV|PNG|Jpe?g|PSD|AI|EPS|SVG|PDF|DOCX?|PPTX?|Figma|Sketch|XD|WAV|MP3|GIF|TIFF|RAW)\b/gi;
    while ((m = reFmt.exec(text))) out.push(m[0].toUpperCase());
    var reDur = /\b\d+\s?(s|sec|secs|seconds|min|mins|minutes)\b/gi;
    while ((m = reDur.exec(text))) out.push(clean(m[0]));
    var reDurZh = /\d+\s?(秒钟|秒|分钟)/g;
    while ((m = reDurZh.exec(text))) out.push(clean(m[0]));
    return uniq(out).slice(0, 20);
  }

  // --------------------------------------------- deliverables & requires
  var DELIV_KEYWORDS = /(deliver|include|produce|create|design|write|shoot|edit|provide|supply|交付|提供|制作|设计|撰写|拍摄|剪辑|产出|包含|需要|需|要做)/i;
  var REQ_KEYWORDS = /(must|should|need to|needs to|required|requirement|please ensure|要求|必须|务必|确保|注意|不得|不能|不接受)/i;

  function extractDeliverables(lines) {
    var out = [];
    lines.forEach(function (l) {
      var stripped = l.replace(/^[-*•·\d.、)）\s]+/, '');
      if (stripped.length < 4 || stripped.length > 140) return;
      var isBullet = /^[-*•·]/.test(l) || /^\d+[.、)）]/.test(l);
      if ((isBullet && DELIV_KEYWORDS.test(stripped)) || (isBullet && /\d/.test(stripped))) out.push(stripped);
    });
    return uniq(out).slice(0, 15);
  }
  function extractRequirements(sentences) {
    var out = [];
    sentences.forEach(function (s) {
      if (s.length < 8 || s.length > 200) return;
      if (REQ_KEYWORDS.test(s)) out.push(s);
    });
    return uniq(out).slice(0, 15);
  }

  // ------------------------------------------------------- missing info
  // Each rule: if none of its signals appear, the item is "missing".
  var MISSING_RULES = [
    { key: 'deadline', label: '交付时间 / 截止日期', question: '请问这个项目的确切交付时间（或分阶段节点）是？',
      signals: null }, // special-cased below using dates/relative
    { key: 'budget', label: '预算范围', question: '请问这个项目的预算范围大概是多少？',
      signals: /budget|预算|报价|费用|报酬|稿费|pay|fee|rate/i },
    { key: 'quantity', label: '数量 / 工作量', question: '请问一共需要多少件/条/篇？是否分批交付？',
      signals: null }, // special-cased using quantities
    { key: 'specs', label: '规格 / 格式要求', question: '请问交付物的规格和格式要求是？（尺寸、时长、文件格式等）',
      signals: null }, // special-cased using specs
    { key: 'materials', label: '素材 / 参考资料由谁提供', question: '素材（图片/文案/品牌资料）由贵方提供，还是需要我这边准备？',
      signals: /素材|资料|提供.*(图|文案|logo|素材)|assets?|materials?|brand guidelines|reference|参考/i },
    { key: 'revisions', label: '修改轮次', question: '报价默认包含几轮修改？超出后如何计费？',
      signals: /修改|revision|revise|返工|调整次数/i },
    { key: 'rights', label: '版权 / 使用范围', question: '成片/成稿的使用范围和版权归属如何约定？（渠道、期限、是否买断）',
      signals: /版权|授权|使用权|买断|copyright|licen[cs]e|usage rights|buyout/i },
    { key: 'payment', label: '付款方式 / 账期', question: '请问付款方式和账期是？（如预付比例、验收后多少天付清）',
      signals: /付款|支付|账期|预付|尾款|payment|invoice|deposit|结算/i },
    { key: 'contact', label: '对接人 / 验收人', question: '请问后续对接和最终验收分别由谁负责？',
      signals: /对接|联系人|负责人|验收|contact|approv|point of contact/i }
  ];

  // ------------------------------------------------------------- risks
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }

  function detectRisks(text, dates, opts) {
    var risks = [];
    var today = opts && opts.today ? new Date(opts.today + 'T00:00:00') : new Date();
    dates.forEach(function (d) {
      var dt = new Date(d + 'T00:00:00');
      var diff = daysBetween(today, dt);
      if (diff >= 0 && diff <= 7) risks.push({ level: 'high', text: '交期紧：截止日期 ' + d + ' 距今只有 ' + diff + ' 天，可能需要加急费。' });
      if (diff < 0) risks.push({ level: 'medium', text: '文中日期 ' + d + ' 已过期，请确认是否为笔误或旧模板。' });
    });
    if (/(无限(次)?修改|改到满意为止|unlimited revisions|revise until (you are |we are )?satisf)/i.test(text))
      risks.push({ level: 'high', text: '出现「无限修改/改到满意」表述——必须在报价中限定修改轮次，否则利润会被吃光。' });
    if (/(曝光|流量|知名度).{0,12}(代替|抵|当作).{0,6}(报酬|费用|工资|钱)|给(你|您|你方).{0,6}曝光|以曝光(代替|抵|换)|pay(ment)? (in|with) exposure|for exposure/i.test(text))
      risks.push({ level: 'high', text: '疑似以「曝光」代替报酬——建议明确拒绝或要求现金结算。' });
    if (/(先做一版看看|先出个方案看看|免费(试做|打样|设计)|free (sample|trial|test piece))/i.test(text))
      risks.push({ level: 'medium', text: '要求先免费试做——建议只提供过往案例或低精度预览，正式开工前签约/收预付。' });
    if (/(买断|全版权|所有权利归).{0,20}|full buyout|all rights (reserved|transfer)/i.test(text) && !extractMoney(text).length)
      risks.push({ level: 'medium', text: '涉及版权买断但未提预算——买断应单独计价，请务必先谈清。' });
    if (/(等等|诸如此类|之类|etc\.?|and so on)/i.test(text))
      risks.push({ level: 'low', text: '文中出现「等等/诸如此类」等开放式表述——范围可能膨胀，回复时请逐项确认清单。' });
    if (/(独家|排他|竞业|exclusive|non-?compete)/i.test(text))
      risks.push({ level: 'medium', text: '出现独家/排他/竞业条款——确认期限与范围后再报价，排他应加价。' });
    return risks;
  }

  // -------------------------------------------------------- quote items
  function buildQuoteItems(deliverables, quantities) {
    var items = deliverables.map(function (d, i) {
      return { id: i + 1, name: d, qty: 1, unit: '项', unitPrice: 0 };
    });
    if (!items.length && quantities.length) {
      items = quantities.map(function (q, i) {
        return { id: i + 1, name: '按数量计费：' + q, qty: 1, unit: '项', unitPrice: 0 };
      });
    }
    return items;
  }

  // -------------------------------------------------------- reply draft
  function buildReplyDraft(a, lang) {
    var found = [];
    if (a.dates.length || a.relativeDeadlines.length) found.push((a.dates[0] || a.relativeDeadlines[0]));
    var q = a.missingInfo.map(function (mi) { return mi.question; });
    if (lang === 'en') {
      var lines = [];
      lines.push('Hi, thanks for the brief — I have reviewed it and I am interested.');
      if (a.deliverables.length) lines.push('My understanding of the deliverables: ' + a.deliverables.slice(0, 5).join('; ') + '.');
      if (found.length) lines.push('Noted on timing: ' + found[0] + '.');
      if (q.length) {
        lines.push('Before I send an accurate quote, could you confirm:');
        a.missingInfo.forEach(function (mi, i) { lines.push((i + 1) + '. ' + mi.label + '?'); });
      }
      lines.push('Once confirmed I will reply with a fixed quote, timeline and revision terms within one working day.');
      return lines.join('\n');
    }
    var zh = [];
    zh.push('您好，需求已收到，我先确认一下我的理解：');
    if (a.deliverables.length) zh.push('交付物包括：' + a.deliverables.slice(0, 5).join('；') + '。');
    if (found.length) zh.push('时间上我注意到：' + found[0] + '。');
    if (a.quantities.length) zh.push('数量/工作量线索：' + a.quantities.slice(0, 5).join('、') + '。');
    if (q.length) {
      zh.push('为了给您准确报价，还需要确认以下几点：');
      q.forEach(function (question, i) { zh.push((i + 1) + '. ' + question); });
    }
    zh.push('确认后我会在 1 个工作日内给出固定报价、排期和修改条款。谢谢！');
    return zh.join('\n');
  }

  // ------------------------------------------------------------ analyze
  function analyze(text, opts) {
    opts = opts || {};
    var raw = String(text || '');
    var lines = splitLines(raw);
    var sentences = splitSentences(raw);
    var dates = extractDates(raw);
    var relative = extractRelativeDeadlines(raw);
    var money = extractMoney(raw);
    var quantities = extractQuantities(raw);
    var specs = extractSpecs(raw);
    var deliverables = extractDeliverables(lines);
    var requirements = extractRequirements(sentences);

    var missing = [];
    // A bare "尽快 / ASAP" is not an actionable deadline: only a real date or a
    // quantified relative deadline ("两周内", "下周五", "月底前") counts as present.
    var concreteRelative = relative.filter(function (r) {
      return /\d|[一二两三四五六七八九十]|周[一二三四五六日天]|月底/.test(r);
    });
    MISSING_RULES.forEach(function (rule) {
      var present;
      if (rule.key === 'deadline') present = dates.length > 0 || concreteRelative.length > 0;
      else if (rule.key === 'quantity') present = quantities.length > 0;
      else if (rule.key === 'specs') present = specs.length > 0;
      else if (rule.key === 'budget') present = rule.signals.test(raw) || money.length > 0;
      else present = rule.signals.test(raw);
      if (!present) missing.push({ key: rule.key, label: rule.label, question: rule.question });
    });

    var result = {
      empty: clean(raw).length === 0,
      charCount: raw.length,
      dates: dates,
      relativeDeadlines: relative,
      money: money,
      quantities: quantities,
      specs: specs,
      deliverables: deliverables,
      requirements: requirements,
      missingInfo: missing,
      risks: detectRisks(raw, dates, opts),
      quoteItems: buildQuoteItems(deliverables, quantities)
    };
    result.replyDraftZh = buildReplyDraft(result, 'zh');
    result.replyDraftEn = buildReplyDraft(result, 'en');
    return result;
  }

  function toMarkdown(a, sourceName) {
    var out = [];
    out.push('# BriefLens 解析报告' + (sourceName ? ' — ' + sourceName : ''));
    function sec(title, items, fmt) {
      if (!items.length) return;
      out.push('', '## ' + title);
      items.forEach(function (x) { out.push('- ' + (fmt ? fmt(x) : x)); });
    }
    sec('交付物', a.deliverables);
    sec('明确要求', a.requirements);
    sec('日期 / 截止', a.dates.concat(a.relativeDeadlines));
    sec('数量线索', a.quantities);
    sec('规格线索', a.specs);
    sec('金额线索', a.money);
    sec('缺失信息（需向客户确认）', a.missingInfo, function (mi) { return mi.label + ' —— ' + mi.question; });
    sec('风险提示', a.risks, function (r) { return '[' + r.level + '] ' + r.text; });
    if (a.quoteItems.length) {
      out.push('', '## 报价条目草稿', '', '| # | 项目 | 数量 | 单位 | 单价 |', '|---|---|---|---|---|');
      a.quoteItems.forEach(function (q) { out.push('| ' + q.id + ' | ' + q.name + ' | ' + q.qty + ' | ' + q.unit + ' | 待填 |'); });
    }
    out.push('', '## 回复草稿（中文）', '', a.replyDraftZh, '', '## Reply draft (English)', '', a.replyDraftEn, '');
    return out.join('\n');
  }

  var api = { analyze: analyze, toMarkdown: toMarkdown, _internals: {
    extractDates: extractDates, extractMoney: extractMoney,
    extractQuantities: extractQuantities, extractSpecs: extractSpecs } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.BriefLens = api;
})(typeof window !== 'undefined' ? window : globalThis);
