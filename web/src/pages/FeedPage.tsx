import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Gauge,
  Heart,
  Layers,
  Loader2,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import { api, SHORT_DRAMA_TYPE_IDS } from '@/api';
import { EpisodeDrawer } from '@/components/shortdrama/EpisodeDrawer';
import { formatShortCount } from '@/components/shortdrama/formatUtils';
import {
  ShortVideoSwiper,
  type ShortSlideItem,
  type ShortVideoSwiperHandle,
} from '@/components/shortdrama/ShortVideoSwiper';
import {
  filterDirectPlayableSources,
  type PlayableSource,
} from '@/components/shortdrama/sourceUtils';
import { useAppStore } from '@/stores/useAppStore';
import type { ShortFeedItem, VodDetail, VodItem } from '@/types/cms';
import { getYouTubeExternalOpenUrl, isYouTubeUrl } from '@/utils/youtube';

const PAGE_LIMIT = 12;
const SPEED_CYCLE = [1, 1.25, 1.5, 2];

type SquareOrderBy = 'hits' | 'time' | 'score';

const SQUARE_SORT_OPTIONS: Array<{ value: SquareOrderBy; label: string }> = [
  { value: 'hits', label: '热门热播' },
  { value: 'time', label: '最新上线' },
  { value: 'score', label: '高分必看' },
];

function toVodItem(item: ShortFeedItem): VodItem {
  return {
    vod_id: item.vod_id,
    vod_name: item.vod_name,
    vod_sub: item.vod_sub,
    vod_pic: item.vod_pic,
    vod_pic_slide: item.vod_pic_slide,
    vod_blurb: item.vod_blurb,
    vod_remarks: item.vod_remarks,
    vod_score: item.vod_score,
    vod_year: item.vod_year,
    vod_area: item.vod_area,
    vod_class: item.vod_class,
    vod_up: item.vod_up,
    type_id: item.type_id,
    is_fav: item.is_fav,
    user_has_up: item.user_has_up,
  };
}

