import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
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
import { apiFetch, clearAuthToken, setAuthToken } from '@/lib/api';
import { useUIStore, type AccountTab } from '@/lib/store';
import { cn, extractApiError } from '@/lib/utils';
import type { User } from '@/lib/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INPUT_CLASS =
  'h-11 bg-neutral-800 border-white/10 text-white placeholder:text-white/40 focus-visible:border-white/30 focus-visible:ring-white/20';

function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
  disabled: boolean;
  invalid: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${INPUT_CLASS} pr-10`}
        aria-invalid={invalid}
        disabled={disabled}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white"
        aria-label={visible ? 'Nascondi password' : 'Mostra password'}
        tabIndex={-1}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function AccountDialog() {
  const {
    user,
    tab,
    setTab,
    accountDialogOpen,
    accountDialogTab,
    openAccount,
    closeAccount,
    setSession,
    setMyList,
    bumpData,
  } = useUIStore();

  // Profile tab state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [profilePassword, setProfilePassword] = useState('');

  // Password tab state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Delete account tab state
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (accountDialogOpen && user) {
      setName(user.name);
      setEmail(user.email);
      setProfilePassword('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setDeletePassword('');
      setDeleteConfirmText('');
      setFieldErrors({});
      setFormError(null);
      setSubmitting(false);
    }
  }, [accountDialogOpen, user]);

  if (!user) return null;

  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();
  const emailChanged = normalizedEmail !== user.email.toLowerCase();
  const profileChanged = trimmedName !== user.name || emailChanged;

  const memberSince =
    typeof user.createdAt === 'number'
      ? new Intl.DateTimeFormat('it-IT', { dateStyle: 'medium' }).format(new Date(user.createdAt))
      : null;

  const clearTransientState = () => {
    setFieldErrors({});
    setFormError(null);
    setProfilePassword('');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setDeletePassword('');
    setDeleteConfirmText('');
  };

  const handleSwitchTab = (nextTab: AccountTab) => {
    if (submitting) return;
    clearTransientState();
    setName(user.name);
    setEmail(user.email);
    openAccount(nextTab);
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      clearTransientState();
      setSubmitting(false);
      closeAccount();
    }
  };

  const clearFieldError = (key: string) => {
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError(null);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !profileChanged) return;

    const errors: Record<string, string> = {};
    if (trimmedName.length < 2) errors.name = 'Il nome deve avere almeno 2 caratteri.';
    else if (trimmedName.length > 40) errors.name = 'Il nome può avere al massimo 40 caratteri.';

    if (!EMAIL_RE.test(normalizedEmail)) errors.email = 'Inserisci un indirizzo email valido.';
    else if (normalizedEmail.length > 100)
      errors.email = "L'email può avere al massimo 100 caratteri.";

    if (emailChanged && !profilePassword) {
      errors.profilePassword = "Inserisci la password attuale per modificare l'email.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: normalizedEmail,
          ...(emailChanged ? { currentPassword: profilePassword } : {}),
        }),
      });
      if (!res.ok) {
        const errData: unknown = await res.json().catch(() => null);
        setFormError(extractApiError(errData, 'Impossibile aggiornare il profilo.'));
        return;
      }

      const updatedUser = (await res.json()) as User;
      setSession(updatedUser);
      setName(updatedUser.name);
      setEmail(updatedUser.email);
      setProfilePassword('');
      toast.success('Profilo aggiornato con successo');
    } catch {
      setFormError('Errore di connessione. Riprova.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errors: Record<string, string> = {};
    if (!currentPassword) errors.currentPassword = 'Inserisci la password attuale.';
    if (newPassword.length < 8) {
      errors.newPassword = 'La nuova password deve avere almeno 8 caratteri.';
    } else if (newPassword.length > 72) {
      errors.newPassword = 'La nuova password può avere al massimo 72 caratteri.';
    } else if (newPassword === currentPassword) {
      errors.newPassword = 'La nuova password deve essere diversa da quella attuale.';
    }
    if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Le password non coincidono.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      if (!res.ok) {
        const errData: unknown = await res.json().catch(() => null);
        setFormError(extractApiError(errData, 'Impossibile aggiornare la password.'));
        return;
      }

      const data = (await res.json().catch(() => null)) as { accessToken?: string } | null;
      if (data?.accessToken) setAuthToken(data.accessToken);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password aggiornata con successo');
    } catch {
      setFormError('Errore di connessione. Riprova.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const errors: Record<string, string> = {};
    if (!deletePassword) errors.deletePassword = 'Inserisci la tua password attuale.';
    if (deleteConfirmText.trim() !== 'ELIMINA') {
      errors.deleteConfirmText = 'Scrivi ELIMINA per confermare.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/auth/me', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      });
      if (!res.ok) {
        const errData: unknown = await res.json().catch(() => null);
        setFormError(extractApiError(errData, "Impossibile eliminare l'account."));
        return;
      }

      clearAuthToken();
      setSession(null);
      setMyList([]);
      bumpData();
      if (tab === 'mylist') setTab('home');
      clearTransientState();
      closeAccount();
      toast.success('Il tuo account è stato eliminato');
    } catch {
      setFormError('Errore di connessione. Riprova.');
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: Array<{ key: AccountTab; label: string; icon: typeof UserIcon }> = [
    { key: 'profile', label: 'Profilo', icon: UserIcon },
    { key: 'password', label: 'Password', icon: KeyRound },
    { key: 'danger', label: 'Elimina account', icon: Trash2 },
  ];

  return (
    <Dialog open={accountDialogOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#181818] text-white sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3.5 text-left">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-gradient-to-br from-amber-400 via-orange-500 to-red-500">
              <span className="text-xl font-black text-[#141414]">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <DialogTitle className="truncate text-lg font-bold text-white">
                {user.name}
              </DialogTitle>
              <DialogDescription className="truncate text-sm text-white/60">
                {user.email}
              </DialogDescription>
              {memberSince && (
                <p className="mt-0.5 text-xs text-white/40">Membro dal {memberSince}</p>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Tab bar */}
        <div
          className="grid grid-cols-3 gap-1 rounded-md bg-neutral-900 p-1"
          role="tablist"
          aria-label="Sezioni gestione account"
        >
          {tabs.map(({ key, label, icon: Icon }) => {
            const active = accountDialogTab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={submitting}
                onClick={() => handleSwitchTab(key)}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded px-2 py-2 text-xs font-semibold transition sm:text-sm',
                  active
                    ? key === 'danger'
                      ? 'bg-[#E50914] text-white'
                      : 'bg-white/15 text-white'
                    : key === 'danger'
                      ? 'text-red-400/80 hover:bg-white/5 hover:text-red-400'
                      : 'text-white/60 hover:bg-white/5 hover:text-white'
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {accountDialogTab === 'profile' && (
          <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="account-name" className="text-white/70">
                Nome
              </Label>
              <Input
                id="account-name"
                type="text"
                autoComplete="name"
                placeholder="Il tuo nome"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError('name');
                }}
                className={INPUT_CLASS}
                aria-invalid={Boolean(fieldErrors.name)}
                disabled={submitting}
              />
              {fieldErrors.name && <p className="text-xs text-red-400">{fieldErrors.name}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="account-email" className="text-white/70">
                Email
              </Label>
              <Input
                id="account-email"
                type="email"
                autoComplete="email"
                placeholder="nome@esempio.it"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                className={INPUT_CLASS}
                aria-invalid={Boolean(fieldErrors.email)}
                disabled={submitting}
              />
              {fieldErrors.email && <p className="text-xs text-red-400">{fieldErrors.email}</p>}
            </div>

            {emailChanged && (
              <div className="space-y-1.5">
                <Label htmlFor="account-profile-password" className="text-white/70">
                  Password attuale (richiesta per cambiare email)
                </Label>
                <PasswordInput
                  id="account-profile-password"
                  value={profilePassword}
                  onChange={(v) => {
                    setProfilePassword(v);
                    clearFieldError('profilePassword');
                  }}
                  placeholder="Inserisci la tua password attuale"
                  autoComplete="current-password"
                  disabled={submitting}
                  invalid={Boolean(fieldErrors.profilePassword)}
                />
                {fieldErrors.profilePassword && (
                  <p className="text-xs text-red-400">{fieldErrors.profilePassword}</p>
                )}
              </div>
            )}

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
              disabled={submitting || !profileChanged}
              className="flex h-11 w-full items-center justify-center gap-2 rounded bg-[#E50914] text-sm font-bold text-white transition hover:bg-[#E50914]/85 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? 'Salvataggio…' : 'Salva modifiche'}
            </button>
          </form>
        )}

        {accountDialogTab === 'password' && (
          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="account-current-password" className="text-white/70">
                Password attuale
              </Label>
              <PasswordInput
                id="account-current-password"
                value={currentPassword}
                onChange={(v) => {
                  setCurrentPassword(v);
                  clearFieldError('currentPassword');
                }}
                placeholder="Inserisci la password attuale"
                autoComplete="current-password"
                disabled={submitting}
                invalid={Boolean(fieldErrors.currentPassword)}
              />
              {fieldErrors.currentPassword && (
                <p className="text-xs text-red-400">{fieldErrors.currentPassword}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="account-new-password" className="text-white/70">
                Nuova password
              </Label>
              <PasswordInput
                id="account-new-password"
                value={newPassword}
                onChange={(v) => {
                  setNewPassword(v);
                  clearFieldError('newPassword');
                }}
                placeholder="Almeno 8 caratteri"
                autoComplete="new-password"
                disabled={submitting}
                invalid={Boolean(fieldErrors.newPassword)}
              />
              {fieldErrors.newPassword && (
                <p className="text-xs text-red-400">{fieldErrors.newPassword}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="account-confirm-password" className="text-white/70">
                Conferma nuova password
              </Label>
              <PasswordInput
                id="account-confirm-password"
                value={confirmPassword}
                onChange={(v) => {
                  setConfirmPassword(v);
                  clearFieldError('confirmPassword');
                }}
                placeholder="Ripeti la nuova password"
                autoComplete="new-password"
                disabled={submitting}
                invalid={Boolean(fieldErrors.confirmPassword)}
              />
              {fieldErrors.confirmPassword && (
                <p className="text-xs text-red-400">{fieldErrors.confirmPassword}</p>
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
              {submitting ? 'Aggiornamento…' : 'Aggiorna password'}
            </button>
          </form>
        )}

        {accountDialogTab === 'danger' && (
          <form onSubmit={handleDeleteSubmit} noValidate className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-red-500/30 bg-red-500/10 p-3.5 text-sm text-red-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-semibold text-red-300">Azione irreversibile</p>
                <p className="text-xs leading-relaxed text-red-200/80">
                  L&apos;eliminazione dell&apos;account rimuoverà definitivamente il tuo profilo,{' '}
                  <em>La mia lista</em> e tutto lo storico di avanzamento visione. Questa operazione
                  non può essere annullata.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="account-delete-password" className="text-white/70">
                Password attuale
              </Label>
              <PasswordInput
                id="account-delete-password"
                value={deletePassword}
                onChange={(v) => {
                  setDeletePassword(v);
                  clearFieldError('deletePassword');
                }}
                placeholder="Inserisci la tua password"
                autoComplete="current-password"
                disabled={submitting}
                invalid={Boolean(fieldErrors.deletePassword)}
              />
              {fieldErrors.deletePassword && (
                <p className="text-xs text-red-400">{fieldErrors.deletePassword}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="account-delete-confirm" className="text-white/70">
                Scrivi <span className="font-mono font-bold text-white">ELIMINA</span> per
                confermare
              </Label>
              <Input
                id="account-delete-confirm"
                type="text"
                autoComplete="off"
                placeholder="ELIMINA"
                value={deleteConfirmText}
                onChange={(e) => {
                  setDeleteConfirmText(e.target.value);
                  clearFieldError('deleteConfirmText');
                }}
                className={INPUT_CLASS}
                aria-invalid={Boolean(fieldErrors.deleteConfirmText)}
                disabled={submitting}
              />
              {fieldErrors.deleteConfirmText && (
                <p className="text-xs text-red-400">{fieldErrors.deleteConfirmText}</p>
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
              disabled={submitting || deleteConfirmText.trim() !== 'ELIMINA' || !deletePassword}
              className="flex h-11 w-full items-center justify-center gap-2 rounded bg-[#E50914] text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? 'Eliminazione in corso…' : 'Elimina definitivamente account'}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
