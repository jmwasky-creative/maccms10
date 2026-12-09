import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { isShortDramaVod } from '@/api';
import { isYouTubeThumbnailUrl } from '@/utils/youtube';
import type { VodItem } from '@/types/cms';

interface TitleCardProps {
  vod: VodItem;
  to?: string;
  aspect?: 'auto' | 'poster' | 'video';
  progressPercent?: number;
  subtitle?: string;
  className?: string;
}

export function TitleCard({
  vod,
  to,
  aspect = 'auto',
  progressPercent,
  subtitle,
  className = '',
}: TitleCardProps) {
  const isShort = isShortDramaVod(vod.type_id, vod.type_id_1);
  const isYtThumb = isYouTubeThumbnailUrl(vod.vod_pic);
  const useVideoAspect = aspect === 'video' || (aspect === 'auto' && isYtThumb && !isShort);
  const target = to ?? `/vod/${vod.vod_id}`;
  const scoreNum = Number(vod.vod_score ?? 0);

  return (
    <Link
      to={target}
      data-focusable="true"
      className={`group tv-hide-hover relative flex flex-col overflow-hidden rounded-xl bg-[var(--bg-surface)] border border-white/10 hover:border-indigo-400/50 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-950/40 ${className}`}
    >
      <div
        className={`relative w-full overflow-hidden bg-gray-900 ${
          useVideoAspect ? 'aspect-video' : 'aspect-[2/3]'
        }`}
      >
        <img
          src={vod.vod_pic}
          alt={vod.vod_name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-gray-950/90 via-transparent to-black/30" />

        {/* Top badges */}
        <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-1.5">
          {vod.vod_remarks ? (
            <span className="max-w-[72%] truncate rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium text-gray-100 backdrop-blur-sm border border-white/10">
              {vod.vod_remarks}
            </span>
          ) : (
            <span />
          )}

          {scoreNum > 0 && (
            <span className="flex items-center gap-0.5 rounded-md bg-indigo-600/90 px-1.5 py-0.5 text-[11px] font-semibold text-white shadow">
              <Star className="h-3 w-3 fill-current" />
              {scoreNum.toFixed(1)}
            </span>
          )}
        </div>

        {/* Short drama / Shorts indicator */}
        {isShort && (
          <span className="absolute bottom-2.5 left-2 rounded bg-rose-500/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
            {isYtThumb ? '科普短片' : '短剧'}
          </span>
        )}

        {/* Continue watching progress bar */}
        {typeof progressPercent === 'number' && progressPercent > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
            <div
              className="h-full bg-indigo-500 transition-all"
              style={{ width: `${Math.min(100, Math.max(2, progressPercent))}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-2.5">
        <h3 className="line-clamp-1 text-sm font-semibold text-gray-100 group-hover:text-indigo-300">
          {vod.vod_name}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-xs text-gray-400">
          {subtitle ||
            [vod.vod_year, vod.vod_area, vod.vod_class?.split(',')[0]]
              .filter(Boolean)
              .join(' · ') ||
            '高清片源'}
        </p>
      </div>
    </Link>
  );
}
