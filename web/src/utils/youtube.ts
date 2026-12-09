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

export function getYouTubeWatchUrl(videoIdOrUrl: string): string {
  const id = extractYouTubeVideoId(videoIdOrUrl) || (VIDEO_ID_RE.test(videoIdOrUrl) ? videoIdOrUrl : '');
  return id ? `https://www.youtube.com/watch?v=${id}` : 'https://www.youtube.com/';
}

export function getYouTubeThumbnailUrl(
  videoId: string,
  quality: 'hqdefault' | 'sddefault' | 'maxresdefault' = 'hqdefault',
): string {
  const safeId = VIDEO_ID_RE.test(videoId) ? videoId : '';
  return safeId ? `https://i.ytimg.com/vi/${safeId}/${quality}.jpg` : '';
}

/** First-party embed host. Privacy-enhanced nocookie embeds are anonymous and trip YouTube's bot check. */
export const YOUTUBE_EMBED_HOST = 'https://www.youtube.com';

export type YouTubePlayerErrorKind = 'auth' | 'embed-disabled' | 'missing' | 'config' | 'generic';

export interface YouTubePlayerErrorInfo {
  kind: YouTubePlayerErrorKind;
  message: string;
  /** Cover the iframe only when YouTube itself did not render an explanation. */
  coverPlayer: boolean;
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

/**
 * YouTube posts player details to the parent. `videoData.errorCode === "auth"`
 * means the bot/login wall, even when the numeric onError code is 150.
 */
export function readYouTubeWidgetErrorCode(data: unknown): string | null {
  let payload = data;
  if (typeof data === 'string') {
    try {
      payload = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (!payload || typeof payload !== 'object') return null;
  const info = (payload as { info?: unknown }).info;
  if (!info || typeof info !== 'object') return null;
  const videoData = (info as { videoData?: { errorCode?: unknown } }).videoData;
  const code = videoData?.errorCode;
  return typeof code === 'string' && code ? code : null;
}

export function classifyYouTubePlayerError(
  code: number,
  internalErrorCode?: string | null,
): YouTubePlayerErrorInfo {
  if (internalErrorCode === 'auth') {
    return {
      kind: 'auth',
      message:
        'YouTube 正在要求当前网络登录，以确认不是机器人。站点不需要账号，这个视频也允许嵌入。请关闭代理或换一个普通网络后再看，也可以前往 YouTube 观看。',
      coverPlayer: false,
    };
  }
  if (code === 153) {
    return {
      kind: 'config',
      message: 'YouTube 播放器缺少来源信息，暂时不能嵌入播放。请刷新页面或前往 YouTube 观看。',
      coverPlayer: false,
    };
  }
  if (code === 101 || code === 150) {
    return {
      kind: 'embed-disabled',
      message: '该视频作者已禁止站外嵌入播放，请前往 YouTube 原站观看',
      coverPlayer: false,
    };
  }
  if (code === 100) {
    return {
      kind: 'missing',
      message: '该 YouTube 视频不存在或已设为私密',
      coverPlayer: false,
    };
  }
  return {
    kind: 'generic',
    message: 'YouTube 播放器加载失败，请检查网络连接或前往原站观看',
    coverPlayer: true,
  };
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

  return `${YOUTUBE_EMBED_HOST}/embed/${videoId}?${params.toString()}`;
}
