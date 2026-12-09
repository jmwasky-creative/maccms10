(function () {
  function extractId(raw) {
    if (!raw) return '';
    var text = String(raw).trim();
    if (text.indexOf('yt:') === 0) {
      var direct = text.slice(3).trim();
      return /^[a-zA-Z0-9_-]{11}$/.test(direct) ? direct : '';
    }
    try {
      var u = new URL(text);
      var host = u.hostname.toLowerCase();
      var allowed = [
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'music.youtube.com',
        'youtu.be',
        'www.youtu.be',
        'youtube-nocookie.com',
        'www.youtube-nocookie.com',
      ];
      if (allowed.indexOf(host) === -1) return '';
      var path = u.pathname.replace(/\/+$/, '');
      var segs = path.split('/').filter(Boolean);
      var id = '';
      if (host === 'youtu.be' || host === 'www.youtu.be') {
        id = segs[0] || '';
      } else if (path === '/watch') {
        id = u.searchParams.get('v') || '';
      } else if (segs.length >= 2 && ['shorts', 'embed', 'live'].indexOf(segs[0]) !== -1) {
        id = segs[1] || '';
      }
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
    } catch (e) {
      return '';
    }
  }

  var vid = extractId(MacPlayer.PlayUrl);
  if (!vid) {
    MacPlayer.Html =
      '<div style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:#000;color:#fca5a5;font-size:14px;">无效的 YouTube 视频链接</div>';
  } else {
    var embedUrl =
      'https://www.youtube.com/embed/' +
      vid +
      '?autoplay=1&rel=0&playsinline=1&modestbranding=1&cc_load_policy=1&cc_lang_pref=zh-Hans';
    MacPlayer.Html =
      '<iframe width="100%" height="100%" src="' +
      embedUrl +
      '" referrerpolicy="strict-origin-when-cross-origin" frameborder="0" scrolling="no" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen="allowfullscreen"></iframe>';
  }
  MacPlayer.Show();
})();
