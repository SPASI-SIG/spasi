"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Bookmark, Briefcase, Check, ChevronDown, Sliders, User, X } from "lucide-react";
import type { User as AuthUser } from "@/types/auth";
import type { BusinessType } from "@/types/spatial";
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
}

export function SettingsModal({
  isOpen,
  onClose,
  user,
  onSavedAnalysesClick,
  onPreferencesChange,
}: SettingsModalProps) {
  const [username, setUsername] = React.useState(user?.name ?? "Pengembang SPASI");
  const [email, setEmail] = React.useState(user?.email ?? "dev@spasi.local");
  const [prefs, setPrefs] = React.useState<UserPreferences>(DEFAULT_USER_PREFERENCES);
  const [savedSnapshot, setSavedSnapshot] = React.useState<string>("");
  const [savedSuccess, setSavedSuccess] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const stored = loadUserPreferences();
    setPrefs(stored);
    setSavedSnapshot(
      JSON.stringify({
        username: user?.name ?? "Pengembang SPASI",
        email: user?.email ?? "dev@spasi.local",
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content
          aria-labelledby="settings-title"
          className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-32px)] max-w-lg origin-center rounded-2xl bg-white p-6 border border-slate-300/90 ring-1 ring-slate-900/10 shadow-2xl focus:outline-none animate-in fade-in zoom-in-[0.98] duration-200 max-h-[90vh] overflow-y-auto scroll-thin"
        >
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <Dialog.Title
                id="settings-title"
                className="font-display text-[19px] font-bold tracking-tight text-slate-900 leading-none"
              >
                Pengaturan
              </Dialog.Title>
              <Dialog.Description className="mt-1.5 text-[13px] text-slate-600">
                Konfigurasi akun, profil profesi, dan preset spasial default.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Tutup pengaturan"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <section className="space-y-3" aria-label="Akun Pengguna">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="font-display text-[14px] font-bold tracking-tight text-slate-900 leading-none">
                  Akun Pengguna
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="settings-username" className="block text-[12px] font-semibold text-slate-700">
                    Nama Pengguna
                  </label>
                  <input
                    id="settings-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="settings-email" className="block text-[12px] font-semibold text-slate-700">
                    Alamat Email
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                  />
                </div>
              </div>

              {onSavedAnalysesClick && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSavedAnalysesClick();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 -ml-2 text-[12.5px] font-semibold text-accent hover:text-accent-hover hover:bg-accent-soft active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Bookmark className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Buka Daftar Analisis Tersimpan</span>
                </button>
              )}
            </section>

            <div className="h-px bg-slate-200 w-full" aria-hidden="true" />

            <section className="space-y-3" aria-label="Profil Pengguna">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="font-display text-[14px] font-bold tracking-tight text-slate-900 leading-none">
                  Profil Pengguna
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="settings-profession" className="block text-[12px] font-semibold text-slate-700">
                    Profesi / Peran
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="settings-profession"
                      value={prefs.profession}
                      onChange={(e) => setPrefs((p) => ({ ...p, profession: e.target.value }))}
                      className="w-full appearance-none rounded-xl border border-slate-300 bg-white pl-3 pr-9 py-2 text-[13px] text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                    >
                      <option value="Pengusaha / Investor">Pengusaha / Investor</option>
                      <option value="Manajer Ekspansi">Manajer Ekspansi</option>
                      <option value="Konsultan Bisnis">Konsultan Bisnis</option>
                      <option value="Akademisi / Peneliti">Akademisi / Peneliti</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="settings-education" className="block text-[12px] font-semibold text-slate-700">
                    Pendidikan Terakhir
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="settings-education"
                      value={prefs.education}
                      onChange={(e) => setPrefs((p) => ({ ...p, education: e.target.value }))}
                      className="w-full appearance-none rounded-xl border border-slate-300 bg-white pl-3 pr-9 py-2 text-[13px] text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                    >
                      <option value="Sarjana (S1)">Sarjana (S1)</option>
                      <option value="Magister (S2)">Magister (S2)</option>
                      <option value="Doktor (S3)">Doktor (S3)</option>
                      <option value="Diploma (D3/D4)">Diploma (D3/D4)</option>
                      <option value="SMA / SMK">SMA / SMK</option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
            </section>

            <div className="h-px bg-slate-200 w-full" aria-hidden="true" />

            <section className="space-y-3" aria-label="Preset Spasial Default">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <h3 className="font-display text-[14px] font-bold tracking-tight text-slate-900 leading-none">
                  Preset Spasial Default
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="settings-default-sector" className="block text-[12px] font-semibold text-slate-700">
                    Sektor Default
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="settings-default-sector"
                      value={prefs.defaultSector}
                      onChange={(e) =>
                        setPrefs((p) => ({ ...p, defaultSector: e.target.value as BusinessType }))
                      }
                      className="w-full appearance-none rounded-xl border border-slate-300 bg-white pl-3 pr-9 py-2 text-[13px] text-slate-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                    >
                      <option value="fnb">Kuliner (F&amp;B)</option>
                      <option value="retail">Ritel &amp; Belanja</option>
                      <option value="services">Jasa &amp; Layanan</option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="settings-default-radius" className="block text-[12px] font-semibold text-slate-700">
                    Radius Buffer Default
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="settings-default-radius"
                      value={prefs.defaultRadius}
                      onChange={(e) =>
                        setPrefs((p) => ({ ...p, defaultRadius: Number(e.target.value) }))
                      }
                      className="w-full appearance-none rounded-xl border border-slate-300 bg-white pl-3 pr-9 py-2 text-[13px] text-slate-900 tabular-nums focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 transition-colors"
                    >
                      <option value={500}>500 meter</option>
                      <option value={1000}>1.000 meter</option>
                      <option value={1500}>1.500 meter</option>
                      <option value={2000}>2.000 meter</option>
                      <option value={3000}>3.000 meter</option>
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
            </section>

            {savedSuccess && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-tier-success-subtle border border-tier-success-border p-2.5 text-xs font-semibold text-tier-success-text animate-in fade-in"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                <span>Pengaturan berhasil disimpan dan diterapkan.</span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Tutup
                </button>
              </Dialog.Close>
              <button
                type="submit"
                className={cn(
                  "rounded-xl px-4 py-2 text-[13px] font-semibold text-white active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                  hasChanges
                    ? "bg-accent hover:bg-accent-hover"
                    : "bg-accent/90 hover:bg-accent"
                )}
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
