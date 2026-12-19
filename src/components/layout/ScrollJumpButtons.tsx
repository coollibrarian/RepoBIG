import { useCallback, useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpToLine } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { ReactElement, RefObject } from 'react';

export interface ScrollJumpButtonsProps {
  targetRef: RefObject<HTMLElement | null>;
}

/**
 * Compact floating quick-scroll helper (instant jump to top / bottom)
 * designed for Admin and Super Admin views where native scrollbars are hidden.
 */
export function ScrollJumpButtons({ targetRef }: ScrollJumpButtonsProps): ReactElement | null {
  const [isScrollable, setIsScrollable] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(false);

  const updateScrollState = useCallback((): void => {
    const el = targetRef.current;
    if (!el) {
      return;
    }
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
    setIsScrollable(maxScroll > 48);
    setAtTop(el.scrollTop <= 16);
    setAtBottom(el.scrollTop >= maxScroll - 16);
  }, [targetRef]);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) {
      return;
    }

    updateScrollState();
    el.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScrollState) : null;
    resizeObserver?.observe(el);

    const mutationObserver =
      typeof MutationObserver !== 'undefined' ? new MutationObserver(updateScrollState) : null;
    mutationObserver?.observe(el, { childList: true, subtree: true });

    return () => {
      el.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [targetRef, updateScrollState]);

  if (!isScrollable) {
    return null;
  }

  const handleScrollTop = (): void => {
    targetRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleScrollBottom = (): void => {
    const el = targetRef.current;
    if (!el) {
      return;
    }
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  };

  return (
    <div
      className="fixed bottom-5 right-5 z-40 flex flex-col gap-1 rounded-xl border border-[#144C91] bg-[#083A75]/95 p-1 shadow-lg"
      role="group"
      aria-label="Navigasi Scroll Cepat"
    >
      <button
        type="button"
        onClick={handleScrollTop}
        disabled={atTop}
        title="Gulir ke paling atas"
        aria-label="Gulir ke atas"
        className={cn(
          'flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#E4EBF2] transition-colors hover:bg-[#0F5CB8] hover:text-[#F5A623]',
          atTop && 'cursor-not-allowed opacity-35 hover:bg-transparent hover:text-[#E4EBF2]'
        )}
      >
        <ArrowUpToLine className="h-4 w-4" />
      </button>

      <div className="mx-1 h-px bg-[#1D5CA8]" aria-hidden="true" />

      <button
        type="button"
        onClick={handleScrollBottom}
        disabled={atBottom}
        title="Gulir ke paling bawah"
        aria-label="Gulir ke bawah"
        className={cn(
          'flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#E4EBF2] transition-colors hover:bg-[#0F5CB8] hover:text-[#F5A623]',
          atBottom && 'cursor-not-allowed opacity-35 hover:bg-transparent hover:text-[#E4EBF2]'
        )}
      >
        <ArrowDownToLine className="h-4 w-4" />
      </button>
    </div>
  );
}
