import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Gauge,
  Heart,
  Layers,
  ListVideo,
  Loader2,
  RotateCcw,
  Tv,
  X,
} from 'lucide-react';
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
import type { ShortFeedItem, VodDetail } from '@/types/cms';
import { getYouTubeExternalOpenUrl, isYouTubeUrl } from '@/utils/youtube';

const SPEED_CYCLE = [1, 1.25, 1.5, 2];

export function TheaterPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const vodId = Number(id || 0);
  const rawSid = searchParams.get('sid');
  const rawNid = searchParams.get('nid');
  const rawStartTime = searchParams.get('startTime');
  const paramSid = Number(rawSid || 0);
  const paramNid = Number(rawNid || 0);
  const paramStartTime = Number(rawStartTime || 0);

  const user = useAppStore((s) => s.user);
  const localProgress = useAppStore((s) => s.localProgress);
  const upsertLocalProgress = useAppStore((s) => s.upsertLocalProgress);
  const toggleLocalFavorite = useAppStore((s) => s.toggleLocalFavorite);
  const localFavorites = useAppStore((s) => s.localFavorites);

  const swiperHandleRef = useRef<ShortVideoSwiperHandle | null>(null);

  const [detail, setDetail] = useState<VodDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeSid, setActiveSid] = useState<number>(paramSid || 1);
  const [activeNid, setActiveNid] = useState<number>(Math.max(1, paramNid || 1));
  const [resolvedStartTime, setResolvedStartTime] = useState<number>(
    Number.isFinite(paramStartTime) && paramStartTime > 0 ? paramStartTime : 0,
  );
  const [initialSlideIndex, setInitialSlideIndex] = useState<number>(
    Math.max(0, (paramNid || 1) - 1),
  );

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isFav, setIsFav] = useState(false);
  const favUlogIdRef = useRef<number>(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cleanMode, setCleanMode] = useState(false);
  const [blurbExpanded, setBlurbExpanded] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [showSwipeHint, setShowSwipeHint] = useState(true);
  const [endCardOpen, setEndCardOpen] = useState(false);
  const [nextDrama, setNextDrama] = useState<ShortFeedItem | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  // Auto-hide the first-time swipe guide after a few seconds
  useEffect(() => {
    if (!showSwipeHint) return;
    const timer = window.setTimeout(() => setShowSwipeHint(false), 3800);
    return () => window.clearTimeout(timer);
  }, [showSwipeHint]);

  // Fetch drama detail & resolve initial episode + resume startTime
  useEffect(() => {
    if (!vodId) {
      setError('无效的短剧 ID');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setEndCardOpen(false);
    setNextDrama(null);
    setBlurbExpanded(false);

    api
      .getVodDetail(vodId)
      .then((res) => {
        if (cancelled) return;
        setDetail(res);
        setLiked(Boolean(res.user_has_up));
        setLikeCount(res.vod_up ?? 0);
        setIsFav(Boolean(res.is_fav || localFavorites[res.vod_id]));
        favUlogIdRef.current = res.fav_ulog_id ?? 0;

        const playable = filterDirectPlayableSources(res.vod_play_list);
        if (playable.length > 0) {
          const saved = localProgress[res.vod_id];
          const preferredSid = paramSid || saved?.sid || playable[0].sid;
          const matchedSource =
            playable.find((s) => s.sid === preferredSid) || playable[0];

          const preferredNid =
            paramNid > 0
              ? paramNid
              : saved && saved.sid === matchedSource.sid && saved.nid > 0
                ? saved.nid
                : 1;
          const clampedNid = Math.min(Math.max(1, preferredNid), matchedSource.urls.length);

          let startSec =
            Number.isFinite(paramStartTime) && paramStartTime > 0 ? paramStartTime : 0;
          if (
            startSec === 0 &&
            !rawNid &&
            saved &&
            !saved.finished &&
            saved.sid === matchedSource.sid &&
            saved.nid === clampedNid &&
            saved.point > 3
          ) {
            startSec = saved.point;
          }

          setActiveSid(matchedSource.sid);
          setActiveNid(clampedNid);
          setInitialSlideIndex(clampedNid - 1);
          setResolvedStartTime(startSec);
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

  // Prefetch a recommended next short drama for the end-of-series card (with unfiltered fallback)
  useEffect(() => {
    if (!vodId) return;
    let cancelled = false;
    const typeIdsStr =
      SHORT_DRAMA_TYPE_IDS.length > 0 ? SHORT_DRAMA_TYPE_IDS.join(',') : undefined;
    api
      .getShortFeed({ type_ids: typeIdsStr, offset: 0, limit: 8, orderby: 'hits' })
      .then(async (res) => {
        if (cancelled) return;
        let rows = res.rows || [];
        if (rows.length === 0 && typeIdsStr) {
          const fallback = await api.getShortFeed({
            type_ids: '',
            offset: 0,
            limit: 8,
            orderby: 'hits',
          });
          if (cancelled) return;
          rows = fallback.rows || [];
        }
        const candidate = rows.find(
          (row) => row.vod_id !== vodId && Boolean(row.first_episode?.url),
        );
        if (candidate) setNextDrama(candidate);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [vodId]);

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

  // IMPORTANT: Memoize slides ONLY on [detail, currentSource] (NEVER on activeNid!),
  // so swiping episodes never mutates slide references or triggers duplicate playback reloads.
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
      };
    });
  }, [detail, currentSource]);

  const handleSlideChange = useCallback(
    (_index: number, item: ShortSlideItem) => {
      setShowSwipeHint(false);
      setEndCardOpen(false);
      setActiveNid(item.nid);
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
    showToast(nextFav ? '已加入追剧列表' : '已取消追剧');
    if (user?.is_login) {
      try {
        if (prevFav) {
          const targetId = favUlogIdRef.current || detail.fav_ulog_id || detail.vod_id;
          await api.removeFavorite(targetId);
          favUlogIdRef.current = 0;
        } else {
          const res = await api.addFavorite(detail.vod_id);
          if (res?.ulog_id) {
            favUlogIdRef.current = res.ulog_id;
          }
        }
      } catch {
        // ignore
      }
    }
  }, [detail, isFav, showToast, toggleLocalFavorite, user?.is_login]);

  const handleCycleSpeed = useCallback(() => {
    setPlaybackRate((prev) => {
      const idx = SPEED_CYCLE.indexOf(prev);
      const next = SPEED_CYCLE[(idx + 1) % SPEED_CYCLE.length];
      showToast(`已切换 ${next}x 倍速`);
      return next;
    });
  }, [showToast]);

  const handleSelectEpisode = useCallback(
    (sid: number, nid: number) => {
      const sourceChanged = sid !== activeSid;
      const sameEpisode = !sourceChanged && nid === activeNid;

      // When switching source lines on the same episode, preserve current playback timestamp;
      // when jumping to a different episode, always start fresh from 0s (never leak stale startTime).
      if (sourceChanged) {
        const carryTime =
          nid === activeNid
            ? Math.floor(swiperHandleRef.current?.getCurrentTime() || 0)
            : 0;
        setResolvedStartTime(carryTime > 1 ? carryTime : 0);
      } else {
        setResolvedStartTime(0);
      }

      setEndCardOpen(false);
      setActiveSid(sid);
      setActiveNid(nid);
      setInitialSlideIndex(Math.max(0, nid - 1));
      setSearchParams(
        { sid: String(sid), nid: String(nid) },
        { replace: true },
      );

      if (sameEpisode) {
        swiperHandleRef.current?.seekTo(0);
        swiperHandleRef.current?.play();
      } else if (!sourceChanged) {
        swiperHandleRef.current?.slideTo(Math.max(0, nid - 1), 0);
      }
    },
    [activeSid, activeNid, setSearchParams],
  );

  const handleBack = useCallback(() => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/feed');
    }
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex h-dvh-screen items-center justify-center bg-black text-gray-300">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-rose-500" />
          <span className="text-sm text-gray-400">正在进入红果沉浸剧场...</span>
        </div>
      </div>
    );
  }

  if (error || !detail || slides.length === 0) {
    return (
      <div className="flex h-dvh-screen items-center justify-center bg-black px-6 text-center text-gray-300">
        <div>
          <Tv className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="mt-3 text-lg font-bold text-white">
            {error || '暂无可直连播放的剧集'}
          </h1>
          <p className="mt-1.5 text-xs text-gray-400">
            请确认片源包含直链 m3u8 / mp4 地址
          </p>
          <button
            type="button"
            data-focusable="true"
            onClick={handleBack}
            className="mt-5 rounded-full bg-rose-500 px-5 py-2 text-sm font-medium text-white hover:bg-rose-400"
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
    <div className="relative flex h-dvh-screen w-full flex-col overflow-hidden bg-black">
      {/* Top Floating NavBar (VePlayer Theater + Hongguo style) */}
      {!cleanMode ? (
        <header className="pointer-events-none absolute inset-x-0 top-0 z-40 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 via-black/35 to-transparent px-3.5 pb-6 pt-[calc(0.75rem+var(--safe-top))] md:px-6">
          <div className="pointer-events-auto flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              data-focusable="true"
              aria-label="返回"
              onClick={handleBack}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md border border-white/15 hover:bg-black/70"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="shrink-0 rounded-md bg-rose-500 px-1.5 py-0.5 text-[11px] font-bold text-white">
                  第{activeNid}集
                </span>
                <h1 className="truncate text-sm font-bold text-white drop-shadow md:text-base">
                  {detail.vod_name}
                </h1>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-white/70">
                共 {totalEpisodes} 集 · 上下滑切换剧集
              </p>
            </div>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              data-focusable="true"
              onClick={handleCycleSpeed}
              aria-label="切换倍速"
              className="flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1.5 text-xs font-semibold tabular-nums text-white backdrop-blur-md border border-white/15 hover:bg-black/75"
            >
              <Gauge className="h-3.5 w-3.5 text-rose-400" />
              <span>{playbackRate}x</span>
            </button>

            <button
              type="button"
              data-focusable="true"
              onClick={() => setCleanMode(true)}
              aria-label="清屏观看"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md border border-white/15 hover:bg-black/75"
              title="清屏模式"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>
      ) : (
        <button
          type="button"
          data-focusable="true"
          onClick={() => setCleanMode(false)}
          className="fixed right-4 top-[calc(1rem+var(--safe-top))] z-40 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white/90 backdrop-blur-md border border-white/15"
        >
          <Eye className="h-3.5 w-3.5 text-rose-400" />
          <span>退出清屏</span>
        </button>
      )}

      {/* Vertical Episode Swiper Stage (Exact VePlayer-demo flex-1 above docked .foot bar) */}
      <div className="relative flex-1 min-h-0 w-full">
        <ShortVideoSwiper
          key={`${detail.vod_id}-${currentSource?.sid ?? 1}`}
          ref={swiperHandleRef}
          slides={slides}
          initialIndex={initialSlideIndex}
          initialStartTime={resolvedStartTime}
          className="h-full w-full"
          keyboardNavEnabled={!drawerOpen && !endCardOpen}
          playbackRate={playbackRate}
          cleanMode={cleanMode}
          progressBottomOffset={2}
          onSlideChange={handleSlideChange}
          onProgress={handleProgress}
          onDoubleTap={() => {
            void handleLike();
          }}
          onEnded={(idx, _item, swiper) => {
            if (idx < slides.length - 1) {
              showToast(`即将播放第 ${idx + 2} 集`);
              swiper?.slideNext();
            } else {
              setEndCardOpen(true);
            }
          }}
          renderOverlay={(slide, idx, ctx) => {
            if (ctx.cleanMode) return null;
            const epNumber = idx + 1;
            const epTitle = currentSource?.urls[idx]?.name || `第 ${epNumber} 集`;

            return (
              <div className="relative h-full w-full">
                {/* Bottom scrim */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

                {/* Right-side vertical Hongguo action rail */}
                <div className="pointer-events-auto absolute bottom-8 right-3 flex flex-col items-center gap-4 md:bottom-10 md:right-6">
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleLike();
                    }}
                    className="flex flex-col items-center gap-1 text-white"
                    aria-label="点赞"
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md border transition-transform active:scale-90 ${
                        liked
                          ? 'bg-rose-500/25 border-rose-400/60 text-rose-400'
                          : 'bg-black/45 border-white/15 text-white hover:bg-black/65'
                      }`}
                    >
                      <Heart className={`h-5 w-5 ${liked ? 'fill-current' : ''}`} />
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
                      void handleFavorite();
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
                      setDrawerOpen(true);
                    }}
                    className="flex flex-col items-center gap-1 text-white"
                    aria-label="选集"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/45 border border-white/15 text-white backdrop-blur-md hover:bg-black/65">
                      <Layers className="h-5 w-5" />
                    </span>
                    <span className="text-[11px] font-medium drop-shadow">
                      选集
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
                          swiperHandleRef.current?.pause();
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

                {/* Bottom-left episode title & expandable synopsis */}
                <div className="pointer-events-auto absolute bottom-6 left-4 right-20 md:bottom-8 md:left-6 md:right-24 md:max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-base font-bold text-white drop-shadow">
                      {detail.vod_name}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-white/90">
                    <span className="font-semibold text-rose-300">
                      第 {epNumber} 集
                    </span>
                    {epTitle !== `第 ${epNumber} 集` && epTitle !== `第${epNumber}集` && (
                      <>
                        <span className="text-white/40">|</span>
                        <span className="truncate">{epTitle}</span>
                      </>
                    )}
                  </div>
                  {detail.vod_blurb && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBlurbExpanded((v) => !v);
                      }}
                      className="mt-1.5 block text-left text-xs leading-relaxed text-white/80 drop-shadow"
                    >
                      <span className={blurbExpanded ? '' : 'line-clamp-2'}>
                        {detail.vod_blurb}
                      </span>
                    </button>
                  )}
                </div>

                {/* Subtle swipe-up guide on initial mount */}
                {ctx.isActive && showSwipeHint && totalEpisodes > 1 && epNumber < totalEpisodes && (
                  <div className="animate-swipe-hint pointer-events-none absolute top-[4.5rem] left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-black/50 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md border border-white/10">
                    <ChevronUp className="h-3.5 w-3.5 text-rose-400" />
                    <span>上滑看下一集 · 长按2倍速</span>
                  </div>
                )}
              </div>
            );
          }}
        />
      </div>

      {/* VePlayer-demo Docked Bottom Episode Bar (.foot) — always one thumb tap away */}
      {!cleanMode && (
        <div className="relative z-40 shrink-0 border-t border-white/10 bg-[#0b0d14] px-3 pt-2 pb-[calc(0.625rem+var(--safe-bottom))]">
          <div className="mx-auto flex max-w-2xl items-center gap-2">
            <button
              type="button"
              data-focusable="true"
              onClick={() => setDrawerOpen(true)}
              className="flex flex-1 min-w-0 items-center justify-between rounded-xl bg-white/[0.11] px-3.5 py-2.5 text-left text-xs font-medium text-white/95 hover:bg-white/[0.16] active:scale-[0.99] transition-all"
            >
              <span className="flex min-w-0 items-center gap-2">
                <ListVideo className="h-4 w-4 shrink-0 text-rose-400" />
                <span className="truncate">
                  选集 · {currentEpisodeName}（全 {totalEpisodes} 集）
                </span>
              </span>
              <ChevronUp className="ml-2 h-4 w-4 shrink-0 text-white/70" />
            </button>

            {/* Quick prev / next episode buttons */}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                data-focusable="true"
                disabled={activeNid <= 1}
                aria-label="上一集"
                onClick={() => swiperHandleRef.current?.slidePrev()}
                className="flex h-10 w-9 items-center justify-center rounded-xl bg-white/[0.08] text-white/90 hover:bg-white/15 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                data-focusable="true"
                disabled={activeNid >= totalEpisodes}
                aria-label="下一集"
                onClick={() => swiperHandleRef.current?.slideNext()}
                className="flex h-10 w-9 items-center justify-center rounded-xl bg-white/[0.08] text-white/90 hover:bg-white/15 disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast message */}
      {toastMsg && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full bg-black/80 px-4 py-1.5 text-xs font-medium text-white shadow-xl border border-white/15 backdrop-blur-md">
          {toastMsg}
        </div>
      )}

      {/* Hongguo End-of-Drama Next Recommendation Overlay */}
      {endCardOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-5 backdrop-blur-md"
          onClick={() => setEndCardOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="全剧已播完"
        >
          <div
            className="relative w-full max-w-sm rounded-3xl border border-white/15 bg-[#161a26] p-5 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              data-focusable="true"
              aria-label="关闭弹窗"
              onClick={() => setEndCardOpen(false)}
              className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-gray-300 hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-300 border border-rose-500/30">
              <Flame className="h-3.5 w-3.5" />
              全剧 {totalEpisodes} 集已播完
            </div>
            <h2 className="mt-3 text-lg font-bold text-white">{detail.vod_name}</h2>

            {nextDrama ? (
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.05] p-3 text-left">
                <p className="text-[11px] font-medium text-gray-400">为您推荐下一部热门短剧</p>
                <div className="mt-2.5 flex items-center gap-3">
                  <img
                    src={nextDrama.vod_pic}
                    alt={nextDrama.vod_name}
                    className="h-20 w-14 shrink-0 rounded-lg object-cover bg-gray-800"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-white">
                      {nextDrama.vod_name}
                    </div>
                    <div className="mt-1 text-xs text-rose-300">
                      全 {nextDrama.total_episodes} 集
                      {nextDrama.vod_score ? ` · ${nextDrama.vod_score} 分` : ''}
                    </div>
                    {nextDrama.vod_blurb && (
                      <p className="mt-1 line-clamp-2 text-[11px] text-gray-400">
                        {nextDrama.vod_blurb}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  data-focusable="true"
                  onClick={() => {
                    setEndCardOpen(false);
                    navigate(`/theater/${nextDrama.vod_id}`);
                  }}
                  className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/30 hover:from-rose-400 hover:to-orange-400"
                >
                  立即连看下一部
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : null}

            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                data-focusable="true"
                onClick={() => {
                  setEndCardOpen(false);
                  handleSelectEpisode(activeSid, 1);
                }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-medium text-white hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重播第1集
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={() => navigate('/feed')}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-medium text-white hover:bg-white/15"
              >
                <ChevronDown className="h-3.5 w-3.5" />
                回到剧场
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hongguo / VePlayer Episode Drawer */}
      <EpisodeDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={detail.vod_name}
        poster={detail.vod_pic}
        subtitle={[detail.vod_remarks, detail.vod_class].filter(Boolean).join(' · ')}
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
