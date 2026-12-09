import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { AlertCircle, ExternalLink, RotateCcw } from 'lucide-react';
import {
  classifyYouTubePlayerError,
  getYouTubeEmbedUrl,
  getYouTubeWatchUrl,
  readYouTubeWidgetErrorCode,
  YOUTUBE_EMBED_HOST,
  type YouTubePlayerErrorInfo,
} from '@/utils/youtube';

interface YTPlayerInstance {
  playVideo?: () => void;
  pauseVideo?: () => void;
  seekTo?: (seconds: number, allowSeekAhead: boolean) => void;
  mute?: () => void;
  unMute?: () => void;
  isMuted?: () => boolean;
  setPlaybackRate?: (suggestedRate: number) => void;
  getAvailablePlaybackRates?: () => number[];
  getCurrentTime?: () => number;
  getDuration?: () => number;
  getPlayerState?: () => number;
  destroy?: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    options: {
      host?: string;
      width?: string | number;
      height?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number | undefined>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { target: YTPlayerInstance; data: number }) => void;
        onError?: (event: { target: YTPlayerInstance; data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
  PlayerState?: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export type YouTubePlayState =
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'ended'
  | 'unstarted'
  | 'cued';

export interface YouTubePlayerHandle {
  seekBy: (deltaSeconds: number) => void;
  seekTo: (seconds: number) => void;
  togglePlay: () => void;
  play: () => void;
  pause: () => void;
  setMuted: (muted: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
}

interface YouTubePlayerProps {
  videoId: string;
  autoplay?: boolean;
  muted?: boolean;
  controls?: boolean;
  loop?: boolean;
  initialTime?: number;
  playbackRate?: number;
  ccLang?: string;
  className?: string;
  onReady?: () => void;
  onStateChange?: (state: YouTubePlayState) => void;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
  onError?: (code: number, message: string) => void;
}

let apiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube IFrame API requires a browser environment'));
  }
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT);
  }
  if (apiPromise) {
    return apiPromise;
  }

  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      try {
        prevReady?.();
      } catch {
        // ignore previous callback errors
      }
      if (window.YT && typeof window.YT.Player === 'function') {
        resolve(window.YT);
      } else {
        apiPromise = null;
        reject(new Error('YouTube IFrame API failed to initialize'));
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src*="youtube.com/iframe_api"]',
    );
    if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        apiPromise = null;
        reject(new Error('无法加载 YouTube IFrame API'));
      };
      document.head.appendChild(script);
    }
  });

  return apiPromise;
}

function isYouTubePlayerOrigin(origin: string): boolean {
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return (
      host === 'www.youtube.com' ||
      host === 'youtube.com' ||
      host === 'www.youtube-nocookie.com' ||
      host === 'youtube-nocookie.com'
    );
  } catch {
    return false;
  }
}

function mapYouTubeState(data: number): YouTubePlayState {
  switch (data) {
    case 1:
      return 'playing';
    case 2:
      return 'paused';
    case 3:
      return 'buffering';
    case 0:
      return 'ended';
    case 5:
      return 'cued';
    default:
      return 'unstarted';
  }
}

