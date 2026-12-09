# Seerr 风格 Web 前端（含红果式刷剧）接入 MacCMS10 方案

> 状态：方案已评审，待实施。日期：2026-12-08。
> 目标：以 MacCMS10 为底层管理后台和内容 API，做一套独立的 Web 前端（SPA/PWA）。视觉参考 Seerr，同时覆盖 PC、手机（类 App、沉浸式）、TV（遥控器），手机端支持红果式上下滑换剧、换集。

## 1. 调研结论

### 1.1 `seerr-team/mobile-app`
- MIT 协议，React Native + Expo + NativeWind，使用 `react-native-tvos`，一套代码覆盖手机和 TV。
- 它是 Jellyfin/Plex/Emby 的「求片/发现」客户端，**没有视频播放器**，也没有短剧信息流。数据层与 Seerr/TMDB 接口强耦合。
- 本项目要做纯网页端，不直接复用其 RN 代码，只参考视觉（暗色影院、海报卡片、横向轨道、详情头图渐变）和 TV 交互思路。
- Web 版参考 [seerr-team/seerr](https://github.com/seerr-team/seerr)（MIT，React + Tailwind）。复用样式时不要使用其 Logo 和品牌素材。

### 1.2 `volcengine/veplayer-demo`
- MIT 协议。它是火山引擎 Web 播放器 SDK（VePlayer）的 H5 短剧场景 Demo，**不是视频 CMS**。
- 可借鉴的是 `video-swiper` 的实现：单播放器实例复用、`Swiper` 竖滑、只渲染当前条前后 2 条 DOM、预加载、静音降级自动播放、播完自动下一集、选集弹窗。
- VePlayer 依赖火山点播的 License、`videoModel` 数据结构和 ImageX。本项目片源是直链 m3u8/mp4，所以只借鉴架构，播放器改用开源 `xgplayer`（VePlayer 同源内核，Demo 中可见 `xgplayer-start` 等类名）+ `hls.js`。

### 1.3 MacCMS10 现状
已有 JSON API，位于 `application/api/controller/`：
- 片库：`vod/get_list`、`get_detail`、`get_play_info`、`get_banner`、`get_hot`、`get_rank`、`get_latest_by_type`、`get_class`、`get_area`、`get_year`、`suggest`
- 分类：`type/get_nav_types`、`get_type_with_children`
- 推荐：`recommend/list`
- 用户：`user/login`、`register`、`logout`、`add_ulog`、`del_ulog`、`get_ulog`、`get_favorites_status`；`auth/me`、`auth/permission`、`auth/jwt`
- 进度：`ulog/progress`、`get_progress`、`continue_list`、`merge`
- 另有 `Danmaku`、`Comment`、`Order`、`Payment` 等，二期再接。

仓库中已有服务端渲染主题 `template/nuxtmovies`，本方案与它并存，互不影响。

## 2. 已确认的决策

| 项 | 决策 |
|---|---|
| 形态 | 纯 Web（SPA + PWA），不做原生 App |
| 工程 | 独立前端目录 `web/`，与后端同在 `maccms10` 仓库内管理 |
| 技术栈 | React + TypeScript + Vite + React Router + Tailwind CSS + TanStack Query + Zustand |
| 播放器 | 开源 `xgplayer` + `xgplayer-hls`（`hls.js`），直链 m3u8/mp4，免商业 License |
| 滑动 | `swiper` 竖屏沉浸流 |
| 内容 | 混合片库：电影/长剧 + 短剧，用后台指定的「短剧分类 ID」区分 |
| 交互 | 发现大厅用 Seerr 暗色影院风；手机端独立「刷剧」Tab，上下滑换剧，进入剧场后上下滑换集；电影和横屏长剧走横屏影院播放器 |
| 一期功能 | 发现、筛选、搜索、详情、长剧播放、刷剧与剧场、登录、续播（云端 + 本地兜底）、收藏、点赞。**不做付费与弹幕** |
| 终端适配 | PC 左侧栏；手机 PWA 底栏 + 安全区；TV 遥控器焦点导航 |
| TV 载体 | 安卓电视/盒子，自建 WebView 壳 APK 加载网页（可选阶段） |
| 部署 | **同域**：前端放在 MacCMS 同一域名下（如 `/app/`，或 Nginx 按路径分流） |
| 登录方式 | **Cookie 会话**（`user/login`、`auth/me`），不开 JWT |
| 付费内容 | 一期全站免费；接口仍不下发积分、VIP、密码保护内容的直链 |
| 片源兜底 | 先直连；失败时自动降级为后端 m3u8 代理 |

## 3. 前端设计

### 3.1 路由与页面

| 路由 | 页面 | 说明 |
|---|---|---|
| `/` | 发现大厅 | Hero 横幅 + 继续观看 + 推荐/热门/分区海报轨（电影、剧集、动漫、短剧）。PC/TV 左侧栏，手机顶部搜索 + 底栏 |
| `/feed` | 刷剧 | 全屏竖滑换剧；右侧点赞、收藏、选集；底部「观看完整短剧 · 全 N 集」进入剧场 |
| `/theater/:id` | 剧场 | 上下滑换集，单实例切源，播完自动下一集，抽屉选集 |
| `/browse` | 片库 | 分类、地区、年份、排序筛选，无限滚动 |
| `/search` | 搜索 | 联想词 + 结果网格，最近搜索存本地 |
| `/vod/:id` | 详情 | 头图渐变、评分、演员、简介、播放/续播、收藏、点赞、选集 |
| `/play/:id/:sid?/:nid?` | 横屏播放 | 选集、线路、倍速、续播；TV 支持遥控器快进快退、上下切集 |
| `/profile`、`/login` | 我的/登录 | 继续观看、收藏、TV 模式开关 |

### 3.2 刷剧流（红果式）
- 一个页面只创建一个 `xgplayer` 实例，滑动时切换 `src`。这样可以保持浏览器的自动播放授权，也省内存。
- 只渲染当前条前后 2 条 DOM，其余用占位。
- 预加载下一条的首个 m3u8 清单；首屏先显示封面，再切视频。
- 默认静音自动播放，出现取消静音按钮；用户点过一次后全局记住。
- iPhone Safari 没有 MSE，HLS 走原生 `<video>`；其余浏览器走 `hls.js`。
- 滑到剧场后，上下滑改为换集；播完最后一集可提示「下一部」。

### 3.3 TV 与遥控器
- 不靠 UA 猜设备。启用方式：URL 参数 `?tv=1`、设置里手动开关，或 WebView 壳注入标记。
- 自研轻量焦点导航：监听方向键、`Enter`/确认、`Escape`/`Backspace`/返回；元素用 `data-focusable` 标记；轨道和网格记住上次焦点；可见的聚焦环。
- 播放页：左右快进快退，上下切集或唤起选集。
- TV 模式放大字号与卡片，隐藏鼠标悬浮交互。
- 老电视内核可能不支持最新 CSS/JS，Vite 构建要设置合适的 `target` 并做兼容测试。

### 3.4 数据模式
`VITE_DATA_MODE=mock | cms`：
- `mock`：内置演示数据（含电影、电视剧、竖屏短剧和公开测试流），不依赖 PHP/MySQL。
- `cms`：配置 `VITE_CMS_API_BASE`（同域默认 `/api.php`）和 `VITE_SHORT_DRAMA_TYPE_IDS`。

配色不改布局，构建时用 `VITE_SKIN` 选择：`default`（靛蓝夜，默认）、`gold`（鎏金暗夜）、`aurora`（极光青）、`light`（白底，剧场和播放页仍为深色）。地址栏加 `?theme=gold`、`?theme=aurora`、`?theme=light` 或 `?theme=default` 只在当前标签页里临时预览。

## 4. 后端扩展（本仓库）

### 4.1 新增 `vod/get_short_feed`
位置：`application/api/controller/Vod.php`。

入参：
- `type_ids`：短剧分类 ID，逗号分隔，默认取后台配置
- `offset`、`limit`（上限 30）
- `orderby`：`time` / `hits` / `score` / `rand`
- `seed`：配合 `rand` 的稳定随机种子，避免分页重复

每条返回：基础信息、封面、`total_episodes`、`first_episode`（`sid`、`nid`、名称、直链）、`vod_up`。

约束：
- 只返回**直链类播放源**，按 `player_info.from` 过滤掉 `iframe`、`link`、需要解析的类型。
- 积分、VIP、密码保护的内容（`vod_points_play`、`vod_pwd_play`、分类 VIP 独占）**不下发直链**，只返回封面和元数据。
- 沿用现有 `check_config()` 和限流方式。

### 4.2 可选 CORS 开关
`application/api/controller/Base.php`：按白名单配置输出 CORS 头并放行 `OPTIONS`。**默认关闭**。同域部署不需要，仅用于本地 `vite dev` 联调。

### 4.3 m3u8 代理兜底（阶段 4b）
- 接口只接受 `(vod_id, sid, nid)`，由服务端从库中取源地址。**不接受任意 URL**，防止 SSRF 和开放代理。
- 只改写 m3u8 清单；TS 分片默认仍直连。
- 分片也需要 Referer 时，用 Nginx `proxy_pass` + 主机白名单处理，不走 PHP，避免带宽和 CPU 压力。

## 5. 部署清单（同域）

1. 后台开启「公开 API」，并**关闭 `charge` 白名单模式**。该模式按客户端 IP 校验，浏览器请求会被全部拦截。
2. 前端构建产物放到站点目录，如 `/app/`，Nginx 对 `/app/` 配置 SPA 回退到 `index.html`。
3. `/api.php`、`/upload` 等保持原路由，不被前端路由覆盖。
4. 全站启用 HTTPS（PWA、Service Worker 的前提）。片源是 HTTP 时会被浏览器拦截混合内容，需要换 HTTPS 源或走代理。
5. 在后台配置短剧分类 ID。

## 6. 风险与待确认

| 风险 | 说明 | 应对 |
|---|---|---|
| 第三方 m3u8 跨域/防盗链 | `hls.js` 走 XHR，源站无 CORS 头或校验 Referer 会失败 | 直连失败自动降级代理；优先自有 CDN |
| 混合内容 | HTTPS 站点加载 HTTP 源会被拦 | 换 HTTPS 源或代理 |
| iOS 无 MSE | iPhone Safari 不能用 `hls.js` | 原生 `<video>` 播 HLS |
| `get_play_info` 无权限校验 | 该接口直接返回全部播放地址，权限在 `auth/permission` | 新接口自带权限过滤；二期付费前统一收口 |
| `digg` 点赞 | 靠 Cookie 防重复；同域下可用，但可被脚本绕过 | 加 IP 限流；登录用户用收藏/点赞记录 |
| 登录验证码 | `user/login` 未见 `verify` 参数处理，站点开了登录验证码会失败 | **待确认**：开了则补接口或改用 `auth/jwt` |
| Hero 背景图 | CMS 不一定有横版图 | 优先 `vod_pic_slide`，缺失时用竖版海报做模糊背景 |
| 老电视内核 | 不支持新语法/CSS | 调整 Vite `target`，真机测试 |

## 7. 实施阶段

1. **后端**：`get_short_feed`、可选 CORS 开关；PHP 语法校验。
2. **前端底座**：创建 `web/`；Seerr 暗色设计 token；API 适配层与 Mock；三端布局；焦点导航。
3. **大厅与影院页**：发现、片库、搜索、详情、横屏 `xgplayer` 播放页。
4. **刷剧与剧场**：单实例 `xgplayer` + `Swiper`；预加载；选集抽屉；4b 为 m3u8 代理兜底。
5. **账号与上线**：登录、续播、收藏、点赞、PWA、Nginx 部署文档、浏览器实测。
6. **可选**：Android TV WebView 壳 APK。

## 8. 范围外（二期及以后）
VIP/积分付费与试看解锁、弹幕、评论、订单与支付、原生 App、多语言。
