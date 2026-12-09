import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Compass,
  Film,
  Flame,
  LayoutGrid,
  Search,
  Tv,
  User,
} from 'lucide-react';
import { AppleShell } from '@/components/apple/AppleShell';
import { useTvNavigation } from '@/hooks/useTvNavigation';
import { useAppStore } from '@/stores/useAppStore';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Compass;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: '发现', icon: Compass },
  { to: '/feed', label: '剧场', icon: Flame },
  { to: '/browse', label: '片库', icon: LayoutGrid },
  { to: '/search', label: '搜索', icon: Search },
  { to: '/profile', label: '我的', icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const tvMode = useAppStore((s) => s.tvMode);
  const toggleTvMode = useAppStore((s) => s.toggleTvMode);
  const user = useAppStore((s) => s.user);
  const skin = useAppStore((s) => s.skin);

  useTvNavigation();

  const isImmersive =
    pathname.startsWith('/play/') ||
    pathname === '/play' ||
    pathname.startsWith('/theater/');

  const isFeed = pathname === '/feed';

  if (isImmersive) {
    return (
      <div data-surface="video" className="min-h-dvh bg-[var(--bg-canvas)] text-gray-100">
        {children}
      </div>
    );
  }

  if (skin === 'apple') {
    return <AppleShell>{children}</AppleShell>;
  }

  return (
    <div
      data-surface={isFeed ? 'video' : 'page'}
      className="flex min-h-dvh bg-[var(--bg-canvas)] text-gray-100"
    >
      {/* Desktop & TV Left Sidebar */}
      <aside className="glass-nav hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 md:left-0 z-40 border-r border-white/10">
        <div className="flex h-16 items-center gap-3 px-5 border-b border-white/10">
          <Link
            to="/"
            data-focusable="true"
            className="flex items-center gap-2.5 rounded-lg px-1 py-1 text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
              <Film className="h-5 w-5" />
            </span>
            <div>
              <div className="text-base font-bold tracking-tight">CineStream</div>
              <div className="text-[11px] text-gray-400">影院 · 短剧</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                data-focusable="true"
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                      : 'text-gray-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          <button
            type="button"
            onClick={toggleTvMode}
            data-focusable="true"
            className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors ${
              tvMode
                ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/40'
                : 'bg-gray-800/70 text-gray-300 hover:bg-gray-800 border border-white/5'
            }`}
          >
            <span className="flex items-center gap-2">
              <Tv className="h-4 w-4" />
              TV 遥控器模式
            </span>
            <span className="rounded-full bg-black/30 px-2 py-0.5 text-[11px]">
              {tvMode ? '已开启' : '关闭'}
            </span>
          </button>

          <Link
            to={user?.is_login ? '/profile' : '/login'}
            data-focusable="true"
            className="flex items-center gap-2.5 rounded-xl bg-gray-800/50 px-3.5 py-2.5 text-xs text-gray-300 hover:bg-gray-800 border border-white/5"
          >
            <User className="h-4 w-4 text-indigo-400 shrink-0" />
            <span className="truncate">
              {user?.is_login ? user.nick_name || user.user_name : '登录 / 注册账号'}
            </span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col md:pl-60 min-w-0">
        {/* Mobile Top Bar (hidden on /feed for full-screen vertical immersion) */}
        {!isFeed && (
          <header className="glass-nav sticky top-0 z-30 flex items-center justify-between border-b border-white/10 px-4 py-2.5 pt-safe md:hidden">
            <Link to="/" className="flex items-center gap-2 text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
                <Film className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">CineStream</span>
            </Link>
            <div className="flex items-center gap-2">
              <Link
                to="/search"
                aria-label="搜索"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-800/80 text-gray-200 border border-white/10"
              >
                <Search className="h-4 w-4" />
              </Link>
              <Link
                to={user?.is_login ? '/profile' : '/login'}
                aria-label="个人中心"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-800/80 text-gray-200 border border-white/10"
              >
                <User className="h-4 w-4" />
              </Link>
            </div>
          </header>
        )}

        <main className={`flex-1 ${isFeed ? 'pb-[calc(4rem+var(--safe-bottom))] md:pb-0' : 'pb-20 md:pb-8'}`}>
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (Hongguo-style dark translucent bar on /feed) */}
        <nav
          className={`fixed inset-x-0 bottom-0 z-40 flex h-[calc(4rem+var(--safe-bottom))] items-start justify-around border-t pb-safe md:hidden ${
            isFeed
              ? 'bg-black/95 border-white/10 backdrop-blur-md'
              : 'glass-nav border-white/10'
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isTheaterTab = item.to === '/feed';
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                    isActive
                      ? isTheaterTab
                        ? 'text-rose-400'
                        : 'text-indigo-400'
                      : isFeed
                        ? 'text-white/60 hover:text-white/90'
                        : 'text-gray-400 hover:text-gray-200'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
