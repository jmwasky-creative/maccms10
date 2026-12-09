# Agent CMS 后端与自定义前端（`web/`）开发与接入规范

> 文档基线：基于 `origin/feat/seerr-web-frontend` 分支实际实现（提交 `5fd3a93`、`361f667`、`7fef2a0`）整理。
> 适用对象：在本仓库协作开发 MacCMS10 API、维护自定义前端 `web/` 或进行部署/联调的工程师与 AI Agent。

---

## 1. 架构定位与分支基线

### 1.1 前台两套形态并存
MacCMS10 仓库内存在两套互不干扰的前台方案：
1. **传统 Twig 服务端渲染主题**（`template/`，如 `default`、`nuxtmovies`，契约见 `docs/theme-spec-v2.md`）：由 PHP + ThinkPHP 5 模板引擎直出 HTML。
2. **自定义前后端分离 SPA/PWA**（`web/`，位于 `origin/feat/seerr-web-frontend` 分支）：以 MacCMS10 为底层管理后台与 JSON API，构建独立前端产物（如部署到同域 `/app/`），视觉参考 Seerr 暗色影院，覆盖 PC / 手机（含红果风沉浸式刷剧与剧场）/ TV 三端。

### 1.2 `origin/feat/seerr-web-frontend` 分支核心提交
| 提交 | 说明 |
| --- | --- |
| `5fd3a93` | 后端扩展：新增 `Vod::get_short_feed`、`Vod::proxy_m3u8`、`Base::applyCorsHeaders` 可选 CORS、`Vod::digg` IP 限流，以及同域 Nginx 部署文档 `docs/seerr-web-nginx-deploy.md`。 |
| `361f667` | 前端合入：将 Seerr 风格 React + Vite + Tailwind + `xgplayer` + `Swiper` 前端工程合入 `web/` 目录。 |
| `7fef2a0` | 手机端沉浸升级：对齐 `volcengine/veplayer-demo` 升级 `/feed`（推荐/剧场双 Tab）与 `/theater/:id`（单实例滑集、分段选集抽屉、红果手势、大结局卡与单元测试）。 |

---

## 2. MacCMS10 后端 CMS 接入契约（Agent 必读）

### 2.1 后台与运行环境必查配置
1. **开启「公开 API」**：后台「系统 → 站外入库/API 配置」中将 `api.publicapi.status` 设为 `1`。
2. **关闭 `charge` IP 白名单**：`api.publicapi.charge` 必须为 `0`（否则 `PublicApi::check_config()` 按 `REMOTE_ADDR` 校验，浏览器直连 `/api.php` 会被拦截）。
3. **确认短剧分类 ID**：记录后台短剧/竖屏剧分类的 `type_id`，与前端 `VITE_SHORT_DRAMA_TYPE_IDS` 对齐。
4. **CORS 开关默认关闭**：同域部署无需开启；仅本地 `vite dev` 跨域联调时，通过环境变量 `MACCMS_API_CORS_ORIGINS` 或 `$GLOBALS['config']['api']['cors_origins']` 配置逗号分隔的精确 Origin 白名单。

### 2.2 复用的现有 JSON API 清单
前端 `web/src/api/cmsApi.ts` 通过同域 Cookie 会话（`credentials: 'include'`）调用以下接口：

| 模块 | 接口路径 | 用途 | 关键注意事项 |
| --- | --- | --- | --- |
| 分类 | `api.php/type/get_nav_types` | 顶部/侧边分类导航 | 分类名由后台下发，禁止前端硬编码 |
| 影片 | `api.php/vod/get_banner` | 发现页 Hero 横幅 | 优先 `vod_pic_slide`，缺失时用 `vod_pic` 模糊兜底 |
| 影片 | `api.php/vod/get_hot` | 热门榜单轨道 | — |
| 影片 | `api.php/recommend/list` | 个性化推荐 | 已内置 IP 限流与未登录热榜兜底 |
| 影片 | `api.php/vod/get_list` | 片库列表与多维筛选 | 支持 `type_id`、`vod_class`、`vod_area`、`vod_year`、`vod_name`、`orderby` |
| 影片 | `api.php/vod/get_detail` | 详情与选集源列表 | 返回 `vod_play_list`（按 `sid` / `urls` 组织） |
| 影片 | `api.php/vod/get_class` / `get_area` / `get_year` | 筛选器选项 | — |
| 影片 | `api.php/vod/suggest` | 搜索联想词 | — |
| 影片 | `api.php/vod/digg` | 顶/踩（点赞） | 依赖 Cookie 30s 防重，已补 IP 限流 |
| 认证 | `api.php/auth/me` | 获取当前登录态 | 未登录返回 `code: 1` 且 `info.is_login: 0` |
| 用户 | `api.php/user/login` / `register` / `logout` | Cookie 登录/注册/登出 | **注意**：`user/login` 未接入 `verify` 图形验证码；若站点开启登录验证码，需改用 `auth/jwt` 或补充 `verify` 校验 |
| 收藏 | `api.php/user/get_ulog` / `add_ulog` / `del_ulog` / `get_favorites_status` | 收藏夹读写 | **`del_ulog` 删除必须传记录主键 `ulog_id`**（不能传 `vod_id`） |
| 进度 | `api.php/ulog/progress` / `get_progress` / `continue_list` / `delete_progress` / `merge` | 云端续播与登录合并 | 播放时每 10~15 秒节流上报；未登录降级 `localStorage`，登录后调用 `merge` 合并 |

