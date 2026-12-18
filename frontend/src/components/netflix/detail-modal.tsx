import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Play, Plus, ThumbsUp, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { TitleDetail } from '@/lib/types';
import { useUIStore } from '@/lib/store';

const GENRE_VIBES: Record<string, string> = {
  Thriller: 'Suspense',
  Giallo: 'Ricco di colpi di scena',
  Mistero: 'Enigmatico',
  Crime: 'Crudo',
  Noir: 'Cupo',
  Dramma: 'Emotivo',
  Famiglia: 'Per tutta la famiglia',
  Romantico: 'Dolce',
  'Sci-Fi': 'Futuristico',
  Cyberpunk: 'Futuristico',
  Avventura: 'Emozionante',
  Azione: 'Adrenalina',
  Catastrofi: 'Adrenalina',
  Musicale: 'Emotivo',
  Fantasy: 'Immaginativo',
  Epico: 'Grandioso',
  Horror: 'Inquietante',
  Soprannaturale: 'Inquietante',
  Teen: 'Giovane',
  Storico: 'Epico',
  Biografico: 'Ispirante',
};

function vibesFor(genres: string): string {
  const tags = genres
    .split(',')
    .map((g) => GENRE_VIBES[g.trim()])
    .filter(Boolean);
  return tags.length ? [...new Set(tags)].slice(0, 3).join(', ') : 'Avvincente, Sorprendente';
}

function isTitleDetail(d: unknown): d is TitleDetail {
  return typeof d === 'object' && d !== null && 'id' in d && 'name' in d;
}

