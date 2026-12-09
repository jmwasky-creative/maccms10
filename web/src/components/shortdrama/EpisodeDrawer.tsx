import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, X } from 'lucide-react';
import { buildEpisodeRanges } from '@/components/shortdrama/formatUtils';
import type { PlayableSource } from '@/components/shortdrama/sourceUtils';

export interface EpisodeDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  poster?: string;
  subtitle?: string;
  totalEpisodes?: number;
  sources: PlayableSource[];
  activeSid: number;
  activeNid: number;
  locked?: 0 | 1;
  freeEpisodeCount?: number;
  loading?: boolean;
  onSelectEpisode: (sid: number, nid: number) => void;
}

const RANGE_PAGE_SIZE = 30;

function PlayingWaveIcon() {
  return (
    <span
      className="inline-flex h-3 items-end gap-[2px]"
      aria-hidden="true"
    >
      <span className="playing-eq-bar h-full w-[2.5px] rounded-full bg-rose-400" />
      <span className="playing-eq-bar h-full w-[2.5px] rounded-full bg-rose-400" />
      <span className="playing-eq-bar h-full w-[2.5px] rounded-full bg-rose-400" />
    </span>
  );
}

export function EpisodeDrawer({
  open,
  onClose,
  title,
  poster,
  subtitle,
  totalEpisodes,
  sources,
  activeSid,
  activeNid,
  locked = 0,
  freeEpisodeCount = 3,
  loading = false,
  onSelectEpisode,
}: EpisodeDrawerProps) {
  const [selectedSid, setSelectedSid] = useState<number>(activeSid);
  const [rangeIndex, setRangeIndex] = useState<number>(0);
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  const currentSource =
    sources.find((s) => s.sid === selectedSid) || sources[0] || null;
  const episodes = currentSource?.urls ?? [];
  const displayTotal = Math.max(totalEpisodes || 0, episodes.length);

  const ranges = useMemo(
    () => buildEpisodeRanges(episodes.length, RANGE_PAGE_SIZE),
    [episodes.length],
  );

  // Sync selected line and episode range tab whenever the drawer opens
  useEffect(() => {
    if (!open) return;
    setSelectedSid(activeSid);
    const targetRange = Math.max(0, Math.floor((Math.max(1, activeNid) - 1) / RANGE_PAGE_SIZE));
    setRangeIndex(targetRange);
  }, [open, activeSid, activeNid]);

  // Clamp rangeIndex if user switches to a shorter source line
  useEffect(() => {
    if (ranges.length > 0 && rangeIndex >= ranges.length) {
      setRangeIndex(0);
    }
  }, [ranges.length, rangeIndex]);

  // Scroll active episode smoothly into view on open
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      activeBtnRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, rangeIndex, selectedSid]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const activeRange = ranges[rangeIndex] ?? {
    label: `1-${episodes.length}`,
    start: 1,
    end: episodes.length,
  };
  const visibleEpisodes = episodes.slice(activeRange.start - 1, activeRange.end);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="选集列表"
    >
      <div
        className="w-full max-w-xl rounded-t-3xl border border-white/10 bg-[#141824]/98 px-4 pt-2.5 pb-[calc(1.25rem+var(--safe-bottom))] shadow-2xl md:rounded-3xl md:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile bottom sheet drag handle */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 md:hidden" />

        {/* Hongguo / VePlayer-demo Drama Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex min-w-0 items-center gap-3">
            {poster && (
              <img
                src={poster}
                alt={title}
                className="h-14 w-10 shrink-0 rounded-lg border border-white/10 object-cover bg-gray-800"
              />
            )}
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold text-white">{title}</h2>
              <p className="mt-0.5 truncate text-xs text-gray-400">
                {displayTotal > 0 ? `全 ${displayTotal} 集` : '暂无剧集'}
                {subtitle ? ` · ${subtitle}` : ''}
                {locked === 1 ? ' · 含解锁剧集' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-focusable="true"
            aria-label="关闭选集"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Source Line Switcher */}
        {sources.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {sources.map((src) => {
              const isSelected = src.sid === (currentSource?.sid ?? selectedSid);
              return (
                <button
                  key={src.sid}
                  type="button"
                  data-focusable="true"
                  onClick={() => {
                    setSelectedSid(src.sid);
                    if (src.sid === activeSid) {
                      const targetRange = Math.max(
                        0,
                        Math.floor((Math.max(1, activeNid) - 1) / RANGE_PAGE_SIZE),
                      );
                      setRangeIndex(targetRange);
                    } else {
                      setRangeIndex(0);
                    }
                  }}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                      : 'bg-white/8 text-gray-300 hover:bg-white/15'
                  }`}
                >
                  {src.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Hongguo-style Range Tabs (1-30, 31-60, ...) */}
        {ranges.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {ranges.map((r, idx) => {
              const isSelected = idx === rangeIndex;
              return (
                <button
                  key={r.label}
                  type="button"
                  data-focusable="true"
                  onClick={() => setRangeIndex(idx)}
                  className={`shrink-0 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    isSelected
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : 'bg-white/5 text-gray-400 border border-transparent hover:bg-white/10 hover:text-gray-200'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Episode Grid (VePlayer SelectBtn inspired with animated wave on active episode) */}
        <div className="mt-3.5 max-h-[50vh] overflow-y-auto overscroll-contain pr-0.5">
          {loading && episodes.length <= 1 ? (
            <div className="py-10 text-center text-xs text-gray-400">
              正在加载全部剧集...
            </div>
          ) : visibleEpisodes.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-400">
              暂无可直连播放的剧集
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-6">
              {visibleEpisodes.map((ep, localIdx) => {
                const nid = activeRange.start + localIdx;
                const isActive =
                  currentSource?.sid === activeSid && nid === activeNid;
                const isLocked = locked === 1 && nid > freeEpisodeCount;

                return (
                  <button
                    key={`${currentSource?.sid ?? 1}-${nid}`}
                    ref={isActive ? activeBtnRef : undefined}
                    type="button"
                    data-focusable="true"
                    title={ep.name}
                    onClick={() => {
                      onSelectEpisode(currentSource?.sid ?? 1, nid);
                      onClose();
                    }}
                    className={`relative flex h-12 flex-col items-center justify-center rounded-xl border text-sm font-semibold tabular-nums transition-all active:scale-95 ${
                      isActive
                        ? 'border-rose-500 bg-rose-500/18 text-rose-300 shadow-lg shadow-rose-500/20'
                        : 'border-white/8 bg-white/[0.06] text-gray-100 hover:border-white/20 hover:bg-white/12'
                    }`}
                  >
                    <span>{nid}</span>
                    {isActive && (
                      <span className="absolute right-1.5 top-1.5">
                        <PlayingWaveIcon />
                      </span>
                    )}
                    {isLocked && !isActive && (
                      <span
                        className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500/90 text-gray-950"
                        title="需解锁"
                      >
                        <Lock className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
