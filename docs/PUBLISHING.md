# 《别切我！— 食材大逃亡》发布记录

> 主版本（根目录 `index.html` + `app.js` + `assets/`）保持不变；各平台适配产物放在 `dist/<平台>/`（不入 Git）。发布账号：GitHub `FunkyGod`、TapTap Play「古妞妞」、TapTap 开发者平台 588792「猫咪不吃愚的taptap工作室」、小红书（redapp `thirdAgent`）、抖音小站 CLI、Cloudflare `funkygod.vip`、B站「猫咪不吃愚」。

## 状态总览

| 平台 | 状态 | 链接 / 编号 | 适配包 | 备注 |
|---|---|---|---|---|
| TapTap Play（社区版） | ✅ 已上线 | https://play.taptap.com/p/z69a57-bieqiewo （game id `u-rn5wxhtsxa`，code `z69a57`，快照 `21ced51bf6c8c6129e05`） | `dist/taptap-play/`（928,355 B，17 文件） | check passed；初始传输估算 358,588 B；图片转 webp 压缩、注入 `tap-host-bridge.js` 与安全区样式；`game.json` 标题「别切我！食材大逃亡」、`ai:false`、`devModel:"undisclosed"`；无头 390×844 与 320×568 流程验收通过 |
| TapTap 开发者平台 | ✅ 已上线 | app_id `1214127`，版本 `V-20261226`（version_id/audit_id `1594964`）；商店页 https://www.taptap.cn/app/1214127 | `dist/taptap-platform/bieqiewo-h5.zip`（367,692 B，H5 package_id `992513`） | 历经宣传图多次驳回（画中画手机框/拼贴/遮挡、模糊填充/拼接、标题遮挡豆腐面部、副标题风格割裂），v4 重做全幅统一 3D 厨房场景 + 原版 LOGO + 同风格 3D 卡通艺术字副标题；21:11 重新提审，**21:22 审核通过并自动发布上线**（日志 `review_approved` + `published`） |
| 小红书小工具 | ✅ 已发布 | appId `6b2fa25b8eb43600151223c6`，v1.0.0，status=2「已发布」，rejectReason 为空（预览 appId `6b2f94ddfae1a5001592aefa`） | `dist/bieqiewo-xhs-1.0.0.zip`（367,512 B，10 文件，根目录 `index.html`）；适配目录 `dist/xiaohongshu/` | `audit_artifact.py` PASS；用户扫码确认预览后送审，2026-12-27 审核通过并发布 |
| 抖音小站 | ✅ 已投稿·审核中 | task_id `7723532451821554472`，app_id `tt32af4412ad87d88421`，版本 `0.0.1`；作品页 https://creator.douyin.com/doubridge/?task_id=7723532451821554472 | `dist/douyin/`（最终 ZIP 4,024,345 B，sha256 `b7aa821e…af9c`） | 已迁移为 Three.js r160 纯画布版：Feed/详情双场景、`CanvasTexture` HUD、安全区避让、自绘入口、离线 MP3 音效池；`check` 0 error；无头自检双 DPR 全部通过（Feed 点按→进入详情→选角→开局→拖动→暂停/继续→返回再进；结算与再来一局；详情冷启动）；平台处理成功，首屏样式 stage 3，门户已确认投稿（2026-12-26T11:10:12Z，公开） |
| GitHub | ✅ 已开源 | https://github.com/FunkyGod/bieqiewo （MIT） | 仓库根 | 已脱敏；含源码、素材、设计原图、实机截图与发布记录；`.gitignore` 排除 `dist/`、`deliver/`、`shots/`、`node_modules/` |
| Cloudflare Pages | ✅ 已部署 | https://bieqiewo.funkygod.vip （项目 `bieqiewo`，部署 `30a18a37`，HTTP 200） | `tools/build-pages.mjs` → `dist/pages/` | 连接 GitHub `FunkyGod/bieqiewo` main 自动构建；CNAME `bieqiewo.funkygod.vip` → `bieqiewo.pages.dev`（proxied）；已验证 20,935 B 页面 |
| B站 Toy | 🚧 受阻（平台准入） | 账号「猫咪不吃愚」不在 Toy CLI 白名单（此前 OAuth 回调 `TOY_AUTH_DENIED`，未重复尝试授权） | `dist/bilibili-toy/`（14 文件，4,434,041 B，入口 `index.html` 21,719 B；封面 `dist/bilibili-toy-cover.jpg`） | 本地 `toy_preflight` 通过：errors=[]、warnings=[]；待官方资格审核通过后执行登录→预览→提审 |

