import { type FormEvent, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, Search, Trash2, X } from 'lucide-react';
import { api } from '@/api';
import { ApplePosterCard } from '@/components/apple/ApplePosterCard';
import { TitleCard } from '@/components/common/TitleCard';
import { useTvNavigation } from '@/hooks/useTvNavigation';
import { useAppStore } from '@/stores/useAppStore';

export function SearchPage() {
  useTvNavigation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') || searchParams.get('wd') || '';
  const [inputValue, setInputValue] = useState(initialQuery);
  const [debouncedInput, setDebouncedInput] = useState(initialQuery);
  const [submittedQuery, setSubmittedQuery] = useState(initialQuery);
  const [showSuggest, setShowSuggest] = useState(false);

  const recentSearches = useAppStore((s) => s.recentSearches);
  const addRecentSearch = useAppStore((s) => s.addRecentSearch);
  const removeRecentSearch = useAppStore((s) => s.removeRecentSearch);
  const clearRecentSearches = useAppStore((s) => s.clearRecentSearches);
  const skin = useAppStore((s) => s.skin);
  const appleLayout = useAppStore((s) => s.appleLayout);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedInput(inputValue.trim());
    }, 260);
    return () => window.clearTimeout(timer);
  }, [inputValue]);

  const { data: suggestions = [] } = useQuery({
    queryKey: ['search', 'suggest', debouncedInput],
    queryFn: () => api.getSuggest(debouncedInput, 8),
    enabled: debouncedInput.length >= 1 && showSuggest,
  });

  const { data: searchResult, isLoading: resultsLoading } = useQuery({
    queryKey: ['search', 'results', submittedQuery],
    queryFn: () =>
      api.getVodList({
        vod_name: submittedQuery,
        limit: 36,
        orderby: 'hits',
      }),
    enabled: submittedQuery.length > 0,
  });

  const executeSearch = (keyword: string) => {
    const trimmed = keyword.trim();
    if (!trimmed) return;
    setInputValue(trimmed);
    setSubmittedQuery(trimmed);
    setShowSuggest(false);
    addRecentSearch(trimmed);
    setSearchParams({ q: trimmed }, { replace: true });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    executeSearch(inputValue);
  };

  const clearInput = () => {
    setInputValue('');
    setDebouncedInput('');
    setSubmittedQuery('');
    setShowSuggest(false);
    setSearchParams({}, { replace: true });
  };

  const results = searchResult?.rows ?? [];

  if (skin === 'apple') {
    const radiusClass = appleLayout.buttonShape === 'pill' ? 'rounded-full' : 'rounded-xl';
    return (
      <div className="bg-white text-[#1d1d1f] min-h-screen pb-16">
        <div className="mx-auto max-w-[1100px] px-5 py-10 md:px-8 space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#1d1d1f]">
              搜索片库
            </h1>
            <p className="text-sm text-[#6e6e73]">查找电影、剧集、短剧与演职员</p>
          </div>

          <div className="relative mx-auto max-w-2xl">
            <form onSubmit={handleSubmit} className="relative flex items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e6e73]" />
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    setShowSuggest(true);
                  }}
                  onFocus={() => setShowSuggest(true)}
                  placeholder="搜索电影、剧集、短剧、演员..."
                  data-focusable="true"
                  className="w-full rounded-full bg-[#f5f5f7] border border-black/8 pl-11 pr-10 py-3 text-sm sm:text-base text-[#1d1d1f] placeholder-[#86868b] focus:bg-white focus:border-[#0071e3] focus:outline-none focus:ring-4 focus:ring-[#0071e3]/15 transition-all"
                />
                {inputValue && (
                  <button
                    type="button"
                    onClick={clearInput}
                    aria-label="清空搜索"
                    data-focusable="true"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6e6e73] hover:bg-black/5 hover:text-[#1d1d1f]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                data-focusable="true"
                className={`shrink-0 bg-[#0071e3] px-6 py-3 text-sm font-medium text-white hover:bg-[#0077ed] transition-colors ${radiusClass}`}
              >
                搜索
              </button>
            </form>

            {showSuggest && debouncedInput.length >= 1 && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-3xl bg-white/95 shadow-2xl border border-black/10 backdrop-blur-xl">
                <ul className="divide-y divide-black/5">
                  {suggestions.map((item, idx) => {
                    const targetId = item.vod_id ?? item.id;
                    return (
                      <li key={`${targetId ?? item.name}-${idx}`}>
                        <button
                          type="button"
                          data-focusable="true"
                          onClick={() => {
                            if (targetId) {
                              addRecentSearch(item.name);
                              setShowSuggest(false);
                              navigate(`/vod/${targetId}`);
                            } else {
                              executeSearch(item.name);
                            }
                          }}
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#f5f5f7] transition-colors"
                        >
                          {item.pic ? (
                            <img
                              src={item.pic}
                              alt={item.name}
                              className="h-10 w-7 shrink-0 rounded-md object-cover bg-[#e8e8ed]"
                            />
                          ) : (
                            <Search className="h-4 w-4 shrink-0 text-[#6e6e73]" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#1d1d1f]">
                              {item.name}
                            </p>
                            {item.sub && (
                              <p className="truncate text-xs text-[#6e6e73]">{item.sub}</p>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {recentSearches.length > 0 && (
            <section className="mx-auto max-w-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73] flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  最近搜索
                </h2>
                <button
                  type="button"
                  onClick={clearRecentSearches}
                  data-focusable="true"
                  className="inline-flex items-center gap-1 text-xs text-[#0071e3] hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  清空
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((kw) => (
                  <div
                    key={kw}
                    className="inline-flex items-center rounded-full bg-[#f5f5f7] text-xs text-[#1d1d1f] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => executeSearch(kw)}
                      data-focusable="true"
                      className="px-3.5 py-1.5 hover:bg-[#e8e8ed] transition-colors"
                    >
                      {kw}
                    </button>
                    <button
                      type="button"
                      aria-label={`移除 ${kw}`}
                      onClick={() => removeRecentSearch(kw)}
                      data-focusable="true"
                      className="pr-2.5 py-1.5 text-[#6e6e73] hover:text-[#1d1d1f]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {submittedQuery ? (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#1d1d1f]">
                  “{submittedQuery}” 的搜索结果
                </h2>
                {!resultsLoading && (
                  <span className="text-xs text-[#6e6e73]">
                    共 {searchResult?.total ?? results.length} 部
                  </span>
                )}
              </div>

              {resultsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="aspect-[2/3] rounded-2xl bg-[#f5f5f7] animate-pulse" />
                  ))}
                </div>
              ) : results.length === 0 ? (
                <div className="rounded-3xl bg-[#f5f5f7] py-16 text-center space-y-2">
                  <p className="text-base font-medium text-[#1d1d1f]">未找到相关影片</p>
                  <p className="text-xs text-[#6e6e73]">请尝试更换关键词或减少字数</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                  {results.map((vod) => (
                    <ApplePosterCard key={vod.vod_id} vod={vod} />
                  ))}
                </div>
              )}
            </section>
          ) : (
            <div className="rounded-3xl bg-[#f5f5f7] py-16 text-center space-y-2">
              <Search className="mx-auto h-9 w-9 text-[#86868b]" />
              <p className="text-sm text-[#6e6e73]">输入片名、剧集或演员名开始搜索</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 space-y-6 pb-14">
      {/* Search Bar */}
      <div className="relative">
        <form onSubmit={handleSubmit} className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setShowSuggest(true);
              }}
              onFocus={() => setShowSuggest(true)}
              placeholder="搜索电影、剧集、短剧、演员..."
              data-focusable="true"
              className="w-full rounded-2xl bg-gray-800/90 border border-white/15 pl-12 pr-10 py-3.5 text-sm sm:text-base text-white placeholder-gray-400 focus:border-indigo-400 focus:outline-none"
            />
            {inputValue && (
              <button
                type="button"
                onClick={clearInput}
                aria-label="清空搜索"
                data-focusable="true"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            data-focusable="true"
            className="shrink-0 rounded-2xl bg-indigo-500 px-5 py-3.5 text-sm font-semibold text-white hover:bg-indigo-400 transition-colors"
          >
            搜索
          </button>
        </form>

        {/* Autocomplete Dropdown */}
        {showSuggest && debouncedInput.length >= 1 && suggestions.length > 0 && (
          <div className="glass-panel absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl shadow-2xl">
            <ul className="divide-y divide-white/5">
              {suggestions.map((item, idx) => {
                const targetId = item.vod_id ?? item.id;
                return (
                  <li key={`${targetId ?? item.name}-${idx}`}>
                    <button
                      type="button"
                      data-focusable="true"
                      onClick={() => {
                        if (targetId) {
                          addRecentSearch(item.name);
                          setShowSuggest(false);
                          navigate(`/vod/${targetId}`);
                        } else {
                          executeSearch(item.name);
                        }
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-white/10 transition-colors"
                    >
                      {item.pic ? (
                        <img
                          src={item.pic}
                          alt={item.name}
                          className="h-10 w-7 shrink-0 rounded object-cover bg-gray-900"
                        />
                      ) : (
                        <Search className="h-4 w-4 shrink-0 text-gray-400" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">
                          {item.name}
                        </p>
                        {item.sub && (
                          <p className="truncate text-xs text-gray-400">{item.sub}</p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Recent Searches */}
      {recentSearches.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-300 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-gray-400" />
              最近搜索
            </h2>
            <button
              type="button"
              onClick={clearRecentSearches}
              data-focusable="true"
              className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200"
            >
              <Trash2 className="h-3.5 w-3.5" />
              清空
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((kw) => (
              <div
                key={kw}
                className="inline-flex items-center rounded-xl bg-gray-800/80 border border-white/10 text-xs text-gray-200 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => executeSearch(kw)}
                  data-focusable="true"
                  className="px-3 py-1.5 hover:bg-white/10 transition-colors"
                >
                  {kw}
                </button>
                <button
                  type="button"
                  aria-label={`移除 ${kw}`}
                  onClick={() => removeRecentSearch(kw)}
                  data-focusable="true"
                  className="px-1.5 py-1.5 text-gray-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search Results */}
      {submittedQuery ? (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              “{submittedQuery}” 的搜索结果
            </h2>
            {!resultsLoading && (
              <span className="text-xs text-gray-400">
                共 {searchResult?.total ?? results.length} 部
              </span>
            )}
          </div>

          {resultsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[2/3] rounded-xl bg-gray-800/70 animate-pulse"
                />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div className="glass-panel rounded-2xl py-16 text-center space-y-2">
              <p className="text-base font-medium text-gray-300">未找到相关影片</p>
              <p className="text-xs text-gray-500">请尝试更换关键词或减少字数</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {results.map((vod) => (
                <TitleCard key={vod.vod_id} vod={vod} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="glass-panel rounded-2xl py-16 text-center space-y-2">
          <Search className="mx-auto h-10 w-10 text-gray-500" />
          <p className="text-sm text-gray-400">输入片名、剧集或演员名开始搜索</p>
        </div>
      )}
    </div>
  );
}
