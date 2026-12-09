import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, Play, Star } from 'lucide-react';
import type { VodItem } from '@/types/cms';

interface HeroBannerProps {
  items: VodItem[];
}

export function HeroBanner({ items }: HeroBannerProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) return null;
  const current = items[activeIndex % items.length];
  const hasSlide = Boolean(current.vod_pic_slide && current.vod_pic_slide.trim());

  return (
    <section className="relative w-full overflow-hidden bg-gray-950 min-h-[380px] md:min-h-[480px] flex items-end">
      {/* Backdrop: vod_pic_slide or blurred vertical poster fallback */}
      {hasSlide ? (
        <img
          src={current.vod_pic_slide}
          alt={current.vod_name}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
        />
      ) : (
        <div className="absolute inset-0 overflow-hidden">
          <img
            src={current.vod_pic}
            alt={current.vod_name}
            className="h-full w-full scale-110 object-cover blur-2xl opacity-45"
          />
          <div className="hidden md:block absolute right-14 top-1/2 -translate-y-1/2 w-52 aspect-[2/3] rounded-2xl overflow-hidden shadow-2xl border border-white/15 rotate-2">
            <img
              src={current.vod_pic}
              alt={current.vod_name}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      )}

      {/* Cinema gradient scrims */}
      <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-canvas)] via-[var(--bg-canvas)]/65 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-canvas)] via-[var(--bg-canvas)]/75 to-transparent" />

      {/* Content */}
      <div className="relative z-10 w-full max-w-3xl px-4 pb-8 pt-20 md:px-10 md:pb-12 space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-gray-200">
          {Number(current.vod_score ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/90 px-2 py-0.5 font-semibold text-white">
              <Star className="h-3.5 w-3.5 fill-current" />
              {Number(current.vod_score).toFixed(1)}
            </span>
          )}
          {current.vod_year && (
            <span className="rounded-md bg-white/10 px-2 py-0.5 backdrop-blur-sm">
              {current.vod_year}
            </span>
          )}
          {current.vod_area && (
            <span className="rounded-md bg-white/10 px-2 py-0.5 backdrop-blur-sm">
              {current.vod_area}
            </span>
          )}
          {current.vod_remarks && (
            <span className="rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/25 px-2 py-0.5">
              {current.vod_remarks}
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white">
          {current.vod_name}
        </h1>

        {current.vod_blurb && (
          <p className="line-clamp-2 md:line-clamp-3 max-w-2xl text-sm md:text-base text-gray-300 leading-relaxed">
            {current.vod_blurb}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            to={`/play/${current.vod_id}/1/1`}
            data-focusable="true"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/35 hover:bg-indigo-400 transition-colors"
          >
            <Play className="h-4 w-4 fill-current" />
            立即播放
          </Link>
          <Link
            to={`/vod/${current.vod_id}`}
            data-focusable="true"
            className="inline-flex items-center gap-2 rounded-xl bg-gray-800/80 px-5 py-2.5 text-sm font-semibold text-gray-100 border border-white/15 backdrop-blur-md hover:bg-gray-700/80 transition-colors"
          >
            <Info className="h-4 w-4" />
            影片详情
          </Link>
        </div>

        {items.length > 1 && (
          <div className="flex items-center gap-1.5 pt-2">
            {items.map((item, idx) => (
              <button
                key={item.vod_id}
                type="button"
                aria-label={`切换到 ${item.vod_name}`}
                onClick={() => setActiveIndex(idx)}
                data-focusable="true"
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIndex ? 'w-7 bg-indigo-400' : 'w-2 bg-white/30 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
