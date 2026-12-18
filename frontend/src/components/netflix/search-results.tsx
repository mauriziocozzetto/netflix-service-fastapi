import { useEffect, useState } from 'react';
import { SearchX } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { Title } from '@/lib/types';
import { TitleCard } from './title-card';

function useDebounced(value: string, delay = 350): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

export function SearchResults({ query }: { query: string }) {
  const debounced = useDebounced(query);
  const [results, setResults] = useState<Title[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = debounced.trim();
    if (!q) return;
    let cancelled = false;
    async function run() {
      setLoading(true);
      try {
        const r = await apiFetch(`/api/titles?q=${encodeURIComponent(q)}`);
        const d = r.ok ? await r.json() : [];
        if (!cancelled) setResults(Array.isArray(d) ? d : []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  if (!query.trim()) return null;

  const hasQuery = debounced.trim().length > 0;

  return (
    <section className="px-4 pb-10 pt-24 md:px-12 md:pt-28" aria-label="Risultati della ricerca">
      <p className="mb-5 text-sm text-white/60 md:text-base" aria-live="polite">
        {loading && !results ? (
          'Ricerca in corso…'
        ) : (
          <>
            Titoli correlati a:{' '}
            <span className="font-semibold text-white">{debounced}</span>
            {results && <> — {results.length} {results.length === 1 ? 'risultato' : 'risultati'}</>}
          </>
        )}
      </p>

      {loading && !results && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-video animate-pulse rounded-md bg-neutral-800" />
          ))}
        </div>
      )}

      {hasQuery && !loading && results && results.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <SearchX className="h-12 w-12 text-white/30" aria-hidden="true" />
          <p className="text-lg font-semibold text-white">
            La ricerca non ha prodotto risultati
          </p>
          <p className="max-w-md text-sm text-white/60">
            Non ci sono titoli corrispondenti a &quot;{debounced}&quot;. Prova con un altro titolo, un
            genere o il nome di un membro del cast.
          </p>
        </div>
      )}

      {results && results.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {results.map((t) => (
            <TitleCard key={t.id} title={t} fluid />
          ))}
        </div>
      )}
    </section>
  );
}
