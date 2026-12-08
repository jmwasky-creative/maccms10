# Nuxt Movies

MacCMS 前台主题。外观参照 [Nuxt Movies](https://movies.nuxt.space)（暗色影院、左侧图标栏、手机底栏、主视觉、海报墙）。运行时仍是本站 Twig 主题，片库、播放、会员、积分都走 MacCMS，不接 TMDB，也不另起 Nuxt / Node 服务。

`default` 主题没有改动。

## 启用

1. 后台 **系统 → 网站参数配置**。
2. **网站模板** 选 `nuxtmovies`。
3. **手机模板** 也选 `nuxtmovies`。这一套是自适应的，手机端不要再指回 `default`。
4. 保存。若开了页面缓存，清一次缓存后再看前台。

多站点在 **站群** 里把对应域名的模板目录改成 `nuxtmovies`。

配置文件等价项（一般不用手改，后台保存会写回 `application/extra/maccms.php`）：

```php
'site' => [
    'template_dir' => 'nuxtmovies',
    'mob_template_dir' => 'nuxtmovies',
],
```

## 保留的 CMS 能力

主题在 Page Builder 薄壳上铺了全站页面（文章、漫画、明星、专题、直播、留言、会员、升级、积分、订单等），再把影视首页 / 分类 / 筛选 / 搜索 / 详情 / 播放换成影院版式。

- 数据：`mac_vod`、`mac_top_types`、`mac_url_vod_play` 等，分类名来自后台，不写死「电影 / 电视剧」。
- 播放：播放页引入 `vod_player`，原样输出 `player_data` 与 `player_js`（站点原播放器，含选集、权限和报错）。独立播放器框仍是 `vod/player`。
- 互动：收藏、顶踩、评论、登录弹窗、验证码、分页走 `@shared` 组件。
- 左侧「更多」和手机右上角菜单进入会员中心、升级 / 充值、积分、收藏、文章、漫画等。

首页、分类、筛选、搜索、详情、播放、全部影片是手写模板。在主题设计里重新发布这些页会覆盖手写版式；其余页面仍可在 Page Builder 里改。

## 校验

主题闸 strict 模式的契约、模板编译、函数白名单已通过。冒烟渲染需要数据库，本环境未跑。
