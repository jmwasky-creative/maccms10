import { useEffect, useState } from 'react';
import { Lock, Play, X } from 'lucide-react';
import type { PlayableSource } from '@/components/shortdrama/sourceUtils';

export interface EpisodeDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  totalEpisodes?: number;
  sources: PlayableSource[];
  activeSid: number;
  activeNid: number;
  locked?: 0 | 1;
  freeEpisodeCount?: number;
  onSelectEpisode: (sid: number, nid: number) => void;
}

export function EpisodeDrawer({
  open,
  onClose,
  title,
  totalEpisodes,
  sources,
  activeSid,
  activeNid,
  locked = 0,
  freeEpisodeCount = 3,
  onSelectEpisode,
}: EpisodeDrawerProps) {
  const [selectedSid, setSelectedSid] = useState<number>(activeSid);

  useEffect(() => {
    if (open) {
      setSelectedSid(activeSid);
    }
  }, [open, activeSid]);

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

  const currentSource =
    sources.find((s) => s.sid === selectedSid) || sources[0] || null;
  const episodes = currentSource?.urls ?? [];
  const displayTotal = totalEpisodes || episodes.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="选集列表"
    >
      <div
        className="w-full max-w-2xl rounded-t-3xl border border-white/10 bg-gray-900/95 p-5 pb-safe shadow-2xl md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-white">{title}</h2>
            <p className="mt-0.5 text-xs text-gray-400">
              {displayTotal > 0 ? `全 ${displayTotal} 集` : '暂无剧集'}
              {locked === 1 ? ' · 含付费/解锁剧集' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-focusable="true"
            aria-label="关闭选集"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Source tabs */}
        {sources.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {sources.map((src) => {
              const isSelected = src.sid === (currentSource?.sid ?? selectedSid);
              return (
                <button
                  key={src.sid}
                  type="button"
                  data-focusable="true"
                  onClick={() => setSelectedSid(src.sid)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                      : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {src.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Episode grid */}
        <div className="mt-4 max-h-[52vh] overflow-y-auto pr-1">
          {episodes.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-400">
              暂无可直连播放的剧集
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-2.5 sm:grid-cols-6 md:grid-cols-8">
              {episodes.map((ep, idx) => {
                const nid = idx + 1;
                const isActive =
                  currentSource?.sid === activeSid && nid === activeNid;
                const isLocked = locked === 1 && nid > freeEpisodeCount;
                return (
                  <button
                    key={`${currentSource?.sid ?? 1}-${nid}`}
                    type="button"
                    data-focusable="true"
                    title={ep.name}
                    onClick={() => {
                      onSelectEpisode(currentSource?.sid ?? 1, nid);
                      onClose();
                    }}
                    className={`relative flex h-12 flex-col items-center justify-center rounded-xl border text-sm font-semibold transition-all ${
                      isActive
                        ? 'border-indigo-400 bg-indigo-500/25 text-indigo-200 shadow-lg shadow-indigo-500/25'
                        : 'border-white/10 bg-gray-800/80 text-gray-200 hover:border-white/25 hover:bg-gray-700/80'
                    }`}
                  >
                    <span className="flex items-center gap-1">
                      {isActive && <Play className="h-3 w-3 fill-current" />}
                      {nid}
                    </span>
                    {isLocked && (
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
