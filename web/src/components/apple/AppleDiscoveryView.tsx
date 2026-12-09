import { Link } from 'react-router-dom';
import { Flame, Play, SlidersHorizontal, Sparkles } from 'lucide-react';
import { isShortDramaVod } from '@/api';
import { AppleBentoGrid } from '@/components/apple/AppleBentoGrid';
import { AppleHeroStage } from '@/components/apple/AppleHeroStage';
import { ApplePosterCard } from '@/components/apple/ApplePosterCard';
import { AppleSectionRail } from '@/components/apple/AppleSectionRail';
import { useAppStore } from '@/stores/useAppStore';
import type { NavType, VodItem, WatchProgress } from '@/types/cms';

export interface AppleContinueItem {
  progress: WatchProgress;
  vod: VodItem;
}

interface CategoryQueryItem {
  isLoading: boolean;
  data?: { rows: VodItem[] };
}

interface AppleDiscoveryViewProps {
  bannerItems: VodItem[];
  bannerLoading: boolean;
  continueItems: AppleContinueItem[];
  recommendList: VodItem[];
  hotList: VodItem[];
  topCategories: NavType[];
  categoryQueries: CategoryQueryItem[];
  shortDramaCategory?: NavType;
}

export function AppleDiscoveryView({
  bannerItems,
  bannerLoading,
  continueItems,
  recommendList,
  hotList,
  topCategories,
  categoryQueries,
  shortDramaCategory,
}: AppleDiscoveryViewProps) {
  const appleLayout = useAppStore((s) => s.appleLayout);
  const setLayoutDrawerOpen = useAppStore((s) => s.setLayoutDrawerOpen);
  const radiusClass = appleLayout.buttonShape === 'pill' ? 'rounded-full' : 'rounded-xl';

  const visibleQuickActions = appleLayout.quickActions.filter((q) => q.visible);

  const shortDramaSample =
    recommendList.find((v) => isShortDramaVod(v.type_id, v.type_id_1)) ||
    hotList.find((v) => isShortDramaVod(v.type_id, v.type_id_1)) ||
    bannerItems.find((v) => isShortDramaVod(v.type_id, v.type_id_1));

  const featuredSample =
    hotList.find((v) => !isShortDramaVod(v.type_id, v.type_id_1)) ||
    hotList[0] ||
    recommendList[0];

  const renderQuickActionsBar = () => {
    if (visibleQuickActions.length === 0 || appleLayout.quickDockPosition === 'hidden') {
      return null;
    }

    const itemsMarkup = visibleQuickActions.map((qa) => {
      const target =
        qa.id === 'short-cat' && shortDramaCategory
          ? `/browse?type_id=${shortDramaCategory.type_id}`
          : qa.to;
      const icon =
        qa.id === 'feed' ? (
          <Flame className="h-3.5 w-3.5 text-rose-500" />
        ) : qa.id === 'square' ? (
          <Play className="h-3.5 w-3.5 text-[#0071e3]" />
        ) : (
          <Sparkles className="h-3.5 w-3.5 text-[#0071e3]" />
        );

      return (
        <Link
          key={qa.id}
          to={target}
          data-focusable="true"
          className={`inline-flex items-center gap-1.5 border border-black/8 bg-[#f5f5f7] px-4 py-2 text-xs sm:text-sm font-medium text-[#1d1d1f] hover:bg-[#e8e8ed] transition-colors ${radiusClass}`}
        >
          {icon}
          <span>{qa.id === 'short-cat' && shortDramaCategory ? shortDramaCategory.type_name : qa.label}</span>
        </Link>
      );
    });

    if (appleLayout.quickDockPosition === 'floating-bottom') {
      return (
        <div className="fixed bottom-20 left-1/2 z-30 hidden -translate-x-1/2 md:flex items-center gap-2 rounded-full bg-white/85 px-3 py-2 shadow-xl backdrop-blur-xl border border-black/10">
          {itemsMarkup}
        </div>
      );
    }

    return (
      <div className="bg-white pb-6">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-center gap-2.5 px-5 md:px-8">
          {itemsMarkup}
          <button
            type="button"
            data-focusable="true"
            onClick={() => setLayoutDrawerOpen(true)}
            className={`inline-flex items-center gap-1.5 border border-[#0071e3]/30 bg-[#0071e3]/6 px-4 py-2 text-xs sm:text-sm font-medium text-[#0071e3] hover:bg-[#0071e3]/12 transition-colors ${radiusClass}`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>自定义按钮</span>
          </button>
        </div>
      </div>
    );
  };

  let railCounter = 0;
  const nextTone = (): 'light' | 'soft' => {
    const tone = railCounter % 2 === 0 ? 'soft' : 'light';
    railCounter += 1;
    return tone;
  };

  return (
    <div className="bg-white pb-8">
      {appleLayout.homeSections.map((secId) => {
        if (secId === 'hero') {
          return (
            <div key="hero">
              {bannerLoading ? (
                <div className="mx-auto max-w-[1360px] px-5 py-12 md:px-8">
                  <div className="h-[420px] w-full animate-pulse rounded-3xl bg-[#f5f5f7]" />
                </div>
              ) : (
                <AppleHeroStage items={bannerItems} layout={appleLayout} />
              )}
              {appleLayout.quickDockPosition === 'hero-bottom' && renderQuickActionsBar()}
            </div>
          );
        }

        if (secId === 'bento') {
          return (
            <AppleBentoGrid
              key="bento"
              shortDramaItem={shortDramaSample}
              featuredItem={featuredSample}
              buttonShape={appleLayout.buttonShape}
            />
          );
        }

        if (secId === 'continue') {
          if (continueItems.length === 0) return null;
          const tone = nextTone();
          return (
            <AppleSectionRail
              key="continue"
              title="继续观看"
              subtitle="多端同步您的观影进度"
              moreTo="/profile"
              moreLabel="观看记录"
              tone={tone}
            >
              {continueItems.map(({ progress, vod }) => {
                const pct =
                  progress.percent ??
                  (progress.duration > 0
                    ? Math.round((progress.point / progress.duration) * 100)
                    : 0);
                return (
                  <div
                    key={vod.vod_id}
                    className="w-60 sm:w-68 md:w-72 shrink-0 snap-start"
                  >
                    <ApplePosterCard
                      vod={vod}
                      aspect="wide"
                      tone={tone}
                      to={
                        isShortDramaVod(progress.type_id)
                          ? `/theater/${progress.vod_id}?sid=${progress.sid || 1}&nid=${progress.nid || 1}${
                              progress.point > 3 ? `&startTime=${Math.floor(progress.point)}` : ''
                            }`
                          : `/play/${progress.vod_id}/${progress.sid || 1}/${progress.nid || 1}`
                      }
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
            </AppleSectionRail>
          );
        }

        if (secId === 'recommend') {
          if (recommendList.length === 0) return null;
          const tone = nextTone();
          return (
            <AppleSectionRail
              key="recommend"
              title="精选推荐"
              subtitle="根据片库热度与评分精选"
              moreTo="/browse?orderby=score"
              tone={tone}
            >
              {recommendList.map((vod) => (
                <div
                  key={vod.vod_id}
                  className="w-36 sm:w-44 md:w-48 shrink-0 snap-start"
                >
                  <ApplePosterCard vod={vod} tone={tone} />
                </div>
              ))}
            </AppleSectionRail>
          );
        }

        if (secId === 'hot') {
          if (hotList.length === 0) return null;
          const tone = nextTone();
          return (
            <AppleSectionRail
              key="hot"
              title="全站热播"
              subtitle="实时热门榜单"
              moreTo="/browse?orderby=hits"
              tone={tone}
            >
              {hotList.map((vod) => (
                <div
                  key={vod.vod_id}
                  className="w-36 sm:w-44 md:w-48 shrink-0 snap-start"
                >
                  <ApplePosterCard vod={vod} tone={tone} />
                </div>
              ))}
            </AppleSectionRail>
          );
        }

        if (secId === 'categories') {
          return (
            <div key="categories">
              {topCategories.map((cat, idx) => {
                const q = categoryQueries[idx];
                const rows = q?.data?.rows ?? [];
                if (rows.length === 0 && !q?.isLoading) return null;
                const isShortCat = isShortDramaVod(cat.type_id);
                const tone = nextTone();

                return (
                  <AppleSectionRail
                    key={cat.type_id}
                    title={isShortCat ? `${cat.type_name} · 红果剧场` : cat.type_name}
                    moreTo={
                      isShortCat ? '/feed?tab=square' : `/browse?type_id=${cat.type_id}`
                    }
                    moreLabel={isShortCat ? '进入剧场' : '查看全部'}
                    tone={tone}
                  >
                    {q?.isLoading
                      ? Array.from({ length: 7 }).map((_, i) => (
                          <div
                            key={i}
                            className="w-36 sm:w-44 md:w-48 shrink-0 aspect-[2/3] rounded-2xl bg-black/5 animate-pulse"
                          />
                        ))
                      : rows.map((vod) => (
                          <div
                            key={vod.vod_id}
                            className="w-36 sm:w-44 md:w-48 shrink-0 snap-start"
                          >
                            <ApplePosterCard
                              vod={vod}
                              tone={tone}
                              to={isShortCat ? `/theater/${vod.vod_id}` : undefined}
                            />
                          </div>
                        ))}
                  </AppleSectionRail>
                );
              })}
            </div>
          );
        }

        return null;
      })}

      {appleLayout.quickDockPosition === 'floating-bottom' && renderQuickActionsBar()}
    </div>
  );
}
