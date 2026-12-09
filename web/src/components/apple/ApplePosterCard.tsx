import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { isShortDramaVod } from '@/api';
import { isYouTubeThumbnailUrl } from '@/utils/youtube';
import type { VodItem } from '@/types/cms';

interface ApplePosterCardProps {
  vod: VodItem;
  to?: string;
  aspect?: 'poster' | 'wide';
  tone?: 'light' | 'soft' | 'dark';
  progressPercent?: number;
  subtitle?: string;
  className?: string;
}

export function ApplePosterCard({
  vod,
  to,
  aspect = 'poster',
  tone = 'light',
  progressPercent,
  subtitle,
  className = '',
}: ApplePosterCardProps) {
  const isShort = isShortDramaVod(vod.type_id, vod.type_id_1);
  const target = to ?? (isShort ? `/theater/${vod.vod_id}` : `/vod/${vod.vod_id}`);
  const scoreNum = Number(vod.vod_score ?? 0);
  const isDark = tone === 'dark';

  const mediaUrl =
    aspect === 'wide' && vod.vod_pic_slide?.trim()
      ? vod.vod_pic_slide
      : vod.vod_pic;
  const isYtThumb = isYouTubeThumbnailUrl(mediaUrl);
  const useWideAspect = aspect === 'wide' || (isYtThumb && !isShort);

  return (
    <Link
      to={target}
      data-focusable="true"
      className={`group tv-hide-hover flex flex-col ${className}`}
    >
      <div
        className={`relative w-full overflow-hidden rounded-2xl transition-all duration-300 group-hover:scale-[1.015] ${
          useWideAspect ? 'aspect-[16/10]' : 'aspect-[2/3]'
        } ${
          isDark
            ? 'bg-[#1c1c1e] shadow-lg shadow-black/40'
            : 'bg-[#e8e8ed] shadow-[0_8px_24px_rgba(0,0,0,0.06)] group-hover:shadow-[0_14px_32px_rgba(0,0,0,0.12)]'
        }`}
      >
        <img
          src={mediaUrl}
          alt={vod.vod_name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Minimal Apple TV+ corner tags */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
          {vod.vod_remarks ? (
            <span className="max-w-[74%] truncate rounded-full bg-black/55 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
              {vod.vod_remarks}
            </span>
          ) : (
            <span />
          )}

          {scoreNum > 0 && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {scoreNum.toFixed(1)}
            </span>
          )}
        </div>

        {isShort && (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-full bg-[#ff3b30]/90 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
            {isYtThumb ? '科普短片' : '短剧'}
          </span>
        )}

        {typeof progressPercent === 'number' && progressPercent > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 bg-black/25">
            <div
              className="h-full bg-[#0071e3] transition-all"
              style={{ width: `${Math.min(100, Math.max(2, progressPercent))}%` }}
            />
          </div>
        )}
      </div>

      {/* Outside clean typography */}
      <div className="mt-2.5 space-y-0.5 px-0.5">
        <h3
          className={`line-clamp-1 text-sm font-semibold tracking-tight transition-colors ${
            isDark
              ? 'text-[#f5f5f7] group-hover:text-[#2997ff]'
              : 'text-[#1d1d1f] group-hover:text-[#0071e3]'
          }`}
        >
          {vod.vod_name}
        </h3>
        <p
          className={`line-clamp-1 text-xs ${
            isDark ? 'text-[#a1a1a6]' : 'text-[#6e6e73]'
          }`}
        >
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
