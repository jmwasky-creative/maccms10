import { create } from 'zustand';
import { api } from '@/api';
import {
  createApplePreset,
  loadAppleLayoutConfig,
  sanitizeAppleLayoutConfig,
  saveAppleLayoutConfig,
  type AppleLayoutConfig,
  type ApplePresetName,
} from '@/config/appleLayoutConfig';
import {
  applySkinToDom,
  initSkin,
  persistSkin,
  resolveRemoteSkin,
  SKIN_SESSION_KEY,
  SKIN_STORAGE_KEY,
  type Skin,
} from '@/config/skin';
import type { UserInfo, VodItem, WatchProgress } from '@/types/cms';

declare global {
  interface Window {
    __TV_MODE__?: boolean;
  }
}

const KEY_TV_MODE = 'seerr_tv_mode';
const KEY_SOUND_UNLOCKED = 'seerr_sound_unlocked';
const KEY_LOCAL_PROGRESS = 'seerr_local_progress';
const KEY_LOCAL_FAVS = 'seerr_local_favs';
const KEY_RECENT_SEARCHES = 'seerr_recent_searches';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function detectInitialTvMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  const tvParam = params.get('tv');
  if (tvParam === '1' || tvParam === 'true') {
    writeStorage(KEY_TV_MODE, true);
    return true;
  }
  if (tvParam === '0' || tvParam === 'false') {
    writeStorage(KEY_TV_MODE, false);
    return false;
  }
  if (window.__TV_MODE__ === true) return true;
  return readStorage<boolean>(KEY_TV_MODE, false);
}

function applyTvBodyClass(enabled: boolean): void {
  if (typeof document !== 'undefined') {
    document.body.classList.toggle('tv-mode', enabled);
  }
}

export interface AppState {
  tvMode: boolean;
  setTvMode: (enabled: boolean) => void;
  toggleTvMode: () => void;

  soundUnlocked: boolean;
  unlockSound: () => void;

  user: UserInfo | null;
  authChecked: boolean;
  setUser: (user: UserInfo | null) => void;
  refreshUser: () => Promise<UserInfo>;
  logout: () => Promise<void>;

  localProgress: Record<number, WatchProgress>;
  upsertLocalProgress: (progress: WatchProgress) => void;
  removeLocalProgress: (vodId: number) => void;
  syncLocalProgressToCloud: () => Promise<void>;

  localFavorites: Record<number, VodItem>;
  toggleLocalFavorite: (vod: VodItem) => boolean;
  isLocalFavorite: (vodId: number) => boolean;

  recentSearches: string[];
  addRecentSearch: (keyword: string) => void;
  removeRecentSearch: (keyword: string) => void;
  clearRecentSearches: () => void;

  skin: Skin;
  setSkin: (skin: Skin) => void;
  allowUserSkin: boolean;
  hydrateWebAppConfig: () => Promise<void>;

  appleLayout: AppleLayoutConfig;
  layoutDrawerOpen: boolean;
  setLayoutDrawerOpen: (open: boolean) => void;
  updateAppleLayout: (updater: (prev: AppleLayoutConfig) => AppleLayoutConfig) => void;
  applyApplePreset: (preset: ApplePresetName) => void;
  importAppleLayoutJson: (rawJson: string) => boolean;
  resetAppleLayout: () => void;
}

const initialTvMode = detectInitialTvMode();
applyTvBodyClass(initialTvMode);
const initialSkin = initSkin();
const initialAppleLayout = loadAppleLayoutConfig(import.meta.env.VITE_APPLE_LAYOUT_PRESET);