### 2.3 新增后端扩展接口（`origin/feat/seerr-web-frontend`）

#### （1）短剧信息流接口：`GET/POST /api.php/vod/get_short_feed`
位置：`application/api/controller/Vod.php`

- **入参**：
  - `type_ids`：可选，逗号分隔的整型分类 ID（匹配 `type_id|type_id_1`）；不传或为空时返回全站可播影片（前端空分类兜底依赖此行为）。
  - `offset`：起始偏移，`>= 0`，默认 `0`。
  - `limit`：每页条数，`1..30`，默认 `10`。
  - `orderby`：`time`（默认）| `hits` | `score` | `rand`。
  - `seed`：仅 `orderby=rand` 生效，使用 `CRC32(CONCAT(vod_id, '-', seed))` 确定性随机排序，防止分页拉取出现重复剧目。
- **返回字段（`info.rows[]`）**：
  - `vod_id`, `vod_name`, `vod_sub`, `vod_pic`, `vod_pic_slide`, `vod_blurb`, `vod_remarks`, `vod_score`, `vod_year`, `vod_area`, `vod_class`, `vod_up`, `type_id`, `total_episodes`, `locked`（`0|1`）, `first_episode`（`{ sid, nid, name, from, url } | null`）。
- **直链与权限硬性约束**：
  - **直链过滤**：通过 `mac_play_list()` 解析，剔除 `iframe`、`link`、`swf` 及 `vodplayer` 配置中 `ps == '1'` 或 `parse` 非空的解析源，仅保留 `http(s)` 的 `.m3u8` / `.mp4` 直链。
  - **权限隔离（`isVodPlayLocked`）**：当 `vod_points_play > 0`、`vod_pwd_play` 非空或分类属于 VIP 独占（`mac_get_vip_exclusive_type_ids()`）时，强制置 `locked: 1` 且 `first_episode: null`，**绝不下发播放地址**。

#### （2）防 SSRF 清单代理：`GET /api.php/vod/proxy_m3u8`
位置：`application/api/controller/Vod.php`

- **入参**：仅接受正整数 `(vod_id, sid, nid)`，**严禁接受任意 URL 参数**。
- **安全机制**：
  1. 校验 `vod_status == 1` 与 `isVodPlayLocked()`（受限返回 `403`）。
  2. 从数据库 `mac_play_list()` 解析目标集数地址，校验为 `http(s)` `.m3u8`。
  3. 对目标 Host（及最多 3 跳重定向目标）进行 DNS 解析并校验 `FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE`，拦截内网、回环及保留 IP（防 SSRF）。
  4. 请求超时 `8s`、响应体上限 `2MB`；将清单内相对路径 URI 重写为绝对 URL（`.ts` 分片保持直连，不经 PHP 中转带宽），输出 `Content-Type: application/vnd.apple.mpegurl; charset=utf-8`。

#### （3）限流与可选 CORS
- `Vod::digg`：接入 `SlidingWindowIpLimiter::checkHit($ip, 'vod_digg', 60, 30, 'vod_digg_rl')`，超限返回 `code: 1429`。
- `Base::applyCorsHeaders()`：仅当配置白名单命中请求 `HTTP_ORIGIN` 时输出 `Access-Control-Allow-*` 头并对 `OPTIONS` 返回 `204`。

---

## 3. 自定义前端（`web/`）架构与三端规范

