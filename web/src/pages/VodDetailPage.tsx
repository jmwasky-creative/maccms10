import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Flame,
  Play,
  Smartphone,
  Star,
  ThumbsUp,
} from 'lucide-react';
import { api, isShortDramaVod } from '@/api';
import { useTvNavigation } from '@/hooks/useTvNavigation';
import { useAppStore } from '@/stores/useAppStore';
import {
  getYouTubeWatchUrl,
  isYouTubeThumbnailUrl,
  isYouTubeUrl,
} from '@/utils/youtube';

export function VodDetailPage() {
  useTvNavigation();
  const { id } = useParams<{ id: string }>();
  const vodId = Number(id || 0);
  const queryClient = useQueryClient();

  const user = useAppStore((s) => s.user);
  const localProgress = useAppStore((s) => s.localProgress);
  const isLocalFavorite = useAppStore((s) => s.isLocalFavorite);
  const toggleLocalFavorite = useAppStore((s) => s.toggleLocalFavorite);
  const skin = useAppStore((s) => s.skin);
  const appleLayout = useAppStore((s) => s.appleLayout);
  const isLoggedIn = user?.is_login === 1;

  const [selectedSourceIdx, setSelectedSourceIdx] = useState(0);
  const [localUpCount, setLocalUpCount] = useState<number | null>(null);
  const [hasLiked, setHasLiked] = useState(false);

  const { data: detail, isLoading, isError } = useQuery({
    queryKey: ['vod', 'detail', vodId],
    queryFn: () => api.getVodDetail(vodId),
    enabled: vodId > 0,
  });

  const { data: cloudProgress } = useQuery({
    queryKey: ['vod', 'progress', vodId, isLoggedIn],
    queryFn: () => api.getProgress(vodId),
    enabled: vodId > 0 && isLoggedIn,
  });

  const { data: favStatusList = [] } = useQuery({
    queryKey: ['vod', 'favStatus', vodId, isLoggedIn],
    queryFn: () => api.getFavoritesStatus([vodId]),
    enabled: vodId > 0 && isLoggedIn,
  });

  useEffect(() => {
    if (detail) {
      setLocalUpCount(detail.vod_up ?? 0);
      setHasLiked(detail.user_has_up === 1);
      setSelectedSourceIdx(0);
    }
  }, [detail]);

  const cloudFavEntry = favStatusList.find((item) => item.rid === vodId);
  const isFav = isLoggedIn
    ? Boolean(cloudFavEntry?.is_fav || detail?.is_fav)
    : isLocalFavorite(vodId);

  const favMutation = useMutation({
    mutationFn: async () => {
      if (!detail) return;
      if (!isLoggedIn) {
        toggleLocalFavorite(detail);
        return;
      }
      if (isFav) {
        const targetId = cloudFavEntry?.ulog_id || detail.fav_ulog_id || vodId;
        await api.removeFavorite(targetId);
      } else {
        await api.addFavorite(vodId);
      }
    },
    onSuccess: () => {
      if (isLoggedIn) {
        queryClient.invalidateQueries({ queryKey: ['vod', 'favStatus', vodId] });
        queryClient.invalidateQueries({ queryKey: ['vod', 'detail', vodId] });
      }
    },
  });

  const diggMutation = useMutation({
    mutationFn: () => api.diggVod(vodId, 'up'),
    onSuccess: (res) => {
      setLocalUpCount(res.up);
      setHasLiked(true);
    },
  });

  const savedProgress = useMemo(() => {
    const local = localProgress[vodId];
    if (isLoggedIn && cloudProgress) {
      if (!local) return cloudProgress;
      return (cloudProgress.time ?? 0) >= (local.time ?? 0) ? cloudProgress : local;
    }
    return local ?? null;
  }, [isLoggedIn, cloudProgress, localProgress, vodId]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 md:px-8 space-y-6">
        <div className="h-72 rounded-3xl bg-gray-800/70 animate-pulse" />
        <div className="h-40 rounded-2xl bg-gray-800/50 animate-pulse" />
      </div>
    );
  }

  if (isError || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <p className="text-lg font-semibold text-gray-200">影片不存在或加载失败</p>
        <Link
          to="/"
          data-focusable="true"
          className="inline-flex rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          返回首页
        </Link>
      </div>
    );
  }

  const sources = detail.vod_play_list ?? [];
  const activeSource = sources[selectedSourceIdx] ?? sources[0];
  const episodes = activeSource?.urls ?? [];
  const isShortDrama = isShortDramaVod(detail.type_id, detail.type_id_1);
  const hasSlide = Boolean(detail.vod_pic_slide && detail.vod_pic_slide.trim());
  const scoreNum = Number(detail.vod_score ?? 0);
  const firstEpisodeUrl = episodes[0]?.url || '';
  const isYouTubeSource = isYouTubeUrl(firstEpisodeUrl);
  const isYtPoster = isYouTubeThumbnailUrl(detail.vod_pic) && !isShortDrama;
  const externalYouTubeUrl = isYouTubeSource ? getYouTubeWatchUrl(firstEpisodeUrl) : '';

  const playSid = savedProgress?.sid ? savedProgress.sid : selectedSourceIdx + 1;
  const playNid = savedProgress?.nid ? savedProgress.nid : 1;
  const playUrl = `/play/${detail.vod_id}/${playSid}/${playNid}`;
  const theaterResumeUrl = `/theater/${detail.vod_id}?sid=${playSid}&nid=${playNid}${
    savedProgress && !savedProgress.finished && savedProgress.point > 3
      ? `&startTime=${Math.floor(savedProgress.point)}`
      : ''
  }`;

  if (skin === 'apple') {
    const radiusClass = appleLayout.buttonShape === 'pill' ? 'rounded-full' : 'rounded-xl';
    return (
      <div className="bg-white text-[#1d1d1f] pb-16">
        {/* Apple TV+ Wide Hero Header */}
        <section className="relative overflow-hidden bg-black text-white">
          {hasSlide ? (
            <img
              src={detail.vod_pic_slide}
              alt={detail.vod_name}
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
          ) : (
            <img
              src={detail.vod_pic}
              alt={detail.vod_name}
              className="absolute inset-0 h-full w-full scale-110 object-cover blur-3xl opacity-45"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />

          <div className="relative z-10 mx-auto max-w-[1360px] px-5 py-12 md:px-8 md:py-16">
            <div className="flex flex-col md:flex-row gap-8 items-start md:items-end">
              <div
                className={`${
                  isYtPoster ? 'w-56 sm:w-64 md:w-72' : 'w-36 sm:w-44 md:w-52'
                } shrink-0 overflow-hidden rounded-2xl border border-white/20 bg-[#1c1c1e] shadow-2xl`}
              >
                <img
                  src={detail.vod_pic}
                  alt={detail.vod_name}
                  className={`${isYtPoster ? 'aspect-video' : 'aspect-[2/3]'} w-full object-cover`}
                />
              </div>

              <div className="flex-1 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                  {scoreNum > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur-md">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {scoreNum.toFixed(1)}
                    </span>
                  )}
                  {detail.vod_year && (
                    <span className="rounded-full bg-white/12 px-3 py-1">{detail.vod_year}</span>
                  )}
                  {detail.vod_area && (
                    <span className="rounded-full bg-white/12 px-3 py-1">{detail.vod_area}</span>
                  )}
                  {detail.vod_remarks && (
                    <span className="rounded-full bg-[#0071e3]/80 px-3 py-1 text-white">
                      {detail.vod_remarks}
                    </span>
                  )}
                  {isYouTubeSource && (
                    <span className="rounded-full bg-rose-500/85 px-3 py-1 text-white">
                      YouTube 原创科普 · {detail.vod_director || 'YouTube'}
                    </span>
                  )}
                </div>

                <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-white">
                  {detail.vod_name}
                </h1>
                {detail.vod_sub && (
                  <p className="text-sm text-white/70">{detail.vod_sub}</p>
                )}

                {(detail.vod_blurb || detail.vod_content) && (
                  <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-white/80 line-clamp-3">
                    {detail.vod_blurb || detail.vod_content?.replace(/<[^>]+>/g, '')}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    to={isShortDrama ? theaterResumeUrl : playUrl}
                    data-focusable="true"
                    className={`inline-flex items-center gap-2 bg-[#0071e3] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#0077ed] transition-colors ${radiusClass}`}
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {savedProgress
                      ? `继续播放 ${savedProgress.episode_name || `第${savedProgress.nid}集`}`
                      : isShortDrama
                        ? '进入红果剧场'
                        : '立即播放'}
                  </Link>

                  {isShortDrama ? (
                    <Link
                      to={playUrl}
                      data-focusable="true"
                      className={`inline-flex items-center gap-2 bg-white/15 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md hover:bg-white/25 transition-colors ${radiusClass}`}
                    >
                      横屏影院播放
                    </Link>
                  ) : (
                    episodes.length > 0 && (
                      <Link
                        to={theaterResumeUrl}
                        data-focusable="true"
                        className={`inline-flex items-center gap-2 bg-white/15 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-md hover:bg-white/25 transition-colors ${radiusClass}`}
                      >
                        <Smartphone className="h-4 w-4" />
                        竖屏剧场
                      </Link>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => favMutation.mutate()}
                    disabled={favMutation.isPending}
                    data-focusable="true"
                    className={`inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium backdrop-blur-md transition-colors ${radiusClass} ${
                      isFav
                        ? 'bg-white text-[#1d1d1f]'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    {isFav ? <BookmarkCheck className="h-4 w-4 text-[#0071e3]" /> : <Bookmark className="h-4 w-4" />}
                    {isFav ? '已收藏' : '收藏'}
                  </button>

                  {isYouTubeSource && externalYouTubeUrl && (
                    <a
                      href={externalYouTubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-focusable="true"
                      className={`inline-flex items-center gap-1.5 bg-white/15 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-md hover:bg-white/25 transition-colors ${radiusClass}`}
                    >
                      <ExternalLink className="h-4 w-4" />
                      在 YouTube 查看原视频
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => diggMutation.mutate()}
                    disabled={diggMutation.isPending || hasLiked}
                    data-focusable="true"
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium backdrop-blur-md transition-colors ${radiusClass} ${
                      hasLiked
                        ? 'bg-[#0071e3]/35 text-white'
                        : 'bg-white/15 text-white hover:bg-white/25'
                    }`}
                  >
                    <ThumbsUp className="h-4 w-4" />
                    <span>{localUpCount ?? detail.vod_up ?? 0}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Apple Spec-Grid Metadata + Episode Pills */}
        <section className="mx-auto max-w-[1360px] px-5 py-10 md:px-8 space-y-10">
          {(detail.vod_director || detail.vod_actor) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {detail.vod_director && (
                <div className="rounded-2xl bg-[#f5f5f7] p-4">
                  <div className="text-xs font-medium text-[#6e6e73]">导演</div>
                  <div className="mt-1 text-sm font-medium text-[#1d1d1f]">{detail.vod_director}</div>
                </div>
              )}
              {detail.vod_actor && (
                <div className="rounded-2xl bg-[#f5f5f7] p-4 sm:col-span-2">
                  <div className="text-xs font-medium text-[#6e6e73]">主演</div>
                  <div className="mt-1 text-sm font-medium text-[#1d1d1f] line-clamp-2">{detail.vod_actor}</div>
                </div>
              )}
            </div>
          )}

          {sources.length > 0 ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f]">选集播放</h2>
                {sources.length > 1 && (
                  <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-[#f5f5f7] p-1">
                    {sources.map((src, idx) => (
                      <button
                        key={`${src.from}-${idx}`}
                        type="button"
                        onClick={() => setSelectedSourceIdx(idx)}
                        data-focusable="true"
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition-all ${
                          idx === selectedSourceIdx
                            ? 'bg-white text-[#1d1d1f] shadow-xs'
                            : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                        }`}
                      >
                        {src.player_info?.show || src.from || `线路 ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
                {episodes.map((ep, idx) => {
                  const sid = selectedSourceIdx + 1;
                  const nid = idx + 1;
                  const isCurrentSaved = savedProgress?.sid === sid && savedProgress?.nid === nid;

                  return (
                    <Link
                      key={`${sid}-${nid}-${ep.name}`}
                      to={
                        isShortDrama
                          ? `/theater/${detail.vod_id}?sid=${sid}&nid=${nid}`
                          : `/play/${detail.vod_id}/${sid}/${nid}`
                      }
                      data-focusable="true"
                      className={`truncate rounded-xl px-3 py-2.5 text-center text-xs font-medium transition-colors ${
                        isCurrentSaved
                          ? 'bg-[#0071e3] text-white shadow-xs'
                          : 'bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed]'
                      }`}
                    >
                      {ep.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-[#f5f5f7] p-10 text-center text-sm text-[#6e6e73]">
              暂无可用播放源
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="pb-16">
      {/* Seerr-style Backdrop Header */}
      <section className="relative overflow-hidden bg-gray-950">
        {hasSlide ? (
          <img
            src={detail.vod_pic_slide}
            alt={detail.vod_name}
            className="absolute inset-0 h-full w-full object-cover opacity-50"
          />
        ) : (
          <img
            src={detail.vod_pic}
            alt={detail.vod_name}
            className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl opacity-35"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-canvas)] via-[var(--bg-canvas)]/75 to-[var(--bg-canvas)]/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-canvas)] via-[var(--bg-canvas)]/80 to-transparent" />

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-12">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
            {/* Poster */}
            <div
              className={`${
                isYtPoster ? 'w-56 sm:w-64 md:w-72' : 'w-36 sm:w-44 md:w-52'
              } shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-gray-900 shadow-2xl`}
            >
              <img
                src={detail.vod_pic}
                alt={detail.vod_name}
                className={`${isYtPoster ? 'aspect-video' : 'aspect-[2/3]'} w-full object-cover`}
              />
            </div>

            {/* Metadata & Actions */}
            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                {scoreNum > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/90 px-2 py-0.5 font-semibold text-white">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {scoreNum.toFixed(1)}
                  </span>
                )}
                {detail.vod_year && (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-gray-200">
                    {detail.vod_year}
                  </span>
                )}
                {detail.vod_area && (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-gray-200">
                    {detail.vod_area}
                  </span>
                )}
                {detail.vod_class && (
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-gray-200">
                    {detail.vod_class}
                  </span>
                )}
                {detail.vod_remarks && (
                  <span className="rounded-md bg-emerald-500/20 border border-emerald-400/25 px-2 py-0.5 text-emerald-300">
                    {detail.vod_remarks}
                  </span>
                )}
                {isShortDrama && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/25 border border-rose-400/30 px-2 py-0.5 text-rose-200">
                    <Flame className="h-3 w-3" />
                    {isYouTubeSource ? '科普短视频' : '竖屏短剧'}
                  </span>
                )}
                {isYouTubeSource && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-red-500/20 border border-red-400/30 px-2 py-0.5 text-red-200">
                    YouTube 原创科普 · {detail.vod_director || 'YouTube'}
                  </span>
                )}
              </div>

              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                  {detail.vod_name}
                </h1>
                {detail.vod_sub && (
                  <p className="mt-1 text-sm text-gray-400">{detail.vod_sub}</p>
                )}
              </div>

              {(detail.vod_director || detail.vod_actor) && (
                <div className="space-y-1 text-xs sm:text-sm text-gray-300">
                  {detail.vod_director && (
                    <p>
                      <span className="text-gray-400">导演：</span>
                      {detail.vod_director}
                    </p>
                  )}
                  {detail.vod_actor && (
                    <p className="line-clamp-2">
                      <span className="text-gray-400">主演：</span>
                      {detail.vod_actor}
                    </p>
                  )}
                </div>
              )}

              {(detail.vod_blurb || detail.vod_content) && (
                <p className="max-w-3xl text-sm leading-relaxed text-gray-300 line-clamp-4">
                  {detail.vod_blurb || detail.vod_content?.replace(/<[^>]+>/g, '')}
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {isShortDrama ? (
                  <>
                    <Link
                      to={theaterResumeUrl}
                      data-focusable="true"
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-500/35 hover:from-rose-400 hover:to-orange-400 transition-all"
                    >
                      <Smartphone className="h-4 w-4" />
                      {savedProgress
                        ? `继续剧场连播 ${savedProgress.episode_name || `第${savedProgress.nid}集`}`
                        : '进入红果剧场 · 上下滑集'}
                    </Link>
                    <Link
                      to={playUrl}
                      data-focusable="true"
                      className="inline-flex items-center gap-2 rounded-xl bg-gray-800/80 px-4 py-2.5 text-sm font-medium text-gray-200 border border-white/15 hover:bg-gray-700/80 transition-colors"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      横屏播放
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to={playUrl}
                      data-focusable="true"
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/35 hover:bg-indigo-400 transition-colors"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {savedProgress
                        ? `继续播放 ${savedProgress.episode_name || `第${savedProgress.nid}集`}`
                        : '立即播放'}
                    </Link>
                    {episodes.length > 0 && (
                      <Link
                        to={theaterResumeUrl}
                        data-focusable="true"
                        className="inline-flex items-center gap-2 rounded-xl bg-gray-800/80 px-4 py-2.5 text-sm font-medium text-gray-200 border border-white/15 hover:bg-gray-700/80 transition-colors"
                      >
                        <Smartphone className="h-4 w-4 text-rose-400" />
                        竖屏滑集剧场
                      </Link>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => favMutation.mutate()}
                  disabled={favMutation.isPending}
                  data-focusable="true"
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium border transition-colors ${
                    isFav
                      ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                      : 'bg-gray-800/80 border-white/15 text-gray-200 hover:bg-gray-700/80'
                  }`}
                >
                  {isFav ? (
                    <BookmarkCheck className="h-4 w-4 text-amber-300" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                  {isFav ? '已收藏' : '收藏'}
                </button>

                <button
                  type="button"
                  onClick={() => diggMutation.mutate()}
                  disabled={diggMutation.isPending || hasLiked}
                  data-focusable="true"
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium border transition-colors ${
                    hasLiked
                      ? 'bg-indigo-500/20 border-indigo-400/40 text-indigo-200'
                      : 'bg-gray-800/80 border-white/15 text-gray-200 hover:bg-gray-700/80'
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                  <span>{localUpCount ?? detail.vod_up ?? 0}</span>
                </button>

                {isYouTubeSource && externalYouTubeUrl && (
                  <a
                    href={externalYouTubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-focusable="true"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gray-800/80 border border-white/15 px-4 py-2.5 text-sm font-medium text-gray-200 hover:bg-gray-700/80 transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    在 YouTube 查看原视频
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Source Selector & Episode Grid */}
      <section className="mx-auto max-w-6xl px-4 pt-6 md:px-8 space-y-5">
        {sources.length > 0 ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-white">选集播放</h2>
              {sources.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {sources.map((src, idx) => (
                    <button
                      key={`${src.from}-${idx}`}
                      type="button"
                      onClick={() => setSelectedSourceIdx(idx)}
                      data-focusable="true"
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                        idx === selectedSourceIdx
                          ? 'bg-indigo-500 border-indigo-400 text-white'
                          : 'bg-gray-800/80 border-white/10 text-gray-300 hover:bg-gray-700'
                      }`}
                    >
                      {src.player_info?.show || src.from || `线路 ${idx + 1}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 gap-2.5">
              {episodes.map((ep, idx) => {
                const sid = selectedSourceIdx + 1;
                const nid = idx + 1;
                const isCurrentSaved =
                  savedProgress?.sid === sid && savedProgress?.nid === nid;

                return (
                  <Link
                    key={`${sid}-${nid}-${ep.name}`}
                    to={
                      isShortDrama
                        ? `/theater/${detail.vod_id}?sid=${sid}&nid=${nid}`
                        : `/play/${detail.vod_id}/${sid}/${nid}`
                    }
                    data-focusable="true"
                    className={`truncate rounded-xl px-3 py-2.5 text-center text-xs font-medium border transition-colors ${
                      isCurrentSaved
                        ? isShortDrama
                          ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-indigo-500/25 border-indigo-400 text-indigo-200'
                        : 'bg-gray-800/75 border-white/10 text-gray-200 hover:bg-indigo-500/20 hover:border-indigo-400/50 hover:text-white'
                    }`}
                  >
                    {ep.name}
                  </Link>
                );
              })}
            </div>
          </>
        ) : (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-gray-400">
            暂无可用播放源
          </div>
        )}
      </section>
    </div>
  );
}
