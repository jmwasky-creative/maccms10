import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Compass,
  Film,
  Flame,
  LayoutGrid,
  Search,
  SlidersHorizontal,
  Tv,
  User,
} from 'lucide-react';
import { AppleLayoutCustomizer } from '@/components/apple/AppleLayoutCustomizer';
import { useAppStore } from '@/stores/useAppStore';

const NAV_ICON_MAP = {
  home: Compass,
  feed: Flame,
  browse: LayoutGrid,
  search: Search,
  profile: User,
} as const;

export function AppleShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const tvMode = useAppStore((s) => s.tvMode);
  const toggleTvMode = useAppStore((s) => s.toggleTvMode);
  const user = useAppStore((s) => s.user);
  const appleLayout = useAppStore((s) => s.appleLayout);
  const setLayoutDrawerOpen = useAppStore((s) => s.setLayoutDrawerOpen);

  const isFeed = pathname === '/feed';
  const visibleNavItems = appleLayout.navItems.filter((item) => item.visible);
  const isDockNav = appleLayout.navPosition === 'dock';
  const isLeftTopNav = appleLayout.navPosition === 'top-left';

  return (
    <div
      data-surface={isFeed ? 'video' : 'page'}
      className={`flex min-h-dvh flex-col ${
        isFeed ? 'bg-black text-white' : 'bg-white text-[#1d1d1f]'
      }`}
    >
      {/* Desktop Top Apple Navigation Bar */}
      {!isFeed && (
        <header className="apple-glass-bar sticky top-0 z-40 hidden h-12 w-full border-b border-black/8 md:block">
          <div
            className={`mx-auto flex h-full max-w-[1360px] items-center px-6 ${
              isLeftTopNav ? 'justify-between gap-8' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-7">
              <Link
                to="/"
                data-focusable="true"
                className="flex items-center gap-2 rounded-lg px-1 py-0.5 text-[#1d1d1f]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#1d1d1f] text-white">
                  <Film className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm font-semibold tracking-tight">CineStream</span>
              </Link>

              {isLeftTopNav && !isDockNav && (
                <nav className="flex items-center gap-6">
                  {visibleNavItems.map((item) => (
                    <NavLink
                      key={item.id}
                      to={item.to}
                      end={item.to === '/'}
                      data-focusable="true"
                      className={({ isActive }) =>
                        `text-xs font-medium tracking-tight transition-colors ${
                          isActive
                            ? 'text-[#0071e3]'
                            : 'text-[#1d1d1f]/80 hover:text-[#1d1d1f]'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </nav>
              )}
            </div>

            {!isLeftTopNav && !isDockNav && (
              <nav className="flex items-center gap-7">
                {visibleNavItems.map((item) => (
                  <NavLink
                    key={item.id}
                    to={item.to}
                    end={item.to === '/'}
                    data-focusable="true"
                    className={({ isActive }) =>
                      `text-xs font-medium tracking-tight transition-colors ${
                        isActive
                          ? 'text-[#0071e3]'
                          : 'text-[#1d1d1f]/80 hover:text-[#1d1d1f]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            )}

            <div className="flex items-center gap-2">
              <Link
                to="/search"
                data-focusable="true"
                aria-label="搜索"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#1d1d1f]/80 hover:bg-black/5 hover:text-[#1d1d1f] transition-colors"
              >
                <Search className="h-4 w-4" />
              </Link>
              <button
                type="button"
                data-focusable="true"
                onClick={() => setLayoutDrawerOpen(true)}
                aria-label="自定义按钮布局"
                title="自定义按钮与布局"
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-black/5 px-3 text-xs font-medium text-[#1d1d1f] hover:bg-black/10 transition-colors"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#0071e3]" />
                <span>自定义布局</span>
              </button>
              <button
                type="button"
                data-focusable="true"
                onClick={toggleTvMode}
                aria-label="切换 TV 模式"
                className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors ${
                  tvMode
                    ? 'bg-[#0071e3] text-white'
                    : 'text-[#1d1d1f]/75 hover:bg-black/5'
                }`}
              >
                <Tv className="h-3.5 w-3.5" />
                <span>TV</span>
              </button>
              <Link
                to={user?.is_login ? '/profile' : '/login'}
                data-focusable="true"
                className="flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium text-[#1d1d1f]/80 hover:bg-black/5 transition-colors"
              >
                <User className="h-3.5 w-3.5" />
                <span className="max-w-[84px] truncate">
                  {user?.is_login ? user.nick_name || user.user_name : '登录'}
                </span>
              </Link>
            </div>
          </div>
        </header>
      )}

      {/* Mobile Top Bar (hidden on /feed for pure-black Hongguo immersion) */}
      {!isFeed && (
        <header className="apple-glass-bar sticky top-0 z-30 flex items-center justify-between border-b border-black/8 px-4 py-2.5 pt-safe md:hidden">
          <Link to="/" className="flex items-center gap-2 text-[#1d1d1f]">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1d1d1f] text-white">
              <Film className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold tracking-tight">CineStream</span>
          </Link>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLayoutDrawerOpen(true)}
              aria-label="自定义按钮布局"
              className="inline-flex h-8 items-center gap-1 rounded-full bg-black/5 px-2.5 text-xs font-medium text-[#1d1d1f]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#0071e3]" />
              <span>布局</span>
            </button>
            <Link
              to="/search"
              aria-label="搜索"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-[#1d1d1f]"
            >
              <Search className="h-4 w-4" />
            </Link>
            <Link
              to={user?.is_login ? '/profile' : '/login'}
              aria-label="个人中心"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-[#1d1d1f]"
            >
              <User className="h-4 w-4" />
            </Link>
          </div>
        </header>
      )}

      <main
        className={`flex-1 ${
          isFeed
            ? 'pb-[calc(4rem+var(--safe-bottom))] md:pb-0'
            : isDockNav
              ? 'pb-24 md:pb-24'
              : 'pb-20 md:pb-0'
        }`}
      >
        {children}
      </main>

      {/* Desktop Floating Dock Navigation (when navPosition === 'dock') */}
      {!isFeed && isDockNav && (
        <nav className="apple-dock-bar fixed bottom-5 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-1 rounded-full px-2.5 py-1.5 md:flex">
          {visibleNavItems.map((item) => {
            const Icon = NAV_ICON_MAP[item.id];
            return (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.to === '/'}
                data-focusable="true"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0071e3] text-white shadow-sm'
                      : 'text-[#1d1d1f]/80 hover:bg-black/5 hover:text-[#1d1d1f]'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      )}

      {/* Apple-style Minimal Footer */}
      {!isFeed && (
        <footer className="hidden border-t border-black/8 bg-[#f5f5f7] text-[#6e6e73] md:block">
          <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-[#1d1d1f]">CineStream</span>
              <span>·</span>
              <span>Apple 官网风格皮肤 · 由 MacCMS10 提供内容引擎</span>
            </div>
            <div className="flex items-center gap-5">
              <Link to="/feed" className="hover:text-[#1d1d1f]">
                红果剧场
              </Link>
              <Link to="/browse" className="hover:text-[#1d1d1f]">
                全部片库
              </Link>
              <button
                type="button"
                onClick={() => setLayoutDrawerOpen(true)}
                className="text-[#0071e3] hover:underline"
              >
                自定义按钮布局
              </button>
              <Link to="/profile" className="hover:text-[#1d1d1f]">
                切换皮肤
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* Mobile iOS Translucent Bottom Tab Bar */}
      <nav
        className={`fixed inset-x-0 bottom-0 z-40 flex h-[calc(4rem+var(--safe-bottom))] items-start justify-around border-t pb-safe md:hidden ${
          isFeed
            ? 'bg-black/95 border-white/10 backdrop-blur-md'
            : 'apple-glass-bar border-black/10'
        }`}
      >
        {visibleNavItems.map((item) => {
          const Icon = NAV_ICON_MAP[item.id];
          const isTheaterTab = item.to === '/feed';
          return (
            <NavLink
              key={item.id}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  isActive
                    ? isFeed && isTheaterTab
                      ? 'text-rose-400'
                      : 'text-[#0071e3]'
                    : isFeed
                      ? 'text-white/60 hover:text-white/90'
                      : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <AppleLayoutCustomizer />
    </div>
  );
}
