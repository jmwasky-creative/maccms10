import { cmsApi } from '@/api/cmsApi';
import { mockApi } from '@/api/mockApi';
import { youtubeApi } from '@/api/youtubeApi';
import type { CmsClient } from '@/types/cms';

export type DataMode = 'mock' | 'cms' | 'youtube';

function resolveDataMode(): DataMode {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('source');
    if (param === 'youtube' || param === 'mock' || param === 'cms') {
      return param;
    }
  }
  const envMode = import.meta.env.VITE_DATA_MODE;
  if (envMode === 'cms' || envMode === 'mock' || envMode === 'youtube') {
    return envMode;
  }
  return 'youtube';
}

export const DATA_MODE: DataMode = resolveDataMode();

export const SHORT_DRAMA_TYPE_IDS: number[] = (
  import.meta.env.VITE_SHORT_DRAMA_TYPE_IDS || '5'
)
  .split(',')
  .map((id: string) => Number(id.trim()))
  .filter((n: number) => Number.isFinite(n) && n > 0);

export const api: CmsClient =
  DATA_MODE === 'cms' ? cmsApi : DATA_MODE === 'youtube' ? youtubeApi : mockApi;

export function isShortDramaVod(typeId?: number, typeId1?: number): boolean {
  if (typeId && SHORT_DRAMA_TYPE_IDS.includes(typeId)) return true;
  if (typeId1 && SHORT_DRAMA_TYPE_IDS.includes(typeId1)) return true;
  return false;
}
