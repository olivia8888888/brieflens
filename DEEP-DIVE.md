# DEEP-DIVE — #BuildHybridAI 2026 增补调研

日期：2026-11-22 ｜ 执行：Muse（子代理）｜ 预算：¥0（只读调研，未注册、未申请、未写代码）
配套文件：BUILD-REPORT.md（工程现状）、submission/devpost-draft.md、submission/video-script.md

---

## 1. 竞争密度与赔率

### 查到了什么

- **注册参赛人数 ≈ 4,100+ 人**。赛事主页的文本抓取不直接显示人数、参赛者列表页要求登录后才能看，但 Devpost 用户作品集页面会带出该赛事的实时注册数，搜索引擎 2026-11-21 前后抓取的多个快照在 3,617 → 4,149 之间递增，最新两个快照为 **4,147 / 4,149 人**。注意：这是「注册人数」（含只注册未动手、团队成员逐个计数），不是最终提交数。
  出处：https://devpost.com/riyadhuddin/challenges ；https://devpost.com/ashwinipal/challenges （均显示 "#BuildHybridAI 2026 … 4149 / 4147 participants"）；参赛者页需登录：https://firebasehybridaihackathon.devpost.com/participants
- **项目画廊尚未发布**。画廊页原文："The hackathon managers haven't published this gallery yet"——通常要等提交截止后才公开。因此**现在无法从官方渠道数出已有多少作品、也无法核查有没有 brief/文档解析/报价类的同题作品**，这一项如实记为「查不到（渠道未开放）」。
  出处：https://firebasehybridaihackathon.devpost.com/project-gallery
- **奖项结构（已知复核）**：现金奖共 **6 个名额**——Grand Prize $10,000×1、1st Runner Up $7,000×1、2nd Runner Up $4,000×1、Best iOS / Android / Web 各 $3,000×1，合计 $30,000。
  出处：https://firebasehybridaihackathon.devpost.com/
- **间接同题信号**：官方 Resources 页给的 "Free Tier Project Ideas" 第 2 条就是 "PDF reader"（文档理解方向），说明「文档类应用」在官方叙事里是被鼓励的方向；但那是云端多模态读 PDF，与我们的「brief 结构化提取＋报价＋事实核查」不是同一题，且这只是官方选题建议、不是参赛作品。
  出处：https://firebasehybridaihackathon.devpost.com/resources

### 对计划的影响

- 名义赔率（按注册人数算的上限口径）：6 个奖 / 约 4,149 名注册者 ≈ **0.14%**。真实赔率会高于这个数，因为最终提交数必然小于注册数，但具体提交数要等画廊发布后才能核，**现在任何更精确的赔率都是编的，不采用**。
- 结论不变：这场仍应按「顺路参赛、产品本身是主要收益」定位，不能按中奖预期立项。BriefLens Hybrid 的差异化（确定性事实核查层）恰好是对着评审第 1、4 项的，密度再高也不改变做法，只改变预期管理。
- 截止后（画廊发布时）应复查一次：最终提交总数＋同题作品清单，用于复盘校准。

### 需要公主拍板的

- 无。

---

## 2. 官方资源与隐藏要求

### 查到了什么（只列对我们真正有用的）

1. **Build Session 录像**（Firebase 团队 Cynthia Jiang 现场用 Firebase AI Logic 搭一个混合应用，含端云回落演示）——这是官方给出的「标准演示姿势」，录我们的演示视频前值得照着对一遍流程与话术。
   出处：https://firebasehybridaihackathon.devpost.com/resources （录像链接在该页 INSPIRATION 区，指向 youtu.be）
2. **Firebase Agent Skills**——官方给编码代理（明确点名支持 Claude Code 等）的技能包，我们构建/改码时可以直接用，属官方推荐路径。
   出处：https://firebasehybridaihackathon.devpost.com/resources （TOOLS AND TECHNOLOGIES 区，链向 firebase.google.com）
3. **Production checklist for Firebase AI Logic**——上线检查清单，含 App Check（AI Logic 强制）、Remote Config、Firestore、Auth 的配套要求，11-23 接线时逐项对。
   出处：同上 Resources 页
4. **Hybrid AI prompting with Firebase AI Logic**（developer.chrome.com）——混合场景的提示词写法指南，对我们「同一 schema 双路径」的提示词调优直接相关。
   出处：同上 Resources 页
