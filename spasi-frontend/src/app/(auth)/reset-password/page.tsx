"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, Lock, ArrowLeft } from "lucide-react";
import { AuthCardHeader } from "@/components/auth/AuthCardHeader";
import { authService } from "@/services/auth.service";
import { ApiError } from "@/lib/api-client";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const defaultEmail = (searchParams.get("email") || "").trim();
  const token = (searchParams.get("token") || "").trim();
  const hasValidParams = Boolean(defaultEmail && token);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!hasValidParams) {
      setErrorMessage("Tautan pemulihan kata sandi tidak lengkap atau tidak valid.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Kata sandi minimal harus terdiri dari 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok dengan kata sandi baru.");
      return;
    }

    try {
      setLoading(true);
      await authService.resetPassword({
        token,
        email: defaultEmail,
        password,
        password_confirmation: confirmPassword,
      });
      setIsSuccess(true);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Gagal mengatur ulang kata sandi. Tautan pemulihan mungkin sudah kedaluwarsa.");
      }
    } finally {
      setLoading(false);
    }
  };

  if (!hasValidParams) {
    return (
      <div>
        <AuthCardHeader subtitle="Atur Ulang Kata Sandi — Verifikasi tautan pemulihan akun Anda." />
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-1" strokeWidth={1.75} />
            <div className="space-y-1">
              <h2 className="font-display font-semibold text-type-body text-rose-900">
                Tautan Pemulihan Tidak Valid
              </h2>
              <p className="font-sans text-type-body text-rose-800">
                Token atau alamat e-mail pemulihan tidak ditemukan. Silakan ajukan tautan reset kata sandi baru.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href="/forgot-password"
              className="inline-flex items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-type-body font-semibold text-white hover:bg-accent-hover transition-colors"
            >
              Minta Tautan Baru
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-type-body font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              <span>Kembali ke Masuk</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AuthCardHeader subtitle="Atur Ulang Kata Sandi — Tentukan kata sandi baru yang kuat untuk akun SPASI Anda." />

      {isSuccess ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" strokeWidth={1.75} />
            <h2 className="font-display font-semibold text-type-body text-emerald-900">
              Kata Sandi Berhasil Diperbarui
            </h2>
          </div>
          <p className="mt-3 font-sans text-type-body text-emerald-800">
            Kata sandi baru Anda telah tersimpan dengan aman. Silakan masuk kembali ke akun SPASI Anda.
          </p>

          <div className="mt-6">
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-type-body font-semibold text-white shadow-none transition-colors duration-150 hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            >
              <span>Masuk ke Akun Anda</span>
            </Link>
          </div>
        </div>
      ) : (
        <div>
          {errorMessage && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-type-body text-rose-800"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-1" strokeWidth={1.75} />
              <div className="flex-1">{errorMessage}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-type-secondary font-medium text-slate-700 mb-1.5"
              >
                Alamat E-mail Terdaftar
              </label>
              <div className="relative">
                <input
                  id="email"
                  name="email"
                  type="email"
                  readOnly
                  disabled
                  value={defaultEmail}
                  className="w-full rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-type-body font-medium text-slate-500 cursor-not-allowed pr-10 select-none"
                />
                <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" strokeWidth={1.75} />
              </div>
              <p className="mt-1 text-type-secondary text-slate-400">
                Alamat e-mail dikunci dan tidak dapat diubah pada sesi pemulihan ini.
              </p>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-type-secondary font-medium text-slate-700 mb-1.5"
              >
                Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-type-body text-slate-900 placeholder:text-slate-400 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus-visible:outline-none"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-type-secondary font-medium text-slate-700 mb-1.5"
              >
                Konfirmasi Kata Sandi Baru
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-type-body text-slate-900 placeholder:text-slate-400 transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus-visible:outline-none"
                  aria-label={showConfirmPassword ? "Sembunyikan konfirmasi kata sandi" : "Tampilkan konfirmasi kata sandi"}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-type-body font-semibold text-white shadow-none transition-colors duration-150 hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                    <span>Menyimpan Kata Sandi...</span>
                  </>
                ) : (
                  <span>Simpan Kata Sandi Baru</span>
                )}
              </button>
            </div>
          </form>

          <div className="mt-8 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-type-body font-medium text-slate-600 hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:underline"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              <span>Batal &amp; Kembali ke Halaman Masuk</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-4 w-4 animate-spin text-accent" strokeWidth={1.75} />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
