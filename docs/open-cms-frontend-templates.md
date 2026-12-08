# 可换成苹果 CMS 前台的开源模板

调研日期：2026-12-08。只做调研，不改 `template/`，不换播放器，不改 Mini 部署。

对照仓库是本 fork [jmwasky-creative/maccms10](https://github.com/jmwasky-creative/maccms10) 的 `mini-deploy`，现用手机主题 `template/shortdrama`。星标、许可证字段、`pushed_at` 来自当天的 GitHub REST API。`pushed_at` 含非默认分支。协议以仓库 `LICENSE` 和 README 的额外限制为准，两边不一致时写明。

同一目标下已经有三份未合并的调研，本文不重复它们的结论：

| 文档 | PR | 管什么 |
| --- | --- | --- |
| `docs/open-player-frontends.md` | [#2](https://github.com/jmwasky-creative/maccms10/pull/2) | 播放器组件。结论是留主题，只考虑换 iframe |
| `docs/open-frontend-styles-minimal.md` | [#3](https://github.com/jmwasky-creative/maccms10/pull/3) | `shortdrama` 的颜色、字号、间距。结论是改 `--sd-*`，不引入框架 |
| `docs/seerr-vs-maccms.md` | [#4](https://github.com/jmwasky-creative/maccms10/pull/4) | Seerr 与本 CMS 的产品边界 |

## 英文摘要

This note looks for open-source **site shells** that could replace the MacCMS phone theme while the CMS stays: catalog, play URLs, members, VIP, points, admin. Seerr, Jellyfin, PeerTube, MediaCMS, and Streama are out of scope; they are other products, not themes. The only permissive drop-in found is [TVideo](https://github.com/zhoushun98/maccms-theme-tvideo) (Apache-2.0), a dark long-video MacCMS theme whose play page still prints `{$player_data}{$player_js}` and whose member pages include upgrade, recharge, and points. It is not a vertical short-drama feed. [Nuxt Movies](https://github.com/nuxt/movies) (MIT) is the best 简约大气 catalog reference, and it has to be redrawn as ThinkPHP templates. Running it as the public site would drop the CMS. Keeping `template/shortdrama` remains the short-drama path.

## 执行建议

短剧站要留的是苹果 CMS。前台只是 `template/<名字>/` 里的一套 HTML。本 fork 的 Think 主题可以在 `info.ini` 写 `parent = default`，没覆盖的页面回落到 `template/default`（`application/common/behavior/Init.php`）。`shortdrama` 已经这样用：首页、分类、播放、搜索、排行、专题是新页面；VIP、充值、订单、积分、收藏、历史仍读默认主题，塞进同一列手机布局。播放页先看 `$popedom`，通过之后才输出 `{$player_data}{$player_js}`。

按「手机短剧 + 留下 CMS + 简约大气可有可无」排序，这次只建议三条：

1. **短剧产品继续用 `template/shortdrama`。** 登录、VIP、积分、选集、播放地址、内容语言都在这套皮上。外面没有第二套既是竖屏短剧、又能直接放进 `template/` 的开源主题。要更安静，走 PR #3 的 token，不要为了换皮丢掉这层。
2. **若目标是「后台里换一套已经写好的苹果 CMS 主题」：用 TVideo。** 复制 `template/tvideo`，网站模板和手机模板都选 `tvideo`。它是深色长视频站（侧栏 + 底栏），手机能用，但不是竖滑短剧。不要执行它仓库里的 `tools/patch-dplayer.php`。播放器仍由 CMS 输出。
3. **若目标是「简约大气的短剧手机站」，版式参照 Nuxt Movies，页面仍写 ThinkPHP。** 新建 `template/<名字>/`，`parent = default`，只覆盖 `shortdrama` 已经覆盖的那些页。数据用 `{maccms:vod}`、`{:mac_url_vod_play()}`。不要在旁边跑 Nuxt，也不要接 TMDB 当片库。

## 换模板指什么

| 做法 | 算不算换模板 | 这次的位置 |
| --- | --- | --- |
| 新目录放进 `template/`，后台改模板名 | 是 | TVideo 属于这种 |
| 参照别人的 HTML，改成苹果 CMS 标签，`parent = default` | 是，但是重写 | Nuxt Movies 属于这种 |
| 只改 `shortdrama` 的 CSS | 换皮，不换模板 | PR #3 |
| 只换 `static/player` 里的壳 | 换播放器 | PR #2 |
| 用另一套程序的账号、片库、播放器替换本站 | 换 CMS | 范围之外 |

一套能上线的子主题最少要有 `info.ini`（`parent = default`，不要写 `engine = twig`，除非整套改走 Twig）和要改的 `html/`。`shortdrama` 现在覆盖 26 个 HTML，会员购买等页故意不覆盖。上游苹果 CMS 缺模板会直接报错；TVideo 的 README 也是按这个写的，所以它自带了会员、文章、漫画等一整树页面。本 fork 多了父主题回落，新做的短剧皮不必复制那一整树。

播放地址、会员组、积分不在前端仓库里。任何「自己拉 TMDB / 自己注册用户 / 自己转码」的项目，接上来就不再是这个 CMS 的模板。

## 排序

| 名次 | 项目 | 协议 | 技术栈 | 离「换模板」 | 手机短剧 | 简约 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | [TVideo](https://github.com/zhoushun98/maccms-theme-tvideo) | Apache-2.0 | 苹果 CMS Think 模板、CSS、少量 JS | 复制目录即可启用 | 有手机底栏，布局是长视频 | 深色，密度偏门户 |
| 2 | [Nuxt Movies](https://github.com/nuxt/movies) | MIT | Nuxt、Vue、UnoCSS、TMDB | 要改写成模板标签 | 海报墙可收成手机栏 | 最接近 |
| 3 | 维持 [shortdrama](../template/shortdrama/README.txt) | 随本仓库 Apache-2.0 | Think 模板 + `skin/sd.css` | 已经是当前前台 | 就是这个产品 | 要靠 PR #3 的 token |

第 3 名不是新发现的外部项目。把它放进名次，是因为前两名都不能同时满足「竖屏短剧」和「复制进来就能用」。

## 1. TVideo

- 仓库：<https://github.com/zhoushun98/maccms-theme-tvideo>
- 协议：Apache-2.0（GitHub 许可证字段；README 指向 `LICENSE`）。`template/tvideo/html/rss/` 复制自苹果 CMS 默认主题，作者在 `NOTICE` 里说明了。分发时保留这两份。
- 星标 / 活动：3 星。最近推送 2026-10-17。作者声明在 maccms10 v2026.1000.4056 上开发和测试。本 fork 的 `mini-deploy` 已到 v2026.1000.4059，标签大体同一代，没有在这份调研里逐页对过。
- 在线演示：仓库说明里没有单独的演示域名。截图在该仓库 `docs/screenshots/`（首页、详情、播放、筛选、排行、手机）。
- 形态：`template/tvideo/`，`info.ini` 没有 `parent`，也没有 `engine`，走 Think 模板。HTML 覆盖了视频、会员、专题、排行、评论、留言、状态页，以及文章、漫画、演员等模块（未做的栏目用兜底页，避免缺文件 500）。
- 播放：`html/vod/play.html` 在无权限时读 `$popedom`，积分解锁走 `MAC.User.BuyPopedom`；有权限时输出 `{$player_data}{$player_js}`。主题另带加载层，以及 `asset/js/player-guard.js`（作者写明会清掉后台配置的预加载页、缓冲页，并拦住 `union.maccms.la` 的推广脚本）。可选的 `tools/patch-dplayer.php` 会改站点里的 `static/player/dplayer.html`。

和本站功能的对应：

| 能力 | TVideo |
| --- | --- |
| 登录 | 有 `user/login.html`、`user/reg.html`，以及 PC 弹窗登录片段 |
| VIP / 积分 | 有 `user/upgrade.html`、`user/buy.html`、`user/orders.html`、`user/mall.html`、`user/popedom.html`、`user/checkin.html`、`user/invite.html`。播放页有积分按钮 |
| 播放地址 | 用 CMS 播放器输出，不自己拼 m3u8 |
| 选集 | 播放列表按 30 集分组，切线路保持当前集，有上一集 / 下一集 |
| 搜索 | 有搜索页和搜索联想 |
| 分类 | 片库筛选读分类扩展配置（类型、地区、年份、语言） |

适配步骤（高层，本次不做）：

1. 只复制 `template/tvideo` 到本仓库 `template/tvideo`。带上仓库根目录的 `LICENSE` 和 `NOTICE`，放在主题目录里能被下次分发看见的位置。
2. 后台把网站模板和手机模板都设为 `tvideo`，清空 `runtime/cache` 和 `runtime/temp`。
3. 不要运行 `patch-dplayer.php`。播放器是否升级，按 PR #2 单独决定。启用前看一眼 `player-guard.js` 会不会改掉本 fork 现在的预加载和缓冲配置。
4. 在本 fork 上点一遍：首页、分类筛选、详情、播放、搜索、登录、升级 VIP、充值、积分解锁。版本差是 4056 到 4059，先看这几页，而不是假设整站兼容。
5. 它不会变成竖屏短剧。`type_en = duanju` 在侧栏里只是一个图标。要短剧单栏，就继续用 `shortdrama`，或者以后单开一个子主题，不要在 TVideo 的一百多个 HTML 上改信息架构。

风险：星标很少，维护者集中在一个仓库。整套复制之后，默认主题修模板 bug，这套收不到（它没有 `parent`）。手机是响应式长视频，宽屏是左侧频道栏，和 `shortdrama` 的 480px 单栏不是同一个产品。DPlayer 补丁会锁住 `static/player`，和「播放器另案处理」冲突。

## 2. Nuxt Movies

- 仓库：<https://github.com/nuxt/movies>
- 演示：<https://movies.nuxt.space>
- 协议：MIT
- 星标 / 活动：2223 星。最近推送 2026-11-22。
- 技术栈：Nuxt、Vue 3、UnoCSS、TypeScript。数据来自 TMDB。README 写明基于 jasonujmaalvis/vue-movies 和 tastejs/nuxt-movies。官方模板入口：<https://nuxt.com/templates/movies>
- 界面：深色 `#111`，一张强调色，海报和标题承担版面。PR #3 已把它当作简约大气的视觉参照。本文把它当作**可以改写成模板的目录结构**，仍然不要把它的 Vue 工程嵌进来。

和本站功能的对应：

| 能力 | Nuxt Movies |
| --- | --- |
| 登录 | 没有苹果 CMS 会员。演示站是 TMDB 浏览 |
| VIP / 积分 | 没有 |
| 播放地址 | 没有运营填写的线路。预告片一类能力走 TMDB，不是 m3u8 线路 |
| 选集 | 剧集详情是 TMDB 的季和集，不是 `vod_play_list` |
| 搜索 | 有，查的是 TMDB |

适配步骤（高层，本次不做）：

1. 不部署 Nuxt，不申请 TMDB key 来当这个站的片库。
2. 新建 `template/<名字>/info.ini`：`parent = default`，不写 `engine = twig`。
3. 只重写短剧会走到的页：`index/index`、`vod/type`、`vod/show`、`vod/detail`、`vod/play`、`vod/search`、`label/rank`、`topic/index`、`topic/detail`、`user/login`、`user/reg`、`user/index`。其余回落 `template/default`。
4. 列表改为 `{maccms:vod}`、`{maccms:type}`、`{maccms:topic}`。链接用 `{:mac_url_type()}`、`{:mac_url_vod_play()}`、`{:mac_url_img()}`。不要在浏览器里请求 `api.php/provide/vod/`。那是采集接口，不是前台。
5. 播放页照 `shortdrama` 的顺序：版权、锁定、`$popedom`，然后 `{$player_data}{$player_js}`。选集用 `vod_play_list`。
6. VIP、充值、订单、积分商城继续用父主题。登录链接指向现有 `user/login`。
7. 版式只取海报比例、留白和一张少用的强调色。UnoCSS、视图过渡、远程字体不带进主题。若复制了成段 CSS，保留 MIT 版权声明；能重画就重画。

风险：它是 SPA / SSR 应用，跑起来就脱离 Think 模板，会员和播放鉴权都要重做。这是换站，不是换模板。国内访问 TMDB 还要代理，PR #4 已写过这一点。

同族的 [vue-movies](https://github.com/jasonujmaalvis/vue-movies)（MIT，124 星，最近推送 2026-02-13，演示 <https://movies.jason.codes>）是更早的 TMDB PWA。和 Nuxt Movies 是同一条线，不单独再做一遍。

## 3. 维持 shortdrama

`template/shortdrama` 的 `info.ini` 是 `parent = default`，Think 引擎。播放、选集、下一集、收藏、登录门槛已经在主题里。宽屏也保持手机单栏。内容语言是 `en-us` / `zh-cn` / `zh-tw`。

它不是从外部仓库拷来的。列在这里是为了把「换一套」和「已经有一套」放在同一把尺子上：外部仓库能立刻换上的，是长视频门户；外部仓库看起来像短剧的，许可证或后端对不上。

要简约大气，改 `skin/sd.css` 的 token，步骤在 PR #3。那次调研明确不换播放器、不引入 Tailwind。

## 其他苹果 CMS 主题

这些是真的模板目录或自称模板，但不够当本站的下一套皮。

| 项目 | 协议 | 星标 / 最近推送 | 为什么不放进前三 |
| --- | --- | --- | --- |
| 本仓库 `template/default` | 随苹果 CMS 的 Apache-2.0 文本（上游 GitHub 许可证字段是 NOASSERTION，根目录 `LICENSE` 写的是 Apache-2.0） | 随 [magicblack/maccms10](https://github.com/magicblack/maccms10)（2939 星，最近推送 2026-11-26） | 已经是父主题。它是桌面影视门户，短剧站就是为了不直接用它 |
| [OsGits/CnpT2](https://github.com/OsGits/CnpT2) | Apache-2.0 | 1 星，2025-09-10 | 瀑布流，文件在仓库根上的 `html/`，不是完整的 `template/<名字>/html` 会员树。Layui。不能当 drop-in |
| [OsGits/CnpT3](https://github.com/OsGits/CnpT3) | 许可证文件是 Apache-2.0；README 写 MIT | 0 星，2025-12-20 | 协议两处说法不一致。更新日志写成 2023，仓库创建于 2025-12。没有采用度，不拿来当底 |
| [maodajie/mojiu](https://github.com/maodajie/mojiu) | MPL-2.0 | 3 星，2021-06-22 | vfed 一族的响应式门户，配色密。MPL 是文件级 copyleft，改过的文件要保持 MPL。2021 年后没有推送 |
| [amujie/mojia](https://github.com/amujie/mojia) | 无 LICENSE | 25 星，2021-11-14 | README 标价 198 元一个站，并写明盗版不负责。不能拷进本仓库 |
| [ahashiqi/maccms10template](https://github.com/ahashiqi/maccms10template) | 无 LICENSE | 63 星 | README 写「去授权版」合集。这是别人的商业模板打包，不使用 |
| 单刀 dandaox005 | 作者页面写 Apache-2.0 | 本次没找到同名 GitHub 仓库 | 页面是导航站加友链网格，不是短剧。没有可核对的仓库树，不入库。<https://dandao.io/archives/66.html> |

市售模板（按域名授权、压缩包里没有可审计的 LICENSE）一律不当开源候选。

## 短剧 App 壳

这些和短剧信息架构最像（剧场、追剧、我的、竖滑、解锁），后端是它们自己的，不是苹果 CMS 的模板标签。

| 项目 | GitHub 许可证字段 | README 实际说的 | 最近推送 | 结论 |
| --- | --- | --- | --- | --- |
| [helloqyg/MettShort](https://github.com/helloqyg/MettShort)（297 星） | Apache-2.0 | 商业短剧源码的早期前端；UniApp + FastAdmin；作者写明现在卖的是更新版本 | 2024-04-26 | 换掉的是整套短剧系统。许可证故事和 README 对不上，不拷源码 |
| [ssanii-001/vignette-video](https://github.com/ssanii-001/vignette-video)（17 星） | Apache-2.0 | 盼盼短剧。README 限制个人学习，禁止改造出售，并写已登记软件著作权。播放器走微信短剧插件 | 2025-01-09 | 同上。徽章和正文冲突，以正文的额外限制为准，不拷 |
| [gaojianghua/Playlet](https://github.com/gaojianghua/Playlet)（36 星） | 无 | 宫悦短剧，UniApp | 2024-01-24 | 只能看栏目怎么分。无许可证等于不能拷 |
| [romejiang/fastshort](https://github.com/romejiang/fastshort)（139 星） | 无 | 自带账号、支付、播放器的短剧 App，H5 演示 <https://h5.fastshort.top> | 2023-12-20 | 同上 |

它们证明竖滑短剧是 App 栏目，不是苹果 CMS 主题市场里的一个目录。播放器还经常绑微信媒资或自家插件，换进来会丢掉 `{$player_data}`。

## 范围之外

下面这些经常在「开源视频前端」里被一起搜到。它们不能作为本站的下一套模板。

**另一套站点或 CMS**

- [Seerr](https://github.com/seerr-team/seerr)（MIT，13462 星，最近推送 2026-12-07）。求片和发现，对接 Jellyfin / Plex / Emby。PR #4 已说明它不能当短剧站。
- [Jellyfin Web](https://github.com/jellyfin/jellyfin-web)（GPL-2.0，4034 星，2026-12-07）。媒体库客户端。GPL 源码不能剪进 Apache 主题再分发。
- [PeerTube](https://github.com/Chocobozzz/PeerTube)（AGPL-3.0，15470 星，2026-12-07）。联邦视频站。
- [MediaCMS](https://github.com/mediacms-io/mediacms)（AGPL-3.0，5206 星，2026-12-05，演示 <https://demo.mediacms.io>）。上传、转码、自己的账号。门户可以当「视频站长什么样」的参考，代码不能进 `template/`。
- [Streama](https://github.com/streamaserver/streama)（MIT，9827 星，2026-11-12）。自建片库的旧式门户，播的是服务器上的文件。许可宽松，产品仍然是另一个站。
- [TFTG-CLOUD/FlowRust](https://github.com/TFTG-CLOUD/FlowRust)（MIT，17 星）。Rust 写的另一套 CMS，不是主题。

**聚合播放器和采集站客户端**

公开资源站 JSON、`api.php/provide/vod/` 多站搜索、TVBox、红果短剧客户端这一类，不收录、不改造成前台。本站的播放地址由后台填写，前台用模板标签输出。采集接口不是给浏览器当公开 API 的。

看过并排除的例子：[benson-singapore/cineo-flutter](https://github.com/benson-singapore/cineo-flutter)（Apache-2.0，Flutter，导入 MacCMS 资源站配置）、[pp771007/maccms-parser](https://github.com/pp771007/maccms-parser)（无许可证）、[mylazily/ziyuanzhan](https://github.com/mylazily/ziyuanzhan)（MIT，资源站监控）、[aooiuu/any-reader](https://github.com/aooiuu/any-reader)（GPL-3.0）、[sky22333/sky-tv](https://github.com/sky22333/sky-tv)（GPL-3.0）。

**像 Netflix 的空壳**

- [HugoRCD/nuxi](https://github.com/HugoRCD/nuxi)（MIT，23 星，最近推送 2026-04-24）。Nuxt 脚手架，登录走 Supabase，没有片库和播放线路。名字像视频站，内容是后台样板。
- 星标为 0 到 2 的 Movie HTML / React 作业仓库（本次搜到的 `JMakoti/Movie-Templete-Website`、`guilhermepaitax/movies-site` 等）。协议有的是 MIT，页面只是静态海报，没有会员、选集、播放地址。不值得移植。
- [HyperUI](https://github.com/markmead/hyperui)（MIT，12289 星）。通用 Tailwind 片段。PR #3 已写过：要抄间距可以重画进 `sd.css`，不要为了它给主题装 Tailwind。

## 风险对照

| 风险 | 会落在哪 | 处理 |
| --- | --- | --- |
| SPA 脱离服务器模板 | Nuxt Movies、Seerr、短剧 UniApp | 只取版式，页面仍由 Think 渲染 |
| copyleft | Jellyfin GPL、PeerTube / MediaCMS AGPL、mojiu 的 MPL | 不把源码放进 `template/`。AGPL 整站更不能嵌 |
| 无许可证 | Playlet、FastShort、mojia、模板合集 | 不复制 |
| 徽章和正文冲突 | MettShort、vignette-video、CnpT3 | 以更严的那份为准，不入库 |
| 播放器被绑死 | TVideo 的 DPlayer 补丁；短剧项目的微信播放器 | 播放页继续输出 `{$player_data}{$player_js}` |
| 商业主题去授权包 | ahashiqi 合集、魔加 | 不使用 |
| 把采集接口当网站 API | 任何「headless 前端」设想 | 前台走模板。采集接口留给采集 |

## 资料

当天读过的仓库和页面：

- <https://github.com/zhoushun98/maccms-theme-tvideo>（README、`template/tvideo/info.ini`、`html/vod/play.html` 中的 `player_data` / `popedom`、会员模板文件名）
- <https://github.com/nuxt/movies> ，<https://movies.nuxt.space> ，<https://nuxt.com/templates/movies>
- <https://github.com/jasonujmaalvis/vue-movies>
- <https://github.com/OsGits/CnpT2> ，<https://github.com/OsGits/CnpT3>（`LICENSE` 与 README）
- <https://github.com/maodajie/mojiu> ，<https://github.com/amujie/mojia> ，<https://github.com/ahashiqi/maccms10template>
- <https://github.com/helloqyg/MettShort> ，<https://github.com/ssanii-001/vignette-video> ，<https://github.com/gaojianghua/Playlet> ，<https://github.com/romejiang/fastshort>
- <https://github.com/seerr-team/seerr> ，<https://github.com/jellyfin/jellyfin-web> ，<https://github.com/Chocobozzz/PeerTube> ，<https://github.com/mediacms-io/mediacms> ，<https://github.com/streamaserver/streama>
- <https://dandao.io/archives/66.html>
- 本仓库：`LICENSE`、`template/shortdrama/info.ini`、`template/shortdrama/README.txt`、`template/shortdrama/html/vod/play.html`、`template/default/info.ini`、`application/common/behavior/Init.php`（Think 主题的 `parent`）
