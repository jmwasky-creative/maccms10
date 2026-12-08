import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '@/stores/useAppStore';

type Direction = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

function getCenter(rect: DOMRect) {
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function isElementVisible(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  const style = window.getComputedStyle(el);
  return style.visibility !== 'hidden' && style.display !== 'none';
}

function findNextFocusable(
  current: HTMLElement | null,
  direction: Direction,
): HTMLElement | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>('[data-focusable="true"]'),
  ).filter((el) => !el.hasAttribute('disabled') && isElementVisible(el));

  if (candidates.length === 0) return null;
  if (!current || !candidates.includes(current)) {
    return candidates[0];
  }

  const currentRect = current.getBoundingClientRect();
  const c = getCenter(currentRect);

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const p = getCenter(r);

    const dx = p.x - c.x;
    const dy = p.y - c.y;

    let valid = false;
    let primaryDist = 0;
    let secondaryDist = 0;

    switch (direction) {
      case 'ArrowRight':
        valid = dx > 4;
        primaryDist = dx;
        secondaryDist = Math.abs(dy);
        break;
      case 'ArrowLeft':
        valid = dx < -4;
        primaryDist = -dx;
        secondaryDist = Math.abs(dy);
        break;
      case 'ArrowDown':
        valid = dy > 4;
        primaryDist = dy;
        secondaryDist = Math.abs(dx);
        break;
      case 'ArrowUp':
        valid = dy < -4;
        primaryDist = -dy;
        secondaryDist = Math.abs(dx);
        break;
    }

    if (!valid) continue;

    // Weight secondary axis heavier to prefer aligned rows/columns
    const score = primaryDist + secondaryDist * 2.4;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

function markFocused(el: HTMLElement) {
  document
    .querySelectorAll<HTMLElement>('[data-tv-focused="true"]')
    .forEach((prev) => prev.removeAttribute('data-tv-focused'));
  el.setAttribute('data-tv-focused', 'true');
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
}

export function useTvNavigation(options?: {
  enabled?: boolean;
  onBack?: () => void;
}) {
  const tvMode = useAppStore((s) => s.tvMode);
  const navigate = useNavigate();
  const active = options?.enabled ?? tvMode;

  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';

      if (e.key === 'Escape' || (e.key === 'Backspace' && !isInput)) {
        e.preventDefault();
        if (options?.onBack) {
          options.onBack();
        } else {
          navigate(-1);
        }
        return;
      }

      if (isInput) return;

      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        const current =
          (document.activeElement as HTMLElement | null)?.getAttribute('data-focusable') ===
          'true'
            ? (document.activeElement as HTMLElement)
            : document.querySelector<HTMLElement>('[data-tv-focused="true"]');
        const next = findNextFocusable(current, e.key);
        if (next) {
          markFocused(next);
        }
        return;
      }

      if (e.key === 'Enter') {
        const current =
          (document.activeElement as HTMLElement | null)?.getAttribute('data-focusable') ===
          'true'
            ? (document.activeElement as HTMLElement)
            : document.querySelector<HTMLElement>('[data-tv-focused="true"]');
        if (current && current.tagName.toLowerCase() !== 'a' && current.tagName.toLowerCase() !== 'button') {
          e.preventDefault();
          current.click();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active, navigate, options?.onBack]);
}
