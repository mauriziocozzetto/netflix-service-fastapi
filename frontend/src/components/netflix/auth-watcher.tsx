import { useEffect } from 'react';
import { apiFetch, clearAuthToken } from '@/lib/api';
import type { SessionResponse } from '@/lib/types';
import { useUIStore } from '@/lib/store';

/**
 * Controlla la sessione corrente tramite /api/auth/me al mount
 * e sincronizza lo stato utente nello store Zustand.
 */
export function AuthWatcher() {
  const setSession = useUIStore((s) => s.setSession);
  const setMyList = useUIStore((s) => s.setMyList);
  const bumpData = useUIStore((s) => s.bumpData);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function loadSession() {
      try {
        const res = await apiFetch('/api/auth/me', { signal: controller.signal });
        if (!res.ok) throw new Error('session check failed');
        const data = (await res.json()) as SessionResponse;
        if (cancelled) return;

        if (data.authenticated && data.user) {
          setSession(data.user);
        } else {
          clearAuthToken();
          setSession(null);
          setMyList([]);
        }
        bumpData();
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setSession(null);
        setMyList([]);
      }
    }

    void loadSession();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [setSession, setMyList, bumpData]);

  return null;
}
