import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Check,
  Clock,
  LogIn,
  LogOut,
  Palette,
  SlidersHorizontal,
  Trash2,
  Tv,
  User as UserIcon,
} from 'lucide-react';
import { api, DATA_MODE, isShortDramaVod } from '@/api';
import { ApplePosterCard } from '@/components/apple/ApplePosterCard';
import { TitleCard } from '@/components/common/TitleCard';
import { SKIN_META } from '@/config/skin';
import { useAppStore } from '@/stores/useAppStore';
import type { VodItem, WatchProgress } from '@/types/cms';

export function ProfilePage() {
  const queryClient = useQueryClient();
  const user = useAppStore((s) => s.user);
  const logout = useAppStore((s) => s.logout);
  const tvMode = useAppStore((s) => s.tvMode);
  const toggleTvMode = useAppStore((s) => s.toggleTvMode);
  const localProgress = useAppStore((s) => s.localProgress);
  const removeLocalProgress = useAppStore((s) => s.removeLocalProgress);
  const localFavorites = useAppStore((s) => s.localFavorites);
  const skin = useAppStore((s) => s.skin);
  const setSkin = useAppStore((s) => s.setSkin);
  const setLayoutDrawerOpen = useAppStore((s) => s.setLayoutDrawerOpen);
  const appleLayout = useAppStore((s) => s.appleLayout);

  const isLoggedIn = Boolean(user?.is_login);

  const { data: cloudContinue = [] } = useQuery({
    queryKey: ['continue-list', isLoggedIn],
    queryFn: () => api.getContinueList(1, 18, false),
    enabled: isLoggedIn,
  });

  const { data: cloudFavs } = useQuery({
    queryKey: ['favorites', isLoggedIn],
    queryFn: () => api.getFavorites(1, 30),
    enabled: isLoggedIn,
  });

  const continueList: WatchProgress[] = isLoggedIn && cloudContinue.length > 0
    ? cloudContinue
    : Object.values(localProgress).sort((a, b) => (b.time ?? 0) - (a.time ?? 0));

  const favoriteVods: VodItem[] = isLoggedIn && cloudFavs?.rows?.length
    ? cloudFavs.rows
        .map((item) => item.data)
        .filter((v): v is VodItem => Boolean(v))
    : Object.values(localFavorites);

  const handleDeleteProgress = async (vodId: number) => {
    removeLocalProgress(vodId);
    if (isLoggedIn) {
      await api.deleteProgress(vodId).catch(() => undefined);
      queryClient.invalidateQueries({ queryKey: ['continue-list'] });
    }
  };

  const isApple = skin === 'apple';
  const radiusClass = appleLayout.buttonShape === 'pill' ? 'rounded-full' : 'rounded-xl';

  const skinSelectorSection = (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Palette className={`h-5 w-5 ${isApple ? 'text-[#0071e3]' : 'text-indigo-400'}`} />
          <h2 className={`text-lg font-bold ${isApple ? 'text-[#1d1d1f]' : 'text-white'}`}>
            主题皮肤与布局
          </h2>
        </div>
        {isApple && (
          <button
            type="button"
            onClick={() => setLayoutDrawerOpen(true)}
            data-focusable="true"
            className={`inline-flex items-center gap-1.5 bg-[#0071e3] px-4 py-2 text-xs font-medium text-white hover:bg-[#0077ed] transition-colors ${radiusClass}`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            自定义按钮布局
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {SKIN_META.map((item) => {
          const active = skin === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-focusable="true"
              onClick={() => setSkin(item.id)}
              className={`flex flex-col items-start gap-2 rounded-2xl p-3.5 text-left transition-all border ${
                isApple
                  ? active
                    ? 'border-[#0071e3] bg-[#0071e3]/8 shadow-xs'
                    : 'border-black/8 bg-[#f5f5f7] hover:border-black/20'
                  : active
                    ? 'border-indigo-400 bg-indigo-500/20 shadow-lg shadow-indigo-950/30'
                    : 'border-white/10 bg-gray-800/60 hover:bg-gray-800'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {item.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-4 w-4 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                {active && (
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full ${
                      isApple ? 'bg-[#0071e3] text-white' : 'bg-indigo-500 text-white'
                    }`}
                  >
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
              <div>
                <div
                  className={`text-sm font-semibold ${
                    isApple ? 'text-[#1d1d1f]' : 'text-white'
                  }`}
                >
                  {item.label}
                </div>
                <div
                  className={`mt-0.5 text-[11px] leading-snug ${
                    isApple ? 'text-[#6e6e73]' : 'text-gray-400'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );

  if (isApple) {
    return (
      <div className="bg-white text-[#1d1d1f] min-h-screen">
        <div className="mx-auto max-w-[1360px] px-5 py-8 md:px-8 space-y-10">
          {/* Apple Profile Card */}
          <section className="rounded-3xl bg-[#f5f5f7] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-[#0071e3] shadow-xs">
                {user?.user_portrait ? (
                  <img
                    src={user.user_portrait}
                    alt={user.nick_name || user.user_name}
                    className="h-full w-full rounded-2xl object-cover"
                  />
                ) : (
                  <UserIcon className="h-8 w-8" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-[#1d1d1f]">
                  {isLoggedIn ? user?.nick_name || user?.user_name : '访客模式'}
                </h1>
                <p className="mt-0.5 text-xs text-[#6e6e73]">
                  {isLoggedIn
                    ? `${user?.group_name || '注册会员'} · 数据源：${DATA_MODE.toUpperCase()}`
                    : '当前观看进度与收藏保存在本地，登录后可云端同步'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTvMode}
                data-focusable="true"
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium transition-colors ${radiusClass} ${
                  tvMode
                    ? 'bg-[#0071e3] text-white'
                    : 'bg-white text-[#1d1d1f] border border-black/10 hover:bg-black/5'
                }`}
              >
                <Tv className="h-4 w-4" />
                TV 遥控器：{tvMode ? '开启' : '关闭'}
              </button>

              {isLoggedIn ? (
                <button
                  type="button"
                  onClick={() => logout()}
                  data-focusable="true"
                  className={`inline-flex items-center gap-2 bg-white px-4 py-2 text-xs font-medium text-[#1d1d1f] border border-black/10 hover:bg-rose-50 hover:text-rose-600 transition-colors ${radiusClass}`}
                >
                  <LogOut className="h-4 w-4" />
                  退出登录
                </button>
              ) : (
                <Link
                  to="/login"
                  data-focusable="true"
                  className={`inline-flex items-center gap-2 bg-[#0071e3] px-5 py-2 text-xs font-medium text-white hover:bg-[#0077ed] transition-colors ${radiusClass}`}
                >
                  <LogIn className="h-4 w-4" />
                  登录 / 注册
                </Link>
              )}
            </div>
          </section>

          {skinSelectorSection}

          {/* Continue Watching */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#0071e3]" />
              <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f]">继续观看</h2>
              <span className="text-xs text-[#6e6e73]">({continueList.length})</span>
            </div>

            {continueList.length === 0 ? (
              <div className="rounded-3xl bg-[#f5f5f7] p-8 text-center text-sm text-[#6e6e73]">
                暂无观看记录，去发现大厅或剧场看看吧
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {continueList.map((item) => {
                  const isShort = isShortDramaVod(item.type_id);
                  const playTo = isShort
                    ? `/theater/${item.vod_id}?sid=${item.sid || 1}&nid=${item.nid || 1}${
                        item.point > 3 && !item.finished ? `&startTime=${Math.floor(item.point)}` : ''
                      }`
                    : `/play/${item.vod_id}/${item.sid || 1}/${item.nid || 1}`;
                  return (
                    <div key={item.vod_id} className="relative group">
                      <ApplePosterCard
                        vod={{
                          vod_id: item.vod_id,
                          vod_name: item.vod_name || `影片 #${item.vod_id}`,
                          vod_pic: item.vod_pic || '',
                          vod_remarks: item.episode_name || item.vod_remarks,
                          type_id: item.type_id ?? 1,
                        }}
                        to={playTo}
                        progressPercent={item.percent}
                        subtitle={
                          item.episode_name
                            ? `上次看到 ${item.episode_name}`
                            : `进度 ${item.percent ?? 0}%`
                        }
                      />
                      <button
                        type="button"
                        aria-label="移除观看记录"
                        onClick={() => handleDeleteProgress(item.vod_id)}
                        data-focusable="true"
                        className="absolute bottom-14 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-rose-600 transition-opacity"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Favorites */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-[#0071e3]" />
              <h2 className="text-xl font-semibold tracking-tight text-[#1d1d1f]">我的收藏</h2>
              <span className="text-xs text-[#6e6e73]">({favoriteVods.length})</span>
            </div>

            {favoriteVods.length === 0 ? (
              <div className="rounded-3xl bg-[#f5f5f7] p-8 text-center text-sm text-[#6e6e73]">
                还没有收藏任何影片或短剧
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {favoriteVods.map((vod) => (
                  <ApplePosterCard key={vod.vod_id} vod={vod} />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8 space-y-8">
      {/* User Header Card */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
            {user?.user_portrait ? (
              <img
                src={user.user_portrait}
                alt={user.nick_name || user.user_name}
                className="h-full w-full rounded-2xl object-cover"
              />
            ) : (
              <UserIcon className="h-7 w-7" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">
              {isLoggedIn ? user?.nick_name || user?.user_name : '访客模式'}
            </h1>
            <p className="mt-0.5 text-xs text-gray-400">
              {isLoggedIn
                ? `${user?.group_name || '注册会员'} · 数据源：${DATA_MODE.toUpperCase()}`
                : '当前观看进度与收藏保存在本地，登录后可云端同步'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={toggleTvMode}
            data-focusable="true"
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold border transition-colors ${
              tvMode
                ? 'bg-indigo-500/25 border-indigo-400/50 text-indigo-200'
                : 'bg-gray-800/80 border-white/10 text-gray-200 hover:bg-gray-700'
            }`}
          >
            <Tv className="h-4 w-4" />
            TV 遥控器模式：{tvMode ? '开启' : '关闭'}
          </button>

          {isLoggedIn ? (
            <button
              type="button"
              onClick={() => logout()}
              data-focusable="true"
              className="inline-flex items-center gap-2 rounded-xl bg-gray-800 px-4 py-2.5 text-xs font-semibold text-gray-200 border border-white/10 hover:bg-rose-500/20 hover:border-rose-400/40 hover:text-rose-200 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              退出登录
            </button>
          ) : (
            <Link
              to="/login"
              data-focusable="true"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-400 transition-colors"
            >
              <LogIn className="h-4 w-4" />
              登录 / 注册
            </Link>
          )}
        </div>
      </section>

      {skinSelectorSection}

      {/* Continue Watching */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-indigo-400" />
          <h2 className="text-lg font-bold text-white">继续观看</h2>
          <span className="text-xs text-gray-400">({continueList.length})</span>
        </div>

        {continueList.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-gray-400">
            暂无观看记录，去发现大厅或刷剧页看看吧
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {continueList.map((item) => {
              const isShort = isShortDramaVod(item.type_id);
              const playTo = isShort
                ? `/theater/${item.vod_id}?sid=${item.sid || 1}&nid=${item.nid || 1}${
                    item.point > 3 && !item.finished ? `&startTime=${Math.floor(item.point)}` : ''
                  }`
                : `/play/${item.vod_id}/${item.sid || 1}/${item.nid || 1}`;
              return (
                <div key={item.vod_id} className="relative group">
                  <TitleCard
                    vod={{
                      vod_id: item.vod_id,
                      vod_name: item.vod_name || `影片 #${item.vod_id}`,
                      vod_pic: item.vod_pic || '',
                      vod_remarks: item.episode_name || item.vod_remarks,
                      type_id: item.type_id ?? 1,
                    }}
                    to={playTo}
                    progressPercent={item.percent}
                    subtitle={
                      item.episode_name
                        ? `上次看到 ${item.episode_name}`
                        : `进度 ${item.percent ?? 0}%`
                    }
                  />
                  <button
                    type="button"
                    aria-label="移除观看记录"
                    onClick={() => handleDeleteProgress(item.vod_id)}
                    data-focusable="true"
                    className="absolute bottom-14 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-gray-300 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-rose-600 hover:text-white transition-opacity"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Favorites */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-indigo-400" />
          <h2 className="text-lg font-bold text-white">我的收藏</h2>
          <span className="text-xs text-gray-400">({favoriteVods.length})</span>
        </div>

        {favoriteVods.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center text-sm text-gray-400">
            还没有收藏任何影片或短剧
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {favoriteVods.map((vod) => (
              <TitleCard key={vod.vod_id} vod={vod} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
