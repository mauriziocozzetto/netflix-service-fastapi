import { BookmarkX, Loader2, LogIn } from 'lucide-react';
import type { Title } from '@/lib/types';
import { useUIStore } from '@/lib/store';
import { TitleCard } from './title-card';

export function MyListGrid({ items }: { items: Title[] }) {
  const { setTab, authenticated, authChecked, openAuth } = useUIStore();

  if (!authChecked) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-24 text-center" aria-busy="true">
        <Loader2 className="h-8 w-8 animate-spin text-white/50" aria-hidden="true" />
        <p className="text-sm text-white/60">Caricamento della tua lista…</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-24 text-center">
        <LogIn className="h-14 w-14 text-white/25" aria-hidden="true" />
        <h2 className="text-xl font-bold text-white md:text-2xl">
          Accedi per vedere la tua lista
        </h2>
        <p className="max-w-md text-sm text-white/60">
          La tua lista è salvata nel tuo account. Accedi o crea un account gratuito per iniziare.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => openAuth('login')}
            className="rounded bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-white/80"
          >
            Accedi
          </button>
          <button
            onClick={() => openAuth('register')}
            className="rounded border border-white/40 bg-transparent px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Registrati
          </button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 px-4 py-24 text-center">
        <BookmarkX className="h-14 w-14 text-white/25" aria-hidden="true" />
        <h2 className="text-xl font-bold text-white md:text-2xl">La tua lista è vuota</h2>
        <p className="max-w-md text-sm text-white/60">
          Aggiungi serie TV e film alla tua lista premendo l&apos;icona + sulle card, per trovarli
          sempre a portata di mano.
        </p>
        <button
          onClick={() => setTab('home')}
          className="mt-2 rounded bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-white/80"
        >
          Trova qualcosa da guardare
        </button>
      </div>
    );
  }

  return (
    <section className="px-4 pb-10 pt-24 md:px-12 md:pt-32" aria-label="La mia lista">
      <h2 className="mb-1 text-xl font-bold md:text-2xl">La mia lista</h2>
      <p className="mb-6 text-sm text-white/60">
        {items.length} {items.length === 1 ? 'titolo salvato' : 'titoli salvati'} — pronto quando sei
        tu.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {items.map((t) => (
          <TitleCard key={t.id} title={t} fluid />
        ))}
      </div>
    </section>
  );
}
