export interface EpisodeRange {
  label: string;
  start: number;
  end: number;
}

/**
 * Format engagement counts like Hongguo/Douyin (e.g. 18420 -> "1.8万").
 */
export function formatShortCount(count: number | undefined | null): string {
  const n = Number(count || 0);
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 100_000_000) {
    return `${(n / 100_000_000).toFixed(1).replace(/\.0$/, '')}亿`;
  }
  if (n >= 10_000) {
    return `${(n / 10_000).toFixed(1).replace(/\.0$/, '')}万`;
  }
  return String(Math.floor(n));
}

/**
 * Format seconds to mm:ss or hh:mm:ss for scrub preview.
 */
export function formatMediaTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Partition episodes into ranges (e.g. 1-30, 31-60) for Hongguo-style episode drawer tabs.
 */
export function buildEpisodeRanges(total: number, pageSize = 30): EpisodeRange[] {
  if (total <= 0 || pageSize <= 0) return [];
  const ranges: EpisodeRange[] = [];
  for (let start = 1; start <= total; start += pageSize) {
    const end = Math.min(total, start + pageSize - 1);
    ranges.push({
      label: `${start}-${end}`,
      start,
      end,
    });
  }
  return ranges;
}

/**
 * VePlayer-demo DOM virtualization window: render active slide +/- radius (default 2).
 */
export function isSlideInRenderWindow(
  activeIndex: number,
  index: number,
  radius = 2,
): boolean {
  return Math.abs(activeIndex - index) <= radius;
}

/**
 * VePlayer-demo preload window: prevCount = 1, nextCount = 2.
 */
export function getPreloadIndices(
  activeIndex: number,
  total: number,
  prevCount = 1,
  nextCount = 2,
): number[] {
  if (total <= 0) return [];
  const result: number[] = [];
  for (let offset = 1; offset <= nextCount; offset += 1) {
    const idx = activeIndex + offset;
    if (idx >= 0 && idx < total) {
      result.push(idx);
    }
  }
  for (let offset = 1; offset <= prevCount; offset += 1) {
    const idx = activeIndex - offset;
    if (idx >= 0 && idx < total) {
      result.push(idx);
    }
  }
  return result;
}

/**
 * Determine whether ShortVideoSwiper should snap to initialIndex.
 * Must return true ONLY when slides populate from empty OR initialIndex itself changes,
 * and NEVER when slides.length merely grows during infinite-scroll pagination.
 */
export function shouldSyncInitialIndex(params: {
  slidesLength: number;
  initialIndex: number;
  prevInitialIndex: number;
  syncedInitialSlides: boolean;
  activeIndex: number;
}): boolean {
  const { slidesLength, initialIndex, prevInitialIndex, syncedInitialSlides, activeIndex } = params;
  if (slidesLength <= 0) return false;
  if (initialIndex < 0 || initialIndex >= slidesLength) return false;
  const firstPopulate = !syncedInitialSlides;
  const initialIndexChanged = initialIndex !== prevInitialIndex;
  return (firstPopulate || initialIndexChanged) && initialIndex !== activeIndex;
}
