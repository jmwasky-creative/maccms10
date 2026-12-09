# MacCMS10 后端配置 YouTube 视频源指南

本分支遵循 **前后端职责分离** 原则：
- **后端（MacCMS10）**：负责存储、管理所有视频合集、封面、分类与 YouTube 视频链接（`mac_vod` 表 + `vodplayer.php`）。
- **前端（`web/`）**：不保存任何视频链接，仅通过 `/api.php/vod/*` 拉取后端数据；遇到 YouTube 链接时自动切换到官方 IFrame 播放器（`www.youtube.com`）与 16:9 封面比例。

---

## 1. 在 MacCMS10 后台手动录入 YouTube 合集

1. 确认已注册播放器：已在 [vodplayer.php](file:///Users/a1/workplace/cms/maccms10/application/extra/vodplayer.php) 新增 `youtube`（显示名称：**YouTube官方播放器**），并在 [static/player/youtube.js](file:///Users/a1/workplace/cms/maccms10/static/player/youtube.js) 兼容旧模板。
2. 登录 MacCMS10 后台 → **视频** → **添加视频**：
   - **分类**：普通横屏合集选常规分类；若希望出现在手机端竖屏 `/feed` 刷播流中，请选对应 `VITE_SHORT_DRAMA_TYPE_IDS` 的分类。
   - **封面图**：可直接填写 YouTube 缩略图 `https://i.ytimg.com/vi/<VIDEO_ID>/hqdefault.jpg`。
   - **播放器**：下拉选择 **`YouTube官方播放器` (`youtube`)**。
   - **播放地址**：按 MacCMS 标准格式填写合集剧集，支持 `watch?v=`、`/shorts/`、`youtu.be/`：
     ```text
     01 黑洞解析$https://www.youtube.com/watch?v=e-P5IFTqB98#02 宇宙最大黑洞$https://www.youtube.com/watch?v=0FH9cgRhQ-k
     ```

---

## 2. 一键导入 Kurzgesagt 科普合集示例（可选）

可直接将 [youtube_kurzgesagt_seed.sql](file:///Users/a1/workplace/cms/maccms10/docs/seeds/youtube_kurzgesagt_seed.sql) 导入你的 MacCMS10 MySQL 数据库（导入前把文件顶部的 `@SCIENCE_TYPE_ID` 和 `@SHORTS_TYPE_ID` 改成你后台实际的分类 ID）。

---

## 3. 安全与限制说明

- **后端白名单**：[Vod.php](file:///Users/a1/workplace/cms/maccms10/application/api/controller/Vod.php) 的 `get_short_feed` 仅放行官方域名白名单（`youtube.com` / `youtu.be` / `youtube-nocookie.com`）及 11 位合法 Video ID；`proxy_m3u8` 仍严格限制只代理公网 `.m3u8`（防 SSRF）。
- **访客网络前提**：前端播放时由访客浏览器直连 `www.youtube.com`，若访客网络或未登录状态触发 YouTube 人机校验，可通过常驻「在 YouTube 打开 / 原站看」按钮直接前往原站或 App 观看。