## 平台适配与验证明细

### TapTap Play
- 入口：`dist/taptap-play/index.html`（原 `index.html` 注入 `tap-host-bridge.js` 与安全区 CSS，引用 webp 资源）。
- 资源压缩：`assets/` 8 张实际使用的 PNG 转 webp（logo 900px、角色卡 600×800、贴图），总体积 216 KB；`app.js` 595 KB。
- 验证：`node tools/verify-adapter.mjs dist/taptap-play` → 390×844 与 320×568 均通过选角→倒数→拖动→慢放→结算→重开，无 pageerror/console error。
- 发布：`taptap-play` 插件 `publish_game`（`public:true`），已生成公开链接。

### TapTap 开发者平台
- H5 包：zip 根为 `bieqiewo/`，入口 `bieqiewo/index.html`，10 个文件，367,692 B；`upload-h5-package` 预检 violations=[] warnings=[]；`select-package` 绑定 main 槽位（package id `992513`）。
- 素材（`dist/taptap-platform/materials/`）：
  - 图标 `icon-512.png`（512×512，474,065 B，asset `1771608`）
  - 横版宣传图 `banner-1920x1080-v4.jpg`（1920×1080，656,228 B，asset `1780306`，URL `https://img-tc.tapimg.com/market/images/3e3ef73f39c099dc89c0b866f0c2977b.jpg`；全幅统一 3D 厨房场景，左上原版 LOGO + 同风格 3D 卡通副标题「食材大逃亡」，无分屏/模糊填充/拼贴/多余文案）
  - 方图 `square-1440x1440-v4.jpg`（1440×1440，624,016 B，asset `1780313`，URL `https://img-tc.tapimg.com/market/images/93cc8e81285cafc0eaebee6e32a060bd.jpg`；顶部居中 LOGO+副标题锁定排版，厨师与豆腐面部完整露出，不被标题遮挡）
  - 实机截图 `shot-01..06.png`（780×1688，6 张）
  - 实机录屏 `gameplay-demo.mp4`（780×1688，21.07s，30fps，H.264，8.6 MB，全程真实游戏画面，videoId `6354983`）
- 资料：简介、开发者的话（无引导评论区评价表述）、首页推荐 BANNER_4、推荐语、Android/iOS 正式上线、`miniapp_ad_enabled=false`。
- 资质：隐私声明「不处理个人信息」（独立隐私 audit `47378`，已提交审核；扫描 report_key `a60a8d7d…`）；AI 接入声明 `provide_aigc_service=false`（audit `541128`）；适龄分级 8+（audit `541128`）；应用资质事实：不联网、无内购、无 IP 授权。
- 首次预检被机审指出两张宣传图含多余文字，重做 v2 并提审；人工审核驳回原因：宣传图含手机外框+嵌套实机截图的画中画、拼贴感、标题遮挡厨师面部/裁切数字。已重做 v3（`banner-1920x1080-v3.jpg` 388,242 B / `square-1440x1440-v3.jpg` 481,183 B）：使用完整主视觉插画做全幅构图，左侧/底部与原版 LOGO+完整标题「别切我！食材大逃亡」融合，无手机外框、无独立截图块、无多余文案；v3 上传回填后复检 `preaudit_status=passed`、`blockers=[]`（仅保留历史驳回提醒），已重新提审，回读 `V-20261226` 状态「审核中」（audit_id `1594964`）。
- **v3 再次被人工审核驳回（2026-12-26 19:34:34）**：
  1. 16:9 宣传图左侧大面积使用放大模糊背景填充留白、右侧拼接主画面，副标题「食材大逃亡」仅用基础字体+简单渐变与阴影，与上方「别切我！」艺术字风格割裂、缺少融合，整体临时排版感；要求重新制作构图完整的横版宣传图并优化标题设计。
  2. 1:1 宣传图标题「别切我！」位置安排生硬，直接大面积遮挡画面中央豆腐角色的面部主体；副标题仅基础字体+渐变阴影缺少美术设计；要求调整文字位置与字体设计后重新提交。
