import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Pause, Play, VolumeX } from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import Player, { Events } from 'xgplayer';
import 'xgplayer/es/index.css';
import HlsPlugin from 'xgplayer-hls';
import { api } from '@/api';
import { isHlsUrl } from '@/components/shortdrama/sourceUtils';
import { useAppStore } from '@/stores/useAppStore';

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

export interface ShortVideoSwiperProps {
  slides: ShortSlideItem[];
  initialIndex?: number;
  className?: string;
  keyboardNavEnabled?: boolean;
  onSlideChange?: (index: number, item: ShortSlideItem) => void;
  onEnded?: (index: number, item: ShortSlideItem, swiper: SwiperInstance | null) => void;
  onProgress?: (
    index: number,
    item: ShortSlideItem,
    currentTime: number,
    duration: number,
  ) => void;
  onReachEnd?: () => void;
  renderOverlay?: (
    item: ShortSlideItem,
    index: number,
    ctx: { currentTime: number; duration: number; isActive: boolean },
  ) => ReactNode;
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

export function ShortVideoSwiper({
  slides,
  initialIndex = 0,
  className = 'h-dvh-screen',
  keyboardNavEnabled = true,
  onSlideChange,
  onEnded,
  onProgress,
  onReachEnd,
  renderOverlay,
}: ShortVideoSwiperProps) {
  const soundUnlocked = useAppStore((s) => s.soundUnlocked);
  const unlockSound = useAppStore((s) => s.unlockSound);

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(!soundUnlocked);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasError, setHasError] = useState(false);

  const swiperRef = useRef<SwiperInstance | null>(null);
  const playerRef = useRef<Player | null>(null);
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  const slidesRef = useRef(slides);
  slidesRef.current = slides;

  const soundUnlockedRef = useRef(soundUnlocked);
  soundUnlockedRef.current = soundUnlocked;

  const triedProxyRef = useRef(false);
  const pendingSeekRef = useRef<number>(0);
  const lastProgressSentRef = useRef<number>(0);
  const prefetchedUrlsRef = useRef<Set<string>>(new Set());

  const onSlideChangeRef = useRef(onSlideChange);
  onSlideChangeRef.current = onSlideChange;
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  const onReachEndRef = useRef(onReachEnd);
  onReachEndRef.current = onReachEnd;

  // Sync initialIndex if slides load asynchronously or route params change
  useEffect(() => {
    if (initialIndex >= 0 && initialIndex < slides.length && initialIndex !== activeIndexRef.current) {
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

  // Create persistent player host element once
  useEffect(() => {
    const host = document.createElement('div');
    host.className = 'h-full w-full';
    playerHostRef.current = host;

    return () => {
      if (playerRef.current) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
      host.remove();
      playerHostRef.current = null;
    };
  }, []);

  const attachAndPlaySlide = useCallback((index: number) => {
    const slide = slidesRef.current[index];
    const host = playerHostRef.current;
    const slot = slotRefs.current.get(index);
    if (!slide || !host || !slot) return;

    if (host.parentElement !== slot) {
      slot.appendChild(host);
    }

    triedProxyRef.current = false;
    pendingSeekRef.current = slide.startTime && slide.startTime > 0 ? slide.startTime : 0;
    setIsPlaying(false);
    setIsPaused(false);
    setHasError(false);
    setCurrentTime(0);
    setDuration(0);

    if (!slide.url) {
      setHasError(true);
      return;
    }

    if (!playerRef.current) {
      const useMse = canUseMseHls();
      const player = new Player({
        el: host,
        url: slide.url,
        autoplay: true,
        autoplayMuted: !soundUnlockedRef.current,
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
        ],
        width: '100%',
        height: '100%',
        fitVideoSize: 'fixWidth',
        videoAttributes: {
          'x5-video-player-type': 'h5',
          'x5-video-player-fullscreen': 'true',
          playsinline: 'true',
          'webkit-playsinline': 'true',
        },
        plugins: useMse ? [HlsPlugin] : [],
      });

      player.muted = !soundUnlockedRef.current;
      player.volume = soundUnlockedRef.current ? 0.85 : 0;
      setIsMuted(player.muted);

      player.on(Events.PLAYING, () => {
        setIsPlaying(true);
        setIsPaused(false);
        setHasError(false);
      });

      player.on(Events.PAUSE, () => {
        setIsPaused(true);
      });

      player.on(Events.LOADED_METADATA, () => {
        if (pendingSeekRef.current > 0 && player.duration > pendingSeekRef.current) {
          player.currentTime = pendingSeekRef.current;
          pendingSeekRef.current = 0;
        }
      });

      player.on(Events.AUTOPLAY_PREVENTED, () => {
        player.muted = true;
        setIsMuted(true);
        player.play().catch(() => {});
      });

      player.on(Events.VOLUME_CHANGE, () => {
        setIsMuted(Boolean(player.muted || player.volume === 0));
      });

      player.on(Events.TIME_UPDATE, () => {
        const cur = Number(player.currentTime || 0);
        const dur = Number(player.duration || 0);
        setCurrentTime(cur);
        setDuration(dur);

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

      const handleStreamError = () => {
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
          triedProxyRef.current = true;
          const proxyUrl = api.getProxyM3u8Url(item.vodId, item.sid, item.nid);
          player.src = proxyUrl;
          player.play().catch(() => {});
          return;
        }
        setHasError(true);
      };

      player.on(Events.ERROR, handleStreamError);
      if (useMse && HlsPlugin.EVENT?.ERROR) {
        player.on(HlsPlugin.EVENT.ERROR, handleStreamError);
      }

      playerRef.current = player;
    } else {
      const player = playerRef.current;
      player.muted = !soundUnlockedRef.current;
      if (soundUnlockedRef.current && player.volume === 0) {
        player.volume = 0.85;
      }
      setIsMuted(player.muted);
      player.src = slide.url;
      player.play().catch(() => {
        player.muted = true;
        setIsMuted(true);
        player.play().catch(() => {});
      });
    }
  }, []);

  // Attach & play when activeIndex or slides change
  useEffect(() => {
    if (slides.length === 0) return;
    const targetIdx = Math.min(activeIndex, slides.length - 1);
    if (targetIdx !== activeIndex) {
      setActiveIndex(targetIdx);
      return;
    }
    const raf = requestAnimationFrame(() => {
      attachAndPlaySlide(targetIdx);
    });
    return () => cancelAnimationFrame(raf);
  }, [activeIndex, slides, attachAndPlaySlide]);

  // Prefetch next slide(s) poster and .m3u8 manifest
  useEffect(() => {
    const candidates = [slides[activeIndex + 1], slides[activeIndex + 2]].filter(
      (s): s is ShortSlideItem => Boolean(s),
    );
    const createdLinks: HTMLLinkElement[] = [];

    for (const next of candidates) {
      if (next.poster) {
        const img = new Image();
        img.src = next.poster;
      }
      if (next.url && !prefetchedUrlsRef.current.has(next.url)) {
        prefetchedUrlsRef.current.add(next.url);
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = next.url;
        document.head.appendChild(link);
        createdLinks.push(link);

        if (isHlsUrl(next.url)) {
          fetch(next.url, { mode: 'cors' }).catch(() => {});
        }
      }
    }

    return () => {
      createdLinks.forEach((l) => l.remove());
    };
  }, [activeIndex, slides]);

  // TV remote / keyboard ArrowUp & ArrowDown slide switching
  useEffect(() => {
    if (!keyboardNavEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        swiperRef.current?.slideNext();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        swiperRef.current?.slidePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [keyboardNavEnabled]);

  const handleTogglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.paused) {
      player.play().catch(() => {});
      setIsPaused(false);
    } else {
      player.pause();
      setIsPaused(true);
    }
  }, []);

  const handleUnmute = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      const player = playerRef.current;
      unlockSound();
      setIsMuted(false);
      if (player) {
        player.muted = false;
        player.volume = 0.85;
        if (player.paused) {
          player.play().catch(() => {});
        }
      }
    },
    [unlockSound],
  );

