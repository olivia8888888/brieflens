# 接线日清单 — 2026-11-23（Firebase 真实项目接线 + 双路实测）

目标：把 `src/firebase-config.js` 的占位配置换成真实项目配置，云端、端侧两条
推理路径各实测跑通，并核对 `inferenceSource` 徽章如实显示。
全程零费用红线：**只用 Spark 免费计划 + Gemini Developer API 免费层，任何
一步出现「绑定信用卡 / 升级 Blaze」提示立即停下报告，绝不开计费。**

图例：= 必须她本人操作（账号持有人登录，任何人替不了）；
= 我独立操作；= 她保持登录态、我在同一会话里操作。

---

## 0. 开工前核对（，约 10 分钟）

- [] 核对演示机硬件（端侧路径的决定变量）：macOS 13+（或 Windows 10/11 /
Linux）、Chrome 配置所在卷 **≥22 GB 空闲**、**内存 ≥16 GB 且 ≥4 核**
或 **显存 >4 GB**。不满足就换机器跑端侧段，不要临场硬试。
- [] 演示机 Chrome 升级到 **139+**；打开
`chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` 设为
**Enabled** 并重启 Chrome。
- [] 备好演示素材：`demo/brief-en.md`（端侧用）、`demo/brief-zh.md`
（云端用），只复制 `---BRIEF---` 标记之间的正文。
- [] 对照官方 Production checklist（Devpost Resources 页）把 App Check
一项先看一遍，心里有数。

## 1. 建 Firebase 项目（，她过登录，我操作）

- [] 在演示机浏览器打开 https://console.firebase.google.com ，
用参赛 Google 账号登录（验证码/二次验证只能她本人过；我会提前在
聊天里说「轮到你了」）。
- [] 点「创建项目」，项目名建议 `brieflens-hybrid`；Google Analytics
可关（保持简单）；等项目创建完成。
- [] 确认项目计划为 **Spark（免费）**，不点任何升级入口。

## 2. 开 AI Logic 并选后端（，她保持登录态）

- [] 左侧进入 **AI Logic**，走引导设置（Get started）。
- [] 后端选择 **Gemini Developer API**（免费层文本生成足够；不要选
Vertex AI——那条要绑计费账号）。
- [] 引导会提示 App Check 将被强制——正常，继续；这一步完成后 AI Logic
才可用。

## 3. 注册 Web 应用并回填配置（）

- [] 项目设置 →「添加应用」→ Web（`</>`），应用昵称 `brieflens-hybrid-web`，
不勾 Firebase Hosting（托管另行安排）。
- [] 拿到 `firebaseConfig`（apiKey / authDomain / projectId / appId 等）。
- [] 把真实值填入 `src/firebase-config.js`，替换占位；`appCheckSiteKey`
先留空（走 localhost debug 令牌路线，见第 4 步）。
- [] 注意：Web 的 apiKey 是公开标识、不是密钥，但 debug token 是秘密——
**debug token 绝不写入任何文件、文案或截图**（`.gitignore` 已防）。

## 4. App Check 调试令牌（；本日实测第一项）

- [] 本地起服务（`npm run serve`），浏览器打开应用，打开 DevTools 控制台，
复制 App Check debug provider 打印的调试令牌。
- [] 回 Firebase 控制台：**App Check → 应用 → 管理调试令牌**，把令牌注册
到第 3 步的 Web 应用上。
- [] ⚠️ **未验证项 #1（BUILD-REPORT 遗留）**：代码里「空站点密钥 +
debug 令牌」的 `initializeAppCheck` 写法是按官方 debug 指南与
SDK 发布代码判断可行的，未经真机验证。若云端调用被 App Check
拦下，改法：在 Google Cloud 控制台建 reCAPTCHA Enterprise 站点
密钥（仍 ¥0），把密钥填入 `firebase-config.js` 的 `appCheckSiteKey`
后重试。不要为此开任何计费。

## 5. 实测顺序（，按此顺序，不要调换）

### 5.1 先测云端路径（门槛低、先确认整条链通）

- [] 任意浏览器打开应用，粘贴 `demo/brief-zh.md` 的中文 brief 正文。
- [] 先点规则引擎分析：确认提取、风险标记、报价表、双语回复草稿正常。
- [] AI 面板选 **Cloud only**（或在无端侧能力的浏览器用默认模式）跑
AI 分析：确认返回结构化结果，**徽章显示 ☁️ Cloud · Gemini**，
且与 `response.inferenceSource` 一致。
- [] 看事实核查面板：中文 brief 里预埋的「授权 3 个月 vs 永久」应被
标出问题；账期 90 天应出现在缺失/风险信息里。

### 5.2 触发 Gemini Nano 预下载（，关键路径，别拖到录制日）

- [] 在演示机（Chrome 139+、flag 已开）打开应用，粘贴英文 brief，
模式选 **Prefer on-device**，点 Run AI analysis——首次点击会触发
`initializeDeviceModel()` 下载模型，盯 UI 的下载进度走完。
- [] 下载完成后在 DevTools 控制台确认
`await LanguageModel.availability()` 返回 `available`。
- [] 体积数 GB、耗时官方无承诺——这一步没完成，后面端侧实测和录制
都不要排。

### 5.3 再测端侧路径（英文 brief）

- [] 同一台演示机、同一英文 brief、**Prefer on-device** 模式再跑一次：
**徽章必须显示 🟢 On-device · Gemini Nano**，截图留证。
- [] 断网（或开飞行模式等效手段）再跑一次端侧：应仍能出结果——这是
「离线可用」卖点的实证，录视频时可用。
- [] 回云端浏览器用同一英文 brief 跑默认模式：徽章应回落为 Cloud——
证明回落与徽章都如实。

### 5.4 顺带记录的观察项（只记录，不改码）

- [] ⚠️ **语言声明观察项**：`src/ai-client.js` 的 `onDeviceParams` 把
期望输入/输出语言声明为 `['en', 'zh']`，但 Chrome 官方文档中
Prompt API 支持的语言只有 en/ja/es/de/fr，**不含中文**。实测时
试一次「中文 brief + Prefer on-device」，如实记录实际行为
（报错 / 回落云端 / 出结果但质量如何），写进实测记录。演示口径
不受影响：端侧只演示英文、中文走云端（与文案、README 一致）。
- [] 超长 brief（>6000 字）跑一次：确认截断有 UI 披露、没有静默吞字。
- [] Nano 配额类报错时：确认应用只自动云端重试一次且有标注。

## 6. 收尾（；提交动作另行授权）

- [] 实测结论逐项记入 BUILD-REPORT 的续篇或实测记录文件：哪条路径通、
徽章截图在哪、未验证项 #1 的结果、语言声明观察项的结果。
- [] 若要录演示视频：先看一遍官方 Build Session 录像对齐结构，再按
`submission/video-script.md` 拍（Machine A 端侧英文 / Machine B
云端）；录制前重过脚本末尾的诚实性检查清单。
- [] 回填 `submission/devpost-final.md` 的 3 处 [TODO]（演示 URL、仓库
URL、视频链接）——需先 push 公开仓库并完成托管。
- [] **最终在 Devpost 点提交，必须等公主单独授权**；硬截止
**2026-12-01 06:00 CST**，尽量 11-30 白天完成提交动作。
- [] Sprint 3 配额：已定案**不申请**（纯文本用不上、要交证件+自拍给
第三方核验）；改主意的最后时点 2026-11-26 02:00 CST，且只能
公主本人去做核验——不在本清单内。
