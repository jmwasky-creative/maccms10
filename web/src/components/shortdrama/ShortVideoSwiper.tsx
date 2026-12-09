import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { FastForward, Heart, Loader2, Play, RotateCw, VolumeX } from 'lucide-react';
import { Mousewheel } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import Player, { Events } from 'xgplayer';
import 'xgplayer/es/index.css';
import HlsPlugin from 'xgplayer-hls';
import { api } from '@/api';
import {
  YouTubePlayer,
  type YouTubePlayerHandle,
} from '@/components/player/YouTubePlayer';
import {
  formatMediaTime,
  getPreloadIndices,
  isSlideInRenderWindow,
  shouldSyncInitialIndex,
} from '@/components/shortdrama/formatUtils';
import { isHlsUrl } from '@/components/shortdrama/sourceUtils';
import { useAppStore } from '@/stores/useAppStore';
import { extractYouTubeVideoId, getYouTubeExternalOpenUrl } from '@/utils/youtube';

export interface ShortSlideItem {
  key: string;
  url: string;
  poster: string;
  title?: string;
  vodId: number;
  sid: number;
  nid: number;
  startTime?: number;
}

export interface ShortVideoSwiperHandle {
  slideTo: (index: number, speed?: number) => void;
  slideNext: () => void;
  slidePrev: () => void;
  getCurrentTime: () => number;
  pause: () => void;
  play: () => void;
  seekTo: (seconds: number) => void;
}

export interface ShortOverlayContext {
  currentTime: number;
  duration: number;
  isActive: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  isScrubbing: boolean;
  isSpeedBoost: boolean;
  cleanMode: boolean;
}

export interface ShortVideoSwiperProps {
  slides: ShortSlideItem[];
  initialIndex?: number;
  /** Applied only once to the very first active slide (e.g. seamless Feed -> Theater handoff). */
  initialStartTime?: number;
  className?: string;
  keyboardNavEnabled?: boolean;
  /** VePlayer-demo pattern: pause when parent tab is inactive (e.g. switched to Square grid). */
  isActiveView?: boolean;
  /** VePlayer-demo pattern: pause while parent horizontal Swiper is being dragged. */
  isParentMoving?: boolean;
  /** Set true when placed inside an outer horizontal Swiper (e.g. FeedPage). */
  nested?: boolean;
  /** Current user-selected playback rate (1, 1.25, 1.5, 2). */
  playbackRate?: number;
  /** Clean-screen mode hides non-essential overlays. */
  cleanMode?: boolean;
  /** Bottom inset offset for the interactive seek progress bar (px). */
  progressBottomOffset?: number;
  onSlideChange?: (index: number, item: ShortSlideItem) => void;
  onEnded?: (index: number, item: ShortSlideItem, swiper: SwiperInstance | null) => void;
  onProgress?: (
    index: number,
    item: ShortSlideItem,
    currentTime: number,
    duration: number,
  ) => void;
  onReachEnd?: () => void;
  onDoubleTap?: (index: number, item: ShortSlideItem) => void;
  onProgressDrag?: () => void;
  onProgressDragend?: () => void;
  renderOverlay?: (
    item: ShortSlideItem,
    index: number,
    ctx: ShortOverlayContext,
  ) => ReactNode;
}

interface HeartBurst {
  id: number;
  x: number;
  y: number;
}

function canUseMseHls(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    MediaSource?: typeof MediaSource;
    ManagedMediaSource?: typeof MediaSource;
  };
  const mse = win.MediaSource || win.ManagedMediaSource;
  if (!mse || typeof mse.isTypeSupported !== 'function') return false;
  return typeof HlsPlugin.isSupported === 'function' ? HlsPlugin.isSupported() : true;
}

function resolveRelativeUrl(baseUrl: string, maybeRelative: string): string {
  try {
    return new URL(maybeRelative, baseUrl).toString();
  } catch {
    return maybeRelative;
  }
}

