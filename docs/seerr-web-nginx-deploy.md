# Seerr Web 前端（`web/`）Nginx 同域部署指南

本文档说明如何将前端目录 `web/` 的构建产物与 MacCMS10 部署在同一域名下（推荐路径 `/app/`），并给出 HTTPS、混合内容、防盗链 TS 代理与后端配置检查清单。

---

## 1. 后端配置检查清单（MacCMS10 后台）

在上线前，请先确认 MacCMS10 管理后台与运行环境满足以下条件：

1. **开启「公开 API」**：后台 -> 系统 -> 站外入库/API 配置 -> 公开 API（`api.publicapi.status`）设为 **开启（`1`）**。
2. **关闭 `charge` 白名单模式**：将 `api.publicapi.charge` 设为 **关闭（`0`）**。
   - 原因：`charge = 1` 时会按客户端 `REMOTE_ADDR` 校验授权 IP，浏览器直连 `/api.php` 的所有请求都会被拦截。
3. **确认短剧分类 ID**：记录后台中短剧（或竖屏剧）分类的 `type_id`，并在前端构建环境变量 `VITE_SHORT_DRAMA_TYPE_IDS` 中配置（逗号分隔）。
4. **选定配色**：构建前设置 `VITE_SKIN`。`default` 为原靛蓝夜，`gold` 为鎏金暗夜，`aurora` 为极光青，`light` 为白底（剧场竖滑、沉浸播放和普通播放页保持深色）。只换颜色，布局相同。上线后仍可用 `?theme=light` 在当前标签页临时预览。
5. **CORS 开关保持默认关闭**：生产环境采用同域部署（前端 `/app/` + 接口 `/api.php`），无需开启 CORS。仅在本地 `vite dev` 联调时，通过环境变量 `MACCMS_API_CORS_ORIGINS` 或 `$GLOBALS['config']['api']['cors_origins']` 配置精确白名单（例如 `http://localhost:5173`）。

---

## 2. Nginx 同域配置示例

将 `web/` 构建产物（`web/dist/`）放到站点根目录下的 `/app/`（例如 `/var/www/maccms10/public/app/` 或 `/var/www/maccms10/app/`）。

关键原则：
- `/api.php`、`/upload/`、`/static/` 等 MacCMS10 原有路由优先匹配，**不得**被前端 SPA 回退规则覆盖。
- `/app/` 启用 `try_files $uri $uri/ /app/index.html;` 实现前端路由刷新不 404。
- `/app/assets/` 等带哈希的静态资源设置长缓存，`index.html` 与 Service Worker（`sw.js` / `manifest.webmanifest`）禁用强缓存以便及时更新。

```nginx
server {
    listen 443 ssl http2;
    server_name cms.example.com;

    ssl_certificate     /etc/nginx/ssl/cms.example.com.pem;
    ssl_certificate_key /etc/nginx/ssl/cms.example.com.key;

    root /var/www/maccms10;
    index index.php index.html;

    # 1. MacCMS10 接口与静态资源直通（避免被 SPA 回退吞掉）
    location ^~ /upload/ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    location ~ ^/api\.php(/.*)?$ {
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root/api.php;
        fastcgi_param PATH_INFO $1;
        fastcgi_pass unix:/run/php/php-fpm.sock;
    }

    # 2. Seerr Web 前端（/app/ SPA 回退）
    location = /app {
        return 301 /app/;
    }

    location ^~ /app/assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    location ~* ^/app/(index\.html|sw\.js|manifest\.webmanifest)$ {
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        try_files $uri =404;
    }

    location ^~ /app/ {
        try_files $uri $uri/ /app/index.html;
    }

    # 3. MacCMS10 原有前台/后台入口保持不变
    location / {
        if (!-e $request_filename) {
            rewrite ^/(.*)$ /index.php?s=/$1 last;
        }
    }

    location ~ \.php$ {
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        fastcgi_pass unix:/run/php/php-fpm.sock;
    }
}

server {
    listen 80;
    server_name cms.example.com;
    return 301 https://$host$request_uri;
}
```

---

## 3. HTTPS 与混合内容（Mixed Content）说明

1. **全站必须启用 HTTPS**：PWA 安装、Service Worker 离线缓存、部分移动端浏览器媒体自动播放策略均依赖安全上下文（HTTPS）。
2. **混合内容拦截**：当页面通过 `https://` 加载时，浏览器会拦截直接请求 `http://` 的视频流（m3u8 / mp4）或图片：
   - 优先将片源切换为 `https://`（或自有 CDN HTTPS 域名）。
   - 若第三方源仅提供 `http://` 且未开放 CORS，`hls.js` 直连失败后，前端可自动降级调用后端 `/api.php/vod/proxy_m3u8?vod_id=...&sid=...&nid=...` 代理清单；**注意**：`proxy_m3u8` 默认只改写清单、保持 `.ts` 分片直连，若分片本身也为 `http://` 仍会触发混合内容拦截，此时需改用 HTTPS 片源或下节的 Nginx 分片反代。

---

## 4. 可选：TS 分片 Referer 白名单代理（Nginx `proxy_pass`）

当第三方 CDN 对 `.ts` 视频分片强制校验 `Referer` 或需要将 `http://` 分片转为同域 `https://` 时，**不要通过 PHP 转发分片**（会迅速耗尽 PHP-FPM Worker 与内存），应直接在 Nginx 层做**严格主机白名单** `proxy_pass`：

```nginx
# 在 http {} 块中定义允许反代的上游域名白名单（防开放代理 / SSRF）
map $arg_host $allowed_ts_upstream {
    default "";
    "cdn1.example-media.com" "https://cdn1.example-media.com";
    "cdn2.example-media.com" "https://cdn2.example-media.com";
}
```

在 `server {}` 中增加分片反代 location：

```nginx
    # 示例：/ts-proxy/<path>?host=cdn1.example-media.com
    location ~ ^/ts-proxy/(.*)$ {
        if ($allowed_ts_upstream = "") {
            return 403;
        }

        resolver 1.1.1.1 8.8.8.8 valid=300s ipv6=off;
        proxy_pass $allowed_ts_upstream/$1$is_args$args;
        proxy_ssl_server_name on;
        proxy_set_header Host $arg_host;
        proxy_set_header Referer "https://$arg_host/";
        proxy_hide_header Access-Control-Allow-Origin;
        add_header Access-Control-Allow-Origin "https://cms.example.com" always;

        proxy_buffering on;
        proxy_read_timeout 15s;
    }
```

> 安全提示：严禁在 Nginx 中对未校验的用户传入 URL 直接 `proxy_pass $arg_url`，必须使用 `map` 白名单精确匹配域名，否则会形成开放代理与 SSRF 漏洞。
