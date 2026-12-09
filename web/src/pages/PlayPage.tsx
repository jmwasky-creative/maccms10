import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gauge,
  ListVideo,
  Smartphone,
} from 'lucide-react';
import { api, isShortDramaVod } from '@/api';
import {
  CinemaPlayer,
  type CinemaPlayerHandle,
} from '@/components/player/CinemaPlayer';
import { useTvNavigation } from '@/hooks/useTvNavigation';
import { useAppStore } from '@/stores/useAppStore';
import { getYouTubeExternalOpenUrl, isYouTubeUrl } from '@/utils/youtube';

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

export function PlayPage() {
  useTvNavigation();
  const { id, sid: sidParam, nid: nidParam } = useParams<{
    id: string;
    sid?: string;
    nid?: string;
  }>();
  const navigate = useNavigate();

  const vodId = Number(id || 0);
  const currentSid = Math.max(1, Number(sidParam || 1) || 1);
  const currentNid = Math.max(1, Number(nidParam || 1) || 1);

  const user = useAppStore((s) => s.user);
  const tvMode = useAppStore((s) => s.tvMode);
  const localProgress = useAppStore((s) => s.localProgress);
  const upsertLocalProgress = useAppStore((s) => s.upsertLocalProgress);
  const isLoggedIn = user?.is_login === 1;

  const [playbackRate, setPlaybackRate] = useState(1);
  const [seekToast, setSeekToast] = useState<string | null>(null);

  const playerRef = useRef<CinemaPlayerHandle>(null);
  const playerBoxRef = useRef<HTMLDivElement>(null);
  const episodeDrawerRef = useRef<HTMLElement>(null);
  const lastReportAtRef = useRef(0);
  const latestTimeRef = useRef({ point: 0, duration: 0 });
  const toastTimerRef = useRef<number | null>(null);

  const { data: detail, isLoading, isError } = useQuery({
    queryKey: ['play', 'detail', vodId],
    queryFn: () => api.getVodDetail(vodId),
    enabled: vodId > 0,
  });

  const { data: cloudProgress } = useQuery({
    queryKey: ['play', 'progress', vodId, currentNid, isLoggedIn],
    queryFn: () => api.getProgress(vodId, currentNid),
    enabled: vodId > 0 && isLoggedIn,
  });

  const sources = detail?.vod_play_list ?? [];
  const activeSource = sources[currentSid - 1] ?? sources[0];
  const episodes = activeSource?.urls ?? [];
  const activeEpisode = episodes[currentNid - 1] ?? episodes[0];

  // Determine resume start time for the current sid/nid
  const initialTime = useMemo(() => {
    const local = localProgress[vodId];
    const candidate =
      isLoggedIn && cloudProgress && cloudProgress.sid === currentSid && cloudProgress.nid === currentNid
        ? cloudProgress
        : local && local.sid === currentSid && local.nid === currentNid
          ? local
          : null;

    if (!candidate || candidate.finished || candidate.point <= 3) {
      return 0;
    }
    return candidate.point;
  }, [isLoggedIn, cloudProgress, localProgress, vodId, currentSid, currentNid]);

  const flushProgress = useCallback(
    (point: number, duration: number, forceCloud = false) => {
      if (!detail || vodId <= 0 || point <= 0) return;

      const payload = {
        vod_id: vodId,
        sid: currentSid,
        nid: currentNid,
        point: Math.floor(point),
        duration: Math.floor(duration),
        vod_name: detail.vod_name,
        vod_pic: detail.vod_pic,
        vod_remarks: detail.vod_remarks,
        episode_name: activeEpisode?.name,
        type_id: detail.type_id,
      };

      upsertLocalProgress(payload);

      const now = Date.now();
      if (isLoggedIn && (forceCloud || now - lastReportAtRef.current >= 10_000)) {
        lastReportAtRef.current = now;
        api.saveProgress(payload).catch(() => {
          // ignore network errors during background progress sync
        });
      }
    },
    [detail, vodId, currentSid, currentNid, activeEpisode?.name, upsertLocalProgress, isLoggedIn],
  );

  const handleTimeUpdate = useCallback(
    (currentTime: number, duration: number) => {
      latestTimeRef.current = { point: currentTime, duration };
      const now = Date.now();
      if (now - lastReportAtRef.current >= 10_000) {
        flushProgress(currentTime, duration, true);
      }
    },
    [flushProgress],
  );

  // Flush on unmount or episode switch
  useEffect(() => {
    lastReportAtRef.current = 0;
    latestTimeRef.current = { point: 0, duration: 0 };
    return () => {
      const { point, duration } = latestTimeRef.current;
      if (point > 2) {
        flushProgress(point, duration, true);
      }
    };
  }, [vodId, currentSid, currentNid, flushProgress]);

  const goToEpisode = useCallback(
    (sid: number, nid: number) => {
      navigate(`/play/${vodId}/${sid}/${nid}`);
    },
    [navigate, vodId],
  );

  const handleEnded = useCallback(() => {
    const { duration } = latestTimeRef.current;
    if (duration > 0) {
      flushProgress(duration, duration, true);
    }
    if (currentNid < episodes.length) {
      goToEpisode(currentSid, currentNid + 1);
    }
  }, [flushProgress, currentNid, episodes.length, goToEpisode, currentSid]);

  const showSeekFeedback = (label: string) => {
    setSeekToast(label);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSeekToast(null);
    }, 1000);
  };

  // TV remote & keyboard shortcuts on the player
  const handlePlayerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      playerRef.current?.seekBy(-10);
      showSeekFeedback('快退 10 秒');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      e.stopPropagation();
      playerRef.current?.seekBy(10);
      showSeekFeedback('快进 10 秒');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      if (currentNid > 1) {
        goToEpisode(currentSid, currentNid - 1);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      if (tvMode && episodeDrawerRef.current) {
        const firstEp = episodeDrawerRef.current.querySelector<HTMLElement>(
          '[data-focusable="true"]',
        );
        if (firstEp) {
          firstEp.focus();
          return;
        }
      }
      if (currentNid < episodes.length) {
        goToEpisode(currentSid, currentNid + 1);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      playerRef.current?.togglePlay();
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-8 space-y-4">
        <div className="aspect-video w-full rounded-2xl bg-gray-800/70 animate-pulse" />
        <div className="h-28 rounded-2xl bg-gray-800/50 animate-pulse" />
      </div>
    );
  }

  if (isError || !detail || !activeEpisode) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <p className="text-lg font-semibold text-gray-200">
          暂无可播放的剧集资源
        </p>
        <Link
          to={vodId > 0 ? `/vod/${vodId}` : '/'}
          data-focusable="true"
          className="inline-flex rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          返回详情页
        </Link>
      </div>
    );
  }

  const isShort = isShortDramaVod(detail.type_id, detail.type_id_1);
  const isYouTubeEpisode = isYouTubeUrl(activeEpisode.url);
  const externalOpen = isYouTubeEpisode
    ? getYouTubeExternalOpenUrl(activeEpisode.url, { startSeconds: initialTime })
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 md:px-8 space-y-6 pb-14">
      {/* Top breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            to={`/vod/${vodId}`}
            data-focusable="true"
            className="inline-flex items-center gap-1 rounded-xl bg-gray-800/80 px-3 py-1.5 text-xs font-medium text-gray-200 border border-white/10 hover:bg-gray-700"
          >
            <ChevronLeft className="h-4 w-4" />
            返回详情
          </Link>
          <h1 className="truncate text-base sm:text-lg font-bold text-white">
            {detail.vod_name} · {activeEpisode.name}
          </h1>
        </div>

        {(isShort || episodes.length > 1) && (
          <Link
            to={`/theater/${vodId}?sid=${currentSid}&nid=${currentNid}`}
            data-focusable="true"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/20 border border-rose-400/30 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
          >
            <Smartphone className="h-3.5 w-3.5" />
            切换竖屏滑集剧场
          </Link>
        )}
      </div>

      {/* Player Container (focusable for TV remote Left/Right seek & Up/Down episodes) */}
      <div
        ref={playerBoxRef}
        tabIndex={0}
        data-focusable="true"
        onKeyDown={handlePlayerKeyDown}
        className="relative rounded-2xl focus:outline-none"
      >
        <CinemaPlayer
          ref={playerRef}
          vodId={vodId}
          sid={currentSid}
          nid={currentNid}
          url={activeEpisode.url}
          poster={detail.vod_pic_slide || detail.vod_pic}
          initialTime={initialTime}
          playbackRate={playbackRate}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
        />

        {seekToast && (
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 rounded-xl bg-black/80 px-4 py-2 text-sm font-semibold text-white border border-white/15">
            {seekToast}
          </div>
        )}
      </div>

      {/* Controls Bar: Prev/Next + Playback Speed */}
      <div className="glass-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentNid <= 1}
            onClick={() => goToEpisode(currentSid, currentNid - 1)}
            data-focusable="true"
            className="inline-flex items-center gap-1 rounded-xl bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-200 border border-white/10 hover:bg-gray-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            上一集
          </button>
          <button
            type="button"
            disabled={currentNid >= episodes.length}
            onClick={() => goToEpisode(currentSid, currentNid + 1)}
            data-focusable="true"
            className="inline-flex items-center gap-1 rounded-xl bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-200 border border-white/10 hover:bg-gray-700 disabled:opacity-40"
          >
            下一集
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {isYouTubeEpisode && externalOpen && (
            <a
              href={externalOpen.href}
              target={externalOpen.isAndroidIntent ? '_self' : '_blank'}
              rel="noopener noreferrer"
              data-focusable="true"
              onClick={(e) => {
                const cur = latestTimeRef.current.point;
                const fresh = getYouTubeExternalOpenUrl(activeEpisode.url, {
                  startSeconds: cur > 2 ? cur : initialTime,
                });
                e.currentTarget.href = fresh.href;
                playerRef.current?.pause();
              }}
              className="mr-2 inline-flex items-center gap-1.5 rounded-xl bg-red-500/20 border border-red-400/35 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/30 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              在 YouTube 打开
            </a>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-gray-400 mr-1">
            <Gauge className="h-3.5 w-3.5" />
            倍速
          </span>
          {SPEED_OPTIONS.map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => setPlaybackRate(rate)}
              data-focusable="true"
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors ${
                playbackRate === rate
                  ? 'bg-indigo-500 border-indigo-400 text-white'
                  : 'bg-gray-800/80 border-white/10 text-gray-300 hover:bg-gray-700'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>
      </div>

      {/* Source Switcher & Episode Grid */}
      <section ref={episodeDrawerRef} className="glass-panel rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <ListVideo className="h-4 w-4 text-indigo-400" />
            选集列表 ({episodes.length} 集)
          </h2>

          {sources.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {sources.map((src, idx) => {
                const sidNum = idx + 1;
                return (
                  <button
                    key={`${src.from}-${sidNum}`}
                    type="button"
                    onClick={() => goToEpisode(sidNum, 1)}
                    data-focusable="true"
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
                      sidNum === currentSid
                        ? 'bg-indigo-500 border-indigo-400 text-white'
                        : 'bg-gray-800/80 border-white/10 text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    {src.player_info?.show || src.from || `线路 ${sidNum}`}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
          {episodes.map((ep, idx) => {
            const nidNum = idx + 1;
            const active = nidNum === currentNid;
            return (
              <button
                key={`${currentSid}-${nidNum}-${ep.name}`}
                type="button"
                onClick={() => goToEpisode(currentSid, nidNum)}
                data-focusable="true"
                className={`truncate rounded-xl px-2.5 py-2 text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-indigo-500 border-indigo-400 text-white shadow-sm shadow-indigo-500/35'
                    : 'bg-gray-800/75 border-white/10 text-gray-300 hover:bg-indigo-500/20 hover:border-indigo-400/40 hover:text-white'
                }`}
              >
                {ep.name}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
