import { useEffect, useState } from 'react';
import { Bell, Bookmark, ChevronDown, LogOut, Search, UserCog, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { apiFetch, clearAuthToken } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useUIStore, type Tab } from '@/lib/store';

const NAV_LINKS: Array<{ key: Tab; label: string }> = [
  { key: 'home', label: 'Home' },
  { key: 'series', label: 'Serie TV' },
  { key: 'movies', label: 'Film' },
  { key: 'new', label: 'Novità e più popolari' },
  { key: 'mylist', label: 'La mia lista' },
];

export function Navbar() {
  const {
    tab,
    setTab,
    searchQuery,
    setSearchQuery,
    user,
    authenticated,
    authChecked,
    setSession,
    setMyList,
    bumpData,
    openAuth,
    openAccount,
  } = useUIStore();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleSignOut = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // clear local state even if network fails
    }
    clearAuthToken();
    setSession(null);
    setMyList([]);
    bumpData();
    toast.success('Sei uscito dal tuo account');
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleSearch = () => {
    if (searchOpen && !searchQuery) {
      setSearchOpen(false);
    } else if (searchOpen && searchQuery) {
      setSearchQuery('');
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
    }
  };

  return (
    <header
      style={{ paddingRight: 'var(--removed-body-scroll-bar-size, 0px)' }}
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-500',
        scrolled ? 'bg-[#141414] shadow-lg' : 'bg-gradient-to-b from-black/80 via-black/40 to-transparent'
      )}
    >
      <nav
        className="flex h-14 items-center gap-3 px-4 md:h-16 md:gap-8 md:px-12"
        aria-label="Navigazione principale"
      >
        <button
          onClick={() => setTab('home')}
          className="nf-logo select-none text-2xl font-black uppercase text-[#E50914] md:text-3xl"
          aria-label="NEXTFLIX — Home"
        >
          Nextflix
        </button>

        {/* Desktop links */}
        <ul className="hidden items-center gap-5 lg:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.key}>
              <button
                onClick={() => setTab(link.key)}
                className={cn(
                  'text-sm transition-colors hover:text-white/70',
                  tab === link.key && !searchQuery
                    ? 'font-semibold text-white'
                    : 'font-normal text-white/90'
                )}
              >
                {link.label}
              </button>
            </li>
          ))}
        </ul>

        {/* Mobile "Sfoglia" dropdown */}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild className={cn('lg:hidden', searchOpen && 'hidden')}>
            <button className="flex items-center gap-1 text-sm text-white/90" aria-label="Sfoglia il catalogo">
              Sfoglia <ChevronDown className="h-3 w-3" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="bg-[#141414] border-white/20 text-white">
            <DropdownMenuLabel>Sfoglia</DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/20" />
            {NAV_LINKS.map((link) => (
              <DropdownMenuItem
                key={link.key}
                onClick={() => setTab(link.key)}
                className={cn('cursor-pointer focus:bg-white/10', tab === link.key && 'font-semibold')}
              >
                {link.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="ml-auto flex items-center gap-3 md:gap-5">
          {/* Search */}
          <div
            className={cn(
              'flex items-center transition-all duration-300',
              searchOpen ? 'w-44 bg-black/80 px-2.5 border border-white/40 md:w-72' : 'w-8 border border-transparent'
            )}
          >
            <button onClick={toggleSearch} aria-label={searchOpen ? 'Chiudi ricerca' : 'Apri ricerca'} className="shrink-0">
              <Search className="h-5 w-5 text-white" />
            </button>
            {searchOpen && (
              <>
                <input
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Titoli, persone, generi"
                  aria-label="Cerca titoli"
                  className="w-full bg-transparent py-1.5 pl-2 text-sm text-white outline-none placeholder:text-white/50"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} aria-label="Cancella ricerca">
                    <X className="h-4 w-4 text-white/70 hover:text-white" />
                  </button>
                )}
              </>
            )}
          </div>

          {authenticated && (
            <button className="relative hidden sm:block" aria-label="Notifiche">
              <Bell className="h-5 w-5 text-white" />
              <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-[#E50914] text-[8px] font-bold text-white">
                3
              </span>
            </button>
          )}

          {!authChecked ? (
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-gradient-to-br from-neutral-600 to-neutral-800"
              aria-hidden="true"
            />
          ) : !authenticated ? (
            <button
              onClick={() => openAuth('login')}
              className="rounded bg-[#E50914] px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-[#E50914]/85"
            >
              Accedi
            </button>
          ) : (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-1.5" aria-label="Menu profilo">
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded bg-gradient-to-br from-amber-400 via-orange-500 to-red-500">
                    <span className="text-lg font-black text-[#141414]">
                      {(user?.name ?? 'U').charAt(0).toUpperCase()}
                    </span>
                  </span>
                  <ChevronDown className="hidden h-3 w-3 text-white md:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52 bg-[#141414] border-white/20 text-white">
                <div className="px-2 py-2">
                  <p className="truncate text-sm font-semibold">{user?.name ?? 'Utente'}</p>
                  <p className="truncate text-xs text-white/50">{user?.email ?? ''}</p>
                </div>
                <DropdownMenuSeparator className="bg-white/20" />
                <DropdownMenuItem
                  className="cursor-pointer focus:bg-white/10"
                  onClick={() => openAccount('profile')}
                >
                  <UserCog className="h-4 w-4 text-white/70" aria-hidden="true" />
                  Gestione account
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer focus:bg-white/10"
                  onClick={() => setTab('mylist')}
                >
                  <Bookmark className="h-4 w-4 text-white/70" aria-hidden="true" />
                  La mia lista
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/20" />
                <DropdownMenuItem
                  className="cursor-pointer focus:bg-white/10"
                  onClick={() => void handleSignOut()}
                >
                  <LogOut className="h-4 w-4 text-white/70" aria-hidden="true" />
                  Esci da NEXTFLIX
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </nav>
    </header>
  );
}