export const YouTubePlayer = forwardRef<YouTubePlayerHandle, YouTubePlayerProps>(
  function YouTubePlayer(
    {
      videoId,
      autoplay = true,
      muted = false,
      controls = true,
      loop = false,
      initialTime = 0,
      playbackRate = 1,
      ccLang = 'zh-Hans',
      className = 'h-full w-full',
      onReady,
      onStateChange,
      onTimeUpdate,
      onEnded,
      onError,
    },
    ref,
  ) {
    const hostRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const readyRef = useRef(false);
    const pollTimerRef = useRef<number | null>(null);
    const stateRef = useRef<YouTubePlayState>('unstarted');

    const [failure, setFailure] = useState<YouTubePlayerErrorInfo | null>(null);
    const [retrySeed, setRetrySeed] = useState(0);

    const onReadyRef = useRef(onReady);
    onReadyRef.current = onReady;
    const onStateChangeRef = useRef(onStateChange);
    onStateChangeRef.current = onStateChange;
    const onTimeUpdateRef = useRef(onTimeUpdate);
    onTimeUpdateRef.current = onTimeUpdate;
    const onEndedRef = useRef(onEnded);
    onEndedRef.current = onEnded;
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    const applyRate = useCallback((rate: number) => {
      const p = playerRef.current;
      if (!p || !readyRef.current || typeof p.setPlaybackRate !== 'function') return;
      const available =
        typeof p.getAvailablePlaybackRates === 'function'
          ? p.getAvailablePlaybackRates()
          : [0.5, 1, 1.25, 1.5, 2];
      let chosen = rate;
      if (available.length > 0 && !available.includes(rate)) {
        chosen = available.reduce((best, cand) =>
          Math.abs(cand - rate) < Math.abs(best - rate) ? cand : best,
        );
      }
      try {
        p.setPlaybackRate(chosen);
      } catch {
        // ignore unsupported rate errors
      }
    }, []);

    const applyMuted = useCallback((nextMuted: boolean) => {
      const p = playerRef.current;
      if (!p || !readyRef.current) return;
      try {
        if (nextMuted) {
          p.mute?.();
        } else {
          p.unMute?.();
        }
      } catch {
        // ignore
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        seekBy: (deltaSeconds: number) => {
          const p = playerRef.current;
          if (!p || !readyRef.current || typeof p.seekTo !== 'function') return;
          const cur = typeof p.getCurrentTime === 'function' ? p.getCurrentTime() : 0;
          const dur = typeof p.getDuration === 'function' ? p.getDuration() : Infinity;
          const target = Math.max(0, Math.min(dur > 0 ? dur : Infinity, cur + deltaSeconds));
          p.seekTo(target, true);
        },
        seekTo: (seconds: number) => {
          const p = playerRef.current;
          if (!p || !readyRef.current || typeof p.seekTo !== 'function') return;
          const dur = typeof p.getDuration === 'function' ? p.getDuration() : Infinity;
          const target = Math.max(0, Math.min(dur > 0 ? dur : Infinity, seconds));
          p.seekTo(target, true);
        },
        togglePlay: () => {
          const p = playerRef.current;
          if (!p || !readyRef.current) return;
          const st = typeof p.getPlayerState === 'function' ? p.getPlayerState() : -1;
          if (st === 1) {
            p.pauseVideo?.();
          } else {
            p.playVideo?.();
          }
        },
        play: () => {
          const p = playerRef.current;
          if (!p || !readyRef.current) return;
          p.playVideo?.();
        },
        pause: () => {
          const p = playerRef.current;
          if (!p || !readyRef.current) return;
          p.pauseVideo?.();
        },
        setMuted: (nextMuted: boolean) => {
          applyMuted(nextMuted);
        },
        setPlaybackRate: (rate: number) => {
          applyRate(rate);
        },
        getCurrentTime: () => {
          const p = playerRef.current;
          if (!p || !readyRef.current || typeof p.getCurrentTime !== 'function') return 0;
          return p.getCurrentTime() || 0;
        },
        getDuration: () => {
          const p = playerRef.current;
          if (!p || !readyRef.current || typeof p.getDuration !== 'function') return 0;
          return p.getDuration() || 0;
        },
      }),
      [applyMuted, applyRate],
    );

    useEffect(() => {
      applyRate(playbackRate);
    }, [playbackRate, applyRate]);

    useEffect(() => {
      applyMuted(muted);
    }, [muted, applyMuted]);

    useEffect(() => {
      const container = hostRef.current;
      if (!container || !videoId) return;

      let cancelled = false;
      readyRef.current = false;
      setFailure(null);

      let internalErrorCode: string | null = null;
      let errorTimer: number | null = null;

      const publishError = (code: number) => {
        if (cancelled) return;
        const info = classifyYouTubePlayerError(code, internalErrorCode);
        setFailure(info);
        onErrorRef.current?.(code, info.message);
      };

      const onWidgetMessage = (event: MessageEvent) => {
        if (cancelled || !isYouTubePlayerOrigin(event.origin)) return;
        const widgetCode = readYouTubeWidgetErrorCode(event.data);
        if (!widgetCode) return;
        internalErrorCode = widgetCode;
        if (widgetCode === 'auth') {
          if (errorTimer !== null) {
            window.clearTimeout(errorTimer);
            errorTimer = null;
          }
          publishError(150);
        }
      };
      window.addEventListener('message', onWidgetMessage);

      container.innerHTML = '';
      const iframe = document.createElement('iframe');
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allow =
        'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.title = 'YouTube video player';
      iframe.style.width = '100%';
      iframe.style.height = '100%';
      iframe.style.border = '0';
      iframe.src = getYouTubeEmbedUrl(videoId, {
        autoplay,
        mute: muted,
        controls,
        loop,
        ccLang,
        origin: window.location.origin,
        ...(initialTime > 2 ? { start: Math.floor(initialTime) } : {}),
      });
      container.appendChild(iframe);

      const stopPolling = () => {
        if (pollTimerRef.current !== null) {
          window.clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
        }
      };

      const startPolling = () => {
        stopPolling();
        pollTimerRef.current = window.setInterval(() => {
          const p = playerRef.current;
          if (!p || !readyRef.current) return;
          const cur = typeof p.getCurrentTime === 'function' ? p.getCurrentTime() || 0 : 0;
          const dur = typeof p.getDuration === 'function' ? p.getDuration() || 0 : 0;
          onTimeUpdateRef.current?.(cur, dur);
        }, 500);
      };

      loadYouTubeIframeApi()
        .then((YT) => {
          if (cancelled || !container.isConnected) return;

          const player = new YT.Player(iframe, {
            host: YOUTUBE_EMBED_HOST,
            events: {
              onReady: () => {
                if (cancelled) return;
                readyRef.current = true;
                applyMuted(muted);
                applyRate(playbackRate);
                if (autoplay) {
                  player.playVideo?.();
                }
                const dur =
                  typeof player.getDuration === 'function' ? player.getDuration() || 0 : 0;
                const cur =
                  typeof player.getCurrentTime === 'function' ? player.getCurrentTime() || 0 : 0;
                onTimeUpdateRef.current?.(cur, dur);
                onReadyRef.current?.();
              },
              onStateChange: (event) => {
                if (cancelled) return;
                const mapped = mapYouTubeState(event.data);
                stateRef.current = mapped;
                onStateChangeRef.current?.(mapped);

                if (mapped === 'playing') {
                  if (errorTimer !== null) {
                    window.clearTimeout(errorTimer);
                    errorTimer = null;
                  }
                  setFailure(null);
                  startPolling();
                } else {
                  stopPolling();
                  const cur =
                    typeof event.target.getCurrentTime === 'function'
                      ? event.target.getCurrentTime() || 0
                      : 0;
                  const dur =
                    typeof event.target.getDuration === 'function'
                      ? event.target.getDuration() || 0
                      : 0;
                  onTimeUpdateRef.current?.(cur, dur);
                }

                if (mapped === 'ended') {
                  onEndedRef.current?.();
                }
              },
              onError: (event) => {
                if (cancelled) return;
                stopPolling();
                const code = Number(event.data || 0);
                if ((code === 101 || code === 150) && internalErrorCode !== 'auth') {
                  if (errorTimer !== null) window.clearTimeout(errorTimer);
                  errorTimer = window.setTimeout(() => publishError(code), 500);
                  return;
                }
                publishError(code);
              },
            },
          });

          playerRef.current = player;
        })
        .catch((err) => {
          if (cancelled) return;
          const msg = err instanceof Error ? err.message : 'YouTube 播放器加载失败';
          setFailure({ kind: 'generic', message: msg, coverPlayer: true });
          onErrorRef.current?.(-1, msg);
        });

      return () => {
        cancelled = true;
        window.removeEventListener('message', onWidgetMessage);
        if (errorTimer !== null) window.clearTimeout(errorTimer);
        readyRef.current = false;
        stopPolling();
        const existing = playerRef.current;
        playerRef.current = null;
        if (existing && typeof existing.destroy === 'function') {
          try {
            existing.destroy();
          } catch {
            // ignore destroy errors
          }
        }
        container.innerHTML = '';
      };
    }, [videoId, autoplay, controls, loop, initialTime, ccLang, retrySeed]); // eslint-disable-line react-hooks/exhaustive-deps

    const watchUrl = getYouTubeWatchUrl(videoId);

    return (
      <div className={`relative overflow-hidden bg-black ${className}`}>
        <div ref={hostRef} className="h-full w-full" />

        {failure && (
          <div
            className={
              failure.coverPlayer
                ? 'absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-gray-950/92 p-6 text-center'
                : 'absolute inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 bg-gray-950/88 px-4 py-3 text-center'
            }
          >
            {failure.coverPlayer && <AlertCircle className="h-10 w-10 text-rose-400" />}
            <p className="max-w-md text-sm font-medium text-gray-200">{failure.message}</p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setFailure(null);
                  setRetrySeed((s) => s + 1);
                }}
                data-focusable="true"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重新加载
              </button>
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-focusable="true"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                前往 YouTube 观看
              </a>
            </div>
          </div>
        )}
      </div>
    );
  },
);
