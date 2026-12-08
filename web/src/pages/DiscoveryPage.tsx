import { useMemo } from 'react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Flame, Play, Sparkles } from 'lucide-react';
import { api, isShortDramaVod } from '@/api';
import { HeroBanner } from '@/components/common/HeroBanner';
import { MediaSlider } from '@/components/common/MediaSlider';
import { TitleCard } from '@/components/common/TitleCard';
import { useTvNavigation } from '@/hooks/useTvNavigation';
import { useAppStore } from '@/stores/useAppStore';
import type { NavType, VodItem, WatchProgress } from '@/types/cms';

interface ContinueCardItem {
  progress: WatchProgress;
  vod: VodItem;
}

function progressToVodItem(p: WatchProgress): VodItem {
  return {
    vod_id: p.vod_id,
    vod_name: p.vod_name || `影片 #${p.vod_id}`,
    vod_pic: p.vod_pic || '',
    vod_remarks: p.episode_name ? `看到 ${p.episode_name}` : p.vod_remarks || '继续观看',
    type_id: p.type_id ?? 0,
  };
}

export function DiscoveryPage() {
  useTvNavigation();
  const user = useAppStore((s) => s.user);
  const localProgress = useAppStore((s) => s.localProgress);
  const isLoggedIn = user?.is_login === 1;

  const { data: bannerItems = [], isLoading: bannerLoading } = useQuery({
    queryKey: ['discovery', 'banner'],
    queryFn: () => api.getBanner({ num: 5 }),
  });

  const { data: cloudContinue = [] } = useQuery({
    queryKey: ['discovery', 'continue', isLoggedIn],
    queryFn: () => api.getContinueList(1, 16, true),
    enabled: isLoggedIn,
  });

  const { data: recommendList = [] } = useQuery({
    queryKey: ['discovery', 'recommend'],
    queryFn: () => api.getRecommendList({ limit: 16 }),
  });

  const { data: hotList = [] } = useQuery({
    queryKey: ['discovery', 'hot'],
    queryFn: () => api.getHotVod({ num: 16, by: 'hits' }),
  });

  const { data: navTypes = [] } = useQuery({
    queryKey: ['discovery', 'navTypes'],
    queryFn: () => api.getNavTypes({ mid: 1 }),
  });

  const topCategories = useMemo(() => {
    return navTypes
      .filter((t) => t.type_pid === 0)
      .slice(0, 5);
  }, [navTypes]);

  const categoryQueries = useQueries({
    queries: topCategories.map((cat: NavType) => ({
      queryKey: ['discovery', 'category', cat.type_id],
      queryFn: () =>
        api.getVodList({
          type_id: cat.type_id,
          limit: 14,
          orderby: 'time',
        }),
      staleTime: 60_000,
    })),
  });

  // Merge cloud continue list (when logged in) with localProgress fallback
  const continueItems: ContinueCardItem[] = useMemo(() => {
    const merged = new Map<number, WatchProgress>();

    if (isLoggedIn) {
      for (const item of cloudContinue) {
        if (!item.finished) {
          merged.set(item.vod_id, item);
        }
      }
    }

    for (const item of Object.values(localProgress)) {
      if (item.finished) continue;
      const existing = merged.get(item.vod_id);
      if (!existing || (item.time ?? 0) > (existing.time ?? 0)) {
        merged.set(item.vod_id, item);
      }
    }

    return Array.from(merged.values())
      .sort((a, b) => (b.time ?? 0) - (a.time ?? 0))
      .slice(0, 14)
      .map((progress) => ({
        progress,
        vod: progressToVodItem(progress),
      }));
  }, [isLoggedIn, cloudContinue, localProgress]);

  const shortDramaCategory = useMemo(
    () => topCategories.find((c) => isShortDramaVod(c.type_id)),
    [topCategories],
  );

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner */}
      {bannerLoading ? (
        <div className="h-[380px] md:h-[480px] w-full animate-pulse bg-gray-900" />
      ) : (
        <HeroBanner items={bannerItems} />
      )}

      {/* Quick entry strip */}
      <div className="px-4 md:px-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/feed"
            data-focusable="true"
            className="inline-flex items-center gap-2 rounded-xl bg-rose-500/15 border border-rose-400/30 px-4 py-2 text-xs sm:text-sm font-semibold text-rose-200 hover:bg-rose-500/25 transition-colors"
          >
            <Flame className="h-4 w-4 text-rose-400" />
            短剧竖屏沉浸流
          </Link>
          <Link
            to="/browse"
            data-focusable="true"
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-4 py-2 text-xs sm:text-sm font-medium text-gray-200 hover:bg-white/10 transition-colors"
          >
            <Sparkles className="h-4 w-4 text-indigo-400" />
            全部片库筛选
          </Link>
          {shortDramaCategory && (
            <Link
              to={`/browse?type_id=${shortDramaCategory.type_id}`}
              data-focusable="true"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-300 hover:bg-white/10 transition-colors"
            >
              <Play className="h-3.5 w-3.5 text-indigo-400" />
              {shortDramaCategory.type_name}
            </Link>
          )}
        </div>
      </div>

      {/* Continue Watching */}
      {continueItems.length > 0 && (
        <MediaSlider title="继续观看" moreTo="/profile" moreLabel="观看记录">
          {continueItems.map(({ progress, vod }) => {
            const pct =
              progress.percent ??
              (progress.duration > 0
                ? Math.round((progress.point / progress.duration) * 100)
                : 0);
            return (
              <div
                key={vod.vod_id}
                className="w-36 sm:w-44 md:w-48 shrink-0 snap-start"
              >
                <TitleCard
                  vod={vod}
                  to={`/play/${progress.vod_id}/${progress.sid || 1}/${progress.nid || 1}`}
                  progressPercent={pct}
                  subtitle={
                    progress.episode_name
                      ? `续播 ${progress.episode_name} · ${pct}%`
                      : `已观看 ${pct}%`
                  }
                />
              </div>
            );
          })}
        </MediaSlider>
      )}

      {/* Personalized Recommendations */}
      {recommendList.length > 0 && (
        <MediaSlider title="猜你喜欢" moreTo="/browse?orderby=score">
          {recommendList.map((vod) => (
            <div
              key={vod.vod_id}
              className="w-36 sm:w-44 md:w-48 shrink-0 snap-start"
            >
              <TitleCard vod={vod} />
            </div>
          ))}
        </MediaSlider>
      )}

      {/* Hot / Trending */}
      {hotList.length > 0 && (
        <MediaSlider title="全站热播" moreTo="/browse?orderby=hits">
          {hotList.map((vod) => (
            <div
              key={vod.vod_id}
              className="w-36 sm:w-44 md:w-48 shrink-0 snap-start"
            >
              <TitleCard vod={vod} />
            </div>
          ))}
        </MediaSlider>
      )}

      {/* Category Sliders */}
      {topCategories.map((cat, idx) => {
        const q = categoryQueries[idx];
        const rows = q?.data?.rows ?? [];
        if (rows.length === 0 && !q?.isLoading) return null;

        return (
          <MediaSlider
            key={cat.type_id}
            title={cat.type_name}
            moreTo={`/browse?type_id=${cat.type_id}`}
          >
            {q?.isLoading
              ? Array.from({ length: 7 }).map((_, i) => (
                  <div
                    key={i}
                    className="w-36 sm:w-44 md:w-48 shrink-0 aspect-[2/3] rounded-xl bg-gray-800/70 animate-pulse"
                  />
                ))
              : rows.map((vod) => (
                  <div
                    key={vod.vod_id}
                    className="w-36 sm:w-44 md:w-48 shrink-0 snap-start"
                  >
                    <TitleCard vod={vod} />
                  </div>
                ))}
          </MediaSlider>
        );
      })}
    </div>
  );
}
