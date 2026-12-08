# 开源播放前端调研（手机 + PC）

核对日期：2026-12-08。星标、许可证、最近推送来自当天的 GitHub REST API。表里的「最近推送」是仓库的 `pushed_at`，包含非默认分支；正文里点名的提交是在默认分支上抽查的。播放格式和界面以各仓库 README、`package.json`、许可证文件为准。下面的链接都在当天打开过（GitHub 仓库返回 200，或 API 能读到该仓库）。星标以后会变。

这篇只比较公开前端。没有改 `template/shortdrama`，没有改 Mini 部署，也没有配置采集源。

## 我们现在站在哪

`template/shortdrama` 是手机宽度的短剧主题：首页、分类、播放、搜索、排行、专题走这套皮；会员购买、积分、订单等页仍读 `template/default`，塞进同一列手机布局。播放页在进播放器之前就做了门槛（登录、会员、充值、积分解锁），通过之后才输出苹果CMS 的 `{$player_data}{$player_js}`。剧集、下一集、收藏在主题里。CMS 不转码，线路是远程 m3u8 / mp4。

仓库里实际在播的壳是：

- `static/player/videojs`：打包文件头写的是 **Video.js 7.4.1**
- `static/player/dplayer`：DPlayer，旁边带了 hls.js、dash.js、flv.js

所以「换前端」要先分清三件事：换整站、换播放器组件、还是以后另做 App。会员和积分在主题和 CMS 里，播放器项目里通常没有。

## 建议（保留 / 延伸 / 替换）

### 1. 保留 shortdrama（Keep）

短剧站该留的是这层壳：登录、会员、积分、选集、下一集、收藏，以及苹果CMS 的播放地址。这些开源播放器都不提供。现有 iframe 已经能播远程 m3u8 / mp4。

留下的代价在播放器版本，不在主题。Video.js 7.4.1 和上游现在的 v10 不是同一套文件；DPlayer 的 GitHub Release 停在 v1.27.0（2022-08-16），2026 年 master 上还有零星修复，但没有新的正式包。继续用这套壳可以播，不适合再往上面叠新的播放器功能。

### 2. 只换播放器，主题不动（Extend，优先做这个）

两条都只替换 `static/player` 里的壳，门槛仍放在播放页进播放器之前。都能直接吃远程 m3u8 / mp4。都没有会员、积分接口。

**优先看 Video.js 10**（<https://github.com/videojs/video.js>，文档 <https://videojs.org>）。

- 许可证 Apache-2.0，和苹果CMS 同一族，适合放进主题再分发（保留 NOTICE）。
- 2026-12-05 发布 `video.js@10.8.0`。Plyr、Vidstack、Media Chrome 的 README 都写明：新项目用 Video.js 10，它们自己只做安全维护。
- 普通 MP4 走浏览器原生 `<video>`。HLS 用适配器 `@videojs/hlsjs-video`，DASH 用 `@videojs/dash-video`，另一条自适应路径是 `@videojs/shaka-video`。`@videojs/cdn`（当前包版本 10.8.0）提供无构建步骤的 script 包，文档示例是 jsDelivr 上的 `video.js` 加 `media/hlsjs-video.js`。仓库里另有 HLS / DASH 沙箱和 DRM/EME 的端到端测试（`apps/e2e/suites/drm`）。
- 现有播放页已经是「一个地址丢进 iframe」。换成 v10 是换这个 iframe，不是重写短剧主题。

接入时单独算这几件：v10 不是把 `video.min.js` 换成同名文件；弹幕插件是按 Video.js 7 的 `registerPlugin` 写的，要重接；核心团队不收外部 PR，主题上的补丁留在我们自己的壳里。手机上的竖屏底栏、选集抽屉继续由 shortdrama 画，不要指望播放器皮肤变成短剧信息流。

**手机手势、弹幕、弱网 HLS 更重要时，看 xgplayer**（<https://github.com/bytedance/xgplayer>，文档 <https://h5player.bytedance.com/en/>）。MIT。字节维护，2026-10-29 发布 v3.0.27，2026-12-02 仍有提交。仓库里有独立包：`xgplayer-hls`、`xgplayer-hls.js`、`xgplayer-flv`、`xgplayer-dash`、`xgplayer-mp4`、`xgplayer-shaka`，另有弹幕和字幕。`xgplayer-shaka` 只说明可以接到 Shaka，不是已经验过的一键 DRM。体积和概念比 ArtPlayer 大。同样没有会员接口，适合替换 iframe，不适合替换主题。

**ArtPlayer 是更轻的备选**（<https://github.com/zhw2590582/ArtPlayer>，文档 <https://artplayer.org>，API <https://artplayer.org/document>）。MIT。中文文档完整，插件里能看到 `artplayer-plugin-hls-control`、`artplayer-plugin-dash-control`、`artplayer-plugin-danmuku`，另有字幕、缩略图、Chromecast、VAST。没有看到 DRM 插件。GitHub Release 最新标签是 5.4.0（2026-03-13），master 的 `package.json` 版本号是 6.1.0，最近推送 2026-10-21。接远程地址的写法和现在的 DPlayer 壳最接近。活跃度低于 xgplayer 和 Video.js 10。

不要把新工作放在 DPlayer 上。它仍能播 HLS / DASH / FLV / MP4，也有弹幕，但是正式发布停在 2022 年。

