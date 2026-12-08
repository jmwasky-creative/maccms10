import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Heart,
  Layers,
  Loader2,
  Tv,
} from 'lucide-react';
import { api } from '@/api';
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
import type { VodDetail } from '@/types/cms';

export function TheaterPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const vodId = Number(id || 0);
  const paramSid = Number(searchParams.get('sid') || 0);
  const paramNid = Number(searchParams.get('nid') || 1);
  const paramStartTime = Number(searchParams.get('startTime') || 0);

  const user = useAppStore((s) => s.user);
  const upsertLocalProgress = useAppStore((s) => s.upsertLocalProgress);
  const toggleLocalFavorite = useAppStore((s) => s.toggleLocalFavorite);
  const localFavorites = useAppStore((s) => s.localFavorites);

  const [detail, setDetail] = useState<VodDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeSid, setActiveSid] = useState<number>(paramSid || 1);
  const [activeNid, setActiveNid] = useState<number>(Math.max(1, paramNid));
  const [initialStartTime, setInitialStartTime] = useState<number>(
    Number.isFinite(paramStartTime) && paramStartTime > 0 ? paramStartTime : 0,
  );

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isFav, setIsFav] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(null), 2800);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    if (!vodId) {
      setError('无效的短剧 ID');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    api
      .getVodDetail(vodId)
      .then((res) => {
        if (cancelled) return;
        setDetail(res);
        setLiked(Boolean(res.user_has_up));
        setLikeCount(res.vod_up ?? 0);
        setIsFav(Boolean(res.is_fav || localFavorites[res.vod_id]));

        const playable = filterDirectPlayableSources(res.vod_play_list);
        if (playable.length > 0) {
          const matchedSource =
            playable.find((s) => s.sid === paramSid) || playable[0];
          const clampedNid = Math.min(
            Math.max(1, paramNid || 1),
            matchedSource.urls.length,
          );
          setActiveSid(matchedSource.sid);
          setActiveNid(clampedNid);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : '加载剧场失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [vodId]); // eslint-disable-line react-hooks/exhaustive-deps

  const playableSources: PlayableSource[] = useMemo(
    () => (detail ? filterDirectPlayableSources(detail.vod_play_list) : []),
    [detail],
  );

  const currentSource = useMemo(
    () =>
      playableSources.find((s) => s.sid === activeSid) ||
      playableSources[0] ||
      null,
    [playableSources, activeSid],
  );

  const slides: ShortSlideItem[] = useMemo(() => {
    if (!detail || !currentSource) return [];
    return currentSource.urls.map((ep, idx) => {
      const nid = idx + 1;
      return {
        key: `theater-${detail.vod_id}-${currentSource.sid}-${nid}`,
        url: ep.url,
        poster: detail.vod_pic,
        title: ep.name || `第 ${nid} 集`,
        vodId: detail.vod_id,
        sid: currentSource.sid,
        nid,
        startTime: nid === activeNid ? initialStartTime : 0,
      };
    });
  }, [detail, currentSource, activeNid, initialStartTime]);

  const initialSlideIndex = useMemo(() => {
    if (slides.length === 0) return 0;
    return Math.min(Math.max(0, activeNid - 1), slides.length - 1);
  }, [slides.length, activeNid]);

  const handleSlideChange = useCallback(
    (_index: number, item: ShortSlideItem) => {
      setActiveNid(item.nid);
      setInitialStartTime(0);
      setSearchParams(
        { sid: String(item.sid), nid: String(item.nid) },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleProgress = useCallback(
    (_index: number, slide: ShortSlideItem, currentTime: number, duration: number) => {
      if (!detail) return;
      const epName = currentSource?.urls[slide.nid - 1]?.name || `第 ${slide.nid} 集`;
      const payload = {
        vod_id: detail.vod_id,
        sid: slide.sid,
        nid: slide.nid,
        point: Math.floor(currentTime),
        duration: Math.floor(duration),
        vod_name: detail.vod_name,
        vod_pic: detail.vod_pic,
        vod_remarks: detail.vod_remarks,
        episode_name: epName,
        type_id: detail.type_id,
      };
      upsertLocalProgress(payload);
      if (user?.is_login) {
        api.saveProgress(payload).catch(() => {});
      }
    },
    [detail, currentSource, upsertLocalProgress, user?.is_login],
  );

  const handleLike = useCallback(async () => {
    if (!detail || liked) return;
    setLiked(true);
    setLikeCount((c) => c + 1);
    try {
      const res = await api.diggVod(detail.vod_id, 'up');
      if (typeof res?.up === 'number') {
        setLikeCount(res.up);
      }
    } catch {
      // keep optimistic
    }
  }, [detail, liked]);

  const handleFavorite = useCallback(async () => {
    if (!detail) return;
    const prevFav = isFav;
    const nextFav = toggleLocalFavorite(detail);
    setIsFav(nextFav);
    if (user?.is_login) {
      try {
        if (prevFav) {
          await api.removeFavorite(detail.vod_id);
        } else {
          await api.addFavorite(detail.vod_id);
        }
      } catch {
        // ignore
      }
    }
  }, [detail, isFav, toggleLocalFavorite, user?.is_login]);

  const handleSelectEpisode = useCallback(
    (sid: number, nid: number) => {
      setActiveSid(sid);
      setActiveNid(nid);
      setInitialStartTime(0);
      setSearchParams(
        { sid: String(sid), nid: String(nid) },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  if (loading) {
    return (
      <div className="flex h-dvh-screen items-center justify-center bg-black text-gray-300">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
          <span className="text-sm text-gray-400">正在进入短剧剧场...</span>
        </div>
      </div>
    );
  }

  if (error || !detail || slides.length === 0) {
    return (
      <div className="flex h-dvh-screen items-center justify-center bg-black px-6 text-center text-gray-300">
        <div>
          <Tv className="mx-auto h-10 w-10 text-indigo-400" />
          <h1 className="mt-3 text-lg font-bold text-white">
            {error || '暂无可直连播放的剧集'}
          </h1>
          <p className="mt-1.5 text-xs text-gray-400">
            请确认片源包含直链 m3u8 / mp4 地址
          </p>
          <button
            type="button"
            data-focusable="true"
            onClick={() => navigate(-1)}
            className="mt-5 rounded-full bg-indigo-500 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-400"
          >
            返回上一页
          </button>
        </div>
      </div>
    );
  }

  const totalEpisodes = currentSource?.urls.length ?? 0;
  const currentEpisodeName =
    currentSource?.urls[activeNid - 1]?.name || `第 ${activeNid} 集`;

  return (
    <div className="relative h-dvh-screen w-full overflow-hidden bg-black">
      {/* Top floating header */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between gap-3 bg-gradient-to-b from-black/80 via-black/35 to-transparent px-4 pb-6 pt-3 pt-safe">
        <div className="pointer-events-auto flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            data-focusable="true"
            aria-label="返回"
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md border border-white/15 hover:bg-black/75"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-white drop-shadow md:text-base">
              {detail.vod_name}
            </h1>
            <p className="truncate text-xs text-indigo-300">
              第 {activeNid} 集 / 共 {totalEpisodes} 集
            </p>
          </div>
        </div>

        <button
          type="button"
          data-focusable="true"
          onClick={() => setDrawerOpen(true)}
          className="pointer-events-auto flex shrink-0 items-center gap-1.5 rounded-full bg-black/55 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md border border-white/15 hover:bg-black/75"
        >
          <Layers className="h-3.5 w-3.5 text-indigo-400" />
          <span>选集</span>
        </button>
      </header>

      <ShortVideoSwiper
        slides={slides}
        initialIndex={initialSlideIndex}
        className="h-dvh-screen"
        keyboardNavEnabled={!drawerOpen}
        onSlideChange={handleSlideChange}
        onProgress={handleProgress}
        onEnded={(idx, _item, swiper) => {
          if (idx < slides.length - 1) {
            swiper?.slideNext();
          } else {
            showToast('已播完最后一集');
          }
        }}
        renderOverlay={(_slide, idx) => {
          const epNumber = idx + 1;
          const epTitle = currentSource?.urls[idx]?.name || `第 ${epNumber} 集`;

          return (
            <div className="relative h-full w-full">
              {/* Bottom gradient scrim */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />

              {/* Right-side vertical action rail */}
              <div className="pointer-events-auto absolute bottom-20 right-3 flex flex-col items-center gap-5 md:bottom-24 md:right-6">
                <button
                  type="button"
                  data-focusable="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLike();
                  }}
                  className="flex flex-col items-center gap-1 text-white"
                  aria-label="点赞"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md border transition-transform active:scale-90 ${
                      liked
                        ? 'bg-rose-500/25 border-rose-400/50 text-rose-400'
                        : 'bg-black/45 border-white/15 text-white hover:bg-black/65'
                    }`}
                  >
                    <Heart className={`h-5 w-5 ${liked ? 'fill-current' : ''}`} />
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
                    handleFavorite();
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
                    setDrawerOpen(true);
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

              {/* Bottom episode info & drawer trigger */}
              <div className="pointer-events-auto absolute bottom-5 left-4 right-20 pb-safe md:bottom-7 md:left-6 md:right-24 md:max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-indigo-500/35 px-2 py-0.5 text-xs font-semibold text-indigo-200 border border-indigo-400/30">
                    第 {epNumber} 集
                  </span>
                  <span className="truncate text-sm font-semibold text-white drop-shadow">
                    {epTitle}
                  </span>
                </div>
                {detail.vod_blurb && (
                  <p className="mt-1.5 text-xs text-gray-300/90 line-clamp-1">
                    {detail.vod_blurb}
                  </p>
                )}
                <button
                  type="button"
                  data-focusable="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDrawerOpen(true);
                  }}
                  className="mt-2.5 flex w-full max-w-xs items-center justify-between rounded-xl bg-white/10 px-3.5 py-2 text-xs text-gray-100 backdrop-blur-md border border-white/15 hover:bg-white/15"
                >
                  <span className="truncate">
                    选集 · {currentEpisodeName}（共 {totalEpisodes} 集）
                  </span>
                  <span className="ml-2 shrink-0 text-indigo-300">全部 &rsaquo;</span>
                </button>
              </div>
            </div>
          );
        }}
      />

      {/* Final episode toast */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full bg-gray-900/90 px-4 py-2 text-xs font-medium text-white shadow-xl border border-white/15 backdrop-blur-md">
          {toastMsg}
        </div>
      )}

      {/* Episode drawer */}
      <EpisodeDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={detail.vod_name}
        totalEpisodes={totalEpisodes}
        sources={playableSources}
        activeSid={currentSource?.sid ?? activeSid}
        activeNid={activeNid}
        locked={detail.vod_points_play && detail.vod_points_play > 0 ? 1 : 0}
        onSelectEpisode={handleSelectEpisode}
      />
    </div>
  );
}
