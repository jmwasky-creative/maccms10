import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Flame, Info, Play, Star } from 'lucide-react';
import { api, isShortDramaVod } from '@/api';
import type { AppleLayoutConfig } from '@/config/appleLayoutConfig';
import { useAppStore } from '@/stores/useAppStore';
import type { VodItem } from '@/types/cms';

interface AppleHeroStageProps {
  items: VodItem[];
  layout: AppleLayoutConfig;
}

export function AppleHeroStage({ items, layout }: AppleHeroStageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const user = useAppStore((s) => s.user);
  const localFavorites = useAppStore((s) => s.localFavorites);
  const toggleLocalFavorite = useAppStore((s) => s.toggleLocalFavorite);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (items.length === 0) return null;
  const current = items[activeIndex % items.length];
  const hasSlide = Boolean(current.vod_pic_slide && current.vod_pic_slide.trim());
  const isShort = isShortDramaVod(current.type_id, current.type_id_1);
  const isCenter = layout.heroAlign === 'center';
  const radiusClass = layout.buttonShape === 'pill' ? 'rounded-full' : 'rounded-xl';
  const isFav = Boolean(localFavorites[current.vod_id]);

  const handleToggleFav = async () => {
    const added = toggleLocalFavorite(current);
    if (user?.is_login && added) {
      await api.addFavorite(current.vod_id).catch(() => undefined);
    }
  };

  const visibleButtons = layout.heroButtons.filter((b) => b.visible);

  return (
    <section className="bg-white pt-10 pb-8 md:pt-14 md:pb-12">
      <div className="mx-auto max-w-[1360px] px-5 md:px-8 space-y-8">
        {/* Editorial Typography + Configurable Action Buttons */}
        <div
          className={`space-y-4 ${
            isCenter ? 'mx-auto max-w-3xl text-center' : 'max-w-3xl text-left'
          }`}
        >
          <div
            className={`flex flex-wrap items-center gap-2 text-xs font-medium text-[#6e6e73] ${
              isCenter ? 'justify-center' : 'justify-start'
            }`}
          >
            <span className="rounded-full bg-[#f5f5f7] px-3 py-1 text-[#1d1d1f]">
              {isShort ? '热门短剧精选' : '精选影院大片'}
            </span>
            {Number(current.vod_score ?? 0) > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-1 text-[#1d1d1f]">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                {Number(current.vod_score).toFixed(1)}
              </span>
            )}
            {current.vod_year && <span>{current.vod_year}</span>}
            {current.vod_area && <span>· {current.vod_area}</span>}
            {current.vod_remarks && (
              <span className="text-[#0071e3]">· {current.vod_remarks}</span>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-semibold tracking-[-0.03em] text-[#1d1d1f] leading-[1.08]">
            {current.vod_name}
          </h1>

          {current.vod_blurb && (
            <p className="line-clamp-2 text-sm sm:text-lg text-[#6e6e73] leading-relaxed">
              {current.vod_blurb}
            </p>
          )}

          {/* Configurable Hero Buttons */}
          {visibleButtons.length > 0 && (
            <div
              className={`flex flex-wrap items-center gap-3 pt-1 ${
                isCenter ? 'justify-center' : 'justify-start'
              }`}
            >
              {visibleButtons.map((btn, idx) => {
                const isPrimary = idx === 0 || btn.variant === 'primary';
                const btnStyle = isPrimary
                  ? 'bg-[#0071e3] text-white hover:bg-[#0077ed] shadow-sm'
                  : btn.variant === 'secondary'
                    ? 'border border-[#0071e3] text-[#0071e3] hover:bg-[#0071e3]/8'
                    : 'bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]';

                if (btn.id === 'play') {
                  return (
                    <Link
                      key={btn.id}
                      to={
                        isShort
                          ? `/theater/${current.vod_id}`
                          : `/play/${current.vod_id}/1/1`
                      }
                      data-focusable="true"
                      className={`inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium transition-colors ${radiusClass} ${btnStyle}`}
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {btn.label}
                    </Link>
                  );
                }

                if (btn.id === 'detail') {
                  return (
                    <Link
                      key={btn.id}
                      to={`/vod/${current.vod_id}`}
                      data-focusable="true"
                      className={`inline-flex items-center gap-1.5 px-6 py-2.5 text-sm font-medium transition-colors ${radiusClass} ${btnStyle}`}
                    >
                      <Info className="h-4 w-4" />
                      {btn.label}
                    </Link>
                  );
                }

                if (btn.id === 'theater') {
                  return (
                    <Link
                      key={btn.id}
                      to="/feed"
                      data-focusable="true"
                      className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium transition-colors ${radiusClass} ${btnStyle}`}
                    >
                      <Flame className="h-4 w-4 text-rose-500" />
                      {btn.label}
                    </Link>
                  );
                }

                return (
                  <button
                    key={btn.id}
                    type="button"
                    data-focusable="true"
                    onClick={handleToggleFav}
                    className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium transition-colors ${radiusClass} ${btnStyle}`}
                  >
                    {isFav ? (
                      <Check className="h-4 w-4 text-[#0071e3]" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                    {isFav ? '已收藏' : btn.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Framed Cinema Showcase Media */}
        <div className="relative overflow-hidden rounded-3xl bg-[#000000] shadow-[0_24px_60px_rgba(0,0,0,0.14)] aspect-[16/9] max-h-[540px] w-full">
          {hasSlide ? (
            <img
              src={current.vod_pic_slide}
              alt={current.vod_name}
              className="h-full w-full object-cover transition-opacity duration-500"
            />
          ) : (
            <div className="relative h-full w-full overflow-hidden">
              <img
                src={current.vod_pic}
                alt={current.vod_name}
                className="h-full w-full scale-110 object-cover blur-3xl opacity-55"
              />
              <div className="absolute inset-0 flex items-center justify-center p-6">
                <img
                  src={current.vod_pic}
                  alt={current.vod_name}
                  className="h-full max-h-[420px] aspect-[2/3] rounded-2xl object-cover shadow-2xl border border-white/20"
                />
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/65 to-transparent" />

          {items.length > 1 && (
            <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 backdrop-blur-md">
              {items.map((item, idx) => (
                <button
                  key={item.vod_id}
                  type="button"
                  aria-label={`切换到 ${item.vod_name}`}
                  data-focusable="true"
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex
                      ? 'w-6 bg-white'
                      : 'w-1.5 bg-white/45 hover:bg-white/75'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