- **v4 修复（2026-12-26）**：生成并保存全幅统一场景原图 `art/promo-v4/wide-ai-raw.png`、`art/promo-v4/square-ai-raw.png`（基于游戏原版主视觉延展/重构图，同一 3D 厨房与角色）；`tools/make-taptap-promo-v4.py` 负责调色、暗角与标题合成：
  - 16:9：全幅 3D 厨房场景（无左右分屏、无模糊填充、无拼贴），左上角原版 `assets/logo.png`（宽 672px）+ 副标题「食材大逃亡」采用华文琥珀体（STHUPO）重绘为与 LOGO 一致的奶油贴纸描边+深棕立体挤出+金橙渐变+高光/内阴影的 3D 卡通艺术字，并配暖色辉光、投影、金色速度线与星芒；标题区仅覆盖灯笼/蒸笼等背景道具，厨师、菜刀与三块食材角色完整露出。
  - 1:1：全幅统一方形场景，LOGO（宽 604px）+ 副标题（宽 552px）顶部居中锁定排版（约占顶部 27% 天花板留白区），厨师面部与豆腐角色面部均无遮挡；副标题同样为 3D 卡通艺术字。
  - 两张均为 JPEG：`banner-1920x1080-v4.jpg` 1920×1080 / 656,228 B；`square-1440x1440-v4.jpg` 1440×1440 / 624,016 B（均 ≤4MB）。
  - 上传：`taptap-cli upload` → banner asset `1780306`（`up-banner-v4.json`）、square asset `1780313`（`up-square-v4.json`）。
  - 回填：`app save-changes`（带完整 `info`/`expected`，idempotency-key `bieqiewo-promo-v4-20261226`）→ `updated_fields=[banner_4, square_promo_image]`、`stale=[]`、`revision=1594964`（`changes4.json`/`save4-out.json`）；`get-module assets-upload` 回读两张图 URL 与 info 与 v4 上传结果一致（`module-assets4.json`）。
  - 预检：`app precheck-review` → `preaudit_status=passed`、`preaudit_passed=true`、`blockers=[]`，warnings 仅历史 `AUDIT_REJECTED`（旧驳回原因）与 `QUALIFICATION_FACTS_UNCONFIRMED`（`precheck4.json`），无新增 PREAUDIT 提示。
  - 重提：`app submit-review --yes`（idempotency-key `bieqiewo-submit-v4-20261226`）→ `audit_id=1594964`、`status=reviewing`（`submit-review3-out.json`）；`get-version` 回读 `V-20261226` 状态 `reviewing`「审核中」，最新 `review_submitted` 时间 `2026-12-26 21:11:40`（`version4.json`）。包体与视频未重传。

### 小红书小工具
- 适配目录 `dist/xiaohongshu/`：`index.html`、`app.js`、`assets/*.webp`；`app.js` 为经典脚本（无 import/export），无内联脚本、无 fetch/XHR、无 eval/Function、无网络资源；WebAudio 仅作可选音效（首次用户手势初始化）。
- 审计：`python C:/Users/11316/.agents/skills/minitool-zip-builder/scripts/audit_artifact.py dist/xiaohongshu` → `PASS: 10 file(s), 0 warning(s)`；zip 审计同样 PASS。
- 素材：`dist/xiaohongshu-materials/icon.png`（512×512，PNG，474,065 B）、`cover.jpg`（900×1200，3:4，299,896 B）。
- 已上传：pkg fileId `red_app/PRAucqAqOwIooRA0jWhuSXtk8ccfpeAsOQ9bLA9vTCcvzzs.zip`，md5 `19892d17a059a2982e039f7061bec81d`；图标 fileId `red_skill_tool_image/YkCHD_nAFSF6gEqVYUBBgciblQUrodpR0deJt7J1z7jpccc.png`；封面 fileId `red_skill_tool_image/Fr1i0990pEGZGlaFOVbMk7Bfp-YUafG3m5SBhPhAksIJz4Q.jpg`。
- 预览已生成：appId `6b2f94ddfae1a5001592aefa`，二维码 `dist/xiaohongshu-publish/preview-qr.png`；`submit.json`（类目 `casual_game`、无额外权限、名称 9/14 字、简介 11/14 字）与 dry-run 已准备。
- 送审：用户已扫码确认预览通过，已执行 `redapp submit --confirm` 成功，回执 appId `6b2fa25b8eb43600151223c6`、version `1.0.0`、status `1`「审核中」；`status` 回查 rejectReason 为空。