5. **评委名单：主页公开可见的只有 Ankita Saxena 一人**（截至 2026-11-22 抓取，页面只渲染出她一位评委及其四项评审标准原文）。其余评委未在页面公开，记为「未公开」，不猜。
   出处：https://firebasehybridaihackathon.devpost.com/
6. **官方答疑渠道是 Discord**：Devpost 的 #hackathon-help 频道，发问要带 #BuildHybridAI 标签；赛事的 discussions 页不存在（404）。Updates 页共 3 条公告，实质内容只有一条：Sprint 2 配额账号有效期改到 11-20 至 11-23 午夜 PT，并提醒 Sprint 3 是最后一轮。
   出处：https://firebasehybridaihackathon.devpost.com/resources ；https://firebasehybridaihackathon.devpost.com/updates
7. **配额账号的身份核验细节（隐藏成本）**：申请配额要先过第三方 Didit 的身份核验——政府签发证件照片＋本人自拍，且表单姓名必须与 Devpost 资料、证件三者一致。详见第 4 块。
   出处：https://firebasehybridaihackathon.devpost.com/resources （Google Quota Accounts 区）；申请表原文（见第 4 块）

### 对计划的影响

- 11-23 接线日新增两个零成本动作：① 对照 Production checklist 过 App Check；② 录视频前看 Build Session 录像对齐演示结构。都不花钱、不需公主出面。
- 评委信息不足以做「投其所好」式优化，按四项标准原文做即可（技术实现／设计／影响／创意，四项已在主页公开）。

### 需要公主拍板的

- 无（Discord 答疑如需提问，用参赛账号即可，不涉拍板）。

---

## 3. 端侧实测条件核实（决定 11-23 实测与视频拍法）

### 查到了什么（全部官方文档口径）

**浏览器与开关**
- 端侧推理仅支持**桌面版 Chrome 139+**，且必须把 `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` 设为 **Enabled 并重启 Chrome**；最终用户同理（评委端也受此限，这点对「评委能否复现端侧」有影响，文案里要写清）。
  出处：https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
- 不需要 origin trial：走的是 Chrome 内建 Prompt API＋上述 flag 路线（Firebase 文档的 localhost 流程即如此）；文档同时给了「在真实站点用 APIs」的 Chrome 文档指引，但未要求我们为演示申请 origin trial。

**设备门槛（Chrome 官方硬件要求，Prompt API 通用）**
- 系统：Windows 10/11、**macOS 13+**、Linux、ChromeOS（限 Chromebook Plus）；手机端一律不支持。
- 存储：Chrome 配置所在卷**至少 22 GB 可用空间**。
- 算力：GPU 显存 **>4 GB**，或 CPU 路线 **≥16 GB 内存＋≥4 核**。
- 网络：下载模型需不限量/不计费连接。
  出处：https://developer.chrome.com/docs/ai/prompt-api （"Review the hardware requirements" 节）

**模型体积与下载耗时**
- 官方口径：**Gemini Nano 的确切体积随浏览器版本变化，文档不给固定数字**，要查当前体积看 `chrome://on-device-internals`；坊间流传的 GB 数不采用。首次调用会自动在后台触发下载，也可提前用 `LanguageModel.create()` 并监听 downloadprogress 预下载；官方对耗时只说「下载可能需要一些时间（may take time）」，**没有给分钟数**。
  出处：https://developer.chrome.com/docs/ai/prompt-api ；https://firebase.google.com/docs/ai-logic/hybrid/web/get-started （Step 1 第 4 步）

**语言限制（本轮新发现，对我们最重要）**
- Prompt API 声明的期望输入/输出语言只有 **en、ja、es、de、fr**，**不含中文**。端侧处理中文 brief 属于官方支持范围之外（可能降质或报错），不能假设它能稳定吃中文。
  出处：https://developer.chrome.com/docs/ai/prompt-api （"Add expected input and output" 节）

**云端回落的免费层限额（Gemini Developer API 免费层）**
- Firebase 口径：用 Gemini Developer API 免费层要求项目**不绑计费账号**（即 Spark 免费计划）；Firebase AI Logic 本身免费。
  出处：https://firebase.google.com/docs/ai-logic/pricing （注：该页抓取缓存较旧，口径与申请表内链一致，申请表亦原文称 "Firebase AI Logic includes a free tier for text generation"）