export function DetailModal() {
  const { detailId, closeDetail, openDetail, play, toggleMyList, inMyList } = useUIStore();
  const [detail, setDetail] = useState<TitleDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [season, setSeason] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      if (!detailId) {
        setDetail(null);
        return;
      }
      setLoading(true);
      setSeason(1);
      try {
        const r = await apiFetch(`/api/titles/${detailId}`);
        if (!r.ok) throw new Error('not ok');
        const d = await r.json();
        if (!cancelled) setDetail(isTitleDetail(d) ? d : null);
      } catch {
        if (!cancelled) setDetail(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    containerRef.current?.scrollTo({ top: 0 });
    return () => {
      cancelled = true;
    };
  }, [detailId]);

  useEffect(() => {
    if (!detailId) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDetail();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [detailId, closeDetail]);

  const onBackdropClick = useCallback(
    (e: React.MouseEvent) => {
      if (e.target === e.currentTarget) closeDetail();
    },
    [closeDetail]
  );

  if (!detailId) return null;

  const inList = detail ? inMyList(detail.id) : false;

  return (
    <div
      ref={containerRef}
      onClick={onBackdropClick}
      className="nf-scroll fixed inset-0 z-[60] overflow-y-auto bg-black/70 px-4 py-8 md:py-12"
      role="dialog"
      aria-modal="true"
      aria-label={detail ? `Dettagli: ${detail.name}` : 'Dettagli del titolo'}
    >
      <div className="relative mx-auto w-full max-w-3xl overflow-hidden rounded-lg bg-[#181818] shadow-2xl duration-200 animate-in fade-in zoom-in-95">
        {loading && (
          <div className="flex min-h-[320px] items-center justify-center" aria-live="polite">
            <Loader2 className="h-8 w-8 animate-spin text-white/70" />
            <span className="sr-only">Caricamento dettagli…</span>
          </div>
        )}

        {!loading && !detail && (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-white/80">Impossibile caricare i dettagli del titolo.</p>
            <button
              onClick={closeDetail}
              className="rounded bg-white px-6 py-2 text-sm font-bold text-black hover:bg-white/80"
            >
              Chiudi
            </button>
          </div>
        )}

        {!loading && detail && (
          <>
            <div className="relative aspect-video w-full">
              <img
                src={detail.image}
                alt={`${detail.name} — immagine di scena`}
                className="absolute inset-0 h-full w-full object-cover object-top"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#181818] via-black/20 to-transparent"
                aria-hidden="true"
              />
              <button
                onClick={closeDetail}
                className="absolute right-4 top-4 rounded-full bg-[#181818]/90 p-2 text-white hover:bg-[#2a2a2a]"
                aria-label="Chiudi dettagli"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="absolute bottom-6 left-6 right-6 md:bottom-8 md:left-10">
                <h2 className="text-3xl font-black drop-shadow-lg md:text-5xl">{detail.name}</h2>
                <div className="mt-4 flex items-center gap-2 md:gap-3">
                  <button
                    onClick={() => play(detail, detail.progress ?? 0)}
                    className="flex items-center gap-2 rounded bg-white px-5 py-2 text-sm font-bold text-black transition hover:bg-white/80 md:px-7"
                    aria-label={`Riproduci ${detail.name}`}
                  >
                    <Play className="h-4 w-4 fill-black" />
                    Riproduci
                  </button>
                  <button
                    onClick={() => void toggleMyList(detail)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/50 bg-black/30 text-white transition hover:border-white"
                    aria-label={inList ? 'Rimuovi dalla mia lista' : 'Aggiungi alla mia lista'}
                  >
                    {inList ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                  </button>
                  <button
                    className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/50 bg-black/30 text-white transition hover:border-white"
                    aria-label="Mi piace"
                  >
                    <ThumbsUp className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 pb-8 pt-4 md:px-10 md:pb-12">
              <div className="grid gap-6 md:grid-cols-[2fr_1fr] md:gap-8">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-bold text-green-500">{detail.match}% compatibile</span>
                    <span className="text-white/80">{detail.year}</span>
                    <span className="text-white/80">{detail.duration}</span>
                    <span className="rounded-sm border border-white/40 px-1 text-xs text-white/80">
                      {detail.ageRating}
                    </span>
                    <span className="rounded-sm border border-white/40 px-1 text-[10px] font-semibold text-white/70">
                      HD
                    </span>
                    {detail.isNew && (
                      <span className="rounded-sm bg-[#E50914] px-1.5 py-0.5 text-xs font-bold">
                        Nuovo
                      </span>
                    )}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-white/90 md:text-base">
                    {detail.description}
                  </p>
                </div>

                <div className="space-y-3 text-sm">
                  <p>
                    <span className="text-white/50">Cast: </span>
                    <span className="text-white/90">{detail.cast}</span>
                  </p>
                  <p>
                    <span className="text-white/50">Genere: </span>
                    <span className="text-white/90">{detail.genres.split(',').join(', ')}</span>
                  </p>
                  <p>
                    <span className="text-white/50">Questo titolo è: </span>
                    <span className="text-white/90">{vibesFor(detail.genres)}</span>
                  </p>
                  <p>
                    <span className="text-white/50">Ideato da: </span>
                    <span className="text-white/90">{detail.creator}</span>
                  </p>
                </div>
              </div>

              {detail.type === 'series' &&
                detail.episodes.length > 0 &&
                (() => {
                  const seasons = Array.from(new Set(detail.episodes.map((e) => e.season))).sort(
                    (a, b) => a - b
                  );
                  const activeSeason = seasons.includes(season) ? season : (seasons[0] ?? 1);
                  const seasonEpisodes = detail.episodes.filter((ep) => ep.season === activeSeason);

                  return (
                    <div className="mt-10">
                      <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-xl font-bold md:text-2xl">Episodi</h3>
                        <select
                          value={activeSeason}
                          onChange={(e) => setSeason(Number(e.target.value))}
                          aria-label="Seleziona stagione"
                          className="rounded border border-white/30 bg-[#242424] px-3 py-1.5 text-sm text-white outline-none"
                        >
                          {seasons.map((s) => (
                            <option key={s} value={s}>
                              Stagione {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <ul>
                        {seasonEpisodes.map((ep) => (
                          <li key={ep.id}>
                            <button
                              onClick={() => play(detail, 0)}
                              className="flex w-full items-center gap-4 border-b border-white/10 px-2 py-4 text-left transition-colors hover:bg-white/5"
                              aria-label={`Riproduci stagione ${ep.season} episodio ${ep.number}: ${ep.name}`}
                            >
                              <span className="w-6 shrink-0 text-center text-xl text-white/80">
                                {ep.number}
                              </span>
                              <span className="relative block h-14 w-24 shrink-0 overflow-hidden rounded md:h-16 md:w-32">
                                <img
                                  src={detail.image}
                                  alt={`Stagione ${ep.season} Episodio ${ep.number}: ${ep.name}`}
                                  loading="lazy"
                                  className="absolute inset-0 h-full w-full object-cover"
                                />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-baseline justify-between gap-3">
                                  <span className="truncate text-sm font-semibold text-white">
                                    {ep.number}. {ep.name}
                                  </span>
                                  <span className="shrink-0 text-xs text-white/70">{ep.duration}</span>
                                </span>
                                <span className="mt-1 line-clamp-2 text-xs text-white/70">
                                  {ep.description}
                                </span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}

              {detail.related.length > 0 && (
                <div className="mt-10">
                  <h3 className="mb-4 text-xl font-bold md:text-2xl">Titoli simili</h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                    {detail.related.map((rel) => (
                      <button
                        key={rel.id}
                        onClick={() => openDetail(rel.id)}
                        className="flex flex-col overflow-hidden rounded bg-[#242424] text-left transition-colors hover:bg-[#2e2e2e]"
                        aria-label={`Apri dettagli: ${rel.name}`}
                      >
                        <span className="relative block aspect-video w-full shrink-0">
                          <img
                            src={rel.image}
                            alt={`${rel.name} — immagine`}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        </span>
                        <span className="flex flex-1 flex-col p-3">
                          <span className="flex items-center gap-2 text-xs">
                            <span className="font-bold text-green-500">{rel.match}% compatibile</span>
                            <span className="rounded-sm border border-white/40 px-1 text-white/80">
                              {rel.ageRating}
                            </span>
                            <span className="text-white/70">{rel.year}</span>
                          </span>
                          <span className="mt-2 line-clamp-3 text-xs leading-relaxed text-white/80">
                            {rel.description}
                          </span>
                          <span className="mt-auto block truncate pt-2 text-[11px] text-white/60">
                            {rel.genres.split(',').slice(0, 3).join(' • ')}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