### 3.1 技术栈与目录结构
- **技术栈**：React 19 + TypeScript + Vite 6 + React Router v7 + Tailwind CSS v4 + TanStack Query v5 + Zustand v5 + `xgplayer` / `xgplayer-hls` + `Swiper 11` + `lucide-react`。
- **核心目录**：
  - `web/src/api/`：`cmsApi.ts`（真实 MacCMS 接口）、`mockApi.ts` / `mockData.ts`（内置演示数据与公开流）、`index.ts`（按 `VITE_DATA_MODE` 切换）。
  - `web/src/stores/useAppStore.ts`：TV 模式状态、全局声音解锁态、登录用户信息、本地进度/收藏兜底、最近搜索。
  - `web/src/hooks/useTvNavigation.ts`：TV 方向键空间焦点导航（监听 `ArrowUp/Down/Left/Right`、`Enter`、`Escape/Backspace`，驱动 `[data-focusable="true"]` 焦点环与平滑滚动）。
  - `web/src/components/layout/AppShell.tsx`：PC/TV 左侧导航栏 + 手机端顶部/底部 Tab 栏（发现 / 剧场 / 片库 / 搜索 / 我的，剧场页采用黑底安全区适配）。
  - `web/src/components/common/`：`HeroBanner.tsx`、`MediaSlider.tsx`、`TitleCard.tsx`（暗色影院卡片与轨道，不含 Seerr 品牌 Logo）。
  - `web/src/components/player/CinemaPlayer.tsx`：横屏影院播放器。
  - `web/src/components/shortdrama/`：`ShortVideoSwiper.tsx`、`EpisodeDrawer.tsx`、`sourceUtils.ts`、`formatUtils.ts`。

### 3.2 页面路由表
| 路由 | 页面组件 | 核心职责 |
| --- | --- | --- |
| `/` | `DiscoveryPage` | Seerr 风发现大厅：Hero 横幅、继续观看、推荐、热门、各分类海报轨道（短剧类直通 `/theater/:id`）。 |
| `/feed` | `FeedPage` | 手机端「剧场」主入口：顶部 `推荐 \| 剧场` 嵌套横滑 Tab；推荐流上下滑**换剧**，广场提供 3 列热门/最新/高分榜单。 |
| `/theater/:id` | `TheaterPage` | 沉浸式单剧剧场：上下滑**换集**、顶部悬浮选集信息、播完自动下一集、尾集大结局推荐卡、底部 `EpisodeDrawer`（支持 `1-30`/`31-60` 分段与切线）。 |
| `/browse` | `BrowsePage` | 多维筛选（分类、类型、地区、年份、排序）与无限加载。 |
| `/search` | `SearchPage` | 防抖联想词 + 最近搜索 + 结果网格。 |
| `/vod/:id` | `VodDetailPage` | 渐变头图、评分简介、播放/续播、收藏/点赞、选集网格（短剧类主按钮直进 `/theater/:id`）。 |
| `/play/:id/:sid?/:nid?` | `PlayPage` | 横屏影院播放：多源切换、选集、倍速、10s 节流进度同步、TV 遥控器快进与切集。 |
| `/profile`、`/login` | `ProfilePage` / `LoginPage` | Cookie 登录/注册、登录合并本地进度、继续观看、我的收藏、TV 模式开关。 |

### 3.3 TV 模式与兼容构建
- 启用方式：URL 参数 `?tv=1`、个人中心手动开关，或安卓 WebView 壳注入 `window.__TV_MODE__ = true`。
- 构建兼容：`web/vite.config.ts` 已设置 `build.target: ['es2019', 'chrome79', 'safari13']`，兼顾老旧电视 WebView 内核。

---

## 4. 播放器与移动端沉浸交互避坑清单

本节沉淀了 `web/` 对接 `xgplayer`、`Swiper` 与移动端浏览器实测中已验证的关键约束，后续改动不得回退：

1. **单实例复用与 Safari 切源安全**：
   - `ShortVideoSwiper` 整个列表仅维护**一个** `xgplayer` 实例，滑屏时切流复用，以保留浏览器自动播放授权并控制内存。
   - 从 HLS（`ManagedMediaSource`）切回 MP4 前必须先置 `video.srcObject = null` 再赋值 `video.src`。
   - 切流时使用 `isSwitchingStreamRef` 标记，避免程序性 `video.pause()` 闪现暂停大图标。
2. **iOS Safari 原生 HLS 兜底**：
   - iPhone Safari 不支持 MSE 时自动降级原生 `<video>` 播放 `.m3u8`。
3. **防重复的 `proxy_m3u8` 降级**：
   - `xgplayer-hls` 报错会同步触发 `HlsPlugin.EVENT.ERROR` 与 `catch`，必须使用单次错误锁 + 递增序列号 + `proxyUrl !== url` 判断，防止 `mock` 模式或代理切换期间闪现错误遮罩或重复请求。