  const handleSlideChange = useCallback((swiper: SwiperInstance) => {
    const nextIdx = swiper.activeIndex;
    const prevIdx = activeIndexRef.current;
    const prevItem = slidesRef.current[prevIdx];
    const player = playerRef.current;

    if (prevItem && player && Number(player.duration || 0) > 0) {
      onProgressRef.current?.(
        prevIdx,
        prevItem,
        Number(player.currentTime || 0),
        Number(player.duration || 0),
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
  }, []);

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className={`relative w-full overflow-hidden bg-black select-none ${className}`}>
      <Swiper
        direction="vertical"
        slidesPerView={1}
        threshold={20}
        resistanceRatio={0.4}
        initialSlide={initialIndex}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        onSlideChange={handleSlideChange}
        className="h-full w-full"
      >
        {slides.map((slide, index) => {
          const inWindow = Math.abs(activeIndex - index) <= 2;
          const isActive = index === activeIndex;

          return (
            <SwiperSlide key={slide.key} className="relative h-full w-full bg-black">
              {inWindow ? (
                <div className="relative h-full w-full">
                  {/* Poster-first layer */}
                  {slide.poster && (
                    <img
                      src={slide.poster}
                      alt={slide.title || ''}
                      className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                        isActive && isPlaying ? 'opacity-0 pointer-events-none' : 'opacity-100'
                      }`}
                    />
                  )}

                  {/* Single xgplayer host slot */}
                  <div
                    ref={(el) => setSlotRef(index, el)}
                    className="absolute inset-0 z-10 flex items-center justify-center bg-transparent"
                  />

                  {/* Tap-to-pause/play hit layer */}
                  {isActive && (
                    <button
                      type="button"
                      aria-label={isPaused ? '继续播放' : '暂停'}
                      onClick={handleTogglePlay}
                      className="absolute inset-0 z-20 flex items-center justify-center bg-transparent focus:outline-none"
                    >
                      {isPaused && (
                        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md border border-white/15">
                          <Play className="h-8 w-8 fill-current translate-x-0.5" />
                        </span>
                      )}
                      {hasError && (
                        <span className="rounded-xl bg-black/75 px-4 py-2 text-xs text-red-300 border border-red-500/30">
                          视频加载失败，请上滑切换
                        </span>
                      )}
                    </button>
                  )}

                  {/* Muted autoplay fallback Unmute button */}
                  {isActive && isMuted && (
                    <button
                      type="button"
                      onClick={handleUnmute}
                      data-focusable="true"
                      className="absolute left-4 top-20 z-30 flex items-center gap-2 rounded-full bg-black/65 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md border border-white/20 shadow-lg hover:bg-black/80"
                    >
                      <VolumeX className="h-4 w-4 text-indigo-400" />
                      <span>点击开启声音</span>
                    </button>
                  )}

                  {/* Thin progress bar at bottom */}
                  {isActive && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-0.5 bg-white/15">
                      <div
                        className="h-full bg-indigo-400 transition-[width] duration-200"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  )}

                  {/* Page-specific overlay (right rail, metadata, CTA, header) */}
                  {renderOverlay && (
                    <div className="pointer-events-none absolute inset-0 z-30">
                      {renderOverlay(slide, index, { currentTime, duration, isActive })}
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
}

export { Pause };