加密流（Widevine 这一类）现在的短剧线路用不上。真要做 DRM，再单独立项看 Shaka Player，不要为了这个换掉主题。

### 3. 不要换成另一套站（Replace）

Jellyfin Web、PeerTube、MediaCMS、Streama 都是自己的用户、自己的片库、自己的转码或入库流程。许可证是 GPL 或 AGPL 的那几个，也不能当成 Apache 主题里的一个组件拷进去。它们对不上苹果CMS 的播放地址、会员组和积分。

只有产品目标改成「自己托管媒体库 / 自己上传再转码」时，才把它们当整站候选。那时是换 CMS，不是换 shortdrama。

IPTVnator 是这份名单里最接近「直接播远程 m3u8」的独立应用（桌面、PWA、实验性电视端），界面是直播列表加影视海报，不是竖滑短剧，也没有积分。可以当桌面/电视客户端的参考，不能替换这个主题。

以后若做手机 App，播放内核用 Android 的 Media3（ExoPlayer）或 React Native 的 `react-native-video`，账号和付费仍调现有用户接口。那是新客户端，不是这条 Web 主题的替代品。

## 三类分别是什么

| 类别 | 含义 | 和短剧站的关系 |
| --- | --- | --- |
| 播放器组件 | 嵌进网页的 UI 或控件 | 能替换 iframe，接远程 m3u8/mp4 |
| 播放引擎 | 负责解 HLS/DASH/DRM，几乎没有站 | 给上面的组件当内核 |
| 整站 / 媒体库 | 自带后端、账号、片库 | 替换 CMS，接不上现有播放地址 |
| 独立 App | Android、iOS、桌面、电视 | 另做客户端时再看 |

## 对照表

星标与最近推送均为 2026-12-08 的 GitHub 数据。

| 项目 | 类别 | 协议 | 星标 | 最近推送 | 播放 | 界面 | 接苹果CMS 地址 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Video.js 10 | 播放器组件 | Apache-2.0 | 40,297 | 2026-12-08 | MP4、HLS、DASH，另有 EME 测试 | 播放器皮肤 | 能，换 iframe |
| xgplayer | 播放器组件 | MIT | 9,321 | 2026-12-02 | MP4、HLS、FLV、DASH，带 Shaka 包 | 播放器，含弹幕 | 能，换 iframe |
| ArtPlayer | 播放器组件 | MIT | 4,192 | 2026-10-21 | MP4、HLS、DASH、弹幕 | 播放器 | 能，换 iframe |
| DPlayer | 播放器组件 | MIT | 16,563 | 2026-11-05 | MP4、HLS、FLV、DASH、WebTorrent | 弹幕播放器 | 现在就在用；不宜再投入 |
| Plyr | 播放器组件 | MIT | 29,961 | 2026-12-01 | MP4、YouTube/Vimeo、HLS、DASH | 轻量播放器 | 能播，项目已弃新功能 |
| Vidstack | 播放器组件 | MIT | 3,733 | 2026-10-07 | 网页音视频组件 | 可拼皮肤 | 维护到 2028-01 的安全补丁 |
| Media Chrome | 播放器控件 | MIT | 2,776 | 2026-11-12 | 不解码，套在 `<video>` / hls.js 上 | 控件 | 能做自定义控制条 |
| Clappr | 播放器组件 | BSD-3-Clause | 7,550 | 2026-12-06 | MP4；HLS、DASH 为外挂包 | 传统播放器 | 能，要自己装播放模块 |
| MediaElement | 播放器组件 | MIT | 8,298 | 2026-11-30 | MP4、WebM、HLS、DASH 等 | 传统播放器 | 能 |
| Fluid Player | 播放器组件 | MIT | 961 | 2026-12-07 | MP4、HLS、VAST 广告 | 广告向播放器 | 能播，产品重心不是短剧 |
| hls.js | 引擎 | Apache-2.0 | 17,084 | 2026-12-08 | HLS/m3u8 | 无 UI | 现在的 DPlayer 壳已经带一份旧包 |
| Shaka Player | 引擎 | Apache-2.0 | 8,293 | 2026-12-07 | DASH、HLS、EME 加密流 | 演示 UI | 要 DRM 时再接 |
| dash.js | 引擎 | BSD | 5,557 | 2026-12-06 | DASH | 参考播放器 | 只在需要 DASH 时 |
| Jellyfin Web | 整站 | GPL-2.0-or-later | 4,034 | 2026-12-07 | 依赖 Jellyfin 服务端转码/HLS | 媒体库门户 | 不能 |
| PeerTube | 整站 | AGPL-3.0 | 15,470 | 2026-12-07 | 站内 HLS，浏览器 P2P | 传统视频站 | 不能 |
| MediaCMS | 整站 | AGPL-3.0 | 5,206 | 2026-12-05 | 上传后转码为 HLS，播放器用 Video.js | YouTube 式门户 | 不能 |
| Streama | 整站 | MIT | 9,827 | 2026-11-12 | 服务器上的片库 | 旧式 Netflix 门户 | 不能 |
| IPTVnator | App | MIT | 7,969 | 2026-12-08 | 远程 M3U/m3u8，内置 hls.js、Shaka、Video.js 8 | IPTV + 影视 | 能播地址，不是主题 |
| Media3 / ExoPlayer | App 内核 | Apache-2.0 | 3,110 | 2026-12-07 | HLS、DASH、加密流 | 无站 | App 里直接播 URL |
| react-native-video | App 内核 | MIT | 7,768 | 2026-12-07 | 原生 HLS/MP4 | `<Video>` 组件 | App 里直接播 URL |
| Better Player | App 内核 | Apache-2.0 | 1,060 | 2026-11-22 | HLS、DASH、Widevine、FairPlay | Flutter 播放器 | App 内核，不是网页主题 |
| NOVA Video Player | App | Apache-2.0 | 4,870 | 2026-12-07 | 本地/局域网文件，ffmpeg | Android / 电视播放器 | 不接 CMS |
| VLC Android | App | GPL-2.0 | 4,203 | 2026-12-02 | 几乎所有封装 | 系统播放器 | 协议不适合嵌进主题 |
| Jellyfin Android TV | App | GPL-2.0 | 4,790 | 2026-12-07 | 只接 Jellyfin 服务器 | 电视客户端 | 不能 |

