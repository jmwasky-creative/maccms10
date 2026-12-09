import { type ReactNode, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface AppleSectionRailProps {
  title: string;
  subtitle?: string;
  moreTo?: string;
  moreLabel?: string;
  tone?: 'light' | 'soft' | 'dark';
  children: ReactNode;
}

export function AppleSectionRail({
  title,
  subtitle,
  moreTo,
  moreLabel = '查看全部',
  tone = 'light',
  children,
}: AppleSectionRailProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const delta = Math.max(300, el.clientWidth * 0.78) * dir;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const bgClass =
    tone === 'dark'
      ? 'bg-black text-[#f5f5f7]'
      : tone === 'soft'
        ? 'bg-[#f5f5f7] text-[#1d1d1f]'
        : 'bg-white text-[#1d1d1f]';

  const subColor = tone === 'dark' ? 'text-[#a1a1a6]' : 'text-[#6e6e73]';
  const arrowBtnClass =
    tone === 'dark'
      ? 'bg-white/10 text-white hover:bg-white/20'
      : 'bg-black/5 text-[#1d1d1f] hover:bg-black/10';

  return (
    <section className={`py-10 md:py-12 ${bgClass}`}>
      <div className="mx-auto max-w-[1360px] space-y-5">
        <div className="flex items-end justify-between gap-4 px-5 md:px-8">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">{title}</h2>
            {subtitle && <p className={`mt-0.5 text-xs sm:text-sm ${subColor}`}>{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollByAmount(-1)}
                aria-label="向左滚动"
                data-focusable="true"
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${arrowBtnClass}`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollByAmount(1)}
                aria-label="向右滚动"
                data-focusable="true"
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${arrowBtnClass}`}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            {moreTo && (
              <Link
                to={moreTo}
                data-focusable="true"
                className="text-xs sm:text-sm font-medium text-[#0071e3] hover:underline"
              >
                {moreLabel} ›
              </Link>
            )}
          </div>
        </div>

        <div
          ref={trackRef}
          className="no-scrollbar flex gap-4 overflow-x-auto px-5 md:px-8 pb-2 snap-x snap-mandatory"
        >
          {children}
        </div>
      </div>
    </section>
  );
}