- Gemini API 限额口径：按**项目**计（非按 key），维度为 RPM／TPM／RPD，RPD 在太平洋时间午夜重置；**各模型的具体免费层数字官方文档页已不逐项印出，要求到 AI Studio 的 rate-limit 页看自己项目的实时值**——所以「免费层每天 N 次」这类精确数字现在查不到官方印刷口径，如实记为「以 AI Studio 项目页实时显示为准」。对我们的用量（实测＋录视频＋评委试用，量级为每天几十次）而言，任何一档免费层都够用，限额不是风险点。
  出处：https://ai.google.dev/gemini-api/docs/rate-limits

### 对计划的影响（直接改实测与拍法）

1. **11-23 实测第一项改为核对演示机硬件**：公主的 Mac 需满足 macOS 13+、≥22 GB 空闲、（内存 ≥16 GB 且 ≥4 核）或显存 >4 GB。**不满足就换机器跑端侧**，不要临场硬试——这是 BUILD-REPORT 里「端侧未实测」能否按期消掉的决定变量。
2. **模型下载必须提前一天完成**：体积数 GB 级、耗时官方无承诺，绝不能留到录视频当天。11-23 接线时就触发预下载并挂进度回调，确认 `LanguageModel.availability()` 返回 available 再排录制。
3. **演示视频分工按语言切**（顺势变成叙事优势）：端侧段落用**英文 brief**演示（官方支持语言内、离线、隐私）；**中文 brief** 段落走云端＋规则引擎校验，正好讲成「端侧管快而私密的标准化提取、云端管复杂与多语种、引擎管事实核查」的三层分工，与 video-script 现有双机设计兼容，只需把 Machine A 的演示素材定为英文 brief。
4. 文案与视频里要明示评委复现端侧的前提（Chrome 139+＋flag＋硬件门槛），否则评委在普通环境打开只会看到云端回落，容易误判「没做端侧」。devpost-draft 回填时加一节 "How to reproduce on-device"（此为建议，本轮未改文案文件）。

### 需要公主拍板的

- 无（演示机硬件核对属 11-23 我方实测动作；若公主本机不满足，需她决定借用哪台机器跑端侧演示——到时再报）。

---

## 4. 配额 Sprint 3 评估

### 查到了什么

- **申请表本体**（规则页与 Resources 页同链）：https://forms.gle/uPcDhaYW3iVo2AYw5
- **要填的字段**：名、姓、**Devpost 邮箱**、Devpost 主页链接、居住国家、**项目链接（项目必须已在 Devpost 上立项，形如 devpost.com/software/…，没立项的申请不批）**、队友名单（单人填 N/A）、2–3 句项目介绍，以及**身份核验同意书**（第三方 Didit 执行：政府证件照片＋人脸照片；表单姓名必须与 Devpost 资料和证件一致）。
- **是否必须用参赛 Google 账号提交**：表格绑定的是 **Devpost 邮箱与 Devpost 主页**，未要求「提交用的 Google 账号」必须是某个特定账号；账号本身是 Google 发放的一个带配额的 Google 账号、邮件送达，**不绑信用卡、官方原文称不会向你收费（"You won't add a credit card or be charged"）**。此点以表格原文为准。
- **覆盖什么**：需要计费才能用的功能——官方 Updates 原文举例为**图像生成、文字转语音及其他高级 Gemini 功能**；纯文本生成明确在免费层内，表格开篇即写 "You don't need an account to compete."
  出处：申请表原文（上链）；https://firebasehybridaihackathon.devpost.com/updates
- **时间窗**：Sprint 3 申请截止 **美西 11-25 10:00 PT ＝ 北京 11-26 02:00**；账号 **11-27（周五）发放**，有效约 4 天。参照 Sprint 2 的实际执行口径（周五激活至下周一午夜 PT），Sprint 3 窗口约覆盖 **11-27 至 11-30**——正好压住演示录制与提交截止（11-30 14:00 PT），时间上是合身的。
  出处：申请表 "Sprint schedule" 节；https://firebasehybridaihackathon.devpost.com/updates
