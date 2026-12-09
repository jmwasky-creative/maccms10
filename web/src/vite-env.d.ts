/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATA_MODE?: 'mock' | 'cms';
  readonly VITE_CMS_API_BASE?: string;
  readonly VITE_CMS_PROXY_TARGET?: string;
  readonly VITE_BASE_PATH?: string;
  readonly VITE_SHORT_DRAMA_TYPE_IDS?: string;
  readonly VITE_SKIN?: 'default' | 'gold' | 'aurora' | 'light';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
