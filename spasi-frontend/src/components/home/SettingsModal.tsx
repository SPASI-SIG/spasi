"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Bookmark, Briefcase, Sliders, User, X } from "lucide-react";
import type { User as AuthUser } from "@/types/auth";
import type { BusinessType } from "@/types/spatial";

export interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: AuthUser | null;
  onSavedAnalysesClick?: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  user,
  onSavedAnalysesClick,
}: SettingsModalProps) {
  const [username, setUsername] = React.useState(user?.name ?? "Daffa Bisma");
  const [email, setEmail] = React.useState(user?.email ?? "daffa@spasi.id");
  const [profession, setProfession] = React.useState("Pengusaha / Investor");
  const [education, setEducation] = React.useState("Sarjana (S1)");
  const [defaultSector, setDefaultSector] = React.useState<BusinessType>("fnb");
  const [defaultRadius, setDefaultRadius] = React.useState<number>(1000);
  const [savedSuccess, setSavedSuccess] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      setUsername(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200" />
        <Dialog.Content
          aria-labelledby="settings-title"
          className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg origin-center rounded-2xl bg-white/95 p-6 backdrop-blur-md border border-slate-200/90 shadow-floating focus:outline-none animate-in fade-in zoom-in-[0.98] duration-200 max-h-[90vh] overflow-y-auto scrollbar-none"
        >
          <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
            <div>
              <Dialog.Title id="settings-title" className="text-[18px] font-semibold text-slate-900 leading-none">
                Pengaturan (Settings)
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[13px] text-slate-500">
                Konfigurasi akun, preferensi profesi, dan preset spasial default.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Tutup pengaturan"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="h-4 w-4" strokeWidth={1.25} />
              </button>
            </Dialog.Close>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-blue-600" strokeWidth={1.25} />
                <h3 className="text-[14px] font-semibold text-slate-900 leading-none">
                  Akun Pengguna
                </h3>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">Nama Pengguna</label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-slate-700">Alamat Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-colors"
                  />
                </div>

                {onSavedAnalysesClick && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSavedAnalysesClick();
                    }}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-600 hover:text-blue-700 active:scale-[0.97] transition-[color,transform] duration-150 pt-1"
                  >
                    <Bookmark className="h-3.5 w-3.5" strokeWidth={1.25} />
                    <span>Akses Daftar Analisis Tersimpan</span>
                  </button>
                )}
              </div>
            </div>

            <div className="h-px bg-slate-200/80 w-full" aria-hidden="true" />

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-blue-600" strokeWidth={1.25} />
                <h3 className="text-[14px] font-semibold text-slate-900 leading-none">
                  Profil Pengguna (FR-06)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">Profesi / Peran</label>
                  <select
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-colors"
                  >
                    <option value="Pengusaha / Investor">Pengusaha / Investor</option>
                    <option value="Manajer Ekspansi">Manajer Ekspansi</option>
                    <option value="Konsultan Bisnis">Konsultan Bisnis</option>
                    <option value="Akademisi / Peneliti">Akademisi / Peneliti</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-slate-700">Pendidikan Terakhir</label>
                  <select
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-colors"
                  >
                    <option value="Sarjana (S1)">Sarjana (S1)</option>
                    <option value="Magister (S2)">Magister (S2)</option>
                    <option value="Doktor (S3)">Doktor (S3)</option>
                    <option value="Diploma (D3/D4)">Diploma (D3/D4)</option>
                    <option value="SMA / SMK">SMA / SMK</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-200/80 w-full" aria-hidden="true" />

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Sliders className="h-4 w-4 text-blue-600" strokeWidth={1.25} />
                <h3 className="text-[14px] font-semibold text-slate-900 leading-none">
                  Preset Spasial Default (FR-10, FR-13)
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-slate-700">Sektor Default (FR-10)</label>
                  <select
                    value={defaultSector}
                    onChange={(e) => setDefaultSector(e.target.value as BusinessType)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-colors"
                  >
                    <option value="fnb">Kuliner (FnB)</option>
                    <option value="retail">Ritel</option>
                    <option value="services">Jasa</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-slate-700">Buffer Radius Default (FR-13)</label>
                  <select
                    value={defaultRadius}
                    onChange={(e) => setDefaultRadius(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-colors"
                  >
                    <option value={500}>500 meter</option>
                    <option value={1000}>1.000 meter</option>
                    <option value={1500}>1.500 meter</option>
                    <option value={2000}>2.000 meter</option>
                    <option value={3000}>3.000 meter</option>
                  </select>
                </div>
              </div>
            </div>

            {savedSuccess && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 p-2.5 text-center text-xs font-semibold text-emerald-800 animate-in fade-in">
                Pengaturan berhasil diperbarui.
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-xl border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-100 active:scale-[0.97] transition-[background-color,transform] duration-150"
                >
                  Tutup
                </button>
              </Dialog.Close>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-blue-700 active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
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
