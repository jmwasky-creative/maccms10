Phone short-drama theme (template/shortdrama)
=============================================

This theme is a phone-only short-drama frontend. On a wide screen it stays
a centered phone column. It does not replace template/default: pages this
theme does not override (VIP purchase, points log, orders, favorites,
history, check-in, invite, points mall, profile, password reset) are read
from template/default and shown in the phone column.

Enable
------
1. Admin → System → Site settings
   Website template: shortdrama
   Mobile template:  shortdrama
   Or edit the local (untracked) application/extra/maccms.php:
     site.template_dir     = shortdrama
     site.mob_template_dir = shortdrama
   application/extra/maccms.php.example in this branch already uses those values.
2. Delete runtime/temp and runtime/cache so compiled templates refresh.
3. Open the site. Home, category, play, search, rank, and topics are the new UI.
   Sign in from Me. A new account is created the first time that name is used
   (api.php/user/login_or_register).

Content languages
-----------------
UI strings follow the CMS content language: en-us, zh-cn, zh-tw.
The EN / 简 / 繁 control sets the mac_content_lang cookie and reloads.
It does not put ?lang= on the URL, so category and search filters are unchanged.
type_en is only a URL slug and is not shown or translated.
Drama titles, blurbs, and category names use the CMS content-language overlay.

Playback
--------
Play pages use the existing player (m3u8/mp4 lines, {$player_data}{$player_js}).
sd_boot.html loads template/default/asset/js/jquery.js before the theme scripts.
player.js and dplayer need that $ or the play page stays blank.
The CMS is not a transcoder. Episode chips, next episode, and resume position
are in this theme. Watch history is also written to the member play log when
you are signed in.

Not in this theme
-----------------
Manga, live, articles, the website directory, and the guestbook stay on the
default templates if a link still reaches them.
To restore the desktop film portal, set template_dir and mob_template_dir
back to default.
