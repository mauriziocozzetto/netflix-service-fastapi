import type { Title } from '@/lib/types';
import { useUIStore } from '@/lib/store';

interface Top10CardProps {
  title: Title;
  rank: number;
}

export function Top10Card({ title, rank }: Top10CardProps) {
  const { openDetail } = useUIStore();

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Numero ${rank} più visto oggi: ${title.name}`}
      onClick={() => openDetail(title.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDetail(title.id);
        }
      }}
      className="group relative flex w-[56vw] flex-none cursor-pointer items-center outline-none sm:w-[38vw] md:w-[30vw] lg:w-[25vw] xl:w-[21vw]"
    >
      <span
        aria-hidden="true"
        className="text-outline z-0 -mr-2 select-none text-7xl font-black leading-none md:-mr-3 md:text-8xl xl:text-9xl"
      >
        {rank}
      </span>
      <div className="relative z-10 flex-1">
        <div className="relative aspect-video overflow-hidden rounded-md bg-neutral-800 shadow-lg transition-transform duration-300 group-hover:scale-105">
          <img
            src={title.image}
            alt={`${title.name} — numero ${rank} tra i più visti`}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            aria-hidden="true"
          />
          <div className="absolute bottom-2 left-3 right-3 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <p className="text-xs font-bold text-white drop-shadow">{title.name}</p>
            <p className="text-[10px] text-white/80">
              <span className="font-bold text-green-500">{title.match}% compatibile</span> • {title.duration}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
