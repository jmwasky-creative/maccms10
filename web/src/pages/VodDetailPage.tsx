import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  Bookmark,
  BookmarkCheck,
  Flame,
  Play,
  Smartphone,
  Star,
  ThumbsUp,
} from 'lucide-react';
import { api, isShortDramaVod } from '@/api';
import { useTvNavigation } from '@/hooks/useTvNavigation';
import { useAppStore } from '@/stores/useAppStore';

export function VodDetailPage() {
  useTvNavigation();
  const { id } = useParams<{ id: string }>();
  const vodId = Number(id || 0);
  const queryClient = useQueryClient();

  const user = useAppStore((s) => s.user);
  const localProgress = useAppStore((s) => s.localProgress);
  const isLocalFavorite = useAppStore((s) => s.isLocalFavorite);
  const toggleLocalFavorite = useAppStore((s) => s.toggleLocalFavorite);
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

  const playSid = savedProgress?.sid ? savedProgress.sid : selectedSourceIdx + 1;
  const playNid = savedProgress?.nid ? savedProgress.nid : 1;
  const playUrl = `/play/${detail.vod_id}/${playSid}/${playNid}`;
  const theaterResumeUrl = `/theater/${detail.vod_id}?sid=${playSid}&nid=${playNid}${
    savedProgress && !savedProgress.finished && savedProgress.point > 3
      ? `&startTime=${Math.floor(savedProgress.point)}`
      : ''
  }`;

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
            <div className="w-36 sm:w-44 md:w-52 shrink-0 overflow-hidden rounded-2xl border border-white/15 bg-gray-900 shadow-2xl">
              <img
                src={detail.vod_pic}
                alt={detail.vod_name}
                className="aspect-[2/3] w-full object-cover"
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
                    竖屏短剧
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
