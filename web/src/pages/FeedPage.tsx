import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronRight,
  Flame,
  Heart,
  Layers,
  Loader2,
} from 'lucide-react';
import { api, SHORT_DRAMA_TYPE_IDS } from '@/api';
import { EpisodeDrawer } from '@/components/shortdrama/EpisodeDrawer';
import {
  ShortVideoSwiper,
  type ShortSlideItem,
} from '@/components/shortdrama/ShortVideoSwiper';
import {
  filterDirectPlayableSources,
  type PlayableSource,
} from '@/components/shortdrama/sourceUtils';
import { useAppStore } from '@/stores/useAppStore';
import type { ShortFeedItem, VodDetail, VodItem } from '@/types/cms';

const PAGE_LIMIT = 10;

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
  const user = useAppStore((s) => s.user);
  const upsertLocalProgress = useAppStore((s) => s.upsertLocalProgress);
  const toggleLocalFavorite = useAppStore((s) => s.toggleLocalFavorite);
  const localFavorites = useAppStore((s) => s.localFavorites);

  const [items, setItems] = useState<ShortFeedItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [likedMap, setLikedMap] = useState<Record<number, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<number, number>>({});
  const [favMap, setFavMap] = useState<Record<number, boolean>>({});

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

  const fetchFeed = useCallback(
    async (offset: number, append: boolean) => {
      if (loadingMoreRef.current) return;
      loadingMoreRef.current = true;
      try {
        const res = await api.getShortFeed({
          type_ids: typeIdsStr,
          offset,
          limit: PAGE_LIMIT,
          orderby: 'time',
          seed: seedRef.current,
        });
        const rows = res.rows || [];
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
    fetchFeed(0, false);
  }, [fetchFeed]);

  const handleReachEnd = useCallback(() => {
    if (loadingMoreRef.current) return;
    if (items.length < total) {
      fetchFeed(items.length, true);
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
      const alreadyLiked = Boolean(likedMap[vodId]);
      if (alreadyLiked) return;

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

      if (user?.is_login) {
        try {
          if (currentlyFav) {
            await api.removeFavorite(vodId);
          } else {
            await api.addFavorite(vodId);
          }
        } catch {
          // ignore network error; local favorite already updated
        }
      }
    },
    [favMap, localFavorites, toggleLocalFavorite, user?.is_login],
  );

  const handleOpenEpisodes = useCallback(async (item: ShortFeedItem) => {
    setDrawerVod(item);
    setDrawerOpen(true);

    const cached = detailCacheRef.current.get(item.vod_id);
    if (cached) {
      setDrawerDetail(cached);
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

  const drawerSources: PlayableSource[] = useMemo(() => {
    if (!drawerDetail) return [];
    return filterDirectPlayableSources(drawerDetail.vod_play_list);
  }, [drawerDetail]);

  if (loading) {
    return (
      <div className="flex h-[calc(100dvh-4rem)] md:h-dvh-screen items-center justify-center bg-black text-gray-300">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <span className="text-sm text-gray-400">正在加载热门短剧...</span>
        </div>
      </div>
    );
  }

  if (error || slides.length === 0) {
    return (
      <div className="flex h-[calc(100dvh-4rem)] md:h-dvh-screen items-center justify-center bg-black px-6 text-center text-gray-300">
        <div>
          <Flame className="mx-auto h-10 w-10 text-indigo-400" />
          <p className="mt-3 text-base font-semibold text-white">
            {error || '暂无可刷短剧内容'}
          </p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              fetchFeed(0, false);
            }}
            data-focusable="true"
            className="mt-4 rounded-full bg-indigo-500 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-400"
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-black">
      {/* Top floating badge */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between px-4 pt-4 pt-safe">
        <div className="flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md border border-white/10">
          <Flame className="h-3.5 w-3.5 text-indigo-400" />
          <span>推荐短剧</span>
        </div>
      </div>

      <ShortVideoSwiper
        slides={slides}
        className="h-[calc(100dvh-4rem)] md:h-dvh-screen"
        keyboardNavEnabled={!drawerOpen}
        onReachEnd={handleReachEnd}
        onProgress={handleProgress}
        onEnded={(_idx, _item, swiper) => {
          swiper?.slideNext();
        }}
        renderOverlay={(slide, _idx, { currentTime }) => {
          const item = itemByVodId.get(slide.vodId);
          if (!item) return null;

          const isLiked = Boolean(likedMap[item.vod_id]);
          const likeCount = likeCounts[item.vod_id] ?? item.vod_up ?? 0;
          const isFav = Boolean(favMap[item.vod_id] ?? localFavorites[item.vod_id]);
          const tags = [item.vod_remarks, item.vod_class, item.vod_year]
            .filter(Boolean)
            .slice(0, 3);

          return (
            <div className="relative h-full w-full">
              {/* Bottom gradient scrim */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

              {/* Right-side vertical action rail */}
              <div className="pointer-events-auto absolute bottom-24 right-3 flex flex-col items-center gap-5 md:bottom-28 md:right-6">
                <button
                  type="button"
                  data-focusable="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLike(item);
                  }}
                  className="flex flex-col items-center gap-1 text-white"
                  aria-label="点赞"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md border transition-transform active:scale-90 ${
                      isLiked
                        ? 'bg-rose-500/25 border-rose-400/50 text-rose-400'
                        : 'bg-black/45 border-white/15 text-white hover:bg-black/65'
                    }`}
                  >
                    <Heart className={`h-5 w-5 ${isLiked ? 'fill-current' : ''}`} />
                  </span>
                  <span className="text-[11px] font-medium drop-shadow">
                    {likeCount > 0 ? likeCount : '点赞'}
                  </span>
                </button>

                <button
                  type="button"
                  data-focusable="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFavorite(item);
                  }}
                  className="flex flex-col items-center gap-1 text-white"
                  aria-label="收藏"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md border transition-transform active:scale-90 ${
                      isFav
                        ? 'bg-amber-500/25 border-amber-400/50 text-amber-300'
                        : 'bg-black/45 border-white/15 text-white hover:bg-black/65'
                    }`}
                  >
                    <Bookmark className={`h-5 w-5 ${isFav ? 'fill-current' : ''}`} />
                  </span>
                  <span className="text-[11px] font-medium drop-shadow">
                    {isFav ? '已收藏' : '收藏'}
                  </span>
                </button>

                <button
                  type="button"
                  data-focusable="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenEpisodes(item);
                  }}
                  className="flex flex-col items-center gap-1 text-white"
                  aria-label="选集"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 border border-white/15 text-white backdrop-blur-md hover:bg-black/65">
                    <Layers className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-medium drop-shadow">选集</span>
                </button>
              </div>

              {/* Bottom drama metadata + CTA */}
              <div className="pointer-events-auto absolute inset-x-0 bottom-4 left-4 right-20 flex flex-col gap-2 md:bottom-6 md:left-6 md:right-24 md:max-w-xl">
                <div className="flex flex-wrap items-center gap-1.5">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-medium text-gray-100 backdrop-blur-sm"
                    >
                      {tag}
                    </span>
                  ))}
                  {item.vod_score && (
                    <span className="rounded-md bg-indigo-500/30 px-2 py-0.5 text-[11px] font-semibold text-indigo-200 border border-indigo-400/30">
                      {item.vod_score} 分
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-bold text-white drop-shadow line-clamp-1 md:text-xl">
                  {item.vod_name}
                </h2>

                {item.vod_blurb && (
                  <p className="text-xs leading-relaxed text-gray-200/90 line-clamp-2 drop-shadow">
                    {item.vod_blurb}
                  </p>
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      const start = Math.floor(currentTime);
                      const qs = start > 1 ? `?startTime=${start}` : '';
                      navigate(`/theater/${item.vod_id}${qs}`);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-500/35 transition-colors hover:bg-indigo-400"
                  >
                    <span>观看完整短剧 · 全 {item.total_episodes} 集</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        }}
      />

      {/* Episode drawer for quick jump to TheaterPage */}
      <EpisodeDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerVod?.vod_name || '选集'}
        totalEpisodes={drawerVod?.total_episodes}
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
      {drawerOpen && drawerLoading && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-gray-900/90 px-4 py-1.5 text-xs text-gray-300 border border-white/10">
          正在获取完整剧集...
        </div>
      )}
    </div>
  );
}