export const useAppStore = create<AppState>((set, get) => ({
  tvMode: initialTvMode,
  setTvMode: (enabled) => {
    writeStorage(KEY_TV_MODE, enabled);
    applyTvBodyClass(enabled);
    set({ tvMode: enabled });
  },
  toggleTvMode: () => {
    const next = !get().tvMode;
    get().setTvMode(next);
  },

  soundUnlocked:
    typeof window !== 'undefined' ? readStorage<boolean>(KEY_SOUND_UNLOCKED, false) : false,
  unlockSound: () => {
    writeStorage(KEY_SOUND_UNLOCKED, true);
    set({ soundUnlocked: true });
  },

  user: null,
  authChecked: false,
  setUser: (user) => set({ user, authChecked: true }),
  refreshUser: async () => {
    try {
      const me = await api.getMe();
      set({ user: me, authChecked: true });
      return me;
    } catch {
      const guest: UserInfo = {
        is_login: 0,
        user_id: 0,
        user_name: '',
        nick_name: '',
        group_id: 0,
        group_name: '',
        points: 0,
        user_portrait: '',
        vip_expire_time: 0,
      };
      set({ user: guest, authChecked: true });
      return guest;
    }
  },
  logout: async () => {
    await api.logout();
    set({
      user: {
        is_login: 0,
        user_id: 0,
        user_name: '',
        nick_name: '',
        group_id: 0,
        group_name: '',
        points: 0,
        user_portrait: '',
        vip_expire_time: 0,
      },
      authChecked: true,
    });
  },

  localProgress:
    typeof window !== 'undefined'
      ? readStorage<Record<number, WatchProgress>>(KEY_LOCAL_PROGRESS, {})
      : {},
  upsertLocalProgress: (progress) => {
    const percent =
      progress.duration > 0
        ? Math.min(100, Math.round((progress.point / progress.duration) * 100))
        : progress.percent ?? 0;
    const nextMap = {
      ...get().localProgress,
      [progress.vod_id]: {
        ...progress,
        percent,
        finished: percent >= 95,
        time: progress.time ?? Math.floor(Date.now() / 1000),
      },
    };
    writeStorage(KEY_LOCAL_PROGRESS, nextMap);
    set({ localProgress: nextMap });
  },
  removeLocalProgress: (vodId) => {
    const nextMap = { ...get().localProgress };
    delete nextMap[vodId];
    writeStorage(KEY_LOCAL_PROGRESS, nextMap);
    set({ localProgress: nextMap });
  },
  syncLocalProgressToCloud: async () => {
    const entries = Object.values(get().localProgress);
    if (entries.length === 0) return;
    try {
      await api.mergeProgress(
        entries.map(({ vod_id, sid, nid, point, duration }) => ({
          vod_id,
          sid,
          nid,
          point,
          duration,
        })),
      );
    } catch {
      // keep local copy if merge fails
    }
  },

  localFavorites:
    typeof window !== 'undefined'
      ? readStorage<Record<number, VodItem>>(KEY_LOCAL_FAVS, {})
      : {},
  toggleLocalFavorite: (vod) => {
    const current = { ...get().localFavorites };
    const exists = Boolean(current[vod.vod_id]);
    if (exists) {
      delete current[vod.vod_id];
    } else {
      current[vod.vod_id] = vod;
    }
    writeStorage(KEY_LOCAL_FAVS, current);
    set({ localFavorites: current });
    return !exists;
  },
  isLocalFavorite: (vodId) => Boolean(get().localFavorites[vodId]),

  recentSearches:
    typeof window !== 'undefined'
      ? readStorage<string[]>(KEY_RECENT_SEARCHES, [])
      : [],
  addRecentSearch: (keyword) => {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    const next = [trimmed, ...get().recentSearches.filter((k) => k !== trimmed)].slice(0, 12);
    writeStorage(KEY_RECENT_SEARCHES, next);
    set({ recentSearches: next });
  },
  removeRecentSearch: (keyword) => {
    const next = get().recentSearches.filter((k) => k !== keyword);
    writeStorage(KEY_RECENT_SEARCHES, next);
    set({ recentSearches: next });
  },
  clearRecentSearches: () => {
    writeStorage(KEY_RECENT_SEARCHES, []);
    set({ recentSearches: [] });
  },

  skin: initialSkin,
  setSkin: (skin) => {
    persistSkin(skin);
    set({ skin });
  },
  allowUserSkin: true,
  hydrateWebAppConfig: async () => {
    try {
      const remote = await api.getWebAppConfig();
      if (!remote) return;

      const allowUserSkin = remote.allow_user_skin !== false;
      let queryTheme: string | null = null;
      let sessionTheme: string | null = null;
      let storedTheme: string | null = null;
      if (typeof window !== 'undefined') {
        try {
          queryTheme = new URLSearchParams(window.location.search).get('theme');
          sessionTheme = window.sessionStorage.getItem(SKIN_SESSION_KEY);
          storedTheme = window.localStorage.getItem(SKIN_STORAGE_KEY);
        } catch {
          // ignore storage errors
        }
      }

      const nextSkin = resolveRemoteSkin({
        queryTheme,
        sessionTheme,
        storedTheme,
        remoteDefaultSkin: remote.default_skin,
        allowUserSkin,
        envTheme: import.meta.env.VITE_SKIN,
      });
      applySkinToDom(nextSkin);

      const nextLayout = remote.apple_layout
        ? sanitizeAppleLayoutConfig(remote.apple_layout)
        : get().appleLayout;

      set({
        allowUserSkin,
        skin: nextSkin,
        appleLayout: nextLayout,
      });
    } catch {
      // keep local defaults when config endpoint is unreachable
    }
  },

  appleLayout: initialAppleLayout,
  layoutDrawerOpen: false,
  setLayoutDrawerOpen: (open) => set({ layoutDrawerOpen: open }),
  updateAppleLayout: (updater) => {
    const next = sanitizeAppleLayoutConfig(updater(get().appleLayout));
    saveAppleLayoutConfig(next);
    set({ appleLayout: next });
  },
  applyApplePreset: (preset) => {
    const next = createApplePreset(preset);
    saveAppleLayoutConfig(next);
    set({ appleLayout: next });
  },
  importAppleLayoutJson: (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson);
      const next = sanitizeAppleLayoutConfig(parsed);
      saveAppleLayoutConfig(next);
      set({ appleLayout: next });
      return true;
    } catch {
      return false;
    }
  },
  resetAppleLayout: () => {
    const envPreset = import.meta.env.VITE_APPLE_LAYOUT_PRESET;
    const preset: ApplePresetName =
      envPreset === 'tv-plus' || envPreset === 'compact' ? envPreset : 'editorial';
    const next = createApplePreset(preset);
    saveAppleLayoutConfig(next);
    set({ appleLayout: next });
  },
}));
