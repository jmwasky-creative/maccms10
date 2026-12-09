import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEpisodeRanges,
  formatMediaTime,
  formatShortCount,
  getPreloadIndices,
  isSlideInRenderWindow,
  shouldSyncInitialIndex,
} from '../src/components/shortdrama/formatUtils.ts';
import {
  filterDirectPlayableSources,
  isDirectPlayableUrl,
  isHlsUrl,
} from '../src/components/shortdrama/sourceUtils.ts';

test('formatShortCount handles edge values and Wan/Yi thresholds', () => {
  assert.equal(formatShortCount(0), '0');
  assert.equal(formatShortCount(-5), '0');
  assert.equal(formatShortCount(null), '0');
  assert.equal(formatShortCount(undefined), '0');
  assert.equal(formatShortCount(999), '999');
  assert.equal(formatShortCount(10000), '1万');
  assert.equal(formatShortCount(18420), '1.8万');
  assert.equal(formatShortCount(100000000), '1亿');
  assert.equal(formatShortCount(235000000), '2.4亿');
});

test('formatMediaTime formats seconds, minutes, hours, and guards invalid input', () => {
  assert.equal(formatMediaTime(-10), '00:00');
  assert.equal(formatMediaTime(Number.NaN), '00:00');
  assert.equal(formatMediaTime(0), '00:00');
  assert.equal(formatMediaTime(9.9), '00:09');
  assert.equal(formatMediaTime(75), '01:15');
  assert.equal(formatMediaTime(3661), '01:01:01');
});

test('buildEpisodeRanges partitions episodes into Hongguo drawer tabs', () => {
  assert.deepEqual(buildEpisodeRanges(0), []);
  assert.deepEqual(buildEpisodeRanges(1), [{ label: '1-1', start: 1, end: 1 }]);
  assert.deepEqual(buildEpisodeRanges(30), [{ label: '1-30', start: 1, end: 30 }]);
  assert.deepEqual(buildEpisodeRanges(36), [
    { label: '1-30', start: 1, end: 30 },
    { label: '31-36', start: 31, end: 36 },
  ]);
  assert.deepEqual(buildEpisodeRanges(65, 30), [
    { label: '1-30', start: 1, end: 30 },
    { label: '31-60', start: 31, end: 60 },
    { label: '61-65', start: 61, end: 65 },
  ]);
});

test('isSlideInRenderWindow enforces VePlayer-demo +/-2 virtualization window', () => {
  assert.equal(isSlideInRenderWindow(5, 2), false);
  assert.equal(isSlideInRenderWindow(5, 3), true);
  assert.equal(isSlideInRenderWindow(5, 5), true);
  assert.equal(isSlideInRenderWindow(5, 7), true);
  assert.equal(isSlideInRenderWindow(5, 8), false);
});

test('getPreloadIndices returns next 2 then prev 1 within bounds', () => {
  assert.deepEqual(getPreloadIndices(0, 0), []);
  assert.deepEqual(getPreloadIndices(0, 1), []);
  assert.deepEqual(getPreloadIndices(0, 5), [1, 2]);
  assert.deepEqual(getPreloadIndices(2, 5), [3, 4, 1]);
  assert.deepEqual(getPreloadIndices(4, 5), [3]);
});

test('sourceUtils detects HLS, MP4, proxy_m3u8 and filters non-direct iframe sources', () => {
  assert.equal(isHlsUrl('https://cdn.example.com/v/index.m3u8?token=1'), true);
  assert.equal(isHlsUrl('/api.php/vod/proxy_m3u8?vod_id=1&sid=1&nid=1'), true);
  assert.equal(isHlsUrl('https://cdn.example.com/v/video.mp4'), false);

  assert.equal(isDirectPlayableUrl('https://cdn.example.com/a.mp4'), true);
  assert.equal(isDirectPlayableUrl('https://cdn.example.com/a.m3u8'), true);
  assert.equal(isDirectPlayableUrl('/api.php/vod/proxy_m3u8?vod_id=1&sid=1&nid=1'), true);
  assert.equal(isDirectPlayableUrl('https://parse.example.com/?url=123'), false);
  assert.equal(isDirectPlayableUrl(''), false);

  const sources = filterDirectPlayableSources([
    {
      from: 'iframe_parse',
      urls: [{ name: '第1集', url: 'https://parse.example.com/player?id=1' }],
    },
    {
      from: 'hls_main',
      player_info: { show: '极速HLS', from: 'hls_main' },
      urls: [
        { name: '第1集', url: 'https://cdn.example.com/1.m3u8' },
        { name: '第2集', url: 'https://cdn.example.com/2.mp4' },
      ],
    },
  ]);

  assert.equal(sources.length, 1);
  assert.equal(sources[0].sid, 2); // preserves 1-based original MacCMS sid!
  assert.equal(sources[0].label, '极速HLS');
  assert.equal(sources[0].urls.length, 2);
});

test('shouldSyncInitialIndex syncs on first load or prop change, never on pagination append', () => {
  // First populate from empty: should sync to initialIndex=3
  assert.equal(
    shouldSyncInitialIndex({
      slidesLength: 12,
      initialIndex: 3,
      prevInitialIndex: 3,
      syncedInitialSlides: false,
      activeIndex: 0,
    }),
    true,
  );

  // Pagination append (12 -> 24) while user is on slide 9 and initialIndex stayed 0: MUST NOT snap back!
  assert.equal(
    shouldSyncInitialIndex({
      slidesLength: 24,
      initialIndex: 0,
      prevInitialIndex: 0,
      syncedInitialSlides: true,
      activeIndex: 9,
    }),
    false,
  );

  // Explicit external initialIndex change (e.g. episode jump): should sync
  assert.equal(
    shouldSyncInitialIndex({
      slidesLength: 36,
      initialIndex: 15,
      prevInitialIndex: 0,
      syncedInitialSlides: true,
      activeIndex: 2,
    }),
    true,
  );

  // Out-of-bounds initialIndex: must not sync
  assert.equal(
    shouldSyncInitialIndex({
      slidesLength: 5,
      initialIndex: 8,
      prevInitialIndex: 0,
      syncedInitialSlides: false,
      activeIndex: 0,
    }),
    false,
  );
});