- **收费敞口与规避**：规则页写有「超出配额或账号到期后的使用由你负责付费」。与表格「不绑卡、不会收费」并读，实际敞口在于**误用**（到期后继续用、把账号用于无关项目——后者官方明说可致封号并取消后续资格）。规避法只有纪律性的：不在自己项目上绑任何计费账号、到期即停用、不外借。我们若不申请，敞口为零。

### 结论：**不申请**（明确建议）

理由：① BriefLens Hybrid 只用文本生成，免费层完整覆盖，配额对功能**零增益**；② 申请的真实成本是把**身份证件＋人脸照片交给第三方核验机构**，这是隐私成本，不是钱的问题，但对一个用不上的额度不值得付；③ 还多一道 11-26 02:00 的硬截止和立项前置动作。唯一会翻盘的情形：临时决定给产品加图像生成类功能（如自动生成报价单封面图）——当前范围没有，不预支。

### 需要公主拍板的

- 无（按「不申请」执行即可；若她想申请，必须由她本人在 11-26 02:00 前完成 Didit 身份核验，这一步任何人替不了）。

---

## 5. 收藏资料库两条线的结合评估

### 5a. Chrome 插件线做第二个参赛作品

**查到了什么／已知事实**
- 规则允许：一人可提交多个作品，条件是彼此「实质不同」；Web/Chrome 平台明确接受 **Chrome 扩展**形态。
  出处：https://firebasehybridaihackathon.devpost.com/ （"You may submit more than one project if each is substantially different"；Requirements 节 "Build a web app or a Chrome extension"）
- 端侧在扩展里同样走 Prompt API（扩展侧 Chrome 138+ 可用），技术路线存在。
  出处：https://developer.chrome.com/docs/ai/prompt-api （页首状态表：Extensions Chrome 138）
- 实验室底稿的工期口径：Lightshot 平替 MVP **1–2 周**、TooManyTabs 平替 MVP **约 1 周**（完整版 2–4 周），且结论为「暂泊」——卡点是变现锚点只有 $1–3.49/月、获客证据为零，另有 $5 开发者注册费大陆支付未核实的前置小门。
  出处：~/workspace/goals/ai-2/hidden_files/inbox-001-chrome-verify.md
- 时间盘：今天 11-22。剩余窗口内已排：11-23 Firebase 接线＋端云双路实测（BriefLens 主作品）、演示视频录制与提交（截止 12-01 06:00 CST）、**并行 Even Realities 截止 11-29**。没有整周的空闲产能。

**评估与结论：不做第二个参赛作品；插件线只保留概念，不动工。**
- 工期不现实：最快的候选（标签管理类）MVP 也要约 1 周纯工时，还要再叠加 Firebase AI Logic 在扩展环境（MV3 service worker／offscreen 页面）里的集成验证——这条集成路径我们没实测过，风险不可控；而截图类要 1–2 周，直接超窗。硬塞的结果大概率是两个作品都半成品，主作品的实测与视频先被挤掉。
- 胜算与边际收益低：两个作品同属 Web/Chrome 平台，最佳 Web 奖只有 1 个 $3,000 名额，自己和自己抢同一格；评审四项里设计与影响都吃「完整度」，把精力拆两半对总期望是负的。插件线在实验室的定位本来就是「变现证据弱、暂泊」，借比赛把它提前并不能补上获客证据这一课。
- 保留的概念（一句话存档）：「BriefLens 的扩展伴侣形态」（在任意网页上一键抓取当前页面的客户需求文本送进 BriefLens 解析）——这是主作品赛后的分发渠道想法，归实验室线赛后评估，不占本次窗口。

**需要公主拍板的**：无（按不做执行；插件线原有「暂泊」结论不变）。

### 5b. 交叉法定位：把「美妆博主收品牌 brief」写进提交叙事

评审第 3 项（Potential Impact）要「对真实受众的具体问题给出可信、具体的论证」，第 4 项（Quality of the Idea）要「显示对问题域的真实理解」。BriefLens 现在的文案受众是泛化的 "freelancers"，而参赛者本人就是每天收品牌 brief 的美妆博主（小红书 E11der，商务邀约走邮箱）——这是现成的、别人编不出来的领域证据。给 devpost-draft 的 3 条具体改法（**仅建议，本轮未改文案文件**）：