export const ShortVideoSwiper = forwardRef<ShortVideoSwiperHandle, ShortVideoSwiperProps>(
  function ShortVideoSwiper(
    {
      slides,
      initialIndex = 0,
      initialStartTime = 0,
      className = 'h-dvh-screen',
      keyboardNavEnabled = true,
      isActiveView = true,
      isParentMoving = false,
      nested = false,
      playbackRate = 1,
      cleanMode = false,
      progressBottomOffset = 0,
      onSlideChange,
      onEnded,
      onProgress,
      onReachEnd,
      onDoubleTap,
      onProgressDrag,
      onProgressDragend,
      renderOverlay,
    },
    ref,
  ) {
    const soundUnlocked = useAppStore((s) => s.soundUnlocked);
    const unlockSound = useAppStore((s) => s.unlockSound);

    const [activeIndex, setActiveIndex] = useState(initialIndex);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isBuffering, setIsBuffering] = useState(false);
    const [isMuted, setIsMuted] = useState(!soundUnlocked);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [hasError, setHasError] = useState(false);
    const [fitMode, setFitMode] = useState<'cover' | 'contain'>('cover');
    const [isSpeedBoost, setIsSpeedBoost] = useState(false);
    const [isScrubbing, setIsScrubbing] = useState(false);
    const [scrubTime, setScrubTime] = useState(0);
    const [hearts, setHearts] = useState<HeartBurst[]>([]);
    const [ytStartTime, setYtStartTime] = useState(0);
    const [ytNativeVisible, setYtNativeVisible] = useState(false);

    const swiperRef = useRef<SwiperInstance | null>(null);
    const playerRef = useRef<Player | null>(null);
    const ytPlayerRef = useRef<YouTubePlayerHandle | null>(null);
    const activeYouTubeIdRef = useRef<string | null>(null);
    const hlsRef = useRef<InstanceType<typeof HlsPlugin.Hls> | null>(null);
    const playerHostRef = useRef<HTMLDivElement | null>(null);
    const slotRefs = useRef<Map<number, HTMLDivElement>>(new Map());
    const progressBarRef = useRef<HTMLDivElement | null>(null);

    const activeIndexRef = useRef(activeIndex);
    activeIndexRef.current = activeIndex;

    const slidesRef = useRef(slides);
    slidesRef.current = slides;

    const soundUnlockedRef = useRef(soundUnlocked);
    soundUnlockedRef.current = soundUnlocked;

    const isActiveViewRef = useRef(isActiveView);
    isActiveViewRef.current = isActiveView;

    const isParentMovingRef = useRef(isParentMoving);
    isParentMovingRef.current = isParentMoving;

    const playbackRateRef = useRef(playbackRate);
    playbackRateRef.current = playbackRate;

    const isSpeedBoostRef = useRef(isSpeedBoost);
    isSpeedBoostRef.current = isSpeedBoost;

    const isScrubbingRef = useRef(isScrubbing);
    isScrubbingRef.current = isScrubbing;

    const initialStartTimeRef = useRef(initialStartTime);
    initialStartTimeRef.current = initialStartTime;

    const prevInitialIndexRef = useRef(initialIndex);
    const syncedInitialSlidesRef = useRef(slides.length > 0);
    const isSwitchingStreamRef = useRef(false);

    const triedProxyRef = useRef(false);
    const pendingSeekRef = useRef<number>(0);
    const initialStartConsumedRef = useRef(false);
    const lastProgressSentRef = useRef<number>(0);
    const prefetchedUrlsRef = useRef<Set<string>>(new Set());
    const loadSeqRef = useRef(0);
    const currentTimeRef = useRef(0);
    const durationRef = useRef(0);
    const userPausedRef = useRef(false);

    // Gesture refs (single tap vs double tap vs long press 2x)
    const tapTimerRef = useRef<number | null>(null);
    const lastTapAtRef = useRef<number>(0);
    const longPressTimerRef = useRef<number | null>(null);
    const longPressTriggeredRef = useRef(false);
    const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
    const heartIdRef = useRef(0);

    const onSlideChangeRef = useRef(onSlideChange);
    onSlideChangeRef.current = onSlideChange;
    const onEndedRef = useRef(onEnded);
    onEndedRef.current = onEnded;
    const onProgressRef = useRef(onProgress);
    onProgressRef.current = onProgress;
    const onReachEndRef = useRef(onReachEnd);
    onReachEndRef.current = onReachEnd;
    const onDoubleTapRef = useRef(onDoubleTap);
    onDoubleTapRef.current = onDoubleTap;
    const onProgressDragRef = useRef(onProgressDrag);
    onProgressDragRef.current = onProgressDrag;
    const onProgressDragendRef = useRef(onProgressDragend);
    onProgressDragendRef.current = onProgressDragend;

    const destroyHls = useCallback(async () => {
      const existing = hlsRef.current;
      if (existing) {
        hlsRef.current = null;
        try {
          await existing.destroy();
        } catch {
          // ignore cleanup errors
        }
      }
    }, []);

    const getVideoEl = useCallback((): HTMLVideoElement | null => {
      const media = playerRef.current?.media;
      return media instanceof HTMLVideoElement ? media : null;
    }, []);

    const applyPlaybackRate = useCallback(
      (rate: number) => {
        if (activeYouTubeIdRef.current && ytPlayerRef.current) {
          ytPlayerRef.current.setPlaybackRate(rate);
          return;
        }
        const video = getVideoEl();
        if (video) {
          video.playbackRate = rate;
        }
        if (playerRef.current) {
          playerRef.current.playbackRate = rate;
        }
      },
      [getVideoEl],
    );

    useImperativeHandle(
      ref,
      () => ({
        slideTo: (index: number, speed = 0) => {
          const clamped = Math.max(0, Math.min(index, slidesRef.current.length - 1));
          if (swiperRef.current) {
            swiperRef.current.slideTo(clamped, speed);
          }
          setActiveIndex(clamped);
        },
        slideNext: () => {
          swiperRef.current?.slideNext();
        },
        slidePrev: () => {
          swiperRef.current?.slidePrev();
        },
        getCurrentTime: () => currentTimeRef.current,
        pause: () => {
          userPausedRef.current = true;
          if (activeYouTubeIdRef.current && ytPlayerRef.current) {
            ytPlayerRef.current.pause();
            setIsPaused(true);
            return;
          }
          const video = getVideoEl();
          video?.pause();
          setIsPaused(true);
        },
        play: () => {
          userPausedRef.current = false;
          if (activeYouTubeIdRef.current && ytPlayerRef.current) {
            ytPlayerRef.current.play();
            setIsPaused(false);
            return;
          }
          const video = getVideoEl();
          video?.play().catch(() => {});
          setIsPaused(false);
        },
        seekTo: (seconds: number) => {
          if (activeYouTubeIdRef.current && ytPlayerRef.current && Number.isFinite(seconds)) {
            ytPlayerRef.current.seekTo(seconds);
            setCurrentTime(seconds);
            currentTimeRef.current = seconds;
            return;
          }
          const video = getVideoEl();
          if (video && Number.isFinite(seconds)) {
            video.currentTime = Math.max(0, Math.min(durationRef.current || Infinity, seconds));
            setCurrentTime(video.currentTime);
            currentTimeRef.current = video.currentTime;
          }
        },
      }),
      [getVideoEl],
    );

    // Sync initialIndex ONLY when slides first populate from empty OR initialIndex prop itself changes.
    // Never snap back to initialIndex when slides.length merely grows during infinite-scroll pagination!
    useEffect(() => {
      if (slides.length === 0) {
        syncedInitialSlidesRef.current = false;
        return;
      }

      const shouldSync = shouldSyncInitialIndex({
        slidesLength: slides.length,
        initialIndex,
        prevInitialIndex: prevInitialIndexRef.current,
        syncedInitialSlides: syncedInitialSlidesRef.current,
        activeIndex: activeIndexRef.current,
      });
      prevInitialIndexRef.current = initialIndex;
      syncedInitialSlidesRef.current = true;

      if (shouldSync) {
        setActiveIndex(initialIndex);
        swiperRef.current?.slideTo(initialIndex, 0);
      }
    }, [initialIndex, slides.length]);

    const setSlotRef = useCallback((index: number, el: HTMLDivElement | null) => {
      if (el) {
        slotRefs.current.set(index, el);
      } else {
        slotRefs.current.delete(index);
      }
    }, []);

    // Create persistent player host element once (VePlayer single-instance architecture)
    useEffect(() => {
      const host = document.createElement('div');
      host.className = 'short-swiper-host short-fit-cover h-full w-full';
      playerHostRef.current = host;

      return () => {
        loadSeqRef.current += 1;
        if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
        if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
        if (isScrubbingRef.current) {
          isScrubbingRef.current = false;
          onProgressDragendRef.current?.();
        }
        void destroyHls();
        if (playerRef.current) {
          try {
            playerRef.current.destroy();
          } catch {
            // ignore
          }
          playerRef.current = null;
        }
        host.remove();
        playerHostRef.current = null;
      };
    }, [destroyHls]);

    // Sync fitMode class on persistent host without clobbering xgplayer's own classes
    useEffect(() => {
      const host = playerHostRef.current;
      if (!host) return;
      host.classList.add('short-swiper-host', 'h-full', 'w-full');
      host.classList.toggle('short-fit-cover', fitMode === 'cover');
      host.classList.toggle('short-fit-contain', fitMode === 'contain');
    }, [fitMode]);

    // Sync playbackRate prop
    useEffect(() => {
      if (!isSpeedBoostRef.current) {
        applyPlaybackRate(playbackRate);
      }
    }, [playbackRate, applyPlaybackRate]);

    // Pause / resume when parent tab visibility or horizontal swipe changes (VePlayer-demo pattern)
    useEffect(() => {
      if (activeYouTubeIdRef.current && ytPlayerRef.current) {
        if (!isActiveView || isParentMoving) {
          ytPlayerRef.current.pause();
        } else if (!userPausedRef.current) {
          ytPlayerRef.current.play();
        }
        return;
      }
      const video = getVideoEl();
      if (!video) return;

      if (!isActiveView || isParentMoving) {
        if (!video.paused) {
          video.pause();
        }
      } else if (!userPausedRef.current) {
        video.play().catch(() => {
          video.muted = true;
          setIsMuted(true);
          video.play().catch(() => {});
        });
      }
    }, [isActiveView, isParentMoving, getVideoEl]);

    const loadStreamUrl = useCallback(
      async (url: string, seq: number, startSec: number) => {
        const player = playerRef.current;
        const video = getVideoEl();
        if (!player || !video || seq !== loadSeqRef.current) return;

        await destroyHls();
        if (seq !== loadSeqRef.current) return;

        isSwitchingStreamRef.current = true;
        video.pause();

        const shouldMute = !soundUnlockedRef.current;
        video.muted = shouldMute;
        video.volume = shouldMute ? 0 : 0.85;
        video.playbackRate = isSpeedBoostRef.current ? 2 : playbackRateRef.current;
        setIsMuted(video.muted);

        const triggerAutoplay = () => {
          if (seq !== loadSeqRef.current) return;
          if (!isActiveViewRef.current || isParentMovingRef.current) {
            isSwitchingStreamRef.current = false;
            return;
          }
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              if (seq !== loadSeqRef.current) return;
              video.muted = true;
              setIsMuted(true);
              video.play().catch(() => {});
            });
          }
        };

        let handledError = false;
        const handleFallbackOrFail = () => {
          if (handledError || seq !== loadSeqRef.current) return;
          handledError = true;

          const idx = activeIndexRef.current;
          const item = slidesRef.current[idx];
          if (
            item &&
            !triedProxyRef.current &&
            item.vodId > 0 &&
            item.sid > 0 &&
            item.nid > 0 &&
            isHlsUrl(item.url)
          ) {
            const proxyUrl = api.getProxyM3u8Url(item.vodId, item.sid, item.nid);
            if (proxyUrl && proxyUrl !== url) {
              triedProxyRef.current = true;
              const fallbackSeq = ++loadSeqRef.current;
              void loadStreamUrl(proxyUrl, fallbackSeq, pendingSeekRef.current);
              return;
            }
          }
          isSwitchingStreamRef.current = false;
          setIsBuffering(false);
          setHasError(true);
        };

        if (isHlsUrl(url) && canUseMseHls()) {
          try {
            if (video.srcObject) {
              video.srcObject = null;
            }
            if (video.hasAttribute('src')) {
              video.removeAttribute('src');
            }
            const hls = new HlsPlugin.Hls({
              media: video,
              url,
              startTime: startSec > 0 ? startSec : 0,
              isLive: false,
            });
            hlsRef.current = hls;
            hls.on(HlsPlugin.EVENT.ERROR, handleFallbackOrFail);
            await hls.load(url, { reuseMse: false });
            if (seq !== loadSeqRef.current) {
              await hls.destroy().catch(() => {});
              return;
            }
            triggerAutoplay();
          } catch {
            handleFallbackOrFail();
          }
        } else {
          // Direct MP4 or iOS Safari native HLS: clear any prior MSE srcObject and set src before load()
          if (video.srcObject) {
            video.srcObject = null;
          }
          video.src = url;
          video.load();
          triggerAutoplay();
        }
      },
      [destroyHls, getVideoEl],
    );

    const ensurePlayerCreated = useCallback(
      (host: HTMLDivElement) => {
        if (playerRef.current) return playerRef.current;

        const player = new Player({
          el: host,
          url: '',
          nullUrlStart: true,
          autoplay: false,
          playsinline: true,
          loop: false,
          controls: false,
          ignores: [
            'start',
            'pc',
            'mobile',
            'progress',
            'time',
            'volume',
            'fullscreen',
            'play',
            'playbackrate',
            'definition',
            'error',
            'loading',
            'replay',
            'poster',
          ],
          width: '100%',
          height: '100%',
          videoAttributes: {
            'x5-video-player-type': 'h5',
            'x5-video-player-fullscreen': 'true',
            playsinline: 'true',
            'webkit-playsinline': 'true',
            preload: 'auto',
          },
          plugins: [],
        });

        // Take full ownership of media.src so xgplayer's async start() never overwrites it with ""
        player.handleSource = false;
        if (player.media instanceof HTMLElement && player.root && !player.root.contains(player.media)) {
          player.root.insertBefore(player.media, player.root.firstChild);
        }

        player.on(Events.PLAYING, () => {
          isSwitchingStreamRef.current = false;
          setIsPlaying(true);
          setIsPaused(false);
          setIsBuffering(false);
          setHasError(false);
        });

        const applyPendingSeek = (video: HTMLVideoElement) => {
          const dur = Number(video.duration || 0);
          if (Number.isFinite(dur) && dur > 0) {
            setDuration(dur);
            durationRef.current = dur;
            if (pendingSeekRef.current > 0) {
              const target = pendingSeekRef.current;
              pendingSeekRef.current = 0;
              if (target < dur - 0.5) {
                video.currentTime = target;
              }
            }
          }
        };

        player.on(Events.CANPLAY, () => {
          setIsBuffering(false);
          const video = player.media instanceof HTMLVideoElement ? player.media : null;
          if (video) applyPendingSeek(video);
        });

        player.on(Events.WAITING, () => {
          setIsBuffering(true);
        });

        player.on(Events.PAUSE, () => {
          if (
            !isSwitchingStreamRef.current &&
            isActiveViewRef.current &&
            !isParentMovingRef.current
          ) {
            setIsPaused(true);
          }
        });

        player.on(Events.LOADED_METADATA, () => {
          const video = player.media instanceof HTMLVideoElement ? player.media : null;
          if (!video) return;

          // Adapt framing: portrait 9:16 fills screen, landscape 16:9 fits cleanly over blurred poster
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            setFitMode(video.videoHeight >= video.videoWidth ? 'cover' : 'contain');
          }

          applyPendingSeek(video);
        });

        player.on(Events.VOLUME_CHANGE, () => {
          const video = player.media instanceof HTMLVideoElement ? player.media : null;
          if (video) {
            setIsMuted(Boolean(video.muted || video.volume === 0));
          }
        });

        player.on(Events.TIME_UPDATE, () => {
          const video = player.media instanceof HTMLVideoElement ? player.media : null;
          if (!video) return;
          const cur = Number(video.currentTime || 0);
          const dur = Number(video.duration || 0);
          currentTimeRef.current = cur;
          durationRef.current = dur;

          if (!isScrubbingRef.current) {
            setCurrentTime(cur);
          }
          if (Number.isFinite(dur) && dur > 0) {
            setDuration(dur);
          }

          const now = Date.now();
          if (now - lastProgressSentRef.current >= 3000) {
            lastProgressSentRef.current = now;
            const idx = activeIndexRef.current;
            const item = slidesRef.current[idx];
            if (item && dur > 0) {
              onProgressRef.current?.(idx, item, cur, dur);
            }
          }
        });

        player.on(Events.ENDED, () => {
          const idx = activeIndexRef.current;
          const item = slidesRef.current[idx];
          if (item) {
            onEndedRef.current?.(idx, item, swiperRef.current);
          }
        });

        player.on(Events.ERROR, () => {
          // Only handle direct video element errors when HLS plugin isn't already handling them
          if (hlsRef.current) return;
          const video = player.media instanceof HTMLVideoElement ? player.media : null;
          if (!video || !video.getAttribute('src')) return;
          const idx = activeIndexRef.current;
          const item = slidesRef.current[idx];
          if (
            item &&
            !triedProxyRef.current &&
            item.vodId > 0 &&
            item.sid > 0 &&
            item.nid > 0 &&
            isHlsUrl(item.url)
          ) {
            const proxyUrl = api.getProxyM3u8Url(item.vodId, item.sid, item.nid);
            if (proxyUrl && proxyUrl !== video.getAttribute('src')) {
              triedProxyRef.current = true;
              const fallbackSeq = ++loadSeqRef.current;
              void loadStreamUrl(proxyUrl, fallbackSeq, pendingSeekRef.current);
              return;
            }
          }
          isSwitchingStreamRef.current = false;
          setIsBuffering(false);
          setHasError(true);
        });

        playerRef.current = player;
        return player;
      },
      [loadStreamUrl],
    );

    const attachAndPlaySlide = useCallback(
      (index: number) => {
        const slide = slidesRef.current[index];
        const host = playerHostRef.current;
        const slot = slotRefs.current.get(index);
        if (!slide || !host || !slot) return;

        const ytId = extractYouTubeVideoId(slide.url);

        const seq = ++loadSeqRef.current;
        userPausedRef.current = false;
        triedProxyRef.current = false;
        isSwitchingStreamRef.current = true;

        if (longPressTimerRef.current) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
        if (longPressTriggeredRef.current || isSpeedBoostRef.current) {
          longPressTriggeredRef.current = false;
          setIsSpeedBoost(false);
        }

        let startSec = slide.startTime && slide.startTime > 0 ? slide.startTime : 0;
        if (!initialStartConsumedRef.current && initialStartTimeRef.current > 0) {
          startSec = initialStartTimeRef.current;
          initialStartConsumedRef.current = true;
        }
        pendingSeekRef.current = startSec;

        setIsPlaying(false);
        setIsPaused(false);
        setIsBuffering(true);
        setHasError(false);
        setYtNativeVisible(false);
        setCurrentTime(startSec);
        currentTimeRef.current = startSec;
        setDuration(0);
        durationRef.current = 0;

        if (ytId) {
          // Pause and detach xgplayer when the active slide is a YouTube embed
          getVideoEl()?.pause();
          void destroyHls();
          if (host.parentElement) {
            host.remove();
          }
          isSwitchingStreamRef.current = false;
          setYtStartTime(startSec);
          setIsMuted(!soundUnlockedRef.current);
          return;
        }

        if (host.parentElement !== slot) {
          slot.appendChild(host);
        }

        if (!slide.url) {
          isSwitchingStreamRef.current = false;
          setIsBuffering(false);
          setHasError(true);
          return;
        }

        ensurePlayerCreated(host);
        void loadStreamUrl(slide.url, seq, startSec);
      },
      [destroyHls, ensurePlayerCreated, getVideoEl, loadStreamUrl],
    );

    // Key solely on active slide identity (key + url), NOT on the slides array reference!
    // This prevents parent metadata/URL updates from spuriously reloading the playing video.
    const activeSlide = slides[activeIndex];
    const activeYouTubeId = activeSlide ? extractYouTubeVideoId(activeSlide.url) : null;
    activeYouTubeIdRef.current = activeYouTubeId;
    const activeSlideIdentity = activeSlide
      ? `${activeIndex}::${activeSlide.key}::${activeSlide.url}`
      : '';

    useEffect(() => {
      if (slides.length === 0) return;
      if (activeIndex >= slides.length) {
        setActiveIndex(slides.length - 1);
        return;
      }
      if (!activeSlideIdentity) return;

      const raf = requestAnimationFrame(() => {
        attachAndPlaySlide(activeIndex);
      });
      return () => cancelAnimationFrame(raf);
    }, [activeIndex, activeSlideIdentity, slides.length, attachAndPlaySlide]);

    // Preload prev 1 + next 2 posters and CORS-safe HLS manifests & first segments (VePlayer-demo preload window).
    // IMPORTANT: Never inject non-CORS <link rel="prefetch"> for HLS URLs, because on CDNs that omit
    // Access-Control-Allow-Origin without an Origin header (e.g. Apple CDN, OSS/COS), a no-cors prefetch
    // poisons the browser HTTP cache and breaks subsequent CORS XHR/fetch by xgplayer-hls.
    useEffect(() => {
      if (slides.length === 0 || !isActiveView) return;
      const indices = getPreloadIndices(activeIndex, slides.length, 1, 2);
      const controller = new AbortController();
      const { signal } = controller;

      for (const idx of indices) {
        const candidate = slides[idx];
        if (!candidate) continue;

        if (candidate.poster) {
          const img = new Image();
          img.src = candidate.poster;
        }

        if (candidate.url && isHlsUrl(candidate.url) && !prefetchedUrlsRef.current.has(candidate.url)) {
          prefetchedUrlsRef.current.add(candidate.url);
          fetch(candidate.url, { mode: 'cors', signal })
            .then((r) => (r.ok ? r.text() : ''))
            .then((text) => {
              if (!text || signal.aborted) return;
              // Skip segment prefetch for byte-range fMP4 playlists (fetching the URI without Range downloads the entire file)
              if (text.includes('#EXT-X-BYTERANGE')) return;
              const firstEntry = text
                .split(/\r?\n/)
                .map((line) => line.trim())
                .find((line) => line && !line.startsWith('#'));
              if (firstEntry) {
                const segUrl = resolveRelativeUrl(candidate.url, firstEntry);
                if (!prefetchedUrlsRef.current.has(segUrl)) {
                  prefetchedUrlsRef.current.add(segUrl);
                  fetch(segUrl, { mode: 'cors', signal }).catch(() => {});
                }
              }
            })
            .catch(() => {});
        }
      }

      return () => {
        controller.abort();
      };
    }, [activeIndex, slides, isActiveView]);

    // TV remote / keyboard ArrowUp & ArrowDown slide switching + Space pause
    useEffect(() => {
      if (!keyboardNavEnabled || !isActiveView) return;
      const onKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
        if (target?.closest('aside') || target?.closest('[role="dialog"]')) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopPropagation();
          swiperRef.current?.slideNext();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          e.stopPropagation();
          swiperRef.current?.slidePrev();
        } else if (e.key === ' ') {
          e.preventDefault();
          if (activeYouTubeIdRef.current && ytPlayerRef.current) {
            ytPlayerRef.current.togglePlay();
            return;
          }
          const video = getVideoEl();
          if (video) {
            if (video.paused) {
              userPausedRef.current = false;
              video.play().catch(() => {});
              setIsPaused(false);
            } else {
              userPausedRef.current = true;
              video.pause();
              setIsPaused(true);
            }
          }
        }
      };
      window.addEventListener('keydown', onKeyDown, true);
      return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [keyboardNavEnabled, isActiveView, getVideoEl]);

    const togglePlay = useCallback(() => {
      if (activeYouTubeIdRef.current && ytPlayerRef.current) {
        ytPlayerRef.current.togglePlay();
        return;
      }
      const video = getVideoEl();
      if (!video) return;
      if (video.paused) {
        userPausedRef.current = false;
        video.play().catch(() => {});
        setIsPaused(false);
      } else {
        userPausedRef.current = true;
        video.pause();
        setIsPaused(true);
      }
    }, [getVideoEl]);

    const handleRetryCurrent = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        attachAndPlaySlide(activeIndexRef.current);
      },
      [attachAndPlaySlide],
    );

    const handleUnmute = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        unlockSound();
        setIsMuted(false);
        if (activeYouTubeIdRef.current && ytPlayerRef.current) {
          ytPlayerRef.current.setMuted(false);
          ytPlayerRef.current.play();
          return;
        }
        const video = getVideoEl();
        if (video) {
          video.muted = false;
          video.volume = 0.85;
          if (video.paused) {
            userPausedRef.current = false;
            video.play().catch(() => {});
          }
        }
      },
      [unlockSound, getVideoEl],
    );

    // Gestures: single-tap pause, double-tap heart like, long-press 2x speed
    const clearLongPress = useCallback(() => {
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
      pointerStartRef.current = null;
      if (longPressTriggeredRef.current || isSpeedBoostRef.current) {
        longPressTriggeredRef.current = false;
        setIsSpeedBoost(false);
        applyPlaybackRate(playbackRateRef.current);
      }
    }, [applyPlaybackRate]);

    // Global safety net: if the user releases a 2.0x long-press outside the gesture surface
    // (or switches apps / window blurs), always restore normal playbackRate.
    useEffect(() => {
      if (!isSpeedBoost) return;
      const handleGlobalRelease = () => {
        clearLongPress();
      };
      window.addEventListener('pointerup', handleGlobalRelease, true);
      window.addEventListener('pointercancel', handleGlobalRelease, true);
      window.addEventListener('blur', handleGlobalRelease);
      return () => {
        window.removeEventListener('pointerup', handleGlobalRelease, true);
        window.removeEventListener('pointercancel', handleGlobalRelease, true);
        window.removeEventListener('blur', handleGlobalRelease);
      };
    }, [isSpeedBoost, clearLongPress]);

    const handleGesturePointerDown = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        pointerStartRef.current = { x: e.clientX, y: e.clientY };
        longPressTriggeredRef.current = false;

        if (longPressTimerRef.current) {
          window.clearTimeout(longPressTimerRef.current);
        }
        longPressTimerRef.current = window.setTimeout(() => {
          if (activeYouTubeIdRef.current && ytPlayerRef.current) {
            longPressTriggeredRef.current = true;
            setIsSpeedBoost(true);
            applyPlaybackRate(2);
            return;
          }
          const video = getVideoEl();
          if (video && !video.paused) {
            longPressTriggeredRef.current = true;
            setIsSpeedBoost(true);
            applyPlaybackRate(2);
          }
        }, 380);
      },
      [applyPlaybackRate, getVideoEl],
    );

    const handleGesturePointerMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const start = pointerStartRef.current;
        if (!start) return;
        const dx = Math.abs(e.clientX - start.x);
        const dy = Math.abs(e.clientY - start.y);
        if (dx > 10 || dy > 10) {
          if (longPressTimerRef.current) {
            window.clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
          }
        }
      },
      [],
    );

    const handleGesturePointerUp = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        const start = pointerStartRef.current;
        pointerStartRef.current = null;

        const wasLongPress = longPressTriggeredRef.current;
        clearLongPress();
        longPressTriggeredRef.current = false;

        if (wasLongPress) return;

        // Ignore swipe gestures
        if (start) {
          const dx = Math.abs(e.clientX - start.x);
          const dy = Math.abs(e.clientY - start.y);
          if (dx > 12 || dy > 12) return;
        }

        const now = Date.now();
        const delta = now - lastTapAtRef.current;

        if (onDoubleTapRef.current && delta < 270) {
          lastTapAtRef.current = 0;
          if (tapTimerRef.current) {
            window.clearTimeout(tapTimerRef.current);
            tapTimerRef.current = null;
          }
          const rect = e.currentTarget.getBoundingClientRect();
          const id = ++heartIdRef.current;
          setHearts((prev) => [
            ...prev.slice(-4),
            { id, x: e.clientX - rect.left, y: e.clientY - rect.top },
          ]);
          window.setTimeout(() => {
            setHearts((prev) => prev.filter((h) => h.id !== id));
          }, 820);

          const item = slidesRef.current[activeIndexRef.current];
          if (item) {
            onDoubleTapRef.current(activeIndexRef.current, item);
          }
          return;
        }

        lastTapAtRef.current = now;
        if (onDoubleTapRef.current) {
          if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
          tapTimerRef.current = window.setTimeout(() => {
            tapTimerRef.current = null;
            togglePlay();
          }, 240);
        } else {
          togglePlay();
        }
      },
      [clearLongPress, togglePlay],
    );

    // Interactive bottom progress scrubbing (VePlayer-demo onProgressDrag / onProgressDragend pattern)
    const computeScrubTime = useCallback((clientX: number): number => {
      const bar = progressBarRef.current;
      const dur = durationRef.current;
      if (!bar || dur <= 0) return 0;
      const rect = bar.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      return ratio * dur;
    }, []);

    const handleScrubStart = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (durationRef.current <= 0) return;
        e.stopPropagation();
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if pointer capture is unsupported or synthetic
        }
        const nextSec = computeScrubTime(e.clientX);
        setIsScrubbing(true);
        setScrubTime(nextSec);
        if (swiperRef.current) {
          swiperRef.current.allowTouchMove = false;
        }
        onProgressDragRef.current?.();
      },
      [computeScrubTime],
    );

    const handleScrubMove = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isScrubbingRef.current) return;
        e.stopPropagation();
        setScrubTime(computeScrubTime(e.clientX));
      },
      [computeScrubTime],
    );

    const handleScrubEnd = useCallback(
      (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isScrubbingRef.current) return;
        e.stopPropagation();
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        const targetSec = computeScrubTime(e.clientX);
        setIsScrubbing(false);
        setCurrentTime(targetSec);
        currentTimeRef.current = targetSec;

        if (activeYouTubeIdRef.current && ytPlayerRef.current && Number.isFinite(targetSec)) {
          ytPlayerRef.current.seekTo(targetSec);
        } else {
          const video = getVideoEl();
          if (video && Number.isFinite(targetSec)) {
            video.currentTime = targetSec;
          }
        }
        if (swiperRef.current) {
          swiperRef.current.allowTouchMove = true;
        }
        onProgressDragendRef.current?.();
      },
      [computeScrubTime, getVideoEl],
    );

    const handleSlideChange = useCallback(
      (swiper: SwiperInstance) => {
        const nextIdx = swiper.activeIndex;
        const prevIdx = activeIndexRef.current;
        if (nextIdx === prevIdx) return;

        if (isScrubbingRef.current) {
          setIsScrubbing(false);
          if (swiperRef.current) {
            swiperRef.current.allowTouchMove = true;
          }
          onProgressDragendRef.current?.();
        }

        const prevItem = slidesRef.current[prevIdx];
        if (prevItem && durationRef.current > 0) {
          onProgressRef.current?.(
            prevIdx,
            prevItem,
            currentTimeRef.current,
            durationRef.current,
          );
        }

        setActiveIndex(nextIdx);
        const nextItem = slidesRef.current[nextIdx];
        if (nextItem) {
          onSlideChangeRef.current?.(nextIdx, nextItem);
        }
        if (nextIdx >= slidesRef.current.length - 3) {
          onReachEndRef.current?.();
        }
      },
      [getVideoEl],
    );

    const displayTime = isScrubbing ? scrubTime : currentTime;
    const progressPercent =
      duration > 0 ? Math.min(100, Math.max(0, (displayTime / duration) * 100)) : 0;

    return (
      <div className={`relative w-full overflow-hidden bg-black select-none ${className}`}>
        <Swiper
          direction="vertical"
          nested={nested}
          noSwiping={true}
          noSwipingClass="swiper-no-swiping"
          modules={[Mousewheel]}
          mousewheel={{ forceToAxis: true, thresholdDelta: 35, releaseOnEdges: false }}
          slidesPerView={1}
          threshold={14}
          resistanceRatio={0.35}
          touchStartPreventDefault={false}
          initialSlide={initialIndex}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          onActiveIndexChange={handleSlideChange}
          className="h-full w-full"
        >
          {slides.map((slide, index) => {
            const inWindow = isSlideInRenderWindow(activeIndex, index, 2);
            const isActive = index === activeIndex;
            const slideYouTubeId = extractYouTubeVideoId(slide.url);

            return (
              <SwiperSlide key={slide.key} className="relative h-full w-full overflow-hidden bg-black">
                {inWindow ? (
                  <div className="relative h-full w-full overflow-hidden bg-black">
                    {/* Ambient blurred backdrop so landscape videos still look cinematic on mobile */}
                    {slide.poster && (
                      <img
                        src={slide.poster}
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl"
                      />
                    )}

                    {/* Single reused xgplayer host container (VePlayer-demo #swiper-video-container-i) */}
                    <div
                      id={`swiper-video-container-${index}`}
                      ref={(el) => setSlotRef(index, el)}
                      className="absolute inset-0 z-10 flex items-center justify-center bg-transparent"
                    />

                    {/* Active YouTube slide engine (unmounted on inactive slides to save memory/audio) */}
                    {isActive && slideYouTubeId && (
                      <div className="absolute inset-0 z-[11] flex items-center justify-center bg-black">
                        <YouTubePlayer
                          key={slide.key}
                          ref={ytPlayerRef}
                          videoId={slideYouTubeId}
                          autoplay={isActiveView && !isParentMoving}
                          muted={!soundUnlocked}
                          controls={false}
                          initialTime={ytStartTime}
                          playbackRate={isSpeedBoost ? 2 : playbackRate}
                          onReady={() => {
                            setIsBuffering(false);
                          }}
                          onStateChange={(st) => {
                            if (st === 'playing') {
                              setIsPlaying(true);
                              setIsPaused(false);
                              setIsBuffering(false);
                              setHasError(false);
                              setYtNativeVisible(true);
                            } else if (st === 'paused') {
                              setIsPaused(true);
                              setIsBuffering(false);
                            } else if (st === 'buffering') {
                              setIsBuffering(true);
                            }
                          }}
                          onTimeUpdate={(cur, dur) => {
                            setCurrentTime(cur);
                            currentTimeRef.current = cur;
                            setDuration(dur);
                            durationRef.current = dur;
                            const now = Date.now();
                            if (now - lastProgressSentRef.current >= 5000 && dur > 0) {
                              lastProgressSentRef.current = now;
                              onProgressRef.current?.(index, slide, cur, dur);
                            }
                          }}
                          onEnded={() => {
                            onEndedRef.current?.(index, slide, swiperRef.current);
                          }}
                          onError={() => {
                            setIsBuffering(false);
                            setYtNativeVisible(true);
                          }}
                          className="h-full w-full"
                        />
                      </div>
                    )}

                    {/* Poster-first crisp cover layer above video (z-12) so video canvas never flashes black before first frame */}
                    {slide.poster && (
                      <img
                        src={slide.poster}
                        alt={slide.title || ''}
                        className={`pointer-events-none absolute inset-0 z-[12] h-full w-full object-cover transition-opacity duration-300 ${
                          isActive && (isPlaying || (slideYouTubeId && ytNativeVisible))
                            ? 'opacity-0'
                            : 'opacity-100'
                        }`}
                      />
                    )}

                    {/* Gesture surface: single-tap pause, double-tap like, long-press 2x */}
                    {isActive && (
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={isPaused ? '继续播放' : '暂停'}
                        onPointerDown={handleGesturePointerDown}
                        onPointerMove={handleGesturePointerMove}
                        onPointerUp={handleGesturePointerUp}
                        onPointerCancel={clearLongPress}
                        onContextMenu={(e) => e.preventDefault()}
                        className="absolute inset-0 z-20 flex items-center justify-center bg-transparent focus:outline-none"
                      >
                        {isBuffering && !isPaused && !hasError && (
                          <span className="pointer-events-none flex h-12 w-12 items-center justify-center rounded-full bg-black/45 text-white/90 backdrop-blur-md">
                            <Loader2 className="h-6 w-6 animate-spin" />
                          </span>
                        )}

                        {isPaused && !hasError && (
                          <span className="pointer-events-none flex h-16 w-16 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md border border-white/20 shadow-2xl">
                            <Play className="h-8 w-8 fill-current translate-x-0.5" />
                          </span>
                        )}

                        {/* Double-tap heart burst animations */}
                        {hearts.map((h) => (
                          <span
                            key={h.id}
                            style={{ left: h.x, top: h.y }}
                            className="animate-heart-pop pointer-events-none absolute z-30 text-rose-500 drop-shadow-[0_4px_18px_rgba(244,63,94,0.65)]"
                          >
                            <Heart className="h-20 w-20 fill-current" />
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Error retry overlay rendered outside the gesture surface so tapping Retry never triggers togglePlay */}
                    {isActive && hasError && (
                      <div className="pointer-events-none absolute inset-0 z-[25] flex items-center justify-center">
                        <div className="pointer-events-auto flex flex-col items-center gap-2.5 rounded-2xl bg-black/80 px-5 py-4 text-center backdrop-blur-md border border-white/15">
                          <span className="text-xs font-medium text-rose-300">
                            {slideYouTubeId
                              ? 'YouTube 视频暂无法嵌入播放，可重试或前往原站观看'
                              : '视频加载失败，可重试或上滑切换'}
                          </span>
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <button
                              type="button"
                              data-focusable="true"
                              onClick={handleRetryCurrent}
                              className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
                            >
                              <RotateCw className="h-3.5 w-3.5" />
                              重新加载
                            </button>
                            {slideYouTubeId && (() => {
                              const ext = getYouTubeExternalOpenUrl(slide.url);
                              return (
                                <a
                                  href={ext.href}
                                  target={ext.isAndroidIntent ? '_self' : '_blank'}
                                  rel="noopener noreferrer"
                                  data-focusable="true"
                                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20"
                                >
                                  前往 YouTube
                                </a>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Long-press 2.0x speed badge */}
                    {isActive && isSpeedBoost && (
                      <div className="pointer-events-none absolute left-1/2 top-20 z-40 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/75 px-3.5 py-1.5 text-xs font-semibold text-amber-300 border border-amber-400/30 backdrop-blur-md shadow-xl">
                        <FastForward className="h-3.5 w-3.5 fill-current" />
                        <span>2.0x 倍速播放中</span>
                      </div>
                    )}

                    {/* VePlayer-demo floating Unmute pill (offsets below center when paused/buffering to avoid overlap) */}
                    {isActive && isMuted && !hasError && (
                      <div
                        className={`pointer-events-none absolute inset-x-0 z-30 flex -translate-y-1/2 justify-center transition-all duration-200 ${
                          isPaused || isBuffering ? 'top-[calc(50%+4.5rem)]' : 'top-1/2'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={handleUnmute}
                          data-focusable="true"
                          className="pointer-events-auto flex items-center gap-2 rounded-full bg-neutral-900/75 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-md border border-white/20 shadow-2xl active:scale-95 transition-transform"
                        >
                          <VolumeX className="h-4 w-4 text-rose-400" />
                          <span>点击取消静音</span>
                        </button>
                      </div>
                    )}

                    {/* Page-specific HUD overlay (right rail, drama info, CTA, header) */}
                    {renderOverlay && (
                      <div className="pointer-events-none absolute inset-0 z-30">
                        {renderOverlay(slide, index, {
                          currentTime: displayTime,
                          duration,
                          isActive,
                          isPlaying,
                          isPaused,
                          isScrubbing,
                          isSpeedBoost,
                          cleanMode,
                        })}
                      </div>
                    )}

                    {/* Interactive draggable bottom seek progress bar (VePlayer-demo style) */}
                    {isActive && (
                      <div
                        style={{ bottom: `${progressBottomOffset}px` }}
                        className="swiper-no-swiping absolute inset-x-0 z-40 px-3"
                      >
                        {isScrubbing && duration > 0 && (
                          <div className="pointer-events-none mb-3 flex justify-center">
                            <div className="rounded-full bg-black/80 px-4 py-1.5 text-sm font-semibold tabular-nums text-white backdrop-blur-md border border-white/15 shadow-lg">
                              <span>{formatMediaTime(scrubTime)}</span>
                              <span className="mx-1.5 text-white/40">/</span>
                              <span className="text-white/65">{formatMediaTime(duration)}</span>
                            </div>
                          </div>
                        )}
                        <div
                          ref={progressBarRef}
                          onPointerDown={handleScrubStart}
                          onPointerMove={handleScrubMove}
                          onPointerUp={handleScrubEnd}
                          onPointerCancel={handleScrubEnd}
                          className="swiper-no-swiping group relative flex h-5 cursor-pointer touch-none items-end pb-1"
                          role="slider"
                          aria-label="播放进度"
                          aria-valuemin={0}
                          aria-valuemax={Math.floor(duration)}
                          aria-valuenow={Math.floor(displayTime)}
                        >
                          <div
                            className={`relative w-full overflow-visible rounded-full bg-white/25 transition-all duration-150 ${
                              isScrubbing ? 'h-1.5' : 'h-[3px] group-hover:h-1'
                            }`}
                          >
                            <div
                              className="h-full rounded-full bg-white transition-[width] duration-75"
                              style={{ width: `${progressPercent}%` }}
                            />
                            <span
                              style={{ left: `${progressPercent}%` }}
                              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md transition-all duration-150 ${
                                isScrubbing
                                  ? 'h-3.5 w-3.5 scale-100'
                                  : 'h-2.5 w-2.5 scale-0 group-hover:scale-100'
                              }`}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full w-full bg-black" />
                )}
              </SwiperSlide>
            );
          })}
        </Swiper>
      </div>
    );
  },
);
