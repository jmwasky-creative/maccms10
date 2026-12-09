import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  getYouTubeExternalOpenUrl,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  isInAppBrowser,
  isYouTubeShortsUrl,
  isYouTubeThumbnailUrl,
  isYouTubeUrl,
} from '../src/utils/youtube.ts';
import {
  filterDirectPlayableSources,
  isDirectPlayableUrl,
} from '../src/components/shortdrama/sourceUtils.ts';

test('extractYouTubeVideoId parses official formats and rejects non-YouTube URLs', () => {
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=e-P5IFTqB98'), 'e-P5IFTqB98');
  assert.equal(extractYouTubeVideoId('https://m.youtube.com/watch?v=0FH9cgRhQ-k&t=12s'), '0FH9cgRhQ-k');
  assert.equal(extractYouTubeVideoId('https://youtu.be/QqsLTNkzvaY?si=abc'), 'QqsLTNkzvaY');
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/shorts/_ak28Nr7JAU'), '_ak28Nr7JAU');
  assert.equal(extractYouTubeVideoId('https://www.youtube-nocookie.com/embed/zQGOcOUBi6s'), 'zQGOcOUBi6s');
  assert.equal(extractYouTubeVideoId('yt:lXfEK8G8CUI'), 'lXfEK8G8CUI');

  // Security & validation checks
  assert.equal(extractYouTubeVideoId('https://notyoutube.com/watch?v=e-P5IFTqB98'), null);
  assert.equal(extractYouTubeVideoId('https://evil.example.com/shorts/_ak28Nr7JAU'), null);
  assert.equal(extractYouTubeVideoId('javascript:alert(1)'), null);
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=short'), null);
  assert.equal(isYouTubeUrl('https://www.youtube.com/watch?v=e-P5IFTqB98'), true);
  assert.equal(isYouTubeUrl('https://example.com/video.m3u8'), false);
});

test('isYouTubeShortsUrl, thumbnails, and embed URL generation work properly', () => {
  assert.equal(isYouTubeShortsUrl('https://www.youtube.com/shorts/_ak28Nr7JAU'), true);
  assert.equal(isYouTubeShortsUrl('https://www.youtube.com/watch?v=e-P5IFTqB98'), false);

  const thumb = getYouTubeThumbnailUrl('e-P5IFTqB98');
  assert.equal(thumb, 'https://i.ytimg.com/vi/e-P5IFTqB98/hqdefault.jpg');
  assert.equal(isYouTubeThumbnailUrl(thumb), true);
  assert.equal(isYouTubeThumbnailUrl('https://example.com/poster.jpg'), false);

  assert.equal(
    getYouTubeWatchUrl('https://www.youtube.com/shorts/_ak28Nr7JAU'),
    'https://www.youtube.com/shorts/_ak28Nr7JAU',
  );
  assert.equal(
    getYouTubeWatchUrl('https://www.youtube.com/shorts/_ak28Nr7JAU', 18),
    'https://www.youtube.com/watch?v=_ak28Nr7JAU&t=18s',
  );
  assert.equal(
    getYouTubeWatchUrl('https://www.youtube.com/watch?v=e-P5IFTqB98', 90),
    'https://www.youtube.com/watch?v=e-P5IFTqB98&t=90s',
  );

  const embed = getYouTubeEmbedUrl('e-P5IFTqB98', {
    autoplay: true,
    mute: true,
    controls: false,
    loop: true,
    start: 15,
    ccLang: 'zh-Hans',
  });
  assert.ok(embed.startsWith('https://www.youtube-nocookie.com/embed/e-P5IFTqB98?'));
  assert.ok(embed.includes('enablejsapi=1'));
  assert.ok(embed.includes('mute=1'));
  assert.ok(embed.includes('controls=0'));
  assert.ok(embed.includes('loop=1'));
  assert.ok(embed.includes('playlist=e-P5IFTqB98'));
  assert.ok(embed.includes('start=15'));
  assert.ok(embed.includes('cc_lang_pref=zh-Hans'));
});

test('sourceUtils accepts CMS YouTube URLs while continuing to block jiexi/iframe parsers', () => {
  assert.equal(isDirectPlayableUrl('https://www.youtube.com/watch?v=e-P5IFTqB98'), true);
  assert.equal(isDirectPlayableUrl('https://www.youtube.com/shorts/_ak28Nr7JAU'), true);
  assert.equal(isDirectPlayableUrl('https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'), true);
  assert.equal(isDirectPlayableUrl('https://jiexi.example.com/?url=123'), false);

  const filtered = filterDirectPlayableSources([
    {
      from: 'youtube',
      player_info: { show: 'YouTube官方播放器', from: 'youtube' },
      urls: [{ name: 'Ep 1', url: 'https://www.youtube.com/watch?v=e-P5IFTqB98' }],
    },
    {
      from: 'jiexi',
      urls: [{ name: 'Bad', url: 'https://jiexi.example.com/play/1' }],
    },
  ]);

  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].from, 'youtube');
  assert.equal(filtered[0].urls.length, 1);
});

test('getYouTubeExternalOpenUrl routes Android Chrome to intent:// and iOS/Desktop/WebView to HTTPS', () => {
  const iosUa = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const androidChromeUa = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  const wechatAndroidUa = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 MicroMessenger/8.0.50';

  const iosRes = getYouTubeExternalOpenUrl('https://www.youtube.com/watch?v=e-P5IFTqB98', {
    startSeconds: 45,
    userAgent: iosUa,
  });
  assert.equal(iosRes.isAndroidIntent, false);
  assert.equal(iosRes.href, 'https://www.youtube.com/watch?v=e-P5IFTqB98&t=45s');

  const androidRes = getYouTubeExternalOpenUrl('https://www.youtube.com/watch?v=e-P5IFTqB98', {
    startSeconds: 45,
    userAgent: androidChromeUa,
  });
  assert.equal(androidRes.isAndroidIntent, true);
  assert.ok(androidRes.href.startsWith('intent://www.youtube.com/watch?v=e-P5IFTqB98&t=45s#Intent;package=com.google.android.youtube;scheme=https;S.browser_fallback_url='));

  assert.equal(isInAppBrowser(wechatAndroidUa), true);
  const wechatRes = getYouTubeExternalOpenUrl('https://www.youtube.com/watch?v=e-P5IFTqB98', {
    userAgent: wechatAndroidUa,
  });
  assert.equal(wechatRes.isAndroidIntent, false);
  assert.equal(wechatRes.href, 'https://www.youtube.com/watch?v=e-P5IFTqB98');
});
