import { Link } from 'react-router-dom';
import { Flame, Play } from 'lucide-react';
import { isShortDramaVod } from '@/api';
import type { AppleButtonShape } from '@/config/appleLayoutConfig';
import type { VodItem } from '@/types/cms';

interface AppleBentoGridProps {
  shortDramaItem?: VodItem;
  featuredItem?: VodItem;
  buttonShape: AppleButtonShape;
}

export function AppleBentoGrid({
  shortDramaItem,
  featuredItem,
  buttonShape,
}: AppleBentoGridProps) {
  const radiusClass = buttonShape === 'pill' ? 'rounded-full' : 'rounded-xl';

  return (
    <section className="bg-white py-4">
      <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-4 px-5 md:grid-cols-2 md:px-8">
        {/* Left Tile: Pure Black Hongguo Theater Showcase */}
        <div className="apple-dark-stage relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-3xl p-8 md:p-10">
          <div className="relative z-10 space-y-2.5 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-rose-300">
              <Flame className="h-3.5 w-3.5 fill-current text-rose-400" />
              红果剧场 · 沉浸竖屏
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-white">
              上下滑，好剧刷不停
            </h2>
            <p className="text-sm text-[#a1a1a6]">
              单实例秒切剧集、分段选集、自动连播下一集
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to="/feed"
                data-focusable="true"
                className={`inline-flex items-center gap-1.5 bg-white px-5 py-2 text-xs sm:text-sm font-medium text-[#1d1d1f] hover:bg-white/90 transition-colors ${radiusClass}`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                立即刷剧
              </Link>
              <Link
                to="/feed?tab=square"
                data-focusable="true"
                className={`inline-flex items-center gap-1 border border-white/25 px-5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-white/10 transition-colors ${radiusClass}`}
              >
                短剧广场 ›
              </Link>
            </div>
          </div>

          {shortDramaItem?.vod_pic && (
            <div className="mt-6 flex justify-center">
              <div className="relative w-40 sm:w-44 aspect-[2/3] overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
                <img
                  src={shortDramaItem.vod_pic}
                  alt={shortDramaItem.vod_name}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 text-center">
                  <div className="truncate text-xs font-semibold text-white">
                    {shortDramaItem.vod_name}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Tile: Soft Gray Apple Showcase */}
        <div className="apple-soft-stage relative flex min-h-[420px] flex-col justify-between overflow-hidden rounded-3xl p-8 md:p-10">
          <div className="relative z-10 space-y-2.5 text-center">
            <span className="inline-flex items-center rounded-full bg-black/5 px-3 py-1 text-[11px] font-semibold text-[#1d1d1f]">
              本周人气热播
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-[#1d1d1f]">
              {featuredItem?.vod_name || '院线热映与高分剧集'}
            </h2>
            <p className="line-clamp-1 text-sm text-[#6e6e73]">
              {featuredItem?.vod_blurb || '精选高清片源，支持电脑、手机与 TV 遥控器无缝续播'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {featuredItem ? (
                <>
                  <Link
                    to={
                      isShortDramaVod(featuredItem.type_id, featuredItem.type_id_1)
                        ? `/theater/${featuredItem.vod_id}`
                        : `/play/${featuredItem.vod_id}/1/1`
                    }
                    data-focusable="true"
                    className={`inline-flex items-center gap-1.5 bg-[#0071e3] px-5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#0077ed] transition-colors ${radiusClass}`}
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    立即观看
                  </Link>
                  <Link
                    to={`/vod/${featuredItem.vod_id}`}
                    data-focusable="true"
                    className={`inline-flex items-center gap-1 border border-[#0071e3] px-5 py-2 text-xs sm:text-sm font-medium text-[#0071e3] hover:bg-[#0071e3]/8 transition-colors ${radiusClass}`}
                  >
                    了解更多 ›
                  </Link>
                </>
              ) : (
                <Link
                  to="/browse"
                  data-focusable="true"
                  className={`inline-flex items-center gap-1.5 bg-[#0071e3] px-5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-[#0077ed] ${radiusClass}`}
                >
                  浏览全部片库 ›
                </Link>
              )}
            </div>
          </div>

          {featuredItem && (
            <div className="mt-6 flex justify-center">
              <div className="w-full max-w-sm aspect-[16/10] overflow-hidden rounded-2xl shadow-[0_18px_40px_rgba(0,0,0,0.14)] bg-black/10">
                <img
                  src={featuredItem.vod_pic_slide || featuredItem.vod_pic}
                  alt={featuredItem.vod_name}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
