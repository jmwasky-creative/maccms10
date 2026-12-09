import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  APPLE_PRESET_META,
  exportAppleLayoutJson,
  HOME_SECTION_LABELS,
  moveArrayItem,
  type AppleButtonShape,
  type AppleHeroAlign,
  type AppleNavPosition,
  type AppleQuickDockPosition,
} from '@/config/appleLayoutConfig';
import { useAppStore } from '@/stores/useAppStore';

export function AppleLayoutCustomizer() {
  const open = useAppStore((s) => s.layoutDrawerOpen);
  const setOpen = useAppStore((s) => s.setLayoutDrawerOpen);
  const appleLayout = useAppStore((s) => s.appleLayout);
  const updateAppleLayout = useAppStore((s) => s.updateAppleLayout);
  const applyApplePreset = useAppStore((s) => s.applyApplePreset);
  const resetAppleLayout = useAppStore((s) => s.resetAppleLayout);

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, setOpen]);

  if (!open) return null;

  const handleCopyJson = async () => {
    const json = exportAppleLayoutJson(appleLayout);
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-xs"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="自定义苹果风格按钮与布局"
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#fbfbfd]/95 text-[#1d1d1f] shadow-2xl backdrop-blur-2xl border-l border-black/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0071e3]/10 text-[#0071e3]">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight text-[#1d1d1f]">
                自定义按钮与布局
              </h2>
              <p className="text-[11px] text-[#6e6e73]">
                实时生效并自动保存在本地浏览器
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            data-focusable="true"
            aria-label="关闭布局面板"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/5 text-[#1d1d1f] hover:bg-black/10 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Controls */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 text-sm">
          {/* 1. Presets */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
              官方预设模板
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {APPLE_PRESET_META.map((item) => {
                const active = appleLayout.preset === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-focusable="true"
                    onClick={() => applyApplePreset(item.id)}
                    className={`rounded-2xl border p-2.5 text-left transition-all ${
                      active
                        ? 'border-[#0071e3] bg-[#0071e3]/8 text-[#0071e3] shadow-xs'
                        : 'border-black/10 bg-white text-[#1d1d1f] hover:border-black/25'
                    }`}
                  >
                    <div className="text-xs font-semibold">{item.label}</div>
                    <div className="mt-0.5 text-[10px] leading-snug text-[#6e6e73]">
                      {item.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Nav Position */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
              桌面导航栏位置
            </h3>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#e8e8ed]/70 p-1">
              {(
                [
                  { id: 'top', label: '顶部居中' },
                  { id: 'top-left', label: '顶部靠左' },
                  { id: 'dock', label: '底部 Dock' },
                ] as Array<{ id: AppleNavPosition; label: string }>
              ).map((opt) => {
                const active = appleLayout.navPosition === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-focusable="true"
                    onClick={() =>
                      updateAppleLayout((prev) => ({ ...prev, navPosition: opt.id }))
                    }
                    className={`rounded-xl py-1.5 text-xs font-medium transition-all ${
                      active
                        ? 'bg-white text-[#1d1d1f] shadow-xs'
                        : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Nav Buttons */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
              导航栏按钮（开关 / 文案 / 排序）
            </h3>
            <div className="space-y-2">
              {appleLayout.navItems.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-2xl border border-black/8 bg-white px-3 py-2"
                >
                  <button
                    type="button"
                    data-focusable="true"
                    aria-label={`切换 ${item.label} 显示`}
                    onClick={() =>
                      updateAppleLayout((prev) => ({
                        ...prev,
                        navItems: prev.navItems.map((n) =>
                          n.id === item.id ? { ...n, visible: !n.visible } : n,
                        ),
                      }))
                    }
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                      item.visible
                        ? 'bg-[#0071e3]/12 text-[#0071e3]'
                        : 'bg-black/5 text-[#86868b]'
                    }`}
                  >
                    {item.visible ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <input
                    type="text"
                    value={item.label}
                    maxLength={12}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateAppleLayout((prev) => ({
                        ...prev,
                        navItems: prev.navItems.map((n) =>
                          n.id === item.id ? { ...n, label: val || n.label } : n,
                        ),
                      }));
                    }}
                    className="min-w-0 flex-1 rounded-lg bg-[#f5f5f7] px-2.5 py-1 text-xs font-medium text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/40"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      data-focusable="true"
                      onClick={() =>
                        updateAppleLayout((prev) => ({
                          ...prev,
                          navItems: moveArrayItem(prev.navItems, idx, -1),
                        }))
                      }
                      aria-label="上移"
                      className="rounded-lg p-1 text-[#6e6e73] hover:bg-black/5 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === appleLayout.navItems.length - 1}
                      data-focusable="true"
                      onClick={() =>
                        updateAppleLayout((prev) => ({
                          ...prev,
                          navItems: moveArrayItem(prev.navItems, idx, 1),
                        }))
                      }
                      aria-label="下移"
                      className="rounded-lg p-1 text-[#6e6e73] hover:bg-black/5 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Hero Buttons & Alignment */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
              Hero 主展台按钮布局
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-[#e8e8ed]/70 p-1 flex">
                {(
                  [
                    { id: 'center', label: '居中对齐' },
                    { id: 'left', label: '左对齐' },
                  ] as Array<{ id: AppleHeroAlign; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-focusable="true"
                    onClick={() =>
                      updateAppleLayout((prev) => ({ ...prev, heroAlign: opt.id }))
                    }
                    className={`flex-1 rounded-xl py-1.5 text-xs font-medium transition-all ${
                      appleLayout.heroAlign === opt.id
                        ? 'bg-white text-[#1d1d1f] shadow-xs'
                        : 'text-[#6e6e73]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl bg-[#e8e8ed]/70 p-1 flex">
                {(
                  [
                    { id: 'pill', label: '全圆角胶囊' },
                    { id: 'rounded', label: '圆角矩形' },
                  ] as Array<{ id: AppleButtonShape; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-focusable="true"
                    onClick={() =>
                      updateAppleLayout((prev) => ({ ...prev, buttonShape: opt.id }))
                    }
                    className={`flex-1 rounded-xl py-1.5 text-xs font-medium transition-all ${
                      appleLayout.buttonShape === opt.id
                        ? 'bg-white text-[#1d1d1f] shadow-xs'
                        : 'text-[#6e6e73]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {appleLayout.heroButtons.map((btn, idx) => (
                <div
                  key={btn.id}
                  className="flex items-center gap-2 rounded-2xl border border-black/8 bg-white px-3 py-2"
                >
                  <button
                    type="button"
                    data-focusable="true"
                    onClick={() =>
                      updateAppleLayout((prev) => ({
                        ...prev,
                        heroButtons: prev.heroButtons.map((b) =>
                          b.id === btn.id ? { ...b, visible: !b.visible } : b,
                        ),
                      }))
                    }
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      btn.visible
                        ? 'bg-[#0071e3]/12 text-[#0071e3]'
                        : 'bg-black/5 text-[#86868b]'
                    }`}
                  >
                    {btn.visible ? (
                      <Eye className="h-3.5 w-3.5" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <input
                    type="text"
                    value={btn.label}
                    maxLength={14}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateAppleLayout((prev) => ({
                        ...prev,
                        heroButtons: prev.heroButtons.map((b) =>
                          b.id === btn.id ? { ...b, label: val || b.label } : b,
                        ),
                      }));
                    }}
                    className="min-w-0 flex-1 rounded-lg bg-[#f5f5f7] px-2.5 py-1 text-xs font-medium text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/40"
                  />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      data-focusable="true"
                      onClick={() =>
                        updateAppleLayout((prev) => ({
                          ...prev,
                          heroButtons: moveArrayItem(prev.heroButtons, idx, -1),
                        }))
                      }
                      className="rounded-lg p-1 text-[#6e6e73] hover:bg-black/5 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === appleLayout.heroButtons.length - 1}
                      data-focusable="true"
                      onClick={() =>
                        updateAppleLayout((prev) => ({
                          ...prev,
                          heroButtons: moveArrayItem(prev.heroButtons, idx, 1),
                        }))
                      }
                      className="rounded-lg p-1 text-[#6e6e73] hover:bg-black/5 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 5. Quick Dock */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
              快捷入口按钮区
            </h3>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#e8e8ed]/70 p-1">
              {(
                [
                  { id: 'hero-bottom', label: 'Hero 下方' },
                  { id: 'floating-bottom', label: '底部悬浮' },
                  { id: 'hidden', label: '隐藏' },
                ] as Array<{ id: AppleQuickDockPosition; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-focusable="true"
                  onClick={() =>
                    updateAppleLayout((prev) => ({ ...prev, quickDockPosition: opt.id }))
                  }
                  className={`rounded-xl py-1.5 text-xs font-medium transition-all ${
                    appleLayout.quickDockPosition === opt.id
                      ? 'bg-white text-[#1d1d1f] shadow-xs'
                      : 'text-[#6e6e73]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {appleLayout.quickActions.map((qa) => (
                <button
                  key={qa.id}
                  type="button"
                  data-focusable="true"
                  onClick={() =>
                    updateAppleLayout((prev) => ({
                      ...prev,
                      quickActions: prev.quickActions.map((q) =>
                        q.id === qa.id ? { ...q, visible: !q.visible } : q,
                      ),
                    }))
                  }
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    qa.visible
                      ? 'border-[#0071e3]/40 bg-[#0071e3]/8 text-[#0071e3]'
                      : 'border-black/10 bg-white text-[#86868b]'
                  }`}
                >
                  <span className="truncate">{qa.label}</span>
                  {qa.visible ? (
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* 6. Home Section Order */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6e6e73]">
              首页模块编排顺序
            </h3>
            <div className="space-y-1.5">
              {appleLayout.homeSections.map((secId, idx) => (
                <div
                  key={secId}
                  className="flex items-center justify-between rounded-2xl border border-black/8 bg-white px-3.5 py-2"
                >
                  <span className="text-xs font-medium text-[#1d1d1f]">
                    {idx + 1}. {HOME_SECTION_LABELS[secId]}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      data-focusable="true"
                      onClick={() =>
                        updateAppleLayout((prev) => ({
                          ...prev,
                          homeSections: moveArrayItem(prev.homeSections, idx, -1),
                        }))
                      }
                      className="rounded-lg p-1 text-[#6e6e73] hover:bg-black/5 disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === appleLayout.homeSections.length - 1}
                      data-focusable="true"
                      onClick={() =>
                        updateAppleLayout((prev) => ({
                          ...prev,
                          homeSections: moveArrayItem(prev.homeSections, idx, 1),
                        }))
                      }
                      className="rounded-lg p-1 text-[#6e6e73] hover:bg-black/5 disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-2.5 border-t border-black/10 bg-[#f5f5f7] px-5 py-3.5">
          <button
            type="button"
            data-focusable="true"
            onClick={handleCopyJson}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-xs font-medium text-white hover:bg-[#0077ed] transition-colors"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? '已复制布局 JSON' : '导出配置 JSON'}
          </button>
          <button
            type="button"
            data-focusable="true"
            onClick={resetAppleLayout}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-medium text-[#1d1d1f] hover:bg-black/5 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            恢复默认
          </button>
        </div>
      </div>
    </div>
  );
}