## 播放器组件

### Video.js 10

现代网页播放器框架，同时提供 HTML 自定义元素和 React 组件。v8 已挪到 [videojs/videojs-v8](https://github.com/videojs/videojs-v8)。

- 平台：手机网页、桌面网页。仓库里有 React Native 示例目录，那是实验/配套，不是本仓库现在该走的 App 路线。
- 技术栈：TypeScript monorepo。UI 用 `@videojs/html` 或 `@videojs/react`。播放适配器分开安装。浏览器免构建包是 `@videojs/cdn`。
- 许可证：Apache-2.0（仓库 `LICENSE` 文件头；GitHub 许可证字段显示 NOASSERTION）。
- 仓库：<https://github.com/videojs/video.js>
- 文档：<https://videojs.org> ，HTML 文档 <https://videojs.org/docs/framework/html> ，从 Plyr 迁移 <https://videojs.org/docs/framework/html/guides/migrate-from-plyr>
- 星标 / 活动：40,297；最近推送 2026-12-08；最新 Release `video.js@10.8.0`（2026-12-05）。
- 播放：MP4 原生；HLS、DASH、Shaka 为适配器。仓库含 DRM/EME 端到端测试。不是单一 `video.min.js` 包打天下。
- 界面：播放器皮肤，可换成自己的控件。不是竖滑短剧，也不是片库门户。
- 账号 / 会员 / 积分：没有。
- 接入：高。播放页继续输出地址，iframe 改去加载 `@videojs/cdn` 和 `media/hlsjs-video.js`。会员门槛留在主题。
- 优点：和当前 Video.js 壳是同一产品线；Apache-2.0；Plyr / Vidstack / Media Chrome 都在把新人往这里送；CDN 包可以不引入 React 构建。
- 缺点：和 7.4.1 不兼容，弹幕要重写；核心团队不合并外部 PR；皮肤再好看也变不出短剧信息流。

### xgplayer

字节跳动的网页播放器，插件拆开，README 强调省流量的解析器。

- 平台：手机网页、桌面网页。
- 技术栈：JavaScript 插件播放器。包包括 `xgplayer-hls`、`xgplayer-hls.js`、`xgplayer-flv`、`xgplayer-flv.js`、`xgplayer-dash`、`xgplayer-mp4`、`xgplayer-shaka`、字幕、弹幕、投屏、广告。
- 许可证：MIT。
- 仓库：<https://github.com/bytedance/xgplayer>
- 文档：<https://h5player.bytedance.com/en/>
- 星标 / 活动：9,321；最近推送 2026-12-02；最新 Release v3.0.27（2026-10-29）。2026-11 至 12 月的提交包括弹幕绘制、FLV 换源、字幕。
- 播放：MP4、HLS、FLV、DASH。Shaka 包留作加密或自适应的后路，本次没有把它当成已经验过的 DRM 产品。
- 界面：完整播放器，含弹幕。不是短剧竖滑信息流，也不是门户。
- 账号 / 会员 / 积分：没有。
- 接入：高。一个容器加一个远程地址，和现在的播放器壳同形。
- 优点：维护频率高；移动端和弱网 HLS 是它的主场；MIT，可放进 Apache 项目（保留版权声明）。
- 缺点：概念多，只播 mp4/m3u8 会觉得重；中文站若只要一个小 API，ArtPlayer 更省事；没有积分和选集。

### ArtPlayer

面向网页的 HTML5 播放器，插件和图层比较细，中文文档可以直接给主题开发看。

- 平台：手机网页、桌面网页。
- 技术栈：JavaScript。HLS、DASH、弹幕都是独立插件（`artplayer-plugin-hls-control`、`artplayer-plugin-dash-control`、`artplayer-plugin-danmuku`）。另有字幕、缩略图、画中画、Chromecast、VAST。
- 许可证：MIT。
- 仓库：<https://github.com/zhw2590582/ArtPlayer>
- 文档：<https://artplayer.org> ，<https://artplayer.org/document>
- 星标 / 活动：4,192；最近推送 2026-10-21。Release 标签 5.4.0 发布于 2026-03-13；master `package.json` 写的是 6.1.0。引用时固定一个版本，不要混用标签和 master。
- 播放：原生 MP4；HLS、DASH 走插件。插件列表里没有 DRM。
- 界面：播放器。图层适合加自己的暂停广告或提示，不适合拿来做会员系统。
- 账号 / 会员 / 积分：没有。
- 接入：高。和现有「URL 丢进播放器」的 PHP 壳最像。
- 优点：中文文档；弹幕插件现成；MIT；体积和 API 比 xgplayer、Video.js 10 都小。
- 缺点：星标和维护强度都弱于 Video.js 10 和 xgplayer；Release 落后 master；没有加密流。

### DPlayer

弹幕播放器。本仓库 `static/player/dplayer` 就是它。

- 平台：手机网页、桌面网页。
- 技术栈：HTML5。README 写明 HLS（hls.js）、FLV（flv.js）、MPEG-DASH（dash.js）、WebTorrent，以及 MP4 / WebM / Ogg。
- 许可证：MIT。
- 仓库：<https://github.com/DIYgod/DPlayer> （`MoePlayer/DPlayer` 会指到这里）
- 星标 / 活动：16,563；最近推送 2026-11-05（销毁后仍触发回调、切换清晰度时 hls 实例泄漏）。最新 Release v1.27.0 发布于 2022-08-16。
- 播放：见上。没有 DRM。
- 界面：弹幕播放器。不是竖滑信息流，也不是门户。
- 账号 / 会员 / 积分：没有。
- 接入：已经接上。
- 优点：主题和后台播放器代码已经认得它；弹幕模型简单。
- 缺点：正式包四年没有更新。2026 年的修复留在 master，没有发布。新的手势、清晰度、无障碍不要再投资在这上面。

### Plyr

轻量、强调无障碍的 HTML5 / YouTube / Vimeo 播放器。

- 平台：手机网页、桌面网页。
- 技术栈：原生 JavaScript。流媒体通过 hls.js、Shaka、dash.js 集成，README 有对应示例。
- 许可证：MIT。
- 仓库：<https://github.com/sampotts/plyr>
- 文档：<https://plyr.io>
- 星标 / 活动：29,961；最近推送 2026-12-01，内容是依赖更新和文档站改用 Video.js 10。最新 Release v3.8.5（2026-10-06）。
- 播放：MP4、YouTube、Vimeo、HLS、DASH。DRM 不是它的产品点。
- 界面：干净的控制条。不是短剧信息流。
- 账号 / 会员 / 积分：没有。
- 接入：技术上能播远程文件。README 写明已弃用，只收安全更新，新项目用 Video.js 10。
- 优点：API 小，自定义标记方便。
- 缺点：作者已经停掉功能开发。现在新接它，等于接一条不再演进的边路。

### Vidstack Player

Plyr 3 和 Vime 5 之后的那套可组合播放器组件（React、Vue、Svelte、Web Components 等）。

- 平台：手机网页、桌面网页。
- 技术栈：Web Components / 各框架绑定。
- 许可证：MIT。
- 仓库：<https://github.com/vidstack/player>
- 文档：<https://vidstack.io>
- 星标 / 活动：3,733；最近推送 2026-10-07。没有 GitHub Latest Release。README 写明 1.x 只合并安全补丁，收到 2028 年 1 月，功能开发转到 Video.js 10。
- 播放：以现有 1.x 为准。本次没有再逐项重测格式；迁移文档在 Video.js 网站。
- 界面：组件级皮肤，能做成很轻的控制条，也可以做成完整播放器。不是片库，也不是短剧信息流。
- 账号 / 会员 / 积分：没有。
- 接入：能嵌远程地址，但新项目按其自己的 README 不该再选它。
- 优点：皮肤和状态拆得细，做过自定义短视频控制条的人会觉得熟。
- 缺点：进入安全维护。和 Media Chrome、Plyr 一起被 Video.js 10 接棒。

### Media Chrome

播放器「控件套装」，不是解码器。用自定义元素画进度、音量、字幕，套在 `<video>` 或 hls.js 上。

- 平台：手机网页、桌面网页。
- 技术栈：Web Components。2026-11-12 发布 4.19.5。
- 许可证：MIT。
- 仓库：<https://github.com/muxinc/media-chrome>
- 文档：<https://www.media-chrome.org/>
- 星标 / 活动：2,776；最近推送 2026-11-12。
- 播放：自己不播流。README 写明兼容 `<video>`、`<audio>` 和 hls.js 等。
- 界面：只有控件。竖滑信息流的按钮可以拿它拼，列表本身要自己写。
- 账号 / 会员 / 积分：没有。
- 接入：适合「原生 video + hls.js + 自己的短剧底栏」。README 同时建议新项目改用 Video.js 10（v10 吸收了这套 HTML 控件思路）。
- 优点：控制条和内核分开，短剧 UI 不容易和播放器皮肤打架。
- 缺点：还要自己接 hls.js、错误、清晰度。团队的新功能在 Video.js 10。若目标只是稳定播 m3u8，直接用 Video.js 10 的 CDN 包更少零件。

### Clappr

插件式 HTML5 播放器，源自 Globo。

- 平台：手机网页、桌面网页。
- 技术栈：JavaScript。HLS 在 `@clappr/hlsjs-playback`（不再内置 hls.js），DASH 在 `dash-shaka-playback`（走 Shaka，不再内置 shaka-player）。
- 许可证：BSD-3-Clause。
- 仓库：<https://github.com/clappr/clappr>
- 星标 / 活动：7,550；最近推送 2026-12-06；Release `@clappr/player@0.14.11`（2026-11-26）。
- 播放：渐进 MP4 在核心里；HLS、DASH 要另装模块。
- 界面：传统播放器。
- 账号 / 会员 / 积分：没有。
- 接入：能。中文短剧主题里没有现成例子，接入成本高于 ArtPlayer。
- 优点：BSD；2026 年仍在修并发布。
- 缺点：默认不带 HLS；社区和文档以葡语/英语播放器圈子为主，和当前 PHP 主题的距离比 xgplayer、ArtPlayer 远。

### MediaElement.js

老牌 HTML5 音视频播放器，用渲染器插件补浏览器差不齐的格式。

- 平台：手机网页、桌面网页。
- 技术栈：JavaScript。项目说明覆盖 MP4、WebM、MP3，以及 HLS、DASH、YouTube 等插件源。
- 许可证：MIT。
- 仓库：<https://github.com/mediaelement/mediaelement>
- 星标 / 活动：8,298；最近推送 2026-11-30。最新 Release 7.1.0 发布于 2025-11-12，2026 年的修复还在 master。
- 播放：见上。DRM 不是卖点。
- 界面：传统控制条。
- 账号 / 会员 / 积分：没有。
- 接入：能播远程渐进文件和 HLS 插件。短剧竖屏没有现成皮肤。
- 优点：MIT；浏览器兼容这个历史包袱它已经扛过一轮。
- 缺点：发布节奏慢；新主题没有理由绕过 Video.js 10 或 xgplayer 来用它。

### Fluid Player 与 OpenPlayerJS

两个都在维护，产品重心是贴片广告，不是短剧。

Fluid Player：<https://github.com/fluid-player/fluid-player> 。MIT。961 星。最近推送 2026-12-07。Release v3.61.0（2026-10-21）。MP4、HLS、VAST。没有会员。能播远程地址。近期提交大量是端到端测试。短剧站不卖 VAST 的话，收益很小。

OpenPlayerJS：<https://github.com/openplayerjs/openplayerjs> 。MIT。650 星。最近推送 2026-12-07，抽查到的提交是依赖升级。定位是带 VAST/VMAP 的轻量 HTML5 播放器。同样能播，同样不是短剧 UI。

### react-player

React 里的一个 `<ReactPlayer>`，把文件地址和 YouTube、Vimeo 等包进同一组件。

- 平台：桌面网页、手机网页，前提是页面已经是 React。
- 技术栈：React。MIT。
- 仓库：<https://github.com/cookpete/react-player>
- 星标 / 活动：10,299；最近推送 2026-10-03。
- 播放：文件 URL（含常见 mp4）以及多家托管站。不是 DASH/DRM 套件。
- 界面：很薄，皮肤要自己做。
- 账号 / 会员 / 积分：没有。
- 接入：当前主题是 ThinkPHP 模板，不是 React。除非播放页整页重写，否则用不上。
- 优点：React 页面里接一个地址很快。
- 缺点：和现有 iframe 壳不在一个技术栈。

## 播放引擎

这些没有站，也没有会员。短剧 UI 仍要自己写，或者交给上面的组件。

### hls.js

在支持 MSE 的浏览器里播 HLS。Safari 上通常继续用原生 HLS。

- 许可证：Apache-2.0（仓库 `LICENSE` 文件；GitHub SPDX 字段为 NOASSERTION）。
- 仓库：<https://github.com/video-dev/hls.js>
- 星标 / 活动：17,084；最近推送 2026-12-08；Release v1.7.4（2026-10-28）。
- 播放：HLS/m3u8（MPEG-TS 和 fMP4）。不播渐进 MP4，不做 DASH，本身不是 DRM 层。
- 界面：没有。
- 接入：Video.js 10 的 HLS 适配器和 xgplayer 的 `xgplayer-hls.js` 都坐在它上面。本仓库 DPlayer 目录里已经有一份旧的 `hls.min.js`。升级播放器时不要留两份 hls.js。
- 优点：HLS 事实标准，维护很紧。
- 缺点：只有内核。清晰度按钮、错误重试、手机手势都要上层做。苹果CMS 的多线路故障切换现在在主题脚本里，换内核时要保留那一层。

### Shaka Player

DASH 与 HLS 客户端，用 MSE 和 EME。Google 的 Shaka 项目维护。

- 许可证：Apache-2.0。
- 仓库：<https://github.com/shaka-project/shaka-player>
- 文档：<https://shaka-project.github.io/shaka-player/>
- 星标 / 活动：8,293；最近推送 2026-12-07；Release v5.3.7（2026-12-04）。
- 播放：README 写明 DASH、HLS，以及 Encrypted Media Extensions。另有离线缓存，实验性的 MKV 和 MSF。iOS 上不少格子走系统原生播放。支持矩阵写到 Tizen、webOS、Chromecast。
- 界面：演示页，不是产品 UI。
- 账号 / 会员 / 积分：没有。
- 接入：远程 DASH/HLS 可以挂到 `<video>`。当前短剧线路是未加密 m3u8/mp4，上 Shaka 偏重。IPTVnator 的网页依赖里能看到 `shaka-player`，说明它是被应用内嵌的，不是一个站。
- 优点：加密流和电视浏览器这条线最完整；Apache-2.0。
- 缺点：API 和包体都大于 hls.js；没有短剧皮肤；会员仍得自己做。

### dash.js

DASH Industry Forum 的 DASH 参考客户端。

- 许可证：BSD（仓库 `LICENSE.md` 标题为 BSD License Agreement；GitHub SPDX 为 NOASSERTION）。
- 仓库：<https://github.com/Dash-Industry-Forum/dash.js>
- 星标 / 活动：5,557；最近推送 2026-12-06；Release v5.3.0（2026-11-04）。
- 播放：MPEG-DASH。不负责短剧 UI。
- 接入：只有片源真是 DASH 时才需要。现在的主线路是 m3u8/mp4。
- 优点：DASH 互操作的参考实现，许可宽松。
- 缺点：对当前短剧站没有界面价值。

## 整站和媒体库前端

这一节的项目许可证更严，或者自带整套后端。共同结论：播的是自己的库，不是苹果CMS 播放地址；账号也不是会员组和积分。

### Jellyfin Web

Jellyfin 媒体服务器的官方网页客户端。前端可以单独克隆，运行时对着 Jellyfin 服务器 API，不能对着一串 m3u8 单独跑起来。

- 平台：手机网页、桌面网页。电视和手机另有客户端（见下一节）。
- 技术栈：React。`package.json` 许可证字段为 GPL-2.0-or-later。版本号 master 为 13.0.0；最新 GitHub Release 是 v12.4（2026-10-26）。
- 仓库：<https://github.com/jellyfin/jellyfin-web>
- 产品站：<https://jellyfin.org>
- 星标 / 活动：4,034；最近推送 2026-12-07。
- 播放：由 Jellyfin 服务端决定直连或转码，网页端消费的是服务器的流，不是后台填的播放器地址。
- 界面：传统媒体库（库、继续观看、详情、剧集）。不是竖滑短剧。
- 账号：Jellyfin 用户。没有积分、没有按集扣点。
- 接入：低。要换掉 CMS 和片库模型。GPL-2.0-or-later 不适合剪进 Apache 主题再分发。
- 优点：自建影视库时，网页、Android、Android TV 是一套还在发版的产品。信息架构（继续观看、剧集）值得看，不值得迁数据。
- 缺点：和会员、积分、远程采集地址是两条产品。

相关客户端，同样只接 Jellyfin 服务器：

- Android：<https://github.com/jellyfin/jellyfin-android> ，GPL-2.0，2,906 星，最近推送 2026-12-03。
- Android TV：<https://github.com/jellyfin/jellyfin-androidtv> ，GPL-2.0，4,790 星，最近推送 2026-12-07。
- Findroid（第三方原生 Android 客户端）：<https://github.com/jarnedemeulemeester/findroid> ，GPL-3.0，4,324 星，最近推送 2026-12-07。

### PeerTube

联邦视频站。实例之间用 ActivityPub 互通，浏览器用 P2P 拉流。

- 平台：手机网页、桌面网页。
- 技术栈：Node.js / TypeScript 服务端，自带网页客户端，HLS，浏览器端 P2P。
- 许可证：AGPL-3.0。
- 仓库：<https://github.com/Chocobozzz/PeerTube>
- 产品站：<https://joinpeertube.org/>
- 星标 / 活动：15,470；最近推送 2026-12-07；Release v9.0.0（2026-12-03）。
- 播放：上传到实例后的 HLS。不是把苹果CMS 的远程地址填进去播。
- 界面：频道、视频页、评论，接近 YouTube，不是竖滑短剧。
- 账号：PeerTube 账户。没有积分商城。
- 接入：低。AGPL 还意味着改过的网络服务要向用户提供对应源码，和现在的主题分发方式不是一回事。
- 优点：真在维护的开源视频平台，联邦和 P2P 是它自己的产品，不是播放器皮肤。
- 缺点：替换的是整站和协议，不是播放器。

### MediaCMS

自托管的视频/媒体 CMS。上传、转码、分类、权限、嵌入代码都在这一套里。播放器是它自己改过的 Video.js，自适应走 HLS。

- 平台：手机网页、桌面网页（响应式门户）。
- 技术栈：Django、Celery、React。README 写明多档转码（含 h264/h265/vp9）和 HLS。
- 许可证：AGPL-3.0。
- 仓库：<https://github.com/mediacms-io/mediacms>
- 产品站：<https://mediacms.io> ，演示 <https://demo.mediacms.io>
- 星标 / 活动：5,206；最近推送 2026-12-05；Release v9.9.3（2026-12-05）。
- 播放：站内媒体转成 HLS。模型是上传，不是远程 m3u8 线路。
- 界面：传统视频门户（分类、标签、播放列表、评论、点赞）。不是竖滑短剧。
- 账号：自己的注册、角色和 RBAC。没有苹果CMS 那种按集积分。
- 接入：低。要把它当 CMS 用，就离开苹果CMS。AGPL 同样不适合嵌进当前主题。
- 优点：门户功能全，2026 年 12 月仍在发版；想看「现代 VOD 首页长什么样」可以直接打开演示。
- 缺点：和现有会员、积分、播放地址都不兼容。

### Streama

自托管的「自己的 Netflix」：把已经有的剧和电影文件编进片库再播。

- 平台：桌面网页为主。项目页还链到一个 Android 客户端，那是配套 App，不是这套 PHP 主题能调用的库。
- 技术栈：历史上的 Grails 应用。2026 年仍在发安全向的小版本。
- 许可证：MIT（仓库 `LICENSE.md`）。
- 仓库：<https://github.com/streamaserver/streama>
- 星标 / 活动：9,827；最近推送 2026-11-12，提交说明是 v1.11.3，以及非管理员只能拿到界面需要的设置。
- 播放：服务器上的文件。不是远程 m3u8 列表。
- 界面：传统片库门户，技术栈旧。
- 账号：应用自己的用户。没有积分。
- 接入：低。MIT 让许可比 Jellyfin / PeerTube 宽松，产品模型依然对不上。
- 优点：许可友好；2026 年还在补权限方面的洞。
- 缺点：UI 和框架都老；文档站 `docs.streama-project.com` 在核对当天没有打开，只保留 GitHub 链接。不适合当短剧站的下一套前端。

## 独立 App 和原生内核

网页主题换不了这些。列在这里是因为手机短剧以后若做壳，播放内核就从这一档里选。会员和积分仍然要调苹果CMS 的用户接口，这些项目都不懂那套接口。

### IPTVnator

跨平台 IPTV 播放应用。README 写明它是播放器，不提供、不出售片单。

- 平台：macOS、Windows、Linux 桌面；可自托管的 PWA；实验性的 LG webOS 和三星 Tizen。不是 iOS 原生 App。
- 技术栈：Angular 22、Nx、Electron。网页依赖里能看到 `hls.js@1.7.3`、`shaka-player@5.2.19`、`video.js@8.24.1`（是 Video.js 8，不是 v10）。桌面端可以把播放交给 MPV、VLC 或 IINA。
- 许可证：MIT（仓库 `LICENSE.md` 原文）。名称和标志另有商标声明，fork 不能沿用 IPTVnator 的名字上架。
- 仓库：<https://github.com/4gray/iptvnator>
- 网站：<https://4gray.github.io/iptvnator/>
- 星标 / 活动：7,969；最近推送 2026-12-08。核对当天仍有频道列表和节目单的合并提交。
- 播放：本地或远程 M3U/m3u8，另有 Xtream Codes、Stalker / Ministra。有电影/剧集海报、季、续播。PWA 砍掉了部分桌面能力（XMLTV、内嵌 MPV、下载）。
- 界面：直播列表加影视库，不是竖滑短剧。
- 账号 / 会员 / 积分：没有我们的会员和积分。Xtream 账号是 IPTV 源的登录，不是 CMS 用户。
- 接入：能播远程 m3u8，不能接苹果CMS 的登录、积分和解锁页。
- 优点：桌面和电视端真在维护；播放栈是公开的 hls.js / Shaka / Video.js，和网页站同一类技术。
- 缺点：产品是 IPTV 客户端。拿来替换 shortdrama 会丢掉短剧底栏和会员。

### Media3（ExoPlayer）

Android 上播流的标准库。旧仓库 [google/ExoPlayer](https://github.com/google/ExoPlayer)（21,933 星，Apache-2.0，最近推送 2025-12-23）自己写明代码已迁走。

- 平台：Android，以及基于它的 Android TV。
- 技术栈：Kotlin/Java，Jetpack Media3，播放器是 ExoPlayer。
- 许可证：Apache-2.0。
- 仓库：<https://github.com/androidx/media>
- 文档：<https://developer.android.com/media/media3>
- 星标 / 活动：3,110；最近推送 2026-12-07。星标低是因为迁移时间不长，能力对应的是原来的 ExoPlayer。
- 播放：HLS、DASH、普通文件、加密流都在这个库的职责里。没有站。
- 界面：`PlayerView` 一类控件，没有短剧信息流，也没有会员。
- 接入：App 里把远程 m3u8/mp4 交给 ExoPlayer 即可。网页主题用不到。
- 优点：Apache-2.0；Android 长视频和自适应流的默认选择。
- 缺点：竖滑选集、积分门槛、和 CMS 的会话都要 App 自己写。

### react-native-video

React Native 的 `<Video>`。Android 侧走 ExoPlayer 一系，iOS 侧走 AVPlayer。

- 平台：Android、iOS。桌面不是它的主场。
- 许可证：MIT。
- 仓库：<https://github.com/TheWidlarzGroup/react-native-video>
- 文档：<https://docs.thewidlarzgroup.com/react-native-video/>
- 星标 / 活动：7,768；最近推送 2026-12-07；Release v6.20.0（2026-11-27）。
- 播放：原生 HLS 和普通视频 URL。DRM 要看对应原生模块，不把它写成开箱 Widevine 套件。
- 界面：一个视频组件。短剧上下滑要自己用列表包它。
- 账号 / 会员 / 积分：没有。
- 接入：做 RN App 时，播放地址仍用现在的接口。网页 shortdrama 不用改成 RN。
- 优点：MIT；两端都有人维护；和 Media3 的许可都友好。
- 缺点：没有现成的短剧站，也没有会员。

### Better Player

Flutter 播放器。README 的对照表写了 HLS/DASH、Widevine / FairPlay、字幕，Android 用 Media3 / ExoPlayer，iOS 和 macOS 用 AVPlayer，Web 用 Shaka / HTML5。Release 1.39.0 在 2026-11-22。

- 平台：Android、iOS、Web、macOS、Windows、Linux（README 的平台表）。
- 许可证：Apache-2.0。
- 仓库：<https://github.com/jhomlala/betterplayer>
- 文档：<https://jhomlala.github.io/betterplayer/>
- 星标 / 活动：1,060；最近推送 2026-11-22。fork 数高于星标，因为旧的 better_player 被大量复制过。
- 播放：以 README 表格为准，含 HLS、DASH 和上述 DRM。
- 界面：播放器。GitHub 简介里出现 “vertical video feeds”。README 正文没有独立的竖滑信息流章节，不要把它当成现成短剧 App。
- 账号 / 会员 / 积分：没有。
- 接入：只有决定用 Flutter 做 App 时才相关。不能嵌进当前 PHP 页。
- 优点：Apache-2.0；一份插件覆盖多端；DRM 写进了文档而不是口号。
- 缺点：生态小于 react-native-video 和 Media3；网页短剧站用它要先换整个客户端技术栈。

### NOVA Video Player

Android 和 Android TV 上的开源播放器，源自 Archos Video Player 社区版，核心是 ffmpeg（`aos-avos`），UI 在另外的仓库里，这个仓库是构建入口。

- 平台：Android、Android TV。Google Play 和 F-Droid 都有包装。
- 许可证：Apache-2.0。
- 仓库：<https://github.com/nova-video-player/aos-AVP>
- 星标 / 活动：4,870；最近推送 2026-12-07。
- 播放：本地和网上邻居里的文件，不是 CMS 播放页。
- 界面：文件/媒体库播放器，适合电视。不是短剧信息流。
- 账号 / 会员 / 积分：没有。
- 接入：低。不能把苹果CMS 的选集页装进它。
- 优点：电视端的现成播放器，许可是 Apache-2.0，2026 年 12 月还在改说明和发布。
- 缺点：产品是「播我的文件」，不是「播这个站的会员剧」。

### VLC for Android、Kodi、KSPlayer、Hypnotix

值得知道，不值得拿来换主题。

- VLC Android：<https://github.com/videolan/vlc-android> 。GPL-2.0。4,203 星。最近推送 2026-12-02。Android、Android TV、ChromeOS。格式几乎都播。GPL 播放器嵌进要分发的商业主题会把许可问题带进来。把它当用户本机已经安装的外部播放器即可。
- Kodi：<https://github.com/xbmc/xbmc> 。GPL-2.0。21,600 星。最近推送 2026-12-07。电视和机顶盒上的媒体中心，有自己的插件体系。不是网页，也读不懂积分。
- KSPlayer：<https://github.com/kingslay/KSPlayer> 。GPL-3.0。1,702 星。最近推送 2026-11-25。iOS、macOS、tvOS、visionOS，AVPlayer 加 FFmpeg，README 强调 HDR 和杜比。它是库，不是站。GPL-3.0 和上架闭源 App 的组合要单独做许可判断。
- Hypnotix：<https://github.com/linuxmint/hypnotix> 。`debian/copyright` 写的是 GPL-3+（GitHub 许可证字段为空）。1,791 星。最近推送 2026-11-24。Linux 桌面 IPTV，后端是 MPV。只说明「桌面 IPTV 有开源参考」，和手机短剧站无关。

桌面引擎顺便一提：mpv <https://github.com/mpv-player/mpv> （38,490 星，最近推送 2026-12-06；GitHub 没有识别出 SPDX，引用前看仓库版权文件）和 IINA <https://github.com/iina/iina> （GPL-3.0，47,467 星，最近推送 2026-12-07，仅 macOS）。IPTVnator 可以把它们当外置播放器。它们不是网站主题。

## 看过、不放进候选的

- 闭源或带授权密钥的网页播放器：Plex 网页、现在的 Emby、腾讯云 TCPlayer、阿里云播放器、CKPlayer。没有可审核的完整开源前端，不比较。
- 采集、解析、搬运类仓库：抖音/快手接口演示、短剧聚合爬虫、Invidious / Piped 这类 YouTube 代理。不收录。公开的「竖滑短视频」仓库里，成熟、可嵌入、又不抓第三方接口的项目，这次没有找到能和 shortdrama 并列的一个。竖滑信息流更适合加在现有主题上，而不是换一个站。
- 停更或不宜新接：
  - Chimee <https://github.com/Chimeejs/chimee> ，MIT，2,392 星，最近推送 2020-06-15。
  - vue3-video-play <https://github.com/xdlumia/vue3-video-play> ，710 星，最近推送 2024-07-23，GitHub 没有许可证。
  - surmon-china/videojs-player <https://github.com/surmon-china/videojs-player> ，MIT，5,429 星，最近推送 2022-08-23。
  - Dim <https://github.com/Dusk-Labs/dim> ，AGPL-3.0，4,120 星，最近推送 2025-09-21，在那之前提交停在 2023 年。不能算仍在维护。
- Owncast <https://github.com/owncast/owncast> 是直播（MIT，11,738 星，最近推送 2026-12-07），不是点播片库。
- 旧的 Video.js HTTP 流媒体包 <https://github.com/videojs/http-streaming> （2,668 星，最近推送 2026-11-23）属于 v8 的 VHS。v10 改走单独的适配器，不要和 `@videojs/hlsjs-video` 混用。

## 和短剧站对齐的结论

会员、积分、选集已经在 shortdrama 和 CMS 里。缺的是一个还在发版的网页播放器，用来播远程 m3u8 和 mp4。

下一步只值当两件事里的一件：把 iframe 换成 Video.js 10 的 CDN 包加 HLS 适配器，或者换成 xgplayer（更在意手机和弹幕时用 ArtPlayer 做更小的替代）。整站型项目留给「不再使用苹果CMS」的那一天。原生播放器留给「要做 App」的那一天，而且那天仍然复用现在的用户和播放接口。
