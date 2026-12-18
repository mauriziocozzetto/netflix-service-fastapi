import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiFetch, setAuthToken } from '@/lib/api';
import { useUIStore } from '@/lib/store';
import { extractApiError } from '@/lib/utils';
import type { AuthUserResponse } from '@/lib/types';

const DEMO_EMAIL = 'demo@nextflix.it';
const DEMO_PASSWORD = 'demo1234';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormState = {
  name: string;
  email: string;
  password: string;
  confirm: string;
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

const EMPTY_FORM: FormState = { name: '', email: '', password: '', confirm: '' };

export function AuthDialog() {
  const authDialogOpen = useUIStore((s) => s.authDialogOpen);
  const authDialogMode = useUIStore((s) => s.authDialogMode);
  const openAuth = useUIStore((s) => s.openAuth);
  const closeAuth = useUIStore((s) => s.closeAuth);
  const setSession = useUIStore((s) => s.setSession);
  const bumpData = useUIStore((s) => s.bumpData);

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isLogin = authDialogMode === 'login';

  const resetErrors = () => {
    setFieldErrors({});
    setFormError(null);
  };

  const setField = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((e) => ({ ...e, [key]: undefined }));
    setFormError(null);
  };

  const switchMode = (mode: 'login' | 'register') => {
    resetErrors();
    openAuth(mode);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetErrors();
      setSubmitting(false);
      closeAuth();
    }
  };

  const fillDemo = () => {
    setFieldErrors({});
    setFormError(null);
    setForm((f) => ({ ...f, email: DEMO_EMAIL, password: DEMO_PASSWORD }));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errors: FieldErrors = {};
    if (!EMAIL_RE.test(form.email.trim())) errors.email = 'Inserisci un indirizzo email valido.';
    if (!form.password) errors.password = 'Inserisci la tua password.';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
      });
      if (!res.ok) {
        const errData: unknown = await res.json().catch(() => null);
        setFormError(
          extractApiError(errData, 'Credenziali non valide. Controlla email e password.')
        );
        return;
      }

      const data = (await res.json()) as AuthUserResponse;
      if (data.accessToken) setAuthToken(data.accessToken);
      setSession({
        id: data.id,
        name: data.name,
        email: data.email,
        createdAt: data.createdAt,
      });
      bumpData();
      closeAuth();
      toast.success('Bentornato su NEXTFLIX!');
    } catch {
      setFormError('Errore di connessione. Riprova.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const name = form.name.trim();
    const email = form.email.trim();
    const errors: FieldErrors = {};
    if (!name) errors.name = 'Inserisci il tuo nome.';
    if (!EMAIL_RE.test(email)) errors.email = 'Inserisci un indirizzo email valido.';
    if (form.password.length < 8) errors.password = 'La password deve avere almeno 8 caratteri.';
    if (form.confirm !== form.password) errors.confirm = 'Le password non coincidono.';
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password: form.password }),
      });

      if (res.status === 201) {
        const data = (await res.json()) as AuthUserResponse;
        if (data.accessToken) setAuthToken(data.accessToken);
        setSession({
          id: data.id,
          name: data.name,
          email: data.email,
          createdAt: data.createdAt,
        });
        bumpData();
        closeAuth();
        toast.success(`Benvenuto su NEXTFLIX, ${name}!`);
        return;
      }

      const errData: unknown = await res.json().catch(() => null);
      setFormError(extractApiError(errData, 'Errore di connessione. Riprova.'));
    } catch {
      setFormError('Errore di connessione. Riprova.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'h-11 bg-neutral-800 border-white/10 text-white placeholder:text-white/40 focus-visible:border-white/30 focus-visible:ring-white/20';

  return (
    <Dialog open={authDialogOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md bg-[#181818] border-white/10 text-white">
        <DialogHeader>
          <div className="flex flex-col items-center gap-1.5 text-center">
            <span className="nf-logo text-3xl font-black text-[#E50914]">NEXTFLIX</span>
            <DialogTitle className="text-xl font-bold text-white">
              {isLogin ? 'Accedi' : 'Crea un account'}
            </DialogTitle>
            <DialogDescription className="text-sm text-white/60">
              {isLogin
                ? 'Che piacere rivederti! Accedi per continuare a guardare.'
                : 'Solo un paio di passaggi e sei pronto a guardare.'}
            </DialogDescription>
          </div>
        </DialogHeader>

        {isLogin ? (
          <form onSubmit={handleLogin} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-white/70">
                Email
              </Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="nome@esempio.it"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={inputClass}
                aria-invalid={Boolean(fieldErrors.email)}
                disabled={submitting}
              />
              {fieldErrors.email && <p className="text-xs text-red-400">{fieldErrors.email}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password" className="text-white/70">
                Password
              </Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="La tua password"
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                className={inputClass}
                aria-invalid={Boolean(fieldErrors.password)}
                disabled={submitting}
              />
              {fieldErrors.password && (
                <p className="text-xs text-red-400">{fieldErrors.password}</p>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded bg-red-500/10 px-3 py-2 text-sm text-red-400"
                aria-live="assertive"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded bg-[#E50914] text-sm font-bold text-white transition hover:bg-[#E50914]/85 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? 'Accesso in corso…' : 'Accedi'}
            </button>

            <button
              type="button"
              onClick={fillDemo}
              disabled={submitting}
              className="w-full rounded border border-white/20 bg-white/5 px-4 py-2 text-xs font-medium text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-60"
            >
              Usa account demo (demo@nextflix.it / demo1234)
            </button>

            <p className="text-center text-sm text-white/60">
              Non hai un account?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-white underline-offset-2 hover:underline"
              >
                Registrati
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleRegister} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="register-name" className="text-white/70">
                Nome
              </Label>
              <Input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="Il tuo nome"
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                className={inputClass}
                aria-invalid={Boolean(fieldErrors.name)}
                disabled={submitting}
              />
              {fieldErrors.name && <p className="text-xs text-red-400">{fieldErrors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="register-email" className="text-white/70">
                Email
              </Label>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="nome@esempio.it"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={inputClass}
                aria-invalid={Boolean(fieldErrors.email)}
                disabled={submitting}
              />
              {fieldErrors.email && <p className="text-xs text-red-400">{fieldErrors.email}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="register-password" className="text-white/70">
                Password
              </Label>
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                placeholder="Almeno 8 caratteri"
                value={form.password}
                onChange={(e) => setField('password', e.target.value)}
                className={inputClass}
                aria-invalid={Boolean(fieldErrors.password)}
                disabled={submitting}
              />
              {fieldErrors.password && (
                <p className="text-xs text-red-400">{fieldErrors.password}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="register-confirm" className="text-white/70">
                Conferma password
              </Label>
              <Input
                id="register-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="Ripeti la password"
                value={form.confirm}
                onChange={(e) => setField('confirm', e.target.value)}
                className={inputClass}
                aria-invalid={Boolean(fieldErrors.confirm)}
                disabled={submitting}
              />
              {fieldErrors.confirm && (
                <p className="text-xs text-red-400">{fieldErrors.confirm}</p>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded bg-red-500/10 px-3 py-2 text-sm text-red-400"
                aria-live="assertive"
              >
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded bg-[#E50914] text-sm font-bold text-white transition hover:bg-[#E50914]/85 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? 'Registrazione in corso…' : 'Registrati'}
            </button>

            <p className="text-center text-sm text-white/60">
              Hai già un account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-white underline-offset-2 hover:underline"
              >
                Accedi
              </button>
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
