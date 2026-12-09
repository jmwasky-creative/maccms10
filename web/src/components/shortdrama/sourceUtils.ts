import type { VodEpisode, VodPlaySource } from '../../types/cms';
import { isYouTubeUrl } from '../../utils/youtube.ts';

export interface PlayableSource {
  /** 1-based source index matching MacCMS sid */
  sid: number;
  from: string;
  label: string;
  urls: VodEpisode[];
}

const EXCLUDED_FROM_RE = /(iframe|link|swf|parse|jiexi|yun|pan|share)/i;
const DIRECT_URL_RE = /\.(m3u8|mp4|mov|webm)(\?|#|$)/i;

export function isDirectPlayableUrl(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (isYouTubeUrl(trimmed)) {
    return true;
  }
  if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/')) {
    return false;
  }
  if (EXCLUDED_FROM_RE.test(trimmed) && !DIRECT_URL_RE.test(trimmed)) {
    return false;
  }
  return DIRECT_URL_RE.test(trimmed) || trimmed.includes('proxy_m3u8');
}

export function isHlsUrl(url: string): boolean {
  if (!url) return false;
  return /\.m3u8(\?|#|$)/i.test(url) || url.includes('proxy_m3u8');
}

/**
 * Filter VodPlaySource[] to direct-link playable sources (m3u8/mp4),
 * preserving 1-based sid from the original vod_play_list when possible.
 */
export function filterDirectPlayableSources(sources: VodPlaySource[] = []): PlayableSource[] {
  const result: PlayableSource[] = [];
  sources.forEach((source, idx) => {
    const from = source.from || source.player_info?.from || '';
    if (EXCLUDED_FROM_RE.test(from)) {
      // Only keep if URLs themselves are direct m3u8/mp4
      const directUrls = (source.urls || []).filter((u) => isDirectPlayableUrl(u.url));
      if (directUrls.length === 0) return;
      result.push({
        sid: idx + 1,
        from,
        label: source.player_info?.show || from || `线路 ${idx + 1}`,
        urls: directUrls,
      });
      return;
    }

    const directUrls = (source.urls || []).filter((u) => isDirectPlayableUrl(u.url));
    if (directUrls.length > 0) {
      result.push({
        sid: idx + 1,
        from,
        label: source.player_info?.show || from || `线路 ${idx + 1}`,
        urls: directUrls,
      });
    }
  });
  return result;
}
