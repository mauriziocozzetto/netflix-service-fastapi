import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Title } from '@/lib/types';
import { TitleCard } from './title-card';
import { Top10Card } from './top10-card';

interface ContentRowProps {
  title: string;
  items: Title[];
  variant?: 'default' | 'top10' | 'continue';
}

export function ContentRow({ title, items, variant = 'default' }: ContentRowProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setShowLeft(el.scrollLeft > 8);
    setShowRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 8);
  }, []);

  useEffect(() => {
    updateArrows();
    window.addEventListener('resize', updateArrows);
    return () => window.removeEventListener('resize', updateArrows);
  }, [updateArrows, items]);

  const scroll = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' });
  };

  if (!items.length) return null;

  return (
    <section className="group/row relative mb-3 md:mb-8" aria-label={title}>
      <h2 className="mb-2 px-4 text-base font-semibold text-white/90 md:px-12 md:text-xl">{title}</h2>

      <div className="relative">
        <button
          onClick={() => scroll(-1)}
          aria-label={`Scorri a sinistra: ${title}`}
          className={cn(
            'absolute left-0 top-0 z-40 hidden h-full w-10 items-center justify-center bg-black/40 text-white transition-opacity hover:bg-black/60 md:flex md:w-12',
            'opacity-0 group-hover/row:opacity-100',
            !showLeft && 'pointer-events-none !opacity-0'
          )}
        >
          <ChevronLeft className="h-8 w-8" />
        </button>

        <button
          onClick={() => scroll(1)}
          aria-label={`Scorri a destra: ${title}`}
          className={cn(
            'absolute right-0 top-0 z-40 hidden h-full w-10 items-center justify-center bg-black/40 text-white transition-opacity hover:bg-black/60 md:flex md:w-12',
            'opacity-0 group-hover/row:opacity-100',
            !showRight && 'pointer-events-none !opacity-0'
          )}
        >
          <ChevronRight className="h-8 w-8" />
        </button>

        <div
          ref={scrollerRef}
          onScroll={updateArrows}
          className="scrollbar-hide flex gap-1.5 overflow-x-auto px-4 py-3 md:gap-2 md:px-12"
        >
          {variant === 'top10'
            ? items.map((t, i) => <Top10Card key={t.id} title={t} rank={t.top10Rank ?? i + 1} />)
            : items.map((t) => (
                <TitleCard key={t.id} title={t} variant={variant === 'continue' ? 'continue' : 'default'} />
              ))}
        </div>
      </div>
    </section>
  );
}
