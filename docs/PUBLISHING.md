# 《别切我！— 食材大逃亡》发布记录

> 本文件记录各平台适配产物、发布状态、阻塞项与验收结果。主版本（根目录 `index.html` + `app.js` + `assets/`）保持不变，各平台副本放 `dist/<平台>/`（不入 Git）。

## 基本信息

- **游戏名**：别切我！— 食材大逃亡（轻快版 v2）
- **类型**：手机竖屏 3D 躲避小游戏（Three.js + esbuild，单文件 `app.js` 约 595 KB）
- **玩法**：选择食材（豆腐 / 金枪鱼 / 胡萝卜），单指左右拖动躲开大厨每不到 2 秒的挥刀，撑过 30 秒；擦刀边触发完美闪避，攒满能量点「慢」发动刀光慢放。
- **技术**：HTML/CSS/JS + Three.js（WebGL），零外部网络请求，无账号/支付/广告 SDK；音效为 WebAudio 合成；图片素材在 `assets/`（PNG）。
- **发布账号**：GitHub `FunkyGod` / TapTap Play「古妞妞」/ TapTap 开发者平台 588792「猫咪不吃愚的taptap工作室」/ 小红书（redapp thirdAgent）/ 抖音小站 CLI / Cloudflare `funkygod.vip` / B站「猫咪不吃愚」（Toy 未在白名单）。

## 平台状态总览

| 平台 | 状态 | 链接 / 编号 | 适配包 | 备注 |
|---|---|---|---|---|
| GitHub | 进行中 | https://github.com/FunkyGod/bieqiewo | 仓库根 | MIT，已脱敏 |
| Cloudflare Pages | 进行中 | https://bieqiewo.funkygod.vip | `tools/build-pages.mjs` → `dist/pages` | |
| TapTap Play | 待处理 | | `dist/taptap-play/` | |
| TapTap 开发者平台 | 待处理 | | `dist/taptap-platform/` | |
| 小红书小工具 | 待处理 | | `dist/xiaohongshu/` | |
| 抖音小站 | 待处理 | | `dist/douyin/` | |
| B站 Toy | 受阻（平台准入） | 账号不在 Toy CLI 白名单（TOY_AUTH_DENIED） | 仅预检记录 | 不重复授权 |

## 验收

- 基线：`node tools/sim.mjs`（ALL CHECKS PASSED）、`node tools/flow.mjs`（FLOW OK，无 pageerror）、`node tools/responsive.mjs`（320×568 / 430×932 / 1280×800 无溢出）。
