import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyYouTubePlayerError,
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  isYouTubeShortsUrl,
  isYouTubeThumbnailUrl,
  isYouTubeUrl,
  readYouTubeWidgetErrorCode,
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
    'https://www.youtube.com/watch?v=_ak28Nr7JAU',
  );

  const embed = getYouTubeEmbedUrl('e-P5IFTqB98', {
    autoplay: true,
    mute: true,
    controls: false,
    loop: true,
    start: 15,
    ccLang: 'zh-Hans',
  });
  assert.ok(embed.startsWith('https://www.youtube.com/embed/e-P5IFTqB98?'));
  assert.ok(embed.includes('enablejsapi=1'));
  assert.ok(embed.includes('mute=1'));
  assert.ok(embed.includes('controls=0'));
  assert.ok(embed.includes('loop=1'));
  assert.ok(embed.includes('playlist=e-P5IFTqB98'));
  assert.ok(embed.includes('start=15'));
  assert.ok(embed.includes('cc_lang_pref=zh-Hans'));
});

test('player errors distinguish a bot-login wall from an embed ban', () => {
  const auth = classifyYouTubePlayerError(150, 'auth');
  assert.equal(auth.kind, 'auth');
  assert.equal(auth.coverPlayer, false);
  assert.equal(auth.message.includes('作者已禁止'), false);
  assert.equal(auth.message.includes('站点不需要账号'), true);

  const banned = classifyYouTubePlayerError(150, null);
  assert.equal(banned.kind, 'embed-disabled');
  assert.equal(banned.coverPlayer, false);

  const config = classifyYouTubePlayerError(153, null);
  assert.equal(config.kind, 'config');
  assert.equal(config.coverPlayer, false);

  const widget = readYouTubeWidgetErrorCode(
    '{"event":"infoDelivery","info":{"videoData":{"errorCode":"auth","video_id":"dTBqWk5QIuI"}}}',
  );
  assert.equal(widget, 'auth');
  assert.equal(readYouTubeWidgetErrorCode('not-json'), null);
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
