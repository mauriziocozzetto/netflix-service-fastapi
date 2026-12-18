import { create } from 'zustand';
import { toast } from 'sonner';
import { apiFetch } from './api';
import type { Title, User } from './types';

export type Tab = 'home' | 'series' | 'movies' | 'new' | 'mylist';
export type AccountTab = 'profile' | 'password' | 'danger';

export interface PlayerState {
  title: Title;
  startProgress: number;
}

interface UIStore {
  tab: Tab;
  setTab: (t: Tab) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  detailId: string | null;
  openDetail: (id: string) => void;
  closeDetail: () => void;
  player: PlayerState | null;
  play: (title: Title, startProgress?: number) => void;
  closePlayer: () => void;
  myList: Title[];
  setMyList: (list: Title[]) => void;
  inMyList: (id: string) => boolean;
  toggleMyList: (t: Title) => Promise<void>;

  // Auth session state (synced by AuthWatcher via /api/auth/me)
  user: User | null;
  authenticated: boolean;
  authChecked: boolean;
  setSession: (user: User | null) => void;

  // Auth dialog (login / register)
  authDialogOpen: boolean;
  authDialogMode: 'login' | 'register';
  openAuth: (mode?: 'login' | 'register') => void;
  closeAuth: () => void;

  // Account management dialog (profile / password / danger)
  accountDialogOpen: boolean;
  accountDialogTab: AccountTab;
  openAccount: (tab?: AccountTab) => void;
  closeAccount: () => void;

  // Data versioning: bump to make App.tsx re-fetch per-user data
  dataVersion: number;
  bumpData: () => void;
}

export const useUIStore = create<UIStore>((set, get) => ({
  tab: 'home',
  setTab: (t) => set({ tab: t, searchQuery: '' }),
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),
  detailId: null,
  openDetail: (id) => set({ detailId: id }),
  closeDetail: () => set({ detailId: null }),
  player: null,
  play: (title, startProgress = 0) =>
    set({ player: { title, startProgress }, detailId: null }),
  closePlayer: () => set({ player: null }),
  myList: [],
  setMyList: (list) => set({ myList: list }),
  inMyList: (id) => get().myList.some((t) => t.id === id),

  user: null,
  authenticated: false,
  authChecked: false,
  setSession: (user) =>
    set({
      user,
      authenticated: user !== null,
      authChecked: true,
    }),

  authDialogOpen: false,
  authDialogMode: 'login',
  openAuth: (mode) => set({ authDialogOpen: true, authDialogMode: mode ?? 'login' }),
  closeAuth: () => set({ authDialogOpen: false }),

  accountDialogOpen: false,
  accountDialogTab: 'profile',
  openAccount: (tab) => set({ accountDialogOpen: true, accountDialogTab: tab ?? 'profile' }),
  closeAccount: () => set({ accountDialogOpen: false }),

  dataVersion: 0,
  bumpData: () => set((s) => ({ dataVersion: s.dataVersion + 1 })),

  toggleMyList: async (t) => {
    if (!get().authenticated) {
      get().openAuth('login');
      toast.info('Accedi per aggiungere titoli alla tua lista');
      return;
    }

    const { myList } = get();
    const has = myList.some((x) => x.id === t.id);

    // optimistic update
    set({ myList: has ? myList.filter((x) => x.id !== t.id) : [t, ...myList] });

    try {
      if (has) {
        const res = await apiFetch(`/api/my-list?titleId=${encodeURIComponent(t.id)}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error('request failed');
        toast.success(`"${t.name}" rimossa dalla tua lista`);
      } else {
        const res = await apiFetch('/api/my-list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ titleId: t.id }),
        });
        if (!res.ok) throw new Error('request failed');
        toast.success(`"${t.name}" aggiunta alla tua lista`);
      }
    } catch {
      set({ myList }); // revert on failure
      toast.error('Errore di connessione. Riprova più tardi.');
    }
  },
}));
