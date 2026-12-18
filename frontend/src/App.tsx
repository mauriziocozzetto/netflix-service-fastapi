import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import type { RowsPayload, Title } from '@/lib/types';
import { useUIStore } from '@/lib/store';
import { Navbar } from '@/components/netflix/navbar';
import { HeroBanner } from '@/components/netflix/hero-banner';
import { ContentRow } from '@/components/netflix/content-row';
import { SearchResults } from '@/components/netflix/search-results';
import { MyListGrid } from '@/components/netflix/my-list-grid';
import { DetailModal } from '@/components/netflix/detail-modal';
import { AuthWatcher } from '@/components/netflix/auth-watcher';
import { AuthDialog } from '@/components/netflix/auth-dialog';
import { AccountDialog } from '@/components/netflix/account-dialog';
import { Player } from '@/components/netflix/player';
import { Footer } from '@/components/netflix/footer';
import { Toaster } from '@/components/ui/sonner';

interface RowSpec {
  title: string;
  items: Title[];
  variant?: 'default' | 'top10' | 'continue';
}

function LoadingRows() {
  return (
    <div className="space-y-8 px-0 pb-16 pt-4" aria-busy="true">
      {Array.from({ length: 3 }).map((_, row) => (
        <div key={row}>
          <div className="mb-3 h-6 w-56 animate-pulse rounded bg-neutral-800 px-4 md:px-12" />
          <div className="flex gap-2 px-4 md:px-12">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="aspect-video w-[44vw] shrink-0 animate-pulse rounded-md bg-neutral-800 sm:w-[31vw] md:w-[24vw] lg:w-[19vw] xl:w-[15.6vw]"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function App() {
  const { tab, searchQuery, myList, setMyList, dataVersion } = useUIStore();
  const [rows, setRows] = useState<RowsPayload | null>(null);
  const [titles, setTitles] = useState<Title[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const firstLoad = useRef(true);

  const load = useCallback(async () => {
    const silent = !firstLoad.current;
    setError(false);
    if (!silent) setLoading(true);
    try {
      const [rowsRes, titlesRes, listRes] = await Promise.all([
        apiFetch('/api/rows'),
        apiFetch('/api/titles'),
        apiFetch('/api/my-list'),
      ]);
      if (!rowsRes.ok || !titlesRes.ok) throw new Error('request failed');

      if (listRes.status === 401) {
        setMyList([]);
      } else if (listRes.ok) {
        const listData: unknown = await listRes.json();
        setMyList(Array.isArray(listData) ? listData : []);
      } else {
        throw new Error('request failed');
      }

      const [rowsData, titlesData] = await Promise.all([rowsRes.json(), titlesRes.json()]);
      setRows(rowsData);
      setTitles(Array.isArray(titlesData) ? titlesData : []);
    } catch {
      setError(true);
    } finally {
      firstLoad.current = false;
      setLoading(false);
    }
  }, [setMyList]);

  useEffect(() => {
    void load();
  }, [load, dataVersion]);

  const searching = searchQuery.trim().length > 0;

  const heroTitle: Title | null = useMemo(() => {
    if (tab === 'mylist') return null;
    if (!rows || titles.length === 0) return null;
    switch (tab) {
      case 'home':
        return rows.featured ?? titles[0] ?? null;
      case 'series': {
        const series = titles.filter((t) => t.type === 'series');
        return series.sort((a, b) => b.match - a.match)[0] ?? null;
      }
      case 'movies': {
        const movies = titles.filter((t) => t.type === 'movie');
        return movies.sort((a, b) => b.match - a.match)[0] ?? null;
      }
      case 'new': {
        const newest = [...titles].sort((a, b) => b.year - a.year);
        return newest.find((t) => t.isNew) ?? newest[0] ?? null;
      }
      default:
        return null;
    }
  }, [tab, rows, titles]);

  const rowsForTab: RowSpec[] = useMemo(() => {
    if (!rows) return [];
    const byMatch = (a: Title, b: Title) => b.match - a.match;
    const byNewest = (a: Title, b: Title) => b.year - a.year;

    switch (tab) {
      case 'home':
        return [
          { title: 'Continua a guardare', items: rows.continueWatching, variant: 'continue' },
          { title: 'I 10 titoli più visti in Italia oggi', items: rows.top10, variant: 'top10' },
          { title: 'Tendenze adesso', items: rows.trending },
          { title: 'Serie TV imperdibili', items: rows.series },
          { title: 'Perché hai guardato Ombre di Mezzanotte', items: rows.becauseYouWatched },
          {
            title: 'Film dal finale scioccante',
            items: [...rows.movies].filter((m) => m.ageRating === 'VM18' || m.match >= 90),
          },
          { title: 'Nuove uscite', items: rows.newReleases },
        ];
      case 'series': {
        const series = titles.filter((t) => t.type === 'series');
        return [
          { title: 'Serie TV', items: series },
          { title: 'Nuove serie TV', items: series.filter((s) => s.isNew).sort(byNewest) },
          { title: 'Le serie più amate', items: [...series].sort(byMatch) },
          { title: 'Tendenze serie TV', items: rows.trending.filter((t) => t.type === 'series') },
        ];
      }
      case 'movies': {
        const movies = titles.filter((t) => t.type === 'movie');
        return [
          { title: 'Film', items: movies },
          { title: 'Nuovi film', items: movies.filter((m) => m.isNew).sort(byNewest) },
          { title: 'I film più amati', items: [...movies].sort(byMatch) },
          { title: 'Tendenze film', items: rows.trending.filter((t) => t.type === 'movie') },
        ];
      }
      case 'new':
        return [
          { title: 'Novità della settimana', items: rows.newReleases },
          { title: 'I 10 titoli più visti in Italia oggi', items: rows.top10, variant: 'top10' },
          { title: 'Tendenze adesso', items: rows.trending },
          { title: 'Usciti di recente', items: [...titles].sort(byNewest).slice(0, 10) },
        ];
      default:
        return [];
    }
  }, [tab, rows, titles]);

  return (
    <div className="flex min-h-screen flex-col bg-[#141414] text-white">
      <Navbar />

      <main className="flex flex-1 flex-col">
        {searching ? (
          <SearchResults query={searchQuery} />
        ) : (
          <>
            {tab !== 'mylist' && <HeroBanner title={heroTitle} />}

            <div className="relative z-10 -mt-8 flex flex-1 flex-col md:-mt-20">
              {error && (
                <div className="flex flex-col items-center gap-4 py-32 text-center">
                  <AlertTriangle className="h-12 w-12 text-white/30" aria-hidden="true" />
                  <p className="text-lg font-semibold">Si è verificato un errore nel caricamento</p>
                  <p className="text-sm text-white/60">Controlla la connessione e riprova.</p>
                  <button
                    onClick={() => void load()}
                    className="mt-2 rounded bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-white/80"
                  >
                    Riprova
                  </button>
                </div>
              )}

              {!error && loading && <LoadingRows />}

              {!error && !loading && tab === 'mylist' && <MyListGrid items={myList} />}

              {!error && !loading && tab !== 'mylist' && (
                <div className="pb-16">
                  {rowsForTab.map((row) => (
                    <ContentRow
                      key={row.title}
                      title={row.title}
                      items={row.items}
                      variant={row.variant}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <Footer />
      <DetailModal />
      <AuthWatcher />
      <Player />
      <AuthDialog />
      <AccountDialog />
      <Toaster position="top-center" richColors theme="dark" />
    </div>
  );
}

export default App;
