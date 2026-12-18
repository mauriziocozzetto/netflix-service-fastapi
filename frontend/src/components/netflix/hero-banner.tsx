import { Info, Play } from 'lucide-react';
import type { Title } from '@/lib/types';
import { useUIStore } from '@/lib/store';

export function HeroBanner({ title }: { title: Title | null }) {
  const { play, openDetail } = useUIStore();

  if (!title) {
    return (
      <section className="relative h-[62vh] min-h-[420px] w-full bg-neutral-900 md:h-[85vh]" aria-hidden="true">
        <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900" />
      </section>
    );
  }

  const badge = title.type === 'series' ? 'Serie TV' : 'Film';

  return (
    <section className="relative h-[62vh] min-h-[420px] w-full md:h-[85vh]" aria-label={`In evidenza: ${title.name}`}>
      <img
        src={title.image}
        alt={`${title.name} — immagine di scena`}
        className="absolute inset-0 h-full w-full object-cover object-top"
      />

      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" aria-hidden="true" />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#141414] via-black/10 to-black/40"
        aria-hidden="true"
      />

      <div className="absolute bottom-[34%] left-4 right-4 max-w-xl md:bottom-[30%] md:left-12 md:max-w-2xl">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/90 md:text-sm">
          <span className="nf-logo text-2xl font-black text-[#E50914] md:text-3xl" aria-hidden="true">
            N
          </span>
          {badge}
        </div>

        <h1 className="mt-2 text-4xl font-black leading-tight drop-shadow-2xl md:text-6xl">
          {title.name}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-2 md:gap-3">
          <button
            onClick={() => play(title, title.progress ?? 0)}
            className="flex items-center gap-2 rounded bg-white px-5 py-2 text-sm font-bold text-black transition-colors hover:bg-white/80 md:px-8 md:py-2.5 md:text-base"
            aria-label={`Riproduci ${title.name}`}
          >
            <Play className="h-5 w-5 fill-black" />
            Riproduci
          </button>
          <button
            onClick={() => openDetail(title.id)}
            className="flex items-center gap-2 rounded bg-[#6d6d6e]/70 px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#6d6d6e]/50 md:px-8 md:py-2.5 md:text-base"
            aria-label={`Altre informazioni su ${title.name}`}
          >
            <Info className="h-5 w-5" />
            Altre informazioni
          </button>
        </div>
      </div>

      <div className="absolute bottom-[38%] right-0 hidden items-center border-l-2 border-white/60 bg-black/40 py-1 pl-2 pr-10 text-base font-medium md:flex md:text-xl">
        {title.ageRating}
      </div>
    </section>
  );
}
