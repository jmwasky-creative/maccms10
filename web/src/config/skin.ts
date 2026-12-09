export const SKINS = ['default', 'gold', 'aurora', 'light', 'apple'] as const;
export type Skin = (typeof SKINS)[number];

export interface SkinMetaItem {
  id: Skin;
  label: string;
  description: string;
  swatches: [string, string, string];
}

export const SKIN_META: SkinMetaItem[] = [
  {
    id: 'default',
    label: '默认暗色 (Seerr)',
    description: '深蓝灰影院风 + 靛蓝强调',
    swatches: ['#111827', '#1f2937', '#6366f1'],
  },
  {
    id: 'gold',
    label: '鎏金暗夜',
    description: '暖黑黑曜石 + 琥珀鎏金',
    swatches: ['#0e0b09', '#1c1714', '#d9952b'],
  },
  {
    id: 'aurora',
    label: '极光青',
    description: '深海青灰 + 极光翡翠',
    swatches: ['#07151a', '#0f242b', '#14b8a6'],
  },
  {
    id: 'light',
    label: '白底靛蓝',
    description: '高对比浅色浏览 + 深色播放',
    swatches: ['#f9fafb', '#ffffff', '#6366f1'],
  },
  {
    id: 'apple',
    label: 'Apple 官网风',
    description: '纯白/柔灰/深黑交替展台 + 苹果极简排版',
    swatches: ['#ffffff', '#f5f5f7', '#0071e3'],
  },
];

export const SKIN_SESSION_KEY = 'seerr-skin';
export const SKIN_STORAGE_KEY = 'seerr_skin_pref';

export function isSkin(value: string | null | undefined): value is Skin {
  return !!value && (SKINS as readonly string[]).includes(value);
}

export interface ResolveSkinParams {
  queryTheme?: string | null;
  sessionTheme?: string | null;
  storedTheme?: string | null;
  envTheme?: string | null;
}

export function resolveSkin({
  queryTheme,
  sessionTheme,
  storedTheme,
  envTheme,
}: ResolveSkinParams): Skin {
  if (isSkin(queryTheme)) return queryTheme;
  if (isSkin(sessionTheme)) return sessionTheme;
  if (isSkin(storedTheme)) return storedTheme;
  if (isSkin(envTheme)) return envTheme;
  return 'default';
}

export interface ResolveRemoteSkinParams {
  queryTheme?: string | null;
  sessionTheme?: string | null;
  storedTheme?: string | null;
  remoteDefaultSkin?: string | null;
  allowUserSkin?: boolean;
  envTheme?: string | null;
}

export function resolveRemoteSkin({
  queryTheme,
  sessionTheme,
  storedTheme,
  remoteDefaultSkin,
  allowUserSkin = true,
  envTheme,
}: ResolveRemoteSkinParams): Skin {
  if (isSkin(queryTheme)) return queryTheme;
  if (isSkin(sessionTheme)) return sessionTheme;
  if (!allowUserSkin) {
    if (isSkin(remoteDefaultSkin)) return remoteDefaultSkin;
    if (isSkin(envTheme)) return envTheme;
    return 'default';
  }
  if (isSkin(storedTheme)) return storedTheme;
  if (isSkin(remoteDefaultSkin)) return remoteDefaultSkin;
  if (isSkin(envTheme)) return envTheme;
  return 'default';
}

export function applySkinToDom(skin: Skin): void {
  if (typeof document === 'undefined') return;
  if (skin === 'default') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = skin;
  }
}

export function initSkin(): Skin {
  if (typeof window === 'undefined') return 'default';

  let queryTheme: string | null = null;
  try {
    queryTheme = new URLSearchParams(window.location.search).get('theme');
    if (isSkin(queryTheme)) {
      window.sessionStorage.setItem(SKIN_SESSION_KEY, queryTheme);
    }
  } catch {
    // ignore storage/search errors
  }

  let sessionTheme: string | null = null;
  let storedTheme: string | null = null;
  try {
    sessionTheme = window.sessionStorage.getItem(SKIN_SESSION_KEY);
    storedTheme = window.localStorage.getItem(SKIN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }

  let envTheme: string | undefined;
  try {
    envTheme = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_SKIN;
  } catch {
    envTheme = undefined;
  }

  const skin = resolveSkin({
    queryTheme,
    sessionTheme,
    storedTheme,
    envTheme,
  });
  applySkinToDom(skin);
  return skin;
}

export function persistSkin(skin: Skin): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SKIN_STORAGE_KEY, skin);
      // Clear tab preview override so explicit user selection takes effect immediately
      window.sessionStorage.removeItem(SKIN_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
  }
  applySkinToDom(skin);
}