1. **把受众从 "freelancers" 收窄为 "sponsored-content creators and the freelancers who serve brands"，并用第一人称开场。** 开头段改为以创作者本人经历切入：品牌 brief 以邮件/PDF/聊天文档的形式发来，交付物数量、发布时间、授权期限散落在几页里，漏看一条就是白干或违约。泛化受众在 4,000+ 参赛者里毫无辨识度；「我本人就是这个受众」是第 3、4 项最直接的加分证据。
2. **风险标记清单换成创作者 brief 的真实陷阱词条。** 现在的风险叙事偏通用商务（预算、截止日）。建议点名创作者域的特有项：肖像/内容**使用授权期限**、**竞品排他期**、交付规格（图文笔记 vs 视频、时长、条数）、**修改轮次**、**结算方式与账期**——并说明 BriefLens 的风险标记正是按这张清单设计的。这等于向评委证明功能清单来自真实工作流而非想象，直接对第 4 项。
3. **给「为什么必须端侧」补上创作者域的理由：未发布产品的保密。** 品牌 brief 里常含未上市新品信息与未公开定价，创作者有保密义务；「敏感 brief 先在端侧处理、数据不出设备，长而复杂的才上云端，事实由确定性引擎核查（因为给客户的回复里写错一个日期就是事故）」——这把混合架构从技术选项变成职业刚需，同时解释了校验层为什么存在。对第 3 项（具体受众的具体问题）与第 1 项（混合推理用得是否有效）双向加分。

**需要公主拍板的**：是否同意把她的博主身份与收 brief 的真实经历写进 Devpost 文案（涉及以真实身份叙事；文案在 11-23 回填 [TODO] 时一并改，需她点头后才动 devpost-draft）。

---

## 总表：新增行动项清单（按日期）

| 日期（CST） | 行动项 | 硬截止？ | 归属 |
| --- | --- | --- | --- |
| 11-23 | Firebase 建项目→回填 config→注册 App Check 调试令牌；对照 Production checklist 过一遍（既有计划不变） | 否（越早越好） | 我方 |
| 11-23 | 核对演示机硬件门槛（macOS 13+／≥22 GB 空闲／≥16 GB 内存＋4 核 或 显存 >4 GB）；不满足则换端侧演示机 | 否 | 我方（机器不够时需公主定借用机） |
| 11-23 | 在 Chrome 139+ 开 flag 后**立即触发 Gemini Nano 预下载**并确认 available（体积数 GB、耗时无官方承诺，绝不留到录制当天） | 否（实质关键路径） | 我方 |
| 11-23 | 在 Devpost 上把 BriefLens Hybrid 项目立项（提交与任何后续动作的前置） | 否 | 我方（提交动作仍需公主最终授权） |
| 11-23～24 | 端云双路实测：端侧用英文 brief、云端用中文 brief 各跑通并核对 inferenceSource 徽章；看 Build Session 录像对齐演示结构 | 否 | 我方 |
| 11-24 前后 | 公主拍板：是否把博主身份与收 brief 经历写进 Devpost 文案（第 5b 节 3 条改法） | 否（文案回填前定即可） | **公主** |
| 11-26 02:00 | Sprint 3 配额申请截止——**建议不申请**，此行仅作「改主意的最后时点」标记；申请须公主本人完成 Didit 证件＋自拍核验 | **是（若申请）** | 公主（可选） |
| 11-27 | （仅当已申请时）配额账号发放，窗口约至 11-30 | — | — |
| 11-29 | ⚠️ 并行线 Even Realities 截止——资源冲突提示，本赛事工作在此前只做关键路径 | **是（他线）** | 我方 |
| 11-29 前 | 录完演示视频（端侧英文 brief＋云端中文 brief 双段）并上传 YouTube 公开 | 否（强烈建议提前） | 我方 |
| 11-30 白天 | 完成 Devpost 全部提交动作，避开截止前拥堵 | 否 | 我方＋公主授权 |
| **12-01 06:00** | **本赛事提交硬截止（＝美西 11-30 14:00 PT）** | **是** | — |
| 截止后 | 画廊发布后复查：最终提交总数＋同题作品清单，校准第 1 节赔率口径 | 否 | 我方 |
