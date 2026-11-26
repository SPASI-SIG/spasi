"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertCircle, Bookmark, Briefcase, Check, Sliders, User, X } from "lucide-react";
import type { User as AuthUser } from "@/types/auth";
import type { BusinessType } from "@/types/spatial";
import { ApiError } from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import { cn } from "@/lib/utils";

export interface UserPreferences {
  profession: string;
  education: string;
  defaultSector: BusinessType;
  defaultRadius: number;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  profession: "Pengusaha / Investor",
  education: "Sarjana (S1)",
  defaultSector: "fnb",
  defaultRadius: 1000,
};

const PREFS_STORAGE_KEY = "spasi.user.preferences.v1";

export function loadUserPreferences(): UserPreferences {
  if (typeof window === "undefined") return DEFAULT_USER_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    const validSector: BusinessType =
      parsed.defaultSector === "fnb" ||
      parsed.defaultSector === "retail" ||
      parsed.defaultSector === "services"
        ? parsed.defaultSector
        : DEFAULT_USER_PREFERENCES.defaultSector;
    const validRadius =
      typeof parsed.defaultRadius === "number" &&
      parsed.defaultRadius >= 500 &&
      parsed.defaultRadius <= 3000
        ? parsed.defaultRadius
        : DEFAULT_USER_PREFERENCES.defaultRadius;
    return {
      profession:
        typeof parsed.profession === "string" && parsed.profession.trim()
          ? parsed.profession
          : DEFAULT_USER_PREFERENCES.profession,
      education:
        typeof parsed.education === "string" && parsed.education.trim()
          ? parsed.education
          : DEFAULT_USER_PREFERENCES.education,
      defaultSector: validSector,
      defaultRadius: validRadius,
    };
  } catch {
    return DEFAULT_USER_PREFERENCES;
  }
}

export function saveUserPreferences(prefs: UserPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    return;
  }
}

export interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: AuthUser | null;
  onSavedAnalysesClick?: () => void;
  onPreferencesChange?: (prefs: UserPreferences) => void;
  onUserUpdated?: (user: AuthUser) => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  user,
  onSavedAnalysesClick,
  onPreferencesChange,
  onUserUpdated,
}: SettingsModalProps) {
  const [username, setUsername] = React.useState(user?.name ?? "Pengguna SPASI");
  const [email, setEmail] = React.useState(user?.email ?? "user@spasi.local");
  const [prefs, setPrefs] = React.useState<UserPreferences>(DEFAULT_USER_PREFERENCES);
  const [savedSnapshot, setSavedSnapshot] = React.useState<string>("");
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const canEditProfile =
    authService.isAuthenticated() && Boolean(user) && String(user?.id) !== "guest";

  React.useEffect(() => {
    const stored = loadUserPreferences();
    setPrefs(stored);
    setSavedSnapshot(
      JSON.stringify({
        username: user?.name ?? "Pengguna SPASI",
        email: user?.email ?? "user@spasi.local",
        ...stored,
      })
    );
  }, [user]);

  React.useEffect(() => {
    if (user) {
      setUsername(user.name);
      setEmail(user.email);
    }
  }, [user]);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const currentSnapshot = JSON.stringify({ username, email, ...prefs });
  const hasChanges = savedSnapshot !== "" && currentSnapshot !== savedSnapshot;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSavedSuccess(false);

    const profileChanged =
      canEditProfile &&
      (username.trim() !== (user?.name ?? "") || email.trim() !== (user?.email ?? ""));

    if (profileChanged) {
      if (!username.trim() || !email.trim()) {
        setSaveError("Nama pengguna dan alamat email wajib diisi.");
        return;
      }

      try {
        setSaving(true);
        const updatedUser = await authService.updateProfile({
          name: username.trim(),
          email: email.trim(),
        });
        onUserUpdated?.(updatedUser);
      } catch (err) {
        setSaveError(
          err instanceof ApiError
            ? err.message
            : "Gagal memperbarui profil akun. Silakan coba kembali."
        );
        setSaving(false);
        return;
      } finally {
        setSaving(false);
      }
    }

    saveUserPreferences(prefs);
    onPreferencesChange?.(prefs);
    setSavedSnapshot(currentSnapshot);
    setSavedSuccess(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setSavedSuccess(false), 2400);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="ui-overlay-motion fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm" />
        <Dialog.Content
          aria-labelledby="settings-title"
          className="ui-modal-motion fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-32px)] max-w-xl origin-center rounded-3xl bg-white px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] ring-1 ring-slate-950/10 shadow-2xl focus:outline-none max-h-[90vh] overflow-y-auto scroll-thin"
        >
          <div className="flex items-start justify-between gap-4 pb-2">
            <div>
              <Dialog.Title
                id="settings-title"
                className="font-display text-type-header font-bold text-slate-900"
              >
                Pengaturan
              </Dialog.Title>
              <Dialog.Description className="mt-1.5 text-type-secondary text-slate-600">
                Konfigurasi akun, profil profesi, dan preset spasial default.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Tutup pengaturan"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-7">
            <section className="space-y-3.5" aria-label="Akun Pengguna">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="font-display text-type-body font-semibold text-slate-900">
                  Akun Pengguna
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="settings-username" className="block text-type-secondary font-medium text-slate-700">
                    Nama Pengguna
                  </label>
                  <input
                    id="settings-username"
                    type="text"
                    readOnly={!canEditProfile}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className={cn(
                      "mt-1.5 w-full rounded-xl border border-slate-200/90 px-3.5 py-2.5 text-type-body transition-colors focus:outline-none",
                      canEditProfile
                        ? "bg-white text-slate-900 focus:border-accent focus:ring-2 focus:ring-accent/20"
                        : "bg-slate-100/80 text-slate-500 cursor-not-allowed"
                    )}
                  />
                </div>

                <div>
                  <label htmlFor="settings-email" className="block text-type-secondary font-medium text-slate-700">
                    Alamat Email
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    readOnly={!canEditProfile}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={cn(
                      "mt-1.5 w-full rounded-xl border border-slate-200/90 px-3.5 py-2.5 text-type-body transition-colors focus:outline-none",
                      canEditProfile
                        ? "bg-white text-slate-900 focus:border-accent focus:ring-2 focus:ring-accent/20"
                        : "bg-slate-100/80 text-slate-500 cursor-not-allowed"
                    )}
                  />
                </div>
              </div>

              {!canEditProfile && (
                <p className="text-type-label text-slate-500">
                  Masuk dengan akun SPASI untuk memperbarui nama atau email.
                </p>
              )}

              {onSavedAnalysesClick && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSavedAnalysesClick();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 -ml-2.5 text-type-body font-semibold text-accent hover:text-accent-hover hover:bg-accent-soft active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Bookmark className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Buka Daftar Analisis Tersimpan</span>
                </button>
              )}
            </section>

            <section className="space-y-3.5" aria-label="Profil Pengguna">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="font-display text-type-body font-semibold text-slate-900">
                  Profil Pengguna
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="settings-profession" className="block text-type-secondary font-medium text-slate-700">
                    Profesi / Peran
                  </label>
                  <select
                    id="settings-profession"
                    value={prefs.profession}
                    onChange={(e) => setPrefs((p) => ({ ...p, profession: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-type-body text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                  >
                    <option value="Pengusaha / Investor">Pengusaha / Investor</option>
                    <option value="Manajer Ekspansi">Manajer Ekspansi</option>
                    <option value="Konsultan Bisnis">Konsultan Bisnis</option>
                    <option value="Akademisi / Peneliti">Akademisi / Peneliti</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="settings-education" className="block text-type-secondary font-medium text-slate-700">
                    Pendidikan Terakhir
                  </label>
                  <select
                    id="settings-education"
                    value={prefs.education}
                    onChange={(e) => setPrefs((p) => ({ ...p, education: e.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-type-body text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                  >
                    <option value="Sarjana (S1)">Sarjana (S1)</option>
                    <option value="Magister (S2)">Magister (S2)</option>
                    <option value="Doktor (S3)">Doktor (S3)</option>
                    <option value="Diploma (D3/D4)">Diploma (D3/D4)</option>
                    <option value="SMA / SMK">SMA / SMK</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="space-y-3.5" aria-label="Preset Spasial Default">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="font-display text-type-body font-semibold text-slate-900">
                  Preset Spasial Default
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="settings-default-sector" className="block text-type-secondary font-medium text-slate-700">
                    Sektor Default
                  </label>
                  <select
                    id="settings-default-sector"
                    value={prefs.defaultSector}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, defaultSector: e.target.value as BusinessType }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-type-body text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                  >
                    <option value="fnb">Kuliner (F&amp;B)</option>
                    <option value="retail">Ritel &amp; Belanja</option>
                    <option value="services">Jasa &amp; Layanan</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="settings-default-radius" className="block text-type-secondary font-medium text-slate-700">
                    Radius Buffer Default
                  </label>
                  <select
                    id="settings-default-radius"
                    value={prefs.defaultRadius}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, defaultRadius: Number(e.target.value) }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 text-type-body text-slate-900 tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                  >
                    <option value={500}>500 meter</option>
                    <option value={1000}>1.000 meter</option>
                    <option value={1500}>1.500 meter</option>
                    <option value={2000}>2.000 meter</option>
                    <option value={3000}>3.000 meter</option>
                  </select>
                </div>
              </div>
            </section>

            {saveError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-type-body font-medium text-rose-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.75} aria-hidden="true" />
                <span>{saveError}</span>
              </div>
            )}

            {savedSuccess && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center justify-center gap-2 rounded-xl bg-tier-success-subtle p-3 text-type-body font-semibold text-tier-success-text"
              >
                <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Pengaturan berhasil disimpan dan diterapkan.</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-3">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-xl bg-slate-100 px-4 py-2.5 text-type-body font-semibold text-slate-700 hover:bg-slate-200/80 hover:text-slate-900 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Tutup
                </button>
              </Dialog.Close>
              <button
                type="submit"
                disabled={saving}
                className={cn(
                  "rounded-xl px-5 py-2.5 text-type-body font-semibold text-white active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed",
                  hasChanges
                    ? "bg-accent hover:bg-accent-hover"
                    : "bg-accent/90 hover:bg-accent"
                )}
              >
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