4. **CORS 安全预加载**：
   - 禁止使用无 `crossOrigin="anonymous"` 的 `<link rel="prefetch">` 预加载 HLS 清单（会污染 Chrome HTTP 缓存导致后续 XHR 缺 `Access-Control-Allow-Origin` 报错）。
   - 现改为带 `AbortController` 的 `fetch(..., { mode: 'cors' })`，并跳过 `#EXT-X-BYTERANGE` 切片，避免整包拉取大文件。
5. **嵌套 Swiper 与手势防冲突**：
   - 底部可拖拽进度条必须带 `swiper-no-swiping`，防止外层横向 Tab `Swiper` 抢占指针事件导致视频永久暂停。
   - 外层 `isTabSwiping` 状态须同时在 `onTouchEnd`、`onTransitionEnd` 与兜底定时器清理（取消横滑不会触发 `onTransitionEnd`）。
   - 长按 `2.0x` 倍速必须监听 `window` 级 `pointerup` / `pointercancel` / `blur`，防止手指滑出播放器区域松手后永久锁定 2 倍速。
6. **分页与切集状态隔离**：
   - 无限滚动追加数据时（`slides.length` 增长）严禁重置当前 `activeIndex`（由 `shouldSyncInitialIndex()` 约束，并有 `web/tests/shortdrama.test.ts` 回归覆盖）。
   - `TheaterPage` 跳转新集数时必须清零旧 `resolvedStartTime`，仅在同一集切源时继承当前播放秒数。
7. **无数据分类兜底**：
   - `cmsApi.getShortFeed()` 若显式传入 `type_ids: ''`，不得回填环境变量默认值；当配置的短剧分类在真实 CMS 库内返回 0 条时，前端自动回退全站可直连视频流。

---

## 5. 环境变量、联调测试与同域部署

### 5.1 环境变量（`web/.env.example`）
| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_DATA_MODE` | `mock` | `mock`（内置演示数据）或 `cms`（对接 MacCMS10） |
| `VITE_CMS_API_BASE` | `/api.php` | MacCMS10 API 基础路径 |
| `VITE_CMS_PROXY_TARGET` | `http://localhost:8000` | `pnpm dev` 时 `/api.php` 代理目标 |
| `VITE_BASE_PATH` | `/` | 构建基础路径；同域部署到 `/app/` 时设为 `/app/` |
| `VITE_SHORT_DRAMA_TYPE_IDS` | `5` | 后台短剧分类 ID（逗号分隔） |

> 注意：本地环境的 `web/.env.production` 属于环境私有配置，**禁止提交到代码库**。

### 5.2 常用开发与验证命令
```bash
cd web

# 1. Mock 模式本地开发
pnpm dev

# 2. 对接真实 MacCMS10 后端联调
VITE_DATA_MODE=cms VITE_CMS_PROXY_TARGET=http://你的MacCMS域名 pnpm dev

# 3. 类型检查、单元测试与生产构建
pnpm typecheck
node --test tests/shortdrama.test.ts
VITE_DATA_MODE=cms VITE_BASE_PATH=/app/ pnpm build
```

### 5.3 同域部署要点
- 完整 Nginx 配置（`/app/` SPA `try_files` 回退、`/api.php` 与 `/upload/` 优先直通、HTTPS 混合内容说明及可选 `.ts` 防盗链主机白名单 `proxy_pass`）见 `feat/seerr-web-frontend` 分支下的 `docs/seerr-web-nginx-deploy.md`。

---

## 6. Agent 协作规范与安全红线

1. **互不侵入**：修改 `web/` 不得改动 `template/` 下的 Twig 主题契约与原有前台模板；修改 `application/api/controller/` 不得破坏后台与老主题既有字段。
2. **安全红线**：
   - 严禁给 `proxy_m3u8` 增加任意 `url` 入参或放开私网 IP 校验；
   - 严禁在 `get_short_feed` 中绕过 `isVodPlayLocked()` 下发收费/密码/VIP 独占资源播放地址；
   - `CORS` 白名单禁止默认设为 `*` 并同时允许凭证。
3. **交付前必检**：改动 `web/` 后必须跑通 `pnpm typecheck`、`node --test tests/shortdrama.test.ts` 与 `pnpm build`；若涉及 `/feed` 或 `/theater` 手势与播放器逻辑，需在手机视口（如 `390x844`）复测滑剧、滑集、进度拖拽与错误降级链路。
