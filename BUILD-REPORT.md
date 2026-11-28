# BUILD-REPORT — BriefLens Hybrid 构建报告

日期：2026-11-22 ｜ 执行：Muse（子代理）｜ 预算：¥0（全程未注册付费服务、未开计费、未调用付费 API、未登录任何 Google/Firebase 控制台）

## 做了什么

在 `~/workspace/goals/ai-2/brieflens-hybrid/` 建成完整参赛工程（本地 git 仓库，未 push）：

| 文件 | 内容 |
| --- | --- |
| `index.html` | 单页应用：与原 BriefLens 产品页同色系（#14213d / #fca311）；含 importmap（Firebase JS SDK v12.5.0 官方 CDN）、AI 面板（模式切换＋来源徽章）、事实核查面板 |
| `src/engine.js` | 既有规则引擎，从 MVP 原样复制（仅加来源披露注释），作校验层与离线兜底 |
| `src/firebase-config.js` | 配置占位文件，文件头明确标注「待真实 Firebase 项目创建后填入（2026-11-23）」；`isFirebaseConfigured()` 按 SDK 实际要求检查 apiKey/projectId/appId 三字段 |
| `src/ai-schema.js` | 纯函数模块：一份普通 JSON Schema（双路径共用）＋提示词构建（6000 字上限、超长截断并标记）＋响应解析（解析失败返回 null，绝不伪造空结果） |
| `src/ai-client.js` | Firebase AI Logic 集成（ES 模块，按需懒加载）：端侧优先/仅云端、initializeDeviceModel 进度回调、inferenceSource 归一化、Nano 配额错误时标注式云端重试一次 |
| `src/validate.js` | 确定性校验层：AI 报告的每个日期/金额/数量与引擎从原文的提取交叉核对 → confirmed / unverified / conflict，另附交付物覆盖率说明 |
| `src/app.js` | UI 接线：引擎即时解析、可编辑报价表、双语回复草稿、Markdown 导出（含 AI 来源与核查摘要） |
| `tests/` | 测试套件＋原 MVP 的 3 个 fixture；输出存 `tests/test-output.txt` |
| `README.md` / `LICENSE` / `.gitignore` | 英文 README（价值主张、混合架构、Firebase AI Logic 用法表、既有代码披露、运行说明）；Apache-2.0 全文（取自系统 /usr/share/common-licenses 官方文本）；忽略规则含 debug token 防泄漏 |
| `submission/devpost-draft.md` | 英文提交文案草稿（含参赛期内新建部分说明、既有代码披露；演示链接等 3 处标 [TODO] 待实测后填） |
| `submission/video-script.md` | ≤3 分钟英文演示脚本（目标 2:45）：分镜＋旁白，含端侧（Machine A）与云端回落（Machine B）双路径实拍设计与诚实性检查清单 |

## 行为红线落实

- **不伪造 AI 输出**：未配置 Firebase 时 AI 控件禁用并明示原因，页面只显示引擎结果；模型返回非 JSON 时报错且不显示 AI 面板；ai-client 只在配置真实存在时被动态加载。
- **App Check**：生产用 ReCaptchaEnterpriseProvider；localhost 按官方 debug provider 指南在 initializeAppCheck 前设置 `self.FIREBASE_APPCHECK_DEBUG_TOKEN`（调试令牌可，符合已核实规则）。

## 测试结果

`node tests/run-tests.mjs` → **81 passed, 0 failed**（退出码 0）。覆盖：引擎原有检查（英/中/风险/边界）、schema 与提示词、响应解析、校验层（含故意造假的「AI」编造日期/预算/数量 → 必须全部判 conflict）、配置契约、三 fixture 引擎＋校验集成、以及对浏览器端 Firebase 模块的静态 API 面守卫。全部 JS 文件另经 `node --check` 语法校验通过（含以 .mjs 方式校验 ES 模块 ai-client.js）。

## 官方 API 核实出处（2026-11-22 查证）

- Get started（混合推理，Web）：https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
  — 确认：`getAI(app, { backend: new GoogleAIBackend() })`、`getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE })` 四种模式、`model.initializeDeviceModel(cb)` 须在用户交互后、首次请求前调用、SDK v12.5.0+ 支持 Web 端侧、App Check 在 AI Logic 引导设置中自动强制。
- Configuration options：https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options
  — 确认：`result.response.inferenceSource` 返回 ON_DEVICE / IN_CLOUD；`inCloudParams` / `onDeviceParams.createOptions` 写法。
- Structured output（混合）：https://firebase.google.com/docs/ai-logic/hybrid/web/generate-structured-output
  — 确认：一份普通 JSON Schema 可同时用作云端 `responseSchema`（＋`responseMimeType: "application/json"`）与端侧 `promptOptions.responseConstraint`。
- App Check debug provider：https://firebase.google.com/docs/app-check/web/debug-provider
  — 确认：`self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` 须在 `initializeAppCheck` 之前设置；令牌须在控制台注册。
- 另直接读取了官方 CDN 上 v12.5.0 的实际发布代码核对导出名与枚举值：`firebase-ai.js`（InferenceMode 四值、InferenceSource、GoogleAIBackend 均在）、`firebase-app-check.js`（导出 initializeAppCheck、ReCaptchaEnterpriseProvider 等）。importmap 固定的三个 CDN 地址均实测可达。

一处诚实说明：代码未显式指定云端模型名，使用 SDK 默认回落模型；官方配置页称 v13.0.0 起默认云端模型为 gemini-3.5-flash-lite，本工程固定 v12.5.0，其默认模型名未在所查文档中写明，故 README/文案中只写「SDK 默认回落模型」，不声称具体型号，待 11-23 实测时以控制台为准。

## 未完成 / 被堵事项（预期内，全部指向 2026-11-23）

1. **真实 Firebase 项目未建**（需登录 Firebase 控制台——按任务红线未尝试登录）：建项目 → AI Logic 引导设置选 Gemini Developer API → 注册 Web 应用 → 把真实 config 填入 `src/firebase-config.js` → localhost 录制/演示前在控制台注册 App Check 调试令牌。
2. **AI 层未做真机实测**：端侧路径需桌面 Chrome 139＋开启 `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` 并下载 Gemini Nano；云端回落需在无端侧能力的浏览器各跑一遍，确认徽章与 `inferenceSource` 一致。
3. **演示视频未录制**：脚本已备（`submission/video-script.md`），须在实测通过后按脚本实拍并传 YouTube 公开。
4. **仓库未 push、Devpost 未提交**：按计划 11-23 建项目实测后，push 到公开 GitHub 仓库并回填 devpost-draft 中 3 处 [TODO]，最终提交须经公主单独授权（截止 2026-12-01 06:00 CST）。
5. 小项：App Check 在「无站点密钥＋debug 令牌」组合下 initializeAppCheck 传入空密钥 provider 的写法，依据官方 debug 指南与 SDK 发布代码判断可行（debug 模式会短路 provider 取令牌），但未经真机验证，列入 11-23 实测清单第一项；若不通，改法是注册 reCAPTCHA Enterprise 站点密钥后填入配置（仍 ¥0）。