### 抖音小站
- 适配源码 `dist/douyin/`（不依赖 DOM 界面）：
  - `index.html`（仅 `canvas#game` + SDK + importmap + module 入口）、`openplay.json`（竖屏、自绘详情入口）、`main.js`
  - `scenes/feed.js`：厨房 3D + 豆腐点击闪避 + 自绘入口「开始 30 秒挑战」；`scenes/detail.js`：完整对局（选角/倒数/拖动/慢放/暂停/结算/重开）
  - `game/world.js`、`game/engine.js`、`game/ui.js`（离屏 2D 画布 + CanvasTexture HUD + 正交相机）、`game/audio.js`（20 个 44.1 kHz MP3 预制音效池，无运行时合成）、`game/world/*` 与 `game/core/*`（复用原 Three.js 场景/建模/贴图逻辑）
  - Three.js 固定 r160（`vendor/three/build/three.module.js` + `RoundedBoxGeometry`/`RoomEnvironment`），`three@0.160.1` 兼容改写；软件渲染检测后像素比降为 1、帧率节流；低帧率时逻辑按真实时间拆子步推进，保证 30 秒计时准确
  - 中文字体：从 Noto Sans SC 子集化 401 字符（`fonts/NotoSansSC-Subset.ttf`，244,224 B，OFL）
  - 资源：PNG 贴图/角色卡/logo + 20 个 MP3 音效（约 176 KB）
- 校验：`check --json` → `ok:true`、errors=[]；保留提醒：动态 RegExp 需真机验证、CanvasGradient 半透明混合、CanvasTexture mipmap 提示、同步 PMREM 提示、API 静态追踪提示。
- 无头自检（最终 ZIP）：
  - `actions.json`（Feed 点按→进入详情→选胡萝卜→开始→拖动→暂停→继续→返回 Feed 再进详情）：DPR 1、DPR 2 全部 passed，`round_trip=passed`
  - `actions-result2.json`（进入详情→开始→等待 30s→结算→点击再来一局）：DPR 1、DPR 2 全部 passed（已查看结算截图与重开截图）
  - `--scene detail` 详情冷启动：passed，无黑屏/纯色
- 上传：标题「别切我！食材大逃亡」，封面 `dist/douyin-verify/cover.jpg`（900×1200），首屏截图来自同版自检；平台处理成功（stage 3），版本 `0.0.1`；门户确认协议并点击「发布到抖音」，`status` 回读 `publish_status=2`「已投稿」，`published_at=2026-12-26T11:10:12.659Z`。

### GitHub / Cloudflare Pages
- 仓库：https://github.com/FunkyGod/bieqiewo （MIT，作者 FunkyGod）；主分支 `main`；提交含源码、`assets/`、`art/concept/`、`docs/screenshots/`、`docs/PUBLISHING.md`、`tools/`。
- 脱敏：未包含 `node_modules/`、`dist/`、`deliver/`、`shots/`、日志与任何本机个人信息；扫描确认无用户目录路径/邮箱/凭据。
- Cloudflare Pages：项目 `bieqiewo`，GitHub main 自动构建（`node tools/build-pages.mjs`，输出 `dist/pages`），部署 `30a18a37` 成功；自定义域 `bieqiewo.funkygod.vip`（CNAME → `bieqiewo.pages.dev`，proxied），已验证 HTTP 200 返回游戏首页。

### B站 Toy
- 预检包 `dist/bilibili-toy/`（原 `index.html` + `app.js` + `assets/`，14 文件，4,434,041 B；入口 21,719 B）；封面 `dist/bilibili-toy-cover.jpg`（1200×900）。
- `toy_preflight`：`ok:true`、errors=[]、warnings=[]。
- **阻塞**：账号「猫咪不吃愚」此前 OAuth 回调返回 `TOY_AUTH_DENIED`（不在 Toy CLI 白名单），本次未重复尝试登录/授权；待官方资格审核通过后再执行 `toy_login` → `toy_preview` → `toy_submit`。

