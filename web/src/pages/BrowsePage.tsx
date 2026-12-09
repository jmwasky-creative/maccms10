import { useEffect, useMemo, useRef, useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Film, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { api } from '@/api';
import { ApplePosterCard } from '@/components/apple/ApplePosterCard';
import { TitleCard } from '@/components/common/TitleCard';
import { useTvNavigation } from '@/hooks/useTvNavigation';
import { useAppStore } from '@/stores/useAppStore';
import type { NavType, VodListParams } from '@/types/cms';

type SortOption = {
  value: NonNullable<VodListParams['orderby']>;
  label: string;
};

const SORT_OPTIONS: SortOption[] = [
  { value: 'time', label: '最新更新' },
  { value: 'hits', label: '最多播放' },
  { value: 'score', label: '最高评分' },
];

const PAGE_SIZE = 24;

export function BrowsePage() {
  useTvNavigation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTypeId = Number(searchParams.get('type_id') || 0) || 0;
  const initialOrderBy = (searchParams.get('orderby') as VodListParams['orderby']) || 'time';

  const [typeId, setTypeId] = useState<number>(initialTypeId);
  const [selectedClass, setSelectedClass] = useState<string>(searchParams.get('class') || '');
  const [selectedArea, setSelectedArea] = useState<string>(searchParams.get('area') || '');
  const [selectedYear, setSelectedYear] = useState<string>(searchParams.get('year') || '');
  const [orderby, setOrderby] = useState<NonNullable<VodListParams['orderby']>>(
    SORT_OPTIONS.some((s) => s.value === initialOrderBy) ? initialOrderBy : 'time',
  );
  const [filtersOpen, setFiltersOpen] = useState(true);
  const skin = useAppStore((s) => s.skin);
  const appleLayout = useAppStore((s) => s.appleLayout);

  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Sync URL query params when filters change
  useEffect(() => {
    const next = new URLSearchParams();
    if (typeId > 0) next.set('type_id', String(typeId));
    if (selectedClass) next.set('class', selectedClass);
    if (selectedArea) next.set('area', selectedArea);
    if (selectedYear) next.set('year', selectedYear);
    if (orderby !== 'time') next.set('orderby', orderby);
    setSearchParams(next, { replace: true });
  }, [typeId, selectedClass, selectedArea, selectedYear, orderby, setSearchParams]);

  const { data: navTypes = [] } = useQuery({
    queryKey: ['browse', 'navTypes'],
    queryFn: () => api.getNavTypes({ mid: 1 }),
  });

  const parentCategories = useMemo(
    () => navTypes.filter((t: NavType) => t.type_pid === 0),
    [navTypes],
  );

  const { data: filterOptions } = useQuery({
    queryKey: ['browse', 'filterOptions', typeId],
    queryFn: () => api.getFilterOptions(typeId > 0 ? typeId : undefined),
  });

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ['browse', 'vodList', typeId, selectedClass, selectedArea, selectedYear, orderby],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      api.getVodList({
        type_id: typeId > 0 ? typeId : undefined,
        vod_class: selectedClass || undefined,
        vod_area: selectedArea || undefined,
        vod_year: selectedYear || undefined,
        orderby,
        offset: pageParam,
        limit: PAGE_SIZE,
      }),
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + p.rows.length, 0);
      if (loaded >= lastPage.total || lastPage.rows.length < PAGE_SIZE) {
        return undefined;
      }
      return loaded;
    },
  });

  // Infinite scroll observer
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchNextPage();
        }
      },
      { rootMargin: '300px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const allItems = useMemo(
    () => data?.pages.flatMap((p) => p.rows) ?? [],
    [data],
  );
  const totalCount = data?.pages[0]?.total ?? 0;

  const resetFilters = () => {
    setTypeId(0);
    setSelectedClass('');
    setSelectedArea('');
    setSelectedYear('');
    setOrderby('time');
  };

  const isApple = skin === 'apple';
  const radiusClass = appleLayout.buttonShape === 'pill' ? 'rounded-full' : 'rounded-xl';

  const renderChip = (
    label: string,
    active: boolean,
    onClick: () => void,
  ) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      data-focusable="true"
      className={
        isApple
          ? `shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              active
                ? 'bg-[#0071e3] text-white shadow-xs'
                : 'bg-white text-[#1d1d1f] border border-black/8 hover:bg-black/5'
            }`
          : `shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors border ${
              active
                ? 'bg-indigo-500 text-white border-indigo-400 shadow-sm shadow-indigo-500/30'
                : 'bg-gray-800/70 text-gray-300 border-white/10 hover:bg-gray-700/80 hover:text-white'
            }`
      }
    >
      {label}
    </button>
  );

  if (isApple) {
    return (
      <div className="bg-white text-[#1d1d1f] min-h-screen pb-16">
        <div className="mx-auto max-w-[1360px] px-5 py-10 md:px-8 space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#1d1d1f]">
              探索全部片库
            </h1>
            <p className="text-sm text-[#6e6e73]">共 {totalCount} 部符合条件的影视内容</p>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={resetFilters}
                data-focusable="true"
                className={`inline-flex items-center gap-1.5 bg-[#f5f5f7] px-4 py-2 text-xs font-medium text-[#1d1d1f] hover:bg-[#e8e8ed] ${radiusClass}`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置筛选
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen((v) => !v)}
                data-focusable="true"
                className={`inline-flex items-center gap-1.5 bg-[#f5f5f7] px-4 py-2 text-xs font-medium text-[#1d1d1f] hover:bg-[#e8e8ed] ${radiusClass}`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#0071e3]" />
                {filtersOpen ? '收起筛选' : '展开筛选'}
              </button>
            </div>
          </div>

          {filtersOpen && (
            <div className="rounded-3xl bg-[#f5f5f7] p-5 md:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-[#6e6e73]">频道</span>
                <div className="flex flex-wrap gap-2">
                  {renderChip('全部', typeId === 0, () => {
                    setTypeId(0);
                    setSelectedClass('');
                  })}
                  {parentCategories.map((cat) =>
                    renderChip(cat.type_name, typeId === cat.type_id, () => {
                      setTypeId(cat.type_id);
                      setSelectedClass('');
                    }),
                  )}
                </div>
              </div>

              {filterOptions && filterOptions.classes.length > 0 && (
                <div className="flex items-start gap-3">
                  <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-[#6e6e73]">类型</span>
                  <div className="flex flex-wrap gap-2">
                    {renderChip('全部', selectedClass === '', () => setSelectedClass(''))}
                    {filterOptions.classes.map((cls) =>
                      renderChip(cls, selectedClass === cls, () => setSelectedClass(cls)),
                    )}
                  </div>
                </div>
              )}

              {filterOptions && filterOptions.areas.length > 0 && (
                <div className="flex items-start gap-3">
                  <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-[#6e6e73]">地区</span>
                  <div className="flex flex-wrap gap-2">
                    {renderChip('全部', selectedArea === '', () => setSelectedArea(''))}
                    {filterOptions.areas.map((area) =>
                      renderChip(area, selectedArea === area, () => setSelectedArea(area)),
                    )}
                  </div>
                </div>
              )}

              {filterOptions && filterOptions.years.length > 0 && (
                <div className="flex items-start gap-3">
                  <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-[#6e6e73]">年份</span>
                  <div className="flex flex-wrap gap-2">
                    {renderChip('全部', selectedYear === '', () => setSelectedYear(''))}
                    {filterOptions.years.map((year) =>
                      renderChip(year, selectedYear === year, () => setSelectedYear(year)),
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 border-t border-black/8 pt-3.5">
                <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-[#6e6e73]">排序</span>
                <div className="flex flex-wrap gap-2">
                  {SORT_OPTIONS.map((opt) =>
                    renderChip(opt.label, orderby === opt.value, () => setOrderby(opt.value)),
                  )}
                </div>
              </div>
            </div>
          )}

          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="aspect-[2/3] rounded-2xl bg-[#f5f5f7] animate-pulse" />
              ))}
            </div>
          ) : allItems.length === 0 ? (
            <div className="rounded-3xl bg-[#f5f5f7] py-16 text-center space-y-3">
              <p className="text-base font-medium text-[#1d1d1f]">暂无符合条件的影片</p>
              <button
                type="button"
                onClick={resetFilters}
                data-focusable="true"
                className={`bg-[#0071e3] px-5 py-2 text-xs font-medium text-white hover:bg-[#0077ed] ${radiusClass}`}
              >
                清除筛选条件
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-5">
              {allItems.map((vod) => (
                <ApplePosterCard key={vod.vod_id} vod={vod} />
              ))}
            </div>
          )}

          <div ref={loadMoreRef} className="flex justify-center pt-4">
            {hasNextPage && (
              <button
                type="button"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
                data-focusable="true"
                className={`bg-[#f5f5f7] px-6 py-2.5 text-sm font-medium text-[#1d1d1f] hover:bg-[#e8e8ed] disabled:opacity-50 ${radiusClass}`}
              >
                {isFetchingNextPage ? '加载中...' : '加载更多'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 space-y-6 pb-14">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Film className="h-6 w-6 text-indigo-400" />
            片库筛选
          </h1>
          <p className="mt-0.5 text-xs text-gray-400">
            共 {totalCount} 部符合条件的影片
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetFilters}
            data-focusable="true"
            className="inline-flex items-center gap-1.5 rounded-lg bg-gray-800/80 px-3 py-1.5 text-xs font-medium text-gray-300 border border-white/10 hover:bg-gray-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置
          </button>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            data-focusable="true"
            className="inline-flex items-center gap-1.5 rounded-lg bg-gray-800/80 px-3 py-1.5 text-xs font-medium text-gray-200 border border-white/10 hover:bg-gray-700"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-400" />
            {filtersOpen ? '收起筛选' : '展开筛选'}
          </button>
        </div>
      </div>

      {/* Filter Panel */}
      {filtersOpen && (
        <div className="glass-panel rounded-2xl p-4 space-y-3.5">
          {/* Category */}
          <div className="flex items-start gap-3">
            <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-gray-400">
              频道
            </span>
            <div className="flex flex-wrap gap-2">
              {renderChip('全部', typeId === 0, () => {
                setTypeId(0);
                setSelectedClass('');
              })}
              {parentCategories.map((cat) =>
                renderChip(cat.type_name, typeId === cat.type_id, () => {
                  setTypeId(cat.type_id);
                  setSelectedClass('');
                }),
              )}
            </div>
          </div>

          {/* Class / Genre */}
          {filterOptions && filterOptions.classes.length > 0 && (
            <div className="flex items-start gap-3">
              <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-gray-400">
                类型
              </span>
              <div className="flex flex-wrap gap-2">
                {renderChip('全部', selectedClass === '', () => setSelectedClass(''))}
                {filterOptions.classes.map((cls) =>
                  renderChip(cls, selectedClass === cls, () => setSelectedClass(cls)),
                )}
              </div>
            </div>
          )}

          {/* Area */}
          {filterOptions && filterOptions.areas.length > 0 && (
            <div className="flex items-start gap-3">
              <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-gray-400">
                地区
              </span>
              <div className="flex flex-wrap gap-2">
                {renderChip('全部', selectedArea === '', () => setSelectedArea(''))}
                {filterOptions.areas.map((area) =>
                  renderChip(area, selectedArea === area, () => setSelectedArea(area)),
                )}
              </div>
            </div>
          )}

          {/* Year */}
          {filterOptions && filterOptions.years.length > 0 && (
            <div className="flex items-start gap-3">
              <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-gray-400">
                年份
              </span>
              <div className="flex flex-wrap gap-2">
                {renderChip('全部', selectedYear === '', () => setSelectedYear(''))}
                {filterOptions.years.map((year) =>
                  renderChip(year, selectedYear === year, () => setSelectedYear(year)),
                )}
              </div>
            </div>
          )}

          {/* Sort */}
          <div className="flex items-start gap-3 border-t border-white/10 pt-3">
            <span className="w-12 shrink-0 pt-1.5 text-xs font-semibold text-gray-400">
              排序
            </span>
            <div className="flex flex-wrap gap-2">
              {SORT_OPTIONS.map((opt) =>
                renderChip(opt.label, orderby === opt.value, () => setOrderby(opt.value)),
              )}
            </div>
          </div>
        </div>
      )}

      {/* Results Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[2/3] rounded-xl bg-gray-800/70 animate-pulse"
            />
          ))}
        </div>
      ) : allItems.length === 0 ? (
        <div className="glass-panel rounded-2xl py-16 text-center space-y-3">
          <p className="text-base font-medium text-gray-300">暂无符合条件的影片</p>
          <button
            type="button"
            onClick={resetFilters}
            data-focusable="true"
            className="rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
          >
            清除筛选条件
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {allItems.map((vod) => (
            <TitleCard key={vod.vod_id} vod={vod} />
          ))}
        </div>
      )}

      {/* Pagination / Load More */}
      <div ref={loadMoreRef} className="flex justify-center pt-4">
        {hasNextPage && (
          <button
            type="button"
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
            data-focusable="true"
            className="rounded-xl bg-gray-800 px-6 py-2.5 text-sm font-medium text-gray-200 border border-white/10 hover:bg-gray-700 disabled:opacity-50"
          >
            {isFetchingNextPage ? '加载中...' : '加载更多'}
          </button>
        )}
      </div>
    </div>
  );
}
