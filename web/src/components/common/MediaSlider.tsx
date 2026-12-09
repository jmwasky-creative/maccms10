import { type ReactNode, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MediaSliderProps {
  title: string;
  moreTo?: string;
  moreLabel?: string;
  children: ReactNode;
}

export function MediaSlider({
  title,
  moreTo,
  moreLabel = '全部',
  children,
}: MediaSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const delta = Math.max(280, el.clientWidth * 0.78) * dir;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-4 md:px-8">
        <h2 className="text-lg md:text-xl font-bold tracking-tight text-white">
          {title}
        </h2>
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => scrollByAmount(-1)}
              aria-label="向左滚动"
              data-focusable="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-800/80 text-gray-300 hover:bg-gray-700 hover:text-white border border-white/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount(1)}
              aria-label="向右滚动"
              data-focusable="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-800/80 text-gray-300 hover:bg-gray-700 hover:text-white border border-white/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          {moreTo && (
            <Link
              to={moreTo}
              data-focusable="true"
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/15 hover:text-indigo-200"
            >
              {moreLabel} →
            </Link>
          )}
        </div>
      </div>

      <div
        ref={trackRef}
        className="no-scrollbar flex gap-3.5 overflow-x-auto px-4 md:px-8 pb-2 snap-x snap-mandatory"
      >
        {children}
      </div>
    </section>
  );
}
