import { Check, ChevronDown, Play, Plus, ThumbsUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Title } from '@/lib/types';
import { useUIStore } from '@/lib/store';

interface TitleCardProps {
  title: Title;
  variant?: 'default' | 'continue';
  fluid?: boolean;
}

export function TitleCard({ title, variant = 'default', fluid = false }: TitleCardProps) {
  const { openDetail, play, toggleMyList, inMyList } = useUIStore();
  const inList = inMyList(title.id);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${title.name} — apri dettagli`}
      onClick={() => openDetail(title.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDetail(title.id);
        }
      }}
      className={cn(
        'group relative cursor-pointer transition-transform duration-300 hover:z-30 hover:scale-110 hover:delay-100 focus-visible:z-30 focus-visible:scale-110 focus-visible:outline-none',
        fluid ? 'w-full' : 'w-[44vw] flex-none sm:w-[31vw] md:w-[24vw] lg:w-[19vw] xl:w-[15.6vw]'
      )}
    >
      <div className="relative aspect-video overflow-hidden rounded-md bg-neutral-800 shadow-lg">
        <img
          src={title.image}
          alt={`${title.name} — ${title.type === 'series' ? 'serie TV' : 'film'} del ${title.year}`}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div
          className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100"
          aria-hidden="true"
        />

        <div className="absolute inset-x-0 bottom-0 translate-y-3 p-2.5 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100">
          <div className="mb-2 flex items-center gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                play(title, variant === 'continue' && title.progress ? title.progress : 0);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-black hover:bg-white/80"
              aria-label={`Riproduci ${title.name}`}
            >
              <Play className="h-3.5 w-3.5 fill-black" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                void toggleMyList(title);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-black/40 text-white hover:border-white"
              aria-label={inList ? `Rimuovi ${title.name} dalla lista` : `Aggiungi ${title.name} alla lista`}
            >
              {inList ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={(e) => e.stopPropagation()}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-black/40 text-white hover:border-white"
              aria-label={`Mi piace ${title.name}`}
            >
              <ThumbsUp className="h-3 w-3" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                openDetail(title.id);
              }}
              className="ml-auto flex h-7 w-7 items-center justify-center rounded-full border border-white/50 bg-black/40 text-white hover:border-white"
              aria-label={`Più informazioni su ${title.name}`}
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-[11px] font-semibold leading-tight text-white">{title.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-white">
            <span className="font-bold text-green-500">{title.match}% compatibile</span>
            <span className="rounded-sm border border-white/40 px-1">{title.ageRating}</span>
            <span className="text-white/70">{title.duration}</span>
          </div>
          <p className="mt-1 truncate text-[10px] text-white/70">
            {title.genres.split(',').slice(0, 3).join(' • ')}
          </p>
        </div>

        {variant === 'continue' && (
          <>
            <div className="absolute bottom-3 left-2.5 right-2.5 text-xs font-bold text-white drop-shadow-md transition-opacity group-hover:opacity-0">
              {title.name}
            </div>
            {title.progress !== null && (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-white/30 transition-opacity group-hover:opacity-0">
                <div className="h-full bg-[#E50914]" style={{ width: `${title.progress}%` }} />
              </div>
            )}
          </>
        )}

        {title.isNew && variant !== 'continue' && (
          <span className="absolute right-2 top-2 rounded-sm bg-[#E50914] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
            Nuovo
          </span>
        )}
      </div>
    </div>
  );
}