## 基线验收
- `node tools/sim.mjs`：ALL CHECKS PASSED（三角色 AI 0 命中全躲、站桩被砍不结束、慢放可触发）。
- `node tools/flow.mjs`：FLOW OK（选角→倒数→暂停/继续→退出→重开→结算→再开，无 pageerror）。
- `node tools/responsive.mjs`：320×568 / 430×932 / 1280×800 无溢出，无报错。
- 发布适配包无头验收：TapTap Play 适配包（390×844、320×568）通过；抖音小站最终 ZIP 双 DPR 全流程、结算重开与详情冷启动通过。

## 用户需操作 / 阻塞
1. **B站 Toy**：等待官方对账号「猫咪不吃愚」Toy CLI 资格/白名单的审核结果；本次未重复授权，未上传提审。
2. **TapTap 开发者平台**：宣传图 v4 已重新提审（2026-12-26 21:11:40，`V-20261226` 状态 reviewing），等待平台审核结果（素材/资质/版本审核）。
3. **抖音小站**：已投稿，等待平台审核与上 Feed。
4. **小红书小工具**：已送审，status=1「审核中」，等待平台审核结果。

### 2026-12-27 00:00（北京时间）回查：TapTap 开发者平台已上线

- TapTap 开发者平台：`get-version` 回读 app `1214127` 版本 `V-20261226`（version_id `1594964`）`status=online`「已上线」，日志 `review_approved` + `published` 时间 1798291329（北京时间 2026-12-26 21:22:09）；商店页 https://www.taptap.cn/app/1214127 HTTP 200。v4 宣传图（全幅统一 3D 厨房场景 + 原版 LOGO + 同风格 3D 卡通艺术字副标题）已通过审核。
- 小红书小工具：appId `6b2fa25b8eb43600151223c6` 仍 v1.0.0 status=1「审核中」，rejectReason 为空。
- 抖音小站：task `7723532451821554472` 仍处理成功/已投稿（v0.0.1），等平台审核。
- GitHub、Cloudflare Pages、TapTap Play 均 HTTP 200。

### 2026-12-27 06:00（北京时间）回查：小红书小工具已发布

- 小红书小工具：redapp 实时查询 appId `6b2fa25b8eb43600151223c6` v1.0.0，`status=2`「已发布」，`rejectReason` 为空。
- 至此《别切我！— 食材大逃亡》主要平台均已上线/发布：TapTap Play（https://play.taptap.com/p/z69a57-bieqiewo ）、TapTap 开发者平台（https://www.taptap.cn/app/1214127 ）、Cloudflare Pages（https://bieqiewo.funkygod.vip ）、小红书小工具、GitHub（https://github.com/FunkyGod/bieqiewo ）；抖音小站 task `7723532451821554472` 已投稿审核中；仅 B站 Toy 受账号 Toy CLI 白名单限制（TOY_AUTH_DENIED），等平台资格审核。

### 2026-12-27 15:00（北京时间）回查

- 小红书小工具：appId `6b2fa25b8eb43600151223c6` 仍 status=2「已发布」。
- 抖音小站：task `7723532451821554472` 仍处理成功/已投稿（v0.0.1），无新增驳回或异常。
- TapTap Play、TapTap 开发者平台（1214127）、Cloudflare Pages（bieqiewo.funkygod.vip）、GitHub 均正常（HTTP 200）。
- B站 Toy：`toy_status` 仍 `logged_in=false`，待官方白名单资格。

### 2026-12-27 18:00（北京时间）回查

- 小红书 appId `6b2fa25b8eb43600151223c6` 仍已发布；抖音小站 task `7723532451821554472` 仍已投稿（v0.0.1）；TapTap、Cloudflare 均 HTTP 200；B站 Toy 仍 `logged_in=false`。

### 2026-12-27 21:00（北京时间）回查

- 各平台无变化：小红书已发布，抖音已投稿，TapTap/Cloudflare 正常；B站 Toy 不发布。

### 2026-12-28 00:00（北京时间）回查

- 各平台无变化：小红书已发布，抖音已投稿，TapTap/Cloudflare 正常；B站 Toy 不发布。

### 2026-12-28 18:00（北京时间）回查

- 《别切我！》各平台无变化：小红书已发布，抖音已投稿，TapTap/Cloudflare 正常；B站 Toy 不发布。
