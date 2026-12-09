import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import Player, { Events } from 'xgplayer';
import 'xgplayer/dist/index.min.css';
import HlsPlugin from 'xgplayer-hls';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { api } from '@/api';
import {
  YouTubePlayer,
  type YouTubePlayerHandle,
} from '@/components/player/YouTubePlayer';
import { extractYouTubeVideoId } from '@/utils/youtube';

export interface CinemaPlayerHandle {
  seekBy: (deltaSeconds: number) => void;
  togglePlay: () => void;
  pause: () => void;
}

interface CinemaPlayerProps {
  vodId: number;
  sid: number;
  nid: number;
  url: string;
  poster?: string;
  initialTime?: number;
  playbackRate?: number;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}

function isHlsUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return lower.includes('.m3u8') || lower.includes('proxy_m3u8');
}

function detectNativeHlsOnly(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const hasMse =
    typeof MediaSource !== 'undefined' &&
    typeof MediaSource.isTypeSupported === 'function';
  if (hasMse) return false;
  const video = document.createElement('video');
  return Boolean(video.canPlayType('application/vnd.apple.mpegurl'));
}

export const CinemaPlayer = forwardRef<CinemaPlayerHandle, CinemaPlayerProps>(
  function CinemaPlayer(
    {
      vodId,
      sid,
      nid,
      url,
      poster,
      initialTime = 0,
      playbackRate = 1,
      onTimeUpdate,
      onEnded,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<Player | null>(null);
    const nativeVideoRef = useRef<HTMLVideoElement>(null);
    const ytRef = useRef<YouTubePlayerHandle>(null);

    const youtubeVideoId = extractYouTubeVideoId(url);

    const [activeUrl, setActiveUrl] = useState(url);
    const [usedProxy, setUsedProxy] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [retrySeed, setRetrySeed] = useState(0);

    const resumeTimeRef = useRef(initialTime);
    const onTimeUpdateRef = useRef(onTimeUpdate);
    const onEndedRef = useRef(onEnded);
    onTimeUpdateRef.current = onTimeUpdate;
    onEndedRef.current = onEnded;

    const nativeHlsOnly = detectNativeHlsOnly();

    // Reset source when episode/url changes
    useEffect(() => {
      resumeTimeRef.current = initialTime;
      setActiveUrl(url);
      setUsedProxy(false);
      setErrorMsg(null);
    }, [url, vodId, sid, nid, initialTime]);

    useImperativeHandle(
      ref,
      () => ({
        seekBy: (deltaSeconds: number) => {
          if (youtubeVideoId && ytRef.current) {
            ytRef.current.seekBy(deltaSeconds);
            return;
          }
          if (nativeHlsOnly && nativeVideoRef.current) {
            const v = nativeVideoRef.current;
            const dur = Number.isFinite(v.duration) ? v.duration : Infinity;
            v.currentTime = Math.max(0, Math.min(dur, v.currentTime + deltaSeconds));
            return;
          }
          const p = playerRef.current;
          if (!p) return;
          const dur = Number.isFinite(p.duration) && p.duration > 0 ? p.duration : Infinity;
          p.currentTime = Math.max(0, Math.min(dur, (p.currentTime || 0) + deltaSeconds));
        },
        togglePlay: () => {
          if (youtubeVideoId && ytRef.current) {
            ytRef.current.togglePlay();
            return;
          }
          if (nativeHlsOnly && nativeVideoRef.current) {
            const v = nativeVideoRef.current;
            if (v.paused) {
              v.play().catch(() => {});
            } else {
              v.pause();
            }
            return;
          }
          const p = playerRef.current;
          if (!p) return;
          if (p.paused) {
            p.play()?.catch(() => {});
          } else {
            p.pause();
          }
        },
        pause: () => {
          if (youtubeVideoId && ytRef.current) {
            ytRef.current.pause();
            return;
          }
          if (nativeHlsOnly && nativeVideoRef.current) {
            nativeVideoRef.current.pause();
            return;
          }
          playerRef.current?.pause();
        },
      }),
      [nativeHlsOnly, youtubeVideoId],
    );

    // Sync playback rate
    useEffect(() => {
      if (youtubeVideoId) {
        ytRef.current?.setPlaybackRate(playbackRate);
        return;
      }
      if (nativeHlsOnly && nativeVideoRef.current) {
        nativeVideoRef.current.playbackRate = playbackRate;
        return;
      }
      if (playerRef.current) {
        playerRef.current.playbackRate = playbackRate;
      }
    }, [playbackRate, nativeHlsOnly, activeUrl, youtubeVideoId]);

    // Initialize xgplayer when MSE is available (skipped for YouTube embeds)
    useEffect(() => {
      if (youtubeVideoId || nativeHlsOnly) return;
      const el = containerRef.current;
      if (!el || !activeUrl) return;

      setErrorMsg(null);

      const useHls = isHlsUrl(activeUrl);
      const player = new Player({
        el,
        url: activeUrl,
        poster,
        width: '100%',
        height: '100%',
        autoplay: true,
        playsinline: true,
        lang: 'zh-cn',
        startTime: resumeTimeRef.current > 2 ? resumeTimeRef.current : 0,
        playbackRate: [0.5, 0.75, 1, 1.25, 1.5, 2],
        defaultPlaybackRate: playbackRate,
        plugins: useHls ? [HlsPlugin] : [],
      });

      playerRef.current = player;

      player.on(Events.TIME_UPDATE, () => {
        const cur = player.currentTime || 0;
        const dur = player.duration || 0;
        if (cur > 0) {
          resumeTimeRef.current = cur;
        }
        onTimeUpdateRef.current?.(cur, dur);
      });

      player.on(Events.ENDED, () => {
        onEndedRef.current?.();
      });

      player.on(Events.ERROR, () => {
        if (!usedProxy && isHlsUrl(url)) {
          const proxyUrl = api.getProxyM3u8Url(vodId, sid, nid);
          setUsedProxy(true);
          setActiveUrl(proxyUrl);
        } else {
          setErrorMsg('视频加载失败，请切换线路或重试');
        }
      });

      return () => {
        playerRef.current = null;
        try {
          player.destroy();
        } catch {
          // ignore destroy errors
        }
      };
    }, [activeUrl, nativeHlsOnly, poster, vodId, sid, nid, usedProxy, url, retrySeed, youtubeVideoId]);

    const handleNativeError = () => {
      if (!usedProxy && isHlsUrl(url)) {
        setUsedProxy(true);
        setActiveUrl(api.getProxyM3u8Url(vodId, sid, nid));
      } else {
        setErrorMsg('视频加载失败，请切换线路或重试');
      }
    };

    const handleRetry = () => {
      setErrorMsg(null);
      setUsedProxy(false);
      setActiveUrl(url);
      setRetrySeed((s) => s + 1);
    };

    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black border border-white/10 shadow-2xl">
        {youtubeVideoId ? (
          <YouTubePlayer
            ref={ytRef}
            videoId={youtubeVideoId}
            autoplay={true}
            muted={false}
            controls={true}
            initialTime={initialTime}
            playbackRate={playbackRate}
            onTimeUpdate={(cur, dur) => {
              if (cur > 0) {
                resumeTimeRef.current = cur;
              }
              onTimeUpdateRef.current?.(cur, dur);
            }}
            onEnded={() => onEndedRef.current?.()}
            className="h-full w-full"
          />
        ) : nativeHlsOnly ? (
          <video
            ref={nativeVideoRef}
            key={`${activeUrl}-${retrySeed}`}
            src={activeUrl}
            poster={poster}
            controls
            autoPlay
            playsInline
            onLoadedMetadata={() => {
              const v = nativeVideoRef.current;
              if (v && resumeTimeRef.current > 2) {
                v.currentTime = resumeTimeRef.current;
              }
              if (v) {
                v.playbackRate = playbackRate;
              }
            }}
            onTimeUpdate={() => {
              const v = nativeVideoRef.current;
              if (!v) return;
              if (v.currentTime > 0) {
                resumeTimeRef.current = v.currentTime;
              }
              onTimeUpdateRef.current?.(v.currentTime || 0, v.duration || 0);
            }}
            onEnded={() => onEndedRef.current?.()}
            onError={handleNativeError}
            className="h-full w-full object-contain bg-black"
          />
        ) : (
          <div ref={containerRef} className="h-full w-full" />
        )}

        {usedProxy && !errorMsg && (
          <div className="pointer-events-none absolute top-3 left-3 z-20 rounded-md bg-black/70 px-2.5 py-1 text-[11px] text-indigo-300 border border-indigo-400/30">
            已自动切换代理加速线路
          </div>
        )}

        {errorMsg && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-gray-950/90 p-6 text-center">
            <AlertCircle className="h-10 w-10 text-rose-400" />
            <p className="text-sm font-medium text-gray-200">{errorMsg}</p>
            <button
              type="button"
              onClick={handleRetry}
              data-focusable="true"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重新加载
            </button>
          </div>
        )}
      </div>
    );
  },
);
