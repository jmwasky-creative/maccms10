苹果 CMS v10（magicblack/maccms10）Docker 部署说明
================================================
本目录是 Mini 本地部署脚本的脱敏副本。密钥请放在本机 .env / credentials.txt（勿提交）。

本地
  http://127.0.0.1:8013/

路径（本机）
  项目/脚本: /Volumes/Work/docker/apps/maccms10
  源码工作区: /Volumes/DockerData/apps/maccms10/html
  运行时站点卷: Docker volume maccms_html
  数据库卷: Docker volume maccms_mysql

安装向导数据库填写（不要用 localhost）
  服务器主机: maccms-db
  端口: 3306
  数据库名: maccms
  用户名: maccms
  密码: 见本机 .env（勿入库）
  表前缀: mac_

启停
  source /Volumes/Work/docker/env.sh
  ./start.sh
  ./stop.sh

临时公网隧道
  ./tunnel.sh
  ./stop-tunnel.sh

配置模板
  仓库内 application/extra/maccms.php.example
  仓库内 application/database.php.example
  复制为 maccms.php / database.php 后填入本机密钥。
