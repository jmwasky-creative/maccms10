# Seerr 与苹果 CMS（MacCMS10）对比

调研日期：2026-12-08。本文只比较产品定位、架构和公开容量线索，不改主题、播放器或任何密钥。

对照仓库：

- 本 fork：[jmwasky-creative/maccms10](https://github.com/jmwasky-creative/maccms10)，分支 `mini-deploy`，手机短剧主题 `template/shortdrama`
- 上游苹果 CMS：[magicblack/maccms10](https://github.com/magicblack/maccms10)
- Seerr 上游：[seerr-team/seerr](https://github.com/seerr-team/seerr)，文档 [docs.seerr.dev](https://docs.seerr.dev/)
- 刚 fork 的 Seerr：[jmwasky-creative/seerr](https://github.com/jmwasky-creative/seerr)

版本以调研当时上游 `develop` 的 `package.json` 为准：Node.js `^22.19.0 || ^24.22.1`，Express `5.2.1`，Next.js `16.4.6`，TypeORM `0.3.31`，`sqlite3` `^6.0.1`，`pg` `8.23.0`，许可证字段 `MIT`。这些号会随发布变化。

## 英文摘要

Seerr is a media **request and discovery** app for Jellyfin, Plex, and Emby, plus Sonarr and Radarr. MacCMS is a PHP/MySQL **video CMS**: catalog, play URLs, members, VIP, points, and templates. Seerr does not replace this fork’s short-drama site. Keep `template/shortdrama` on MacCMS. Run Seerr beside it only if a private Jellyfin/Plex/Emby library also needs a request UI.

Neither project publishes a concurrent-user SLA. Seerr is one Node process, one replica, SQLite by default (one writer) or PostgreSQL with a default pool of 10. This fork's Mini image is Apache prefork (`php:7.4-apache`), not PHP-FPM; Debian 11's default `MaxRequestWorkers` is 150 and `deploy/Dockerfile` does not change it. `pm.max_children` applies only to a PHP-FPM deploy. Video bytes go to the play-URL host or CDN, not to PHP. The web UI can load Simplified Chinese from `src/i18n/locale/zh_Hans.json`; the empty `server/i18n/locale/zh-Hans.json` is not that catalog. Figures in the capacity section are either cited community anecdotes or labeled estimates.

## 执行摘要

两套程序解决的不是同一个问题。

- **Seerr** 管的是「家里已经有媒体库，用户来点播请求，管理员批准，再交给 Radarr/Sonarr 下载，最后由 Jellyfin、Plex 或 Emby 播放」。它不保存分集播放地址，也不做短剧站点。
- **苹果 CMS / 本 fork** 管的是「站长自己的视频目录」：分类、播放地址、会员、VIP、积分、模板。`shortdrama` 是手机短剧前台，播放仍走现有播放器里的 m3u8/mp4 地址，程序本身不转码。

**Seerr 不能作为短剧站的主 CMS。** 短剧站继续用本 fork 加 `template/shortdrama`。只有另外还要经营一套私人电影/剧集库时，才把 Seerr 放在旁边做求片，两套系统不要合成一个前台。

两边都**没有公布**「能扛多少并发用户 / 在线用户」的承诺。容量一节里，带链接的数字是文档或社区原话；带「估算」的数字是用架构做的上界演示，不是压测结果。

## 1. 产品目的

| | Seerr | 苹果 CMS（本 fork） |
|---|---|---|
| 一句话 | 媒体库的请求和发现管理器 | PHP + MySQL 视频建站系统 |
| 官方表述 | 对接 Jellyfin、Plex、Emby，以及 Sonarr、Radarr；用户请求电影或单季，管理员批准。[简介](https://docs.seerr.dev/)、[仓库说明](https://github.com/seerr-team/seerr) | 「PHP+MYSQL 环境下运行的快速建站系统」，模板与后台分离，带采集。[官网入门](https://www.maccms.cn/doc/v10/index.html)，本仓库 `README.md` 同文 |
| 内容从哪来 | 外部元数据（发现页）+ 已有媒体库扫描 + 下载器入库 | 后台录入、采集入库；播放地址是运营填写的 URL |
| 用户打开它做什么 | 浏览发现页、点请求、看请求是否到库 | 浏览目录、点开播放页、登录、买 VIP、花积分 |
| 谁在播视频 | Jellyfin / Plex / Emby 客户端或它们自己的网页 | 站点模板里的播放器，地址来自 CMS 的播放线路 |
| 和短剧的关系 | 没有短剧信息流、分集运营、试看计费 | `template/shortdrama/README.txt`：手机单栏；首页、分类、播放、搜索、排行、专题走新界面 |

Seerr 文档写明它是 Overseerr 与 Jellyseerr 合并后的项目（[简介](https://docs.seerr.dev/)）。下面引用这两支的旧讨论时，都标成「前身社区报告」。

## 2. 架构、部署、管理模型

### Seerr

| 层 | 事实 | 出处 |
|---|---|---|
| 进程 | 生产启动是单个 Node 进程：`package.json` 的 `start` 为 `NODE_ENV=production node dist/index.js`。Docker `CMD` 是 `npm start`，镜像用户 `node`（UID 1000），`EXPOSE 5055` | 上游 `develop` 的 `package.json`、`Dockerfile` |
| Web | Express 5 API（`/api/v1`）+ Next.js 前端。构建分 `build:next` 与 `build:server` | 同上 `package.json` |
| 数据库 | 默认 SQLite。可选 PostgreSQL。`DB_POOL_SIZE` 默认 `"10"`，取连接超时默认 30000 ms。没有 MySQL 选项 | [Configuring the Database](https://docs.seerr.dev/extending-seerr/database-config/) |
| 会话与缓存 | 维护者说明：TypeORM 会把 API 缓存（含 TMDB）和 session 写成小事务，落到 SQLite WAL | [Discussion #931](https://github.com/seerr-team/seerr/discussions/931)（fallenbagel） |
| 定时任务 | `node-schedule` 跑在**同一个进程**里：最近入库扫描、全库扫描、Radarr/Sonarr 扫描等 | 上游 `server/job/schedule.ts` |
| 副本 | 不能多实例。Helm 改动的说明原文：Jellyseerr「is not designed to support multiple concurrently running instances」，副本固定为 1，避免后台扫描重复跑 | [PR #1901](https://github.com/seerr-team/seerr/pull/1901) |
| 部署 | 文档推荐 Docker。端口 5055，持久化 `/app/config`，`chown 1000:1000`。健康检查打 `GET /api/v1/settings/public`。Windows 上把该目录放在 SMB 会损坏 SQLite，因为 SMB 不支持文件锁 | [Docker](https://docs.seerr.dev/getting-started/docker/) |
| 反向代理 | **不能配置 base URL，只支持子域名。** 子目录有一份 Nginx 示例，文档标明不受官方支持 | [Reverse Proxy](https://docs.seerr.dev/extending-seerr/reverse-proxy/) |
| 管理 | 一个 Web 设置界面：用户权限、发现区域/语言、任务与缓存、网络代理。用户可从 Jellyfin/Emby/Plex 导入，也可本地账号 | [简介](https://docs.seerr.dev/)、[General](https://docs.seerr.dev/using-seerr/settings/general/)、[Editing Users](https://docs.seerr.dev/using-seerr/users/editing-users/) |

从源码构建的要求是 Node.js 22.x、pnpm 10.x。文档写明这不是给大多数人的装法（[Build From Source](https://docs.seerr.dev/getting-started/buildfromsource/)）。systemd 示例也是一条 `ExecStart=... node dist/index.js`，没有 Node `cluster`。

### 苹果 CMS（本 fork）

| 层 | 事实 | 出处 |
|---|---|---|
| 运行时 | PHP + MySQL。入口 `index.php` 在 PHP &lt; 5.5 时直接退出。`composer.json` 要求 `php >= 7.0`。框架版本 `thinkphp/base.php` 中 `THINK_VERSION` 为 `5.0.24` | 本仓库 `index.php`、`composer.json`、`thinkphp/base.php` |
| 官方环境口径 | Windows：IIS/Apache + PHP 5.6+ + MySQL 5.5+。Linux：Apache + 同样的 PHP/MySQL，且 PHP 不能跑在安全模式。官网同时写「普通虚拟主机就可以搭建」 | [苹果 CMS v10 入门](https://www.maccms.cn/doc/v10/index.html) |
| 本 fork 的 Mini 部署 | 单 Web 容器镜像 `maccms10-php:7.4`，MariaDB `10.11`，映射 `8013:80`。`deploy/Dockerfile` 的基础镜像是 `php:7.4-apache`，`CMD` 是 `apache2-foreground`，装的是 Apache 模块用的 PHP 扩展，没有 PHP-FPM。官方 `php:7.4-apache` 在构建时执行 `a2dismod mpm_event && a2enmod mpm_prefork`。本 Dockerfile 没有改 `MaxRequestWorkers`。Debian 11 的 `mpm_prefork.conf` 默认 `MaxRequestWorkers 150`：最多 150 个子进程，每个进程同时处理 1 个请求。这是配置上限；小内存机器会先被进程内存挡住 | `deploy/Dockerfile`、`deploy/docker-compose.yml`、`deploy/README.txt`；[php:7.4-apache 镜像层](https://hub.docker.com/layers/library/php/7.4-apache-bullseye/images/sha256-bccf77a1c7c7a11c0b90fe38219db96dfe2f6c777495dc9d6949d61287939310)；[docker-library/php 7.4 apache Dockerfile](https://github.com/docker-library/php/blob/14a53e7cbf88bd59af72d086418844a3e0b4160a/7.4/buster/apache/Dockerfile)；[Debian 11 mpm_prefork.conf](https://sources.debian.org/data/main/a/apache2/2.4.62-1~deb11u1/debian/config-dir/mods-available/mpm_prefork.conf) |
| 数据库配置形态 | `type` 为 `mysql`。`deploy` 默认 `0`（单库）。代码留有主从开关：`deploy => 1` 且 `rw_separate`，默认关闭 | `application/database.php` |
| 缓存 / 会话 | 默认文件缓存，`expire` 600 秒。会话驱动留空（ThinkPHP 默认文件），注释写明可换 redis / memcache | `application/config.php` |
| 页面怎么出来 | 动态 PHP 模板。后台 `application/admin/controller/Make.php` 可把首页、分类、详情生成 HTML 文件。示例配置里的静态目录是 `html` | `Make.php`、`application/extra/maccms.php.example` 的 `html_dir` |
| 播放 | `shortdrama` 播放页输出 `{$player_data}{$player_js}`。主题说明：CMS 不是转码器，线路是 m3u8/mp4 | `template/shortdrama/README.txt`、`template/shortdrama/html/vod/play.html` |
| 入口与后台 | 前台 `index.php`、后台入口（发行包里常叫 `admin.php`，部署时改名）、`api.php`。会员组控制列表/内容/播放/下载权限，另有试看时长、积分、VIP 组 | 社区安装说明 [mac-cms.com](https://mac-cms.com/cms/)；试看与会员组见 [maccms.plus 配置](https://www.maccms.plus/config/)；本 fork 语言包与 `Vod.php` 里有 VIP 分类 |
| 定时任务 | 采集、生成静态、清缓存、网址推送都挂在这套 PHP 上，和前台共用进程与数据库。自定义采集规则文档写「为了不影响服务器性能，目前仅采集第一页」 | [maccms.plus 定时任务](https://www.maccms.plus/config/) |

官网环境要求仍写 PHP 5.6。本仓库 `composer.json` 已经是 `>= 7.0`，Mini 镜像是 PHP 7.4。新装以本仓库和镜像为准，不要按 5.6 去配。

ThinkPHP 5.0.24 是 2018 年前后的框架。公开安装教程把「改掉后台入口文件名」写成必做步骤，并提醒 ThinkPHP 5 历史上出现过远程代码执行类问题（[mac-cms.com 安装教程](https://mac-cms.com/cms/)）。这是运维面，本文不写利用方法。

## 3. 分项对比

「适合短剧站」一列只回答本 fork 的手机短剧站，不评价 Seerr 在家庭影音里好不好用。

| 维度 | Seerr | 苹果 CMS / 本 fork | 对短剧站 |
|---|---|---|---|
| 内容运营 | 发现、请求、批准、推到 Radarr/Sonarr、扫描媒体库是否已有。没有分集播放地址编辑器 | 视频/分类/专题、采集、静态生成、站群（伪静态下） | CMS 才是片库编辑器 |
| 播放 | 不托管媒体文件，不转码。播的是媒体服务器 | 播放器吃运营填的地址。并发看片的字节在源站或 CDN | 短剧播放容量看线路，不看 Seerr |
| 会员 / VIP / 积分 | 权限是「能不能请求、要不要审核」。没有积分、VIP 时长、试看、订单 | 会员组、试看、积分购买、VIP 组、积分商城、邀请奖励。`shortdrama` 未覆盖的会员页回落到 `template/default`，仍放在手机栏里 | 付费短剧依赖 CMS 这套 |
| 界面语言 | 全局显示语言，用户可覆盖。网页在 `zh-CN` 时加载 `src/i18n/locale/zh_Hans.json`（`src/pages/_app.tsx`），语言列表里写着「简体中文」。调研时该文件有 1669 条，其中 1435 条含汉字，是可用的界面译文，不是空文件。`server/i18n/locale/zh-Hans.json` 正文是 `{}`，网页不读它 | `application/lang/` 有 zh-cn、zh-tw、en-us、ja-jp、ko-kr、fr-fr、es-es、de-de、pt-pt。`shortdrama` 的界面和剧名、简介、分类名走内容语言 cookie：`en-us` / `zh-cn` / `zh-tw` | 短剧剧名和分类的语言在 CMS。Seerr 的简体包只翻译求片界面 |
| 短剧手机体验 | 文档只说管理端「mobile-friendly」，方便手机上批准请求 | `shortdrama` 是手机单栏：首页、分类、播放、搜索、排行、专题；选集、下一集、续播在主题里 | 这是本 fork 已经在做的前台，Seerr 没有对应物 |
| 自建运维 | Docker 一条命令；单副本；SQLite 文件必须在本机文件系统（不要 NFS/SMB/ZFS）；升级会短暂停机 | 官网口径是虚拟主机或 Apache/IIS + PHP + MySQL。本 fork Mini 是 Apache prefork（mod_php）+ MariaDB，不是 PHP-FPM。另外部署可以改成 Nginx + PHP-FPM。静态页可以脱离 PHP。后台入口要改名 | 短剧公网站的运维模型是 CMS 这套 |
| 许可证 | MIT（`package.json` 与 GitHub License） | 本仓库 `LICENSE` 与 `composer.json` 为 Apache-2.0。官网另声明软件著作权登记号 2018SR947830，并写「请勿非法盗版篡改」 | 两个 fork 都能改。Seerr 的 MIT 文本更短。CMS 要同时看 Apache-2.0 和官网著作权声明，本文不做法务结论 |
| 国内网络与合规配件 | 官方网络设置写明：有些地区（例如中国）运营商会拦截 TMDB 的 DNS 和连接，需要 HTTP 代理。Plex 登录依赖 Plex 的云账号 | 核心建站不依赖 TMDB。短信走阿里云或腾讯云，教程写明要网站实名备案。QQ/微信登录教程也写要备案 | 国内公网短剧站用 CMS。Seerr 的发现页在国内通常要代理才能打到 TMDB |

许可证出处：Seerr `package.json` 的 `"license": "MIT"`；本仓库根目录 `LICENSE`；著作权登记号见 [官网入门](https://www.maccms.cn/doc/v10/index.html)。国内 TMDB 限制见 [Network](https://docs.seerr.dev/using-seerr/settings/network/)。备案与短信见 [maccms.plus 配置](https://www.maccms.plus/config/)。

## 4. 并发与在线容量

### 4.1 先分清两个词

- **同时请求数**：这一秒里服务器正在处理的 HTTP 请求。
- **在线人数**：登录或打开着页面的人。其中大多数在看视频或发呆，并没有同时打到应用进程。

两边都没有把「在线人数」写成产品指标。用在线人数去除以同时请求数，会把容量说大一个数量级，所以下面分开写。

**没有公开的并发用户 SLA。** 搜过 Seerr / Jellyseerr / Overseerr 文档与讨论、苹果 CMS 官网入门和本仓库部署说明，都没有「支持 N 个并发用户」或「支持 N 个在线用户」的承诺。

### 4.2 瓶颈在哪

| 瓶颈 | Seerr | 苹果 CMS |
|---|---|---|
| 应用进程 | 一个 Node 进程。JavaScript 跑在单线程事件循环上，I/O 可以重叠，CPU 重的渲染和同步磁盘写会堵住这个循环 | **Mini 镜像：** 每个动态请求占一个 Apache prefork 子进程，直到脚本结束。上限是 `MaxRequestWorkers`，Debian 11 默认 150，本 Dockerfile 没改。**另外部署若用 PHP-FPM：** 上限才是 `pm.max_children`。PHP 手册原话：该值「sets the limit on the number of simultaneous requests that will be served」。[PHP-FPM 配置](https://www.php.net/manual/en/install.fpm.configuration.php) |
| 水平扩展 | 设计就是 1 个副本。多开会重复跑库扫描（[PR #1901](https://github.com/seerr-team/seerr/pull/1901)） | 可以多台 PHP 配一台 MySQL。配置里有主从开关，默认关。静态 HTML 可以由 Nginx 直接发，不再进 PHP |
| 数据库 | 默认 SQLite：**同一时刻只有一个写者**，读者可以并行（[SQLite WAL](https://www.sqlite.org/wal.html)：「there can only be one writer at a time」）。WAL 不能放在网络文件系统上。会话和 TMDB 缓存会频繁写（[#931](https://github.com/seerr-team/seerr/discussions/931)）。Postgres 池默认 10 条连接，这是连接池大小，不是用户上限 | MySQL/MariaDB。每个正在跑请求的 Apache 子进程各自连库，没有跨进程连接池；换成 FPM 时也是每个 worker 一条连接。默认缓存是本地文件，不是 Redis |
| 页面是静态还是现算 | 发现页和请求页由 Node/Next 现算，再加外部 API | 动态模板，或 `Make.php` 生成 HTML 后由 Web 服务器发静态文件 |
| 播放流量 | 不经过 Seerr | 不经过 PHP。`shortdrama` 说明 CMS 不是转码器 |
| 会抢前台的后台活 | 全库扫描、Radarr/Sonarr 扫描跑在同一个 Node 进程 | 采集、生成静态、推送跑在同一套 PHP/MySQL 上 |

Seerr 用了 `express-rate-limit`。已看到的具体例子是设置日志接口 50 次/分钟（上游 `server/routes/settings/index.ts`）。这是管理接口限流，**不是**全站在线人数配额。

### 4.3 文档和社区里实际写过的规模

这些都**不是**并发用户测试。

| 来源 | 原话在说什么 | 不该读成什么 |
|---|---|---|
| Overseerr 讨论 [#502](https://github.com/sct/overseerr/discussions/502)，维护者 sct，2020-12-26 | 「We have people with 14k+ item libraries experiencing no performance issues.」片库 1.4 万条以上有人觉得不慢 | 不是「1.4 万并发用户」 |
| 同一讨论，mmozeiko，2022-08-02 | 约 46477 个电视剧文件、约 35816 个电影目录；注册用户约 20；「around 0 users using the site at the same time」；未命中浏览器缓存时首页约 1.5 秒 | 前身在大片库、几乎无并发时的一次个人测量 |
| Seerr 讨论 [#931](https://github.com/seerr-team/seerr/discussions/931) | SQLite 放在 ZFS 上时首页 10–20 秒，`fsync` 打在 WAL 上。维护者建议把 SQLite 挪到 ext4，不要放 ZFS | 慢来自磁盘延迟，不是用户数曲线 |
| Overseerr issue [#3510](https://github.com/sct/overseerr/issues/3510) | 有人把「慢得无法忍受」查到 Docker 内 DNS 超时 | 同上，是故障，不是容量标称 |
| 苹果 CMS 官网 | 「只要普通的虚拟主机就可以完美搭建」 | 营销句，没有 QPS、没有在线人数 |
| maccms.plus 采集规则 | 「为了不影响服务器性能，目前仅采集第一页」 | 只约束自定义采集规则抓几页，不是前台并发上限 |

### 4.4 按机器档位的上界（估算，不是承诺）

公式只用于看数量级。式子里的 N、耗时、点击间隔都是**假设**，本仓库和上游都没有给出实测。

**Seerr（估算）**

- 家庭 / 1–2 核小机器：和产品设计一致。社区报告是几十个注册用户、同时在线接近 0。交互上同时有**个位数到二十来个**人在点发现页，是和这些报告、单进程、SQLite 单写者相容的范围。全库扫描会和这些人抢同一个进程。
- 小 VPS 当公开网站，几百人同时刷首页：没有公开证据。Postgres 只去掉「单写者」这一条，`DB_POOL_SIZE` 默认仍是 10。连接池可以调大，进程仍然是一个，副本仍然是一个。
- 再大：官方路径不是加副本。播放并发若改走 Jellyfin/Plex/Emby，那个数字属于媒体服务器和磁盘/转码，Seerr 文档里没有这部分配额。

**苹果 CMS（估算）**

- **本 fork 的 Mini 镜像：** 同时能渲染多少动态页，上限是 Apache prefork 的 `MaxRequestWorkers`。`deploy/docker-compose.yml` 没写这项，是因为进程模型不是 PHP-FPM，缺的不是一个没填的 `pm.max_children`。Debian 11 默认 150，Dockerfile 没有覆盖。调 `pm.max_children` 不会改变这个容器的并发。
- 演示（假设，不是实测）：若每个动态页占用一个子进程 0.1 秒，粗算大约 `150 / 0.1 = 1500` 次动态页/秒。0.1 秒是假设的耗时。prefork 每个子进程都是一份完整 PHP，1–2 GB 的小机器往往在到 150 之前先把内存用完，那时要先把 `MaxRequestWorkers` 降到内存装得下的数量。在线人数仍可以高于同时请求数：每人若平均 30 秒才点一次需要 PHP 的页面，正在看片、不打 PHP 的人不进这个公式。
- **若不用这张镜像，而改成 Nginx 或 Apache + PHP-FPM：** 同时动态请求数才等于该池的 `pm.max_children`。本仓库没有这份 FPM 配置，不要把 150 抄过去。
- 家庭或小 VPS：动态页够一个小站点击。采集和生成静态要错开高峰，因为它们和前台共用 PHP 与 MySQL。
- 更大的公开站：列表和详情走 `Make.php` 生成的 HTML，由 Web 服务器或 CDN 发；PHP 留给登录、积分、VIP、播放鉴权；片源放在播放 CDN。这是这套程序自己的放大办法。放大之后的 QPS 取决于静态文件和 CDN，本仓库没有给出那个数字。

| 档位 | Seerr | 苹果 CMS 短剧站 |
|---|---|---|
| 家庭 / 小 VPS | 求片管理器的正常范围。依据是单进程 + 默认 SQLite + 前身社区的小用户群报告 | 动态页够用。看片人数可以大于 PHP 并发，因为视频不进 PHP |
| 公开站，几十到几百人同时点页面 | 没有公开支持证据。先迁 Postgres、把库放在本地快盘，仍然保持 1 个进程 | 静态页 + CDN 后，页面容量离开 PHP。Mini 上会员写入仍受 Apache `MaxRequestWorkers` 和 MySQL 限制；FPM 部署才受 `pm.max_children` 限制 |
| 再往上加机器 | 多副本与产品设计相反 | 可以加 PHP 机器和只读库；播放继续在 CDN |

## 5. Seerr 能不能换掉短剧站

**不能。** 它做不了这个站的主程序。

短剧站需要、而 Seerr 没有的东西：

- 运营自己的分集和播放地址，而不是 TMDB 电影/剧集加 Radarr/Sonarr
- 手机短剧信息流（本 fork 的 `shortdrama`）
- 会员组、试看、VIP、积分、订单
- 剧名、简介、分类的内容语言（Seerr 的简体是求片界面译文：`src/i18n/locale/zh_Hans.json` 有 1669 条，网页会加载它。空的是另一份 `server/i18n/locale/zh-Hans.json`，不代表界面没有简体）
- 在国内不依赖 TMDB 就能开站
- 用静态页和 CDN 扛公开访问，同时把视频流量放到播放域名

把短剧文件丢进 Jellyfin、再用 Seerr 做「发现」，播放界面会变成媒体服务器，会员和 `shortdrama` 主题都用不上。那是换产品，不是迁移。

可以并存的做法：

1. 短剧公网站继续是 MacCMS + `template/shortdrama`。
2. 若还自建 Jellyfin、Plex 或 Emby，给朋友求电影/电视剧，Seerr 用**另一个子域名**（它不支持挂在子目录）。不要把 Seerr 嵌进短剧播放页。
3. 两套用户、两套库，不打通 VIP 和积分。Seerr 没有这条数据。

## 6. 对本 fork 的建议

1. **短剧产品路径不变：** [maccms10](https://github.com/jmwasky-creative/maccms10) 的 `mini-deploy` + `template/shortdrama`。Seerr fork 不要接进这个前台，也不要替换播放器。
2. **Seerr 只做旁路求片：** [jmwasky-creative/seerr](https://github.com/jmwasky-creative/seerr) 单独部署，一个容器，端口 5055，反代用子域名。发现页若要在国内用，按官方网络设置走代理。网页语言可以选简体中文，译文在 `src/i18n/locale/zh_Hans.json`。这不补上剧名和分类的内容语言，也不去掉对 TMDB 的依赖。
3. **Seerr 的容量做法：** 保持单实例。SQLite 放本机 ext4 一类文件系统，不要放 ZFS、NFS 或 Windows SMB。注册用户明显多过家庭规模、或 WAL 写入已经拖慢页面时，再按文档迁到 PostgreSQL。调大 `DB_POOL_SIZE` 不会变成多副本。
4. **短剧站的容量做法：** 公开列表和详情优先静态 HTML + CDN。当前 Mini 镜像是 Apache prefork，同时动态页看 `MaxRequestWorkers`（Debian 11 默认 150，本 Dockerfile 没改）。小机器按内存把这个数降下来。`pm.max_children` 只在改成 PHP-FPM 之后才有作用。采集和生成静态避开播放高峰。播放地址用独立 CDN；并发看片不按 PHP 进程数估算。会员、VIP、积分继续走现在的会员组。默认文件缓存在单机够用；多机 PHP 时再考虑把 `application/config.php` 里的缓存和会话换成 Redis，那是部署变化，不是这次要改的代码。
5. **许可证：** 继续按本仓库 Apache-2.0 文本保留版权与变更说明，并知道官网另有著作权登记声明。Seerr 侧按 MIT 保留版权声明即可。

## 资料

调研时读过、并在上文引用的主要页面：

- https://docs.seerr.dev/
- https://docs.seerr.dev/getting-started/docker/
- https://docs.seerr.dev/getting-started/buildfromsource/
- https://docs.seerr.dev/extending-seerr/database-config/
- https://docs.seerr.dev/extending-seerr/reverse-proxy/
- https://docs.seerr.dev/using-seerr/settings/general/
- https://docs.seerr.dev/using-seerr/settings/network/
- https://docs.seerr.dev/using-seerr/settings/jobs&cache/
- https://github.com/seerr-team/seerr （`package.json`、`Dockerfile`、`server/job/schedule.ts`、`src/pages/_app.tsx`、`src/context/LanguageContext.tsx`、`src/i18n/locale/zh_Hans.json`、`server/i18n/locale/zh-Hans.json`，分支 `develop`）
- 本仓库 `deploy/Dockerfile`（`php:7.4-apache`，`apache2-foreground`）
- https://github.com/docker-library/php/blob/14a53e7cbf88bd59af72d086418844a3e0b4160a/7.4/buster/apache/Dockerfile （`a2enmod mpm_prefork`；bullseye 标签的镜像层含同一条命令）
- https://sources.debian.org/data/main/a/apache2/2.4.62-1~deb11u1/debian/config-dir/mods-available/mpm_prefork.conf （`MaxRequestWorkers 150`）
- https://github.com/seerr-team/seerr/pull/1901
- https://github.com/seerr-team/seerr/discussions/931
- https://github.com/sct/overseerr/discussions/502
- https://github.com/sct/overseerr/issues/3510
- https://www.sqlite.org/wal.html
- https://www.php.net/manual/en/install.fpm.configuration.php
- https://www.maccms.cn/doc/v10/index.html
- https://www.maccms.plus/config/
- https://mac-cms.com/cms/
- 本仓库：`README.md`、`LICENSE`、`composer.json`、`index.php`、`thinkphp/base.php`、`application/config.php`、`application/database.php`、`application/admin/controller/Make.php`、`application/extra/maccms.php.example`、`deploy/docker-compose.yml`、`deploy/README.txt`、`template/shortdrama/README.txt`
