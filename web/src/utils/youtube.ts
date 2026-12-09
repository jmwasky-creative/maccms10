const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const YOUTUBE_THUMB_HOSTS = new Set([
  'i.ytimg.com',
  'i1.ytimg.com',
  'i2.ytimg.com',
  'i3.ytimg.com',
  'i4.ytimg.com',
  'img.youtube.com',
]);

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extract a validated 11-character YouTube video ID from supported URLs or `yt:<id>`.
 */
export function extractYouTubeVideoId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('yt:')) {
    const candidate = trimmed.slice(3).trim();
    return VIDEO_ID_RE.test(candidate) ? candidate : null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  const pathname = parsed.pathname.replace(/\/+$/, '');
  const segments = pathname.split('/').filter(Boolean);

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = segments[0] || '';
    return VIDEO_ID_RE.test(id) ? id : null;
  }

  if (pathname === '/watch') {
    const id = parsed.searchParams.get('v') || '';
    return VIDEO_ID_RE.test(id) ? id : null;
  }

  if (
    segments.length >= 2 &&
    (segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live')
  ) {
    const id = segments[1] || '';
    return VIDEO_ID_RE.test(id) ? id : null;
  }

  return null;
}

export function isYouTubeUrl(url: string): boolean {
  return extractYouTubeVideoId(url) !== null;
}

export function isYouTubeShortsUrl(url: string): boolean {
  if (!url) return false;
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return false;
  return parsed.pathname.startsWith('/shorts/') && extractYouTubeVideoId(url) !== null;
}

export function isYouTubeThumbnailUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      YOUTUBE_THUMB_HOSTS.has(parsed.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

const IN_APP_BROWSER_RE =
  /(MicroMessenger|Weibo|QQ\/|BytedanceWebview|Musical_ly|Aweme|Line\/|FBAN|FBAV|Instagram)/i;

export function isInAppBrowser(userAgent?: string): boolean {
  const ua =
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  return IN_APP_BROWSER_RE.test(ua);
}

export function getYouTubeWatchUrl(videoIdOrUrl: string, startSeconds?: number): string {
  const id =
    extractYouTubeVideoId(videoIdOrUrl) ||
    (VIDEO_ID_RE.test(videoIdOrUrl) ? videoIdOrUrl : '');
  if (!id) {
    return 'https://www.youtube.com/';
  }
  const sec =
    startSeconds && Number.isFinite(startSeconds) && startSeconds >= 2
      ? Math.floor(startSeconds)
      : 0;
  if (isYouTubeShortsUrl(videoIdOrUrl) && sec === 0) {
    return `https://www.youtube.com/shorts/${id}`;
  }
  return `https://www.youtube.com/watch?v=${id}${sec > 0 ? `&t=${sec}s` : ''}`;
}

export interface YouTubeExternalOpenTarget {
  href: string;
  fallbackUrl: string;
  isAndroidIntent: boolean;
}

/**
 * Build a native-gesture external open URL:
 * - Android Chrome/Edge (outside in-app WebViews): intent:// to launch YouTube App with web fallback
 * - iOS Safari / Desktop / In-App WebViews: standard HTTPS Universal Link / watch URL
 */
export function getYouTubeExternalOpenUrl(
  videoIdOrUrl: string,
  opts: { startSeconds?: number; userAgent?: string } = {},
): YouTubeExternalOpenTarget {
  const fallbackUrl = getYouTubeWatchUrl(videoIdOrUrl, opts.startSeconds);
  const ua =
    opts.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const isAndroidChrome =
    /Android/i.test(ua) && /(Chrome|EdgA)/i.test(ua) && !isInAppBrowser(ua);

  if (isAndroidChrome && fallbackUrl.startsWith('https://')) {
    const stripped = fallbackUrl.slice('https://'.length);
    return {
      href: `intent://${stripped}#Intent;package=com.google.android.youtube;scheme=https;S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`,
      fallbackUrl,
      isAndroidIntent: true,
    };
  }

  return {
    href: fallbackUrl,
    fallbackUrl,
    isAndroidIntent: false,
  };
}

export function getYouTubeThumbnailUrl(
  videoId: string,
  quality: 'hqdefault' | 'sddefault' | 'maxresdefault' = 'hqdefault',
): string {
  const safeId = VIDEO_ID_RE.test(videoId) ? videoId : '';
  return safeId ? `https://i.ytimg.com/vi/${safeId}/${quality}.jpg` : '';
}

export interface YouTubeEmbedOptions {
  autoplay?: boolean;
  mute?: boolean;
  controls?: boolean;
  start?: number;
  loop?: boolean;
  ccLang?: string;
  origin?: string;
}

export function getYouTubeEmbedUrl(videoId: string, opts: YouTubeEmbedOptions = {}): string {
  const params = new URLSearchParams();
  params.set('enablejsapi', '1');
  params.set('playsinline', '1');
  params.set('rel', '0');
  params.set('modestbranding', '1');
  params.set('iv_load_policy', '3');
  params.set('autoplay', opts.autoplay === false ? '0' : '1');
  params.set('mute', opts.mute ? '1' : '0');
  params.set('controls', opts.controls === false ? '0' : '1');

  if (opts.start && opts.start > 0) {
    params.set('start', String(Math.floor(opts.start)));
  }

  if (opts.loop) {
    params.set('loop', '1');
    params.set('playlist', videoId);
  }

  const ccLang = opts.ccLang || 'zh-Hans';
  params.set('cc_load_policy', '1');
  params.set('cc_lang_pref', ccLang);

  if (opts.origin) {
    params.set('origin', opts.origin);
  }

  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}