export function FeedPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'square' ? 1 : 0;

  const user = useAppStore((s) => s.user);
  const upsertLocalProgress = useAppStore((s) => s.upsertLocalProgress);
  const toggleLocalFavorite = useAppStore((s) => s.toggleLocalFavorite);
  const localFavorites = useAppStore((s) => s.localFavorites);

  // Horizontal tab state: 0 = 推荐 (vertical immersive feed), 1 = 剧场 (3-column Hongguo square)
  const [activeTab, setActiveTab] = useState<number>(initialTab);
  const [isTabSwiping, setIsTabSwiping] = useState(false);
  const [isProgressDragging, setIsProgressDragging] = useState(false);
  const outerSwiperRef = useRef<SwiperInstance | null>(null);
  const feedSwiperHandleRef = useRef<ShortVideoSwiperHandle | null>(null);
  const tabSwipeResetTimerRef = useRef<number | null>(null);

  // Feed items (推荐)
  const [items, setItems] = useState<ShortFeedItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeFeedIndex, setActiveFeedIndex] = useState(0);
  const [usingFallbackAll, setUsingFallbackAll] = useState(false);
  const usingFallbackAllRef = useRef(false);
  const favUlogIdsRef = useRef<Record<number, number>>({});

  // Square items (剧场)
  const [squareOrderBy, setSquareOrderBy] = useState<SquareOrderBy>('hits');
  const [squareItems, setSquareItems] = useState<ShortFeedItem[]>([]);
  const [squareLoading, setSquareLoading] = useState(false);

  // Interaction state
  const [likedMap, setLikedMap] = useState<Record<number, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<number, number>>({});
  const [favMap, setFavMap] = useState<Record<number, boolean>>({});
  const [playbackRate, setPlaybackRate] = useState(1);
  const [cleanMode, setCleanMode] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showSwipeHint, setShowSwipeHint] = useState(true);

  // Episode drawer state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerVod, setDrawerVod] = useState<ShortFeedItem | null>(null);
  const [drawerDetail, setDrawerDetail] = useState<VodDetail | null>(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const detailCacheRef = useRef<Map<number, VodDetail>>(new Map());

  const loadingMoreRef = useRef(false);
  const seedRef = useRef<string>(String(Math.floor(Date.now() / 1000)));
  const typeIdsStr = useMemo(
    () => (SHORT_DRAMA_TYPE_IDS.length > 0 ? SHORT_DRAMA_TYPE_IDS.join(',') : undefined),
    [],
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    if (!showSwipeHint) return;
    const t = window.setTimeout(() => setShowSwipeHint(false), 3800);
    return () => window.clearTimeout(t);
  }, [showSwipeHint]);

  // Keep activeTab in sync when URL query changes (e.g. clicking bottom tab bar /feed while on /feed?tab=square)
  const tabParam = searchParams.get('tab');
  useEffect(() => {
    const targetTab = tabParam === 'square' ? 1 : 0;
    setActiveTab((prev) => {
      if (prev !== targetTab) {
        outerSwiperRef.current?.slideTo(targetTab);
        return targetTab;
      }
      return prev;
    });
  }, [tabParam]);

  useEffect(() => {
    return () => {
      if (tabSwipeResetTimerRef.current) {
        window.clearTimeout(tabSwipeResetTimerRef.current);
      }
    };
  }, []);

  const fetchFeed = useCallback(
    async (offset: number, append: boolean, forceUnfiltered = false) => {
      if (loadingMoreRef.current) return;
      loadingMoreRef.current = true;
      try {
        const useUnfiltered = forceUnfiltered || usingFallbackAllRef.current;
        let res = await api.getShortFeed({
          type_ids: useUnfiltered ? '' : typeIdsStr,
          offset,
          limit: PAGE_LIMIT,
          orderby: 'time',
          seed: seedRef.current,
        });

        let rows = (res.rows || []).filter((r) => Boolean(r.first_episode?.url));

        // Resilient fallback if configured short-drama type_ids has no playable items on backend
        if (!append && rows.length === 0 && typeIdsStr && !useUnfiltered) {
          res = await api.getShortFeed({
            type_ids: '',
            offset: 0,
            limit: PAGE_LIMIT,
            orderby: 'hits',
            seed: seedRef.current,
          });
          rows = (res.rows || []).filter((r) => Boolean(r.first_episode?.url));
          if (rows.length > 0) {
            usingFallbackAllRef.current = true;
            setUsingFallbackAll(true);
          }
        }

        setTotal(res.total || rows.length);
        setItems((prev) => {
          if (!append) return rows;
          const seen = new Set(prev.map((i) => i.vod_id));
          const merged = [...prev];
          for (const r of rows) {
            if (!seen.has(r.vod_id)) {
              seen.add(r.vod_id);
              merged.push(r);
            }
          }
          return merged;
        });

        setLikedMap((prev) => {
          const next = { ...prev };
          for (const r of rows) {
            if (next[r.vod_id] === undefined && r.user_has_up) {
              next[r.vod_id] = true;
            }
          }
          return next;
        });
        setLikeCounts((prev) => {
          const next = { ...prev };
          for (const r of rows) {
            if (next[r.vod_id] === undefined) {
              next[r.vod_id] = r.vod_up ?? 0;
            }
          }
          return next;
        });
        setFavMap((prev) => {
          const next = { ...prev };
          for (const r of rows) {
            if (next[r.vod_id] === undefined && r.is_fav) {
              next[r.vod_id] = true;
            }
          }
          return next;
        });
        setError(null);
      } catch (err) {
        if (!append) {
          setError(err instanceof Error ? err.message : '加载短剧流失败');
        }
      } finally {
        setLoading(false);
        loadingMoreRef.current = false;
      }
    },
    [typeIdsStr],
  );

  useEffect(() => {
    void fetchFeed(0, false);
  }, [fetchFeed]);

  // Fetch Hongguo Drama Square grid items
  useEffect(() => {
    let cancelled = false;
    setSquareLoading(true);
    api
      .getShortFeed({
        type_ids: usingFallbackAll ? '' : typeIdsStr,
        offset: 0,
        limit: 30,
        orderby: squareOrderBy,
      })
      .then(async (res) => {
        if (cancelled) return;
        let rows = res.rows || [];
        if (rows.length === 0 && typeIdsStr && !usingFallbackAll) {
          const fallback = await api.getShortFeed({
            type_ids: '',
            offset: 0,
            limit: 30,
            orderby: squareOrderBy,
          });
          if (cancelled) return;
          rows = fallback.rows || [];
        }
        setSquareItems(rows);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSquareLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [squareOrderBy, typeIdsStr, usingFallbackAll]);

  // Preload full drama details for active + next slide (VePlayer-demo PreloadDramaId pattern)
  useEffect(() => {
    if (items.length === 0) return;
    const targets = [items[activeFeedIndex], items[activeFeedIndex + 1]].filter(
      (it): it is ShortFeedItem => Boolean(it),
    );
    for (const target of targets) {
      if (!detailCacheRef.current.has(target.vod_id)) {
        api
          .getVodDetail(target.vod_id)
          .then((detail) => {
            detailCacheRef.current.set(target.vod_id, detail);
          })
          .catch(() => {});
      }
    }
  }, [activeFeedIndex, items]);

  const handleReachEnd = useCallback(() => {
    if (loadingMoreRef.current) return;
    if (items.length < total) {
      void fetchFeed(items.length, true);
    }
  }, [items.length, total, fetchFeed]);

  const slides: ShortSlideItem[] = useMemo(
    () =>
      items.map((item) => ({
        key: `feed-${item.vod_id}`,
        url: item.first_episode?.url || '',
        poster: item.vod_pic,
        title: item.vod_name,
        vodId: item.vod_id,
        sid: item.first_episode?.sid ?? 1,
        nid: item.first_episode?.nid ?? 1,
      })),
    [items],
  );

  const itemByVodId = useMemo(() => {
    const map = new Map<number, ShortFeedItem>();
    for (const it of items) {
      map.set(it.vod_id, it);
    }
    return map;
  }, [items]);

  const handleLike = useCallback(
    async (item: ShortFeedItem) => {
      const vodId = item.vod_id;
      if (likedMap[vodId]) return;

      setLikedMap((prev) => ({ ...prev, [vodId]: true }));
      setLikeCounts((prev) => ({ ...prev, [vodId]: (prev[vodId] ?? item.vod_up) + 1 }));
      try {
        const res = await api.diggVod(vodId, 'up');
        if (typeof res?.up === 'number') {
          setLikeCounts((prev) => ({ ...prev, [vodId]: res.up }));
        }
      } catch {
        // Keep optimistic UI
      }
    },
    [likedMap],
  );

  const handleFavorite = useCallback(
    async (item: ShortFeedItem) => {
      const vodId = item.vod_id;
      const currentlyFav = Boolean(favMap[vodId] ?? localFavorites[vodId]);
      const nextFav = toggleLocalFavorite(toVodItem(item));
      setFavMap((prev) => ({ ...prev, [vodId]: nextFav }));
      showToast(nextFav ? '已加入追剧列表' : '已取消追剧');

      if (user?.is_login) {
        try {
          if (currentlyFav) {
            const targetId = favUlogIdsRef.current[vodId] || vodId;
            await api.removeFavorite(targetId);
            delete favUlogIdsRef.current[vodId];
          } else {
            const res = await api.addFavorite(vodId);
            if (res?.ulog_id) {
              favUlogIdsRef.current[vodId] = res.ulog_id;
            }
          }
        } catch {
          // ignore network error; local favorite already updated
        }
      }
    },
    [favMap, localFavorites, showToast, toggleLocalFavorite, user?.is_login],
  );

  const handleCycleSpeed = useCallback(() => {
    setPlaybackRate((prev) => {
      const idx = SPEED_CYCLE.indexOf(prev);
      const next = SPEED_CYCLE[(idx + 1) % SPEED_CYCLE.length];
      showToast(`已切换 ${next}x 倍速`);
      return next;
    });
  }, [showToast]);

  const handleOpenEpisodes = useCallback(async (item: ShortFeedItem) => {
    setDrawerVod(item);
    setDrawerOpen(true);

    const cached = detailCacheRef.current.get(item.vod_id);
    if (cached) {
      setDrawerDetail(cached);
      setDrawerLoading(false);
      return;
    }

    setDrawerDetail(null);
    setDrawerLoading(true);
    try {
      const detail = await api.getVodDetail(item.vod_id);
      detailCacheRef.current.set(item.vod_id, detail);
      setDrawerDetail(detail);
    } catch {
      setDrawerDetail(null);
    } finally {
      setDrawerLoading(false);
    }
  }, []);

  const handleProgress = useCallback(
    (_index: number, slide: ShortSlideItem, currentTime: number, duration: number) => {
      const item = itemByVodId.get(slide.vodId);
      const payload = {
        vod_id: slide.vodId,
        sid: slide.sid,
        nid: slide.nid,
        point: Math.floor(currentTime),
        duration: Math.floor(duration),
        vod_name: item?.vod_name,
        vod_pic: item?.vod_pic,
        vod_remarks: item?.vod_remarks,
        episode_name: item?.first_episode?.name || `第${slide.nid}集`,
        type_id: item?.type_id,
      };
      upsertLocalProgress(payload);
      if (user?.is_login) {
        api.saveProgress(payload).catch(() => {});
      }
    },
    [itemByVodId, upsertLocalProgress, user?.is_login],
  );

  const switchTab = useCallback(
    (tabIndex: number) => {
      setActiveTab(tabIndex);
      outerSwiperRef.current?.slideTo(tabIndex);
      setSearchParams(tabIndex === 1 ? { tab: 'square' } : {}, { replace: true });
    },
    [setSearchParams],
  );

  const drawerSources: PlayableSource[] = useMemo(() => {
    if (!drawerDetail) return [];
    return filterDirectPlayableSources(drawerDetail.vod_play_list);
  }, [drawerDetail]);

  const isFeedTabActive = activeTab === 0;

  return (
    <div className="relative h-[calc(100dvh-4rem-var(--safe-bottom))] md:h-dvh-screen w-full overflow-hidden bg-black">
      {/* Top Floating Hongguo / VePlayer-demo Dual Tab Bar (推荐 | 剧场) */}
      {!(isFeedTabActive && cleanMode) && (
        <header
          className={`absolute inset-x-0 top-0 z-40 flex items-center justify-between px-4 pt-[calc(0.75rem+var(--safe-top))] pb-3 transition-colors ${
            isFeedTabActive
              ? 'bg-gradient-to-b from-black/75 via-black/30 to-transparent'
              : 'border-b border-white/10 bg-[var(--bg-feed)]/95 backdrop-blur-md'
          }`}
        >
          <div className="flex items-center gap-1.5 text-rose-400">
            <Flame className="h-4 w-4 fill-current" />
            <span className="hidden text-xs font-bold tracking-wide text-white sm:inline">
              红果剧场
            </span>
          </div>

          {/* Center Tabs: 推荐 / 剧场 */}
          <div className="flex items-center gap-6">
            {[
              { idx: 0, label: '推荐' },
              { idx: 1, label: '剧场' },
            ].map((tab) => {
              const active = activeTab === tab.idx;
              return (
                <button
                  key={tab.label}
                  type="button"
                  data-focusable="true"
                  onClick={() => switchTab(tab.idx)}
                  className={`relative pb-1.5 text-base font-bold transition-colors ${
                    active ? 'text-white' : 'text-white/55 hover:text-white/85'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute bottom-0 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full bg-rose-500 shadow-[0_0_10px_var(--hot-glow)]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {isFeedTabActive && (
              <button
                type="button"
                data-focusable="true"
                aria-label="清屏观看"
                onClick={() => setCleanMode(true)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white/90 backdrop-blur-md border border-white/10 hover:bg-black/65"
                title="清屏"
              >
                <EyeOff className="h-3.5 w-3.5" />
              </button>
            )}
            <Link
              to="/search"
              data-focusable="true"
              aria-label="搜索短剧"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/40 text-white/90 backdrop-blur-md border border-white/10 hover:bg-black/65"
            >
              <Search className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>
      )}

      {/* Clean-mode exit button */}
      {isFeedTabActive && cleanMode && (
        <button
          type="button"
          data-focusable="true"
          onClick={() => setCleanMode(false)}
          className="fixed right-4 top-[calc(1rem+var(--safe-top))] z-40 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/15"
        >
          <Eye className="h-3.5 w-3.5 text-rose-400" />
          <span>退出清屏</span>
        </button>
      )}

      {/* Outer Horizontal Swiper (VePlayer-demo Square pattern: 推荐 <-> 剧场) */}
      <Swiper
        initialSlide={initialTab}
        slidesPerView={1}
        threshold={24}
        touchAngle={30}
        noSwiping={true}
        noSwipingClass="swiper-no-swiping"
        touchStartPreventDefault={false}
        allowTouchMove={!isProgressDragging && !drawerOpen}
        onSwiper={(sw) => {
          outerSwiperRef.current = sw;
        }}
        onSliderMove={() => {
          if (tabSwipeResetTimerRef.current) {
            window.clearTimeout(tabSwipeResetTimerRef.current);
            tabSwipeResetTimerRef.current = null;
          }
          setIsTabSwiping(true);
        }}
        onTouchEnd={(sw) => {
          // Ensure isTabSwiping never stays stuck true if horizontal drag cancelled without transition
          if (tabSwipeResetTimerRef.current) {
            window.clearTimeout(tabSwipeResetTimerRef.current);
          }
          requestAnimationFrame(() => {
            if (!sw.animating) {
              setIsTabSwiping(false);
            } else {
              tabSwipeResetTimerRef.current = window.setTimeout(() => {
                setIsTabSwiping(false);
              }, 450);
            }
          });
        }}
        onTransitionEnd={() => {
          if (tabSwipeResetTimerRef.current) {
            window.clearTimeout(tabSwipeResetTimerRef.current);
            tabSwipeResetTimerRef.current = null;
          }
          setIsTabSwiping(false);
        }}
        onActiveIndexChange={(sw) => {
          setActiveTab(sw.activeIndex);
          setSearchParams(sw.activeIndex === 1 ? { tab: 'square' } : {}, { replace: true });
        }}
        className="h-full w-full"
      >
        {/* Tab 0: 推荐 (Immersive Hongguo Vertical Feed) */}
        <SwiperSlide className="h-full w-full bg-black">
          {loading ? (
            <div className="flex h-full items-center justify-center bg-black text-gray-300">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-rose-500" />
                <span className="text-sm text-gray-400">正在加载热门短剧...</span>
              </div>
            </div>
          ) : error || slides.length === 0 ? (
            <div className="flex h-full items-center justify-center bg-black px-6 text-center text-gray-300">
              <div>
                <Flame className="mx-auto h-10 w-10 text-rose-400" />
                <p className="mt-3 text-base font-semibold text-white">
                  {error || '暂无可刷短剧内容'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    void fetchFeed(0, false, true);
                  }}
                  data-focusable="true"
                  className="mt-4 rounded-full bg-rose-500 px-5 py-2 text-sm font-medium text-white hover:bg-rose-400"
                >
                  重新加载
                </button>
              </div>
            </div>
          ) : (
            <ShortVideoSwiper
              ref={feedSwiperHandleRef}
              slides={slides}
              nested={true}
              className="h-full w-full"
              keyboardNavEnabled={isFeedTabActive && !drawerOpen}
              isActiveView={isFeedTabActive}
              isParentMoving={isTabSwiping}
              playbackRate={playbackRate}
              cleanMode={cleanMode}
              progressBottomOffset={2}
              onSlideChange={(idx) => {
                setShowSwipeHint(false);
                setActiveFeedIndex(idx);
              }}
              onReachEnd={handleReachEnd}
              onProgress={handleProgress}
              onProgressDrag={() => setIsProgressDragging(true)}
              onProgressDragend={() => setIsProgressDragging(false)}
              onDoubleTap={(_idx, slide) => {
                const it = itemByVodId.get(slide.vodId);
                if (it) void handleLike(it);
              }}
              onEnded={(_idx, _item, swiper) => {
                swiper?.slideNext();
              }}
              renderOverlay={(slide, _idx, ctx) => {
                if (ctx.cleanMode) return null;
                const item = itemByVodId.get(slide.vodId);
                if (!item) return null;

                const isLiked = Boolean(likedMap[item.vod_id]);
                const likeCount = likeCounts[item.vod_id] ?? item.vod_up ?? 0;
                const isFav = Boolean(favMap[item.vod_id] ?? localFavorites[item.vod_id]);
                const epLabel = item.first_episode?.name || `第${slide.nid}集`;
                const tags = [item.vod_class?.split(',')[0], item.vod_year]
                  .filter(Boolean)
                  .slice(0, 2);

                return (
                  <div className="relative h-full w-full">
                    {/* Bottom gradient scrim */}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/92 via-black/48 to-transparent" />

                    {/* Right-side vertical Hongguo action rail */}
                    <div className="pointer-events-auto absolute bottom-24 right-3 flex flex-col items-center gap-4 md:bottom-24 md:right-6">
                      <button
                        type="button"
                        data-focusable="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleLike(item);
                        }}
                        className="flex flex-col items-center gap-1 text-white"
                        aria-label="点赞"
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md border transition-transform active:scale-90 ${
                            isLiked
                              ? 'bg-rose-500/25 border-rose-400/60 text-rose-400'
                              : 'bg-black/45 border-white/15 text-white hover:bg-black/65'
                          }`}
                        >
                          <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                        </span>
                        <span className="text-[11px] font-medium drop-shadow">
                          {likeCount > 0 ? formatShortCount(likeCount) : '点赞'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-focusable="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleFavorite(item);
                        }}
                        className="flex flex-col items-center gap-1 text-white"
                        aria-label="追剧"
                      >
                        <span
                          className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md border transition-transform active:scale-90 ${
                            isFav
                              ? 'bg-amber-500/25 border-amber-400/60 text-amber-300'
                              : 'bg-black/45 border-white/15 text-white hover:bg-black/65'
                          }`}
                        >
                          <Bookmark className={`h-5 w-5 ${isFav ? 'fill-current' : ''}`} />
                        </span>
                        <span className="text-[11px] font-medium drop-shadow">
                          {isFav ? '已追剧' : '追剧'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-focusable="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleOpenEpisodes(item);
                        }}
                        className="flex flex-col items-center gap-1 text-white"
                        aria-label="选集"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 border border-white/15 text-white backdrop-blur-md hover:bg-black/65">
                          <Layers className="h-5 w-5" />
                        </span>
                        <span className="text-[11px] font-medium drop-shadow">选集</span>
                      </button>

                      <button
                        type="button"
                        data-focusable="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCycleSpeed();
                        }}
                        className="flex flex-col items-center gap-1 text-white"
                        aria-label="倍速"
                      >
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 border border-white/15 text-xs font-bold tabular-nums text-white backdrop-blur-md hover:bg-black/65">
                          {playbackRate === 1 ? (
                            <Gauge className="h-4 w-4" />
                          ) : (
                            <span>{playbackRate}x</span>
                          )}
                        </span>
                        <span className="text-[11px] font-medium drop-shadow">
                          {playbackRate}x
                        </span>
                      </button>

                      {isYouTubeUrl(slide.url) && (() => {
                        const ext = getYouTubeExternalOpenUrl(slide.url, {
                          startSeconds: ctx.currentTime,
                        });
                        return (
                          <a
                            href={ext.href}
                            target={ext.isAndroidIntent ? '_self' : '_blank'}
                            rel="noopener noreferrer"
                            data-focusable="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              feedSwiperHandleRef.current?.pause();
                            }}
                            className="flex flex-col items-center gap-1 text-white"
                            aria-label="在 YouTube 打开"
                          >
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/25 border border-red-400/45 text-red-200 backdrop-blur-md hover:bg-red-500/40">
                              <ExternalLink className="h-4 w-4" />
                            </span>
                            <span className="text-[11px] font-medium drop-shadow">原站看</span>
                          </a>
                        );
                      })()}
                    </div>

                    {/* Bottom drama metadata + VePlayer-demo style .info "连续看" bar */}
                    <div className="pointer-events-auto absolute inset-x-0 bottom-5 left-3.5 right-16 flex flex-col gap-2 md:bottom-7 md:left-6 md:right-24 md:max-w-lg">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/85 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          <Flame className="h-3 w-3 fill-current" />
                          热播短剧
                        </span>
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-medium text-gray-100 backdrop-blur-sm"
                          >
                            {tag}
                          </span>
                        ))}
                        {item.vod_score && Number(item.vod_score) > 0 && (
                          <span className="rounded-md bg-amber-500/25 px-2 py-0.5 text-[11px] font-semibold text-amber-200 border border-amber-400/30">
                            {item.vod_score} 分
                          </span>
                        )}
                      </div>

                      <h2 className="text-lg font-bold text-white drop-shadow line-clamp-1 md:text-xl">
                        {item.vod_name}
                      </h2>

                      <p className="text-xs leading-relaxed text-white/85 line-clamp-2 drop-shadow">
                        <span className="font-semibold text-rose-300">{epLabel}</span>
                        {item.vod_blurb ? (
                          <>
                            <span className="mx-1.5 text-white/40">|</span>
                            <span>{item.vod_blurb}</span>
                          </>
                        ) : null}
                      </p>

                      {/* VePlayer SliderItem .info bar -> Seamless handoff into TheaterPage */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          const start = Math.floor(
                            feedSwiperHandleRef.current?.getCurrentTime() ?? ctx.currentTime,
                          );
                          const qs = new URLSearchParams();
                          if (slide.sid > 0) qs.set('sid', String(slide.sid));
                          if (slide.nid > 0) qs.set('nid', String(slide.nid));
                          if (start > 1) qs.set('startTime', String(start));
                          navigate(`/theater/${item.vod_id}?${qs.toString()}`);
                        }}
                        role="button"
                        tabIndex={0}
                        data-focusable="true"
                        className="mt-0.5 flex cursor-pointer items-center justify-between gap-2 rounded-xl bg-neutral-900/65 px-3 py-2 backdrop-blur-md border border-white/15 hover:bg-neutral-900/80 active:scale-[0.99] transition-all"
                      >
                        <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-white">
                          <Clapperboard className="h-4 w-4 shrink-0 text-rose-400" />
                          <span className="truncate">
                            观看完整短剧 · 全 {Math.max(1, item.total_episodes)} 集
                          </span>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-gradient-to-r from-rose-500 to-orange-500 px-3 py-1 text-xs font-bold text-white shadow-md shadow-rose-500/30">
                          连续看
                          <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>

                    {/* First-time swipe guide */}
                    {ctx.isActive && showSwipeHint && slides.length > 1 && (
                      <div className="animate-swipe-hint pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-black/45 px-3 py-1 text-[11px] font-medium text-white/85 backdrop-blur-md border border-white/10">
                        <ChevronUp className="h-3.5 w-3.5 text-rose-400" />
                        <span>上滑换剧 · 左滑进剧场</span>
                      </div>
                    )}
                  </div>
                );
              }}
            />
          )}
        </SwiperSlide>

        {/* Tab 1: 剧场 (VePlayer-demo Square + Hongguo 3-Column Poster Grid) */}
        <SwiperSlide className="h-full w-full bg-[var(--bg-feed)]">
          <div className="h-full w-full overflow-y-auto px-3.5 pt-[calc(4.25rem+var(--safe-top))] pb-10 md:px-8">
            <div className="mx-auto max-w-6xl space-y-4">
              {/* Hongguo Square Hero Strip & Sort Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/20 text-rose-400">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <h1 className="text-base font-bold text-white">短剧剧场</h1>
                    <p className="text-[11px] text-gray-400">
                      点击任意短剧进入沉浸式上下滑连播
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {SQUARE_SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      data-focusable="true"
                      onClick={() => setSquareOrderBy(opt.value)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        squareOrderBy === opt.value
                          ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                          : 'bg-white/8 text-gray-300 hover:bg-white/15'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3-Column Mobile Grid (VePlayer-demo Square Grid) */}
              {squareLoading && squareItems.length === 0 ? (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 sm:gap-4">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-[2/3] rounded-xl bg-gray-800/70 animate-pulse"
                    />
                  ))}
                </div>
              ) : squareItems.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] py-16 text-center text-sm text-gray-400">
                  暂无短剧剧场内容
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 sm:gap-4">
                  {squareItems.map((drama) => (
                    <button
                      key={drama.vod_id}
                      type="button"
                      data-focusable="true"
                      onClick={() => navigate(`/theater/${drama.vod_id}`)}
                      className="group flex flex-col text-left focus:outline-none"
                    >
                      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/10 bg-gray-900 shadow-lg transition-transform duration-200 group-hover:scale-[1.02] group-active:scale-[0.98]">
                        <img
                          src={drama.vod_pic}
                          alt={drama.vod_name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25" />

                        {/* Top-left episode count */}
                        <span className="absolute left-1.5 top-1.5 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
                          全{Math.max(1, drama.total_episodes)}集
                        </span>

                        {/* Bottom-left heat / likes */}
                        <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 text-[10px] font-semibold text-white/95 drop-shadow">
                          <Flame className="h-3 w-3 text-rose-400 fill-current" />
                          {formatShortCount(drama.vod_up || 0)}
                        </span>

                        {/* Play hover indicator */}
                        <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-rose-500/90 text-white shadow-md">
                          <Play className="h-3 w-3 fill-current translate-x-[0.5px]" />
                        </span>
                      </div>

                      <h3 className="mt-1.5 line-clamp-1 text-xs font-semibold text-gray-100 group-hover:text-rose-300 sm:text-sm">
                        {drama.vod_name}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-gray-400">
                        {drama.vod_class?.split(',')[0] || drama.vod_remarks || '热播短剧'}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SwiperSlide>
      </Swiper>

      {/* Toast message */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full bg-black/80 px-4 py-1.5 text-xs font-medium text-white shadow-xl border border-white/15 backdrop-blur-md">
          {toastMsg}
        </div>
      )}

      {/* Episode drawer for quick jump straight into TheaterPage at selected episode */}
      <EpisodeDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerVod?.vod_name || '选集'}
        poster={drawerVod?.vod_pic}
        subtitle={[drawerVod?.vod_remarks, drawerVod?.vod_class].filter(Boolean).join(' · ')}
        totalEpisodes={drawerVod?.total_episodes}
        loading={drawerLoading}
        sources={
          drawerSources.length > 0
            ? drawerSources
            : drawerVod?.first_episode
              ? [
                  {
                    sid: drawerVod.first_episode.sid,
                    from: drawerVod.first_episode.from,
                    label: drawerVod.first_episode.from || '默认线路',
                    urls: [
                      {
                        name: drawerVod.first_episode.name,
                        url: drawerVod.first_episode.url,
                      },
                    ],
                  },
                ]
              : []
        }
        activeSid={drawerVod?.first_episode?.sid ?? 1}
        activeNid={drawerVod?.first_episode?.nid ?? 1}
        locked={drawerVod?.locked ?? 0}
        onSelectEpisode={(sid, nid) => {
          if (!drawerVod) return;
          navigate(`/theater/${drawerVod.vod_id}?sid=${sid}&nid=${nid}`);
        }}
      />
    </div>
  );
}
