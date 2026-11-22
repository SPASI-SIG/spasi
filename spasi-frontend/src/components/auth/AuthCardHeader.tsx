"use client";

interface AuthCardHeaderProps {
  subtitle: string;
}

export function AuthCardHeader({ subtitle }: AuthCardHeaderProps) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-type-header font-semibold tracking-tight text-slate-900">
        Selamat Datang di SPASI
      </h1>

      <p className="mt-2.5 font-sans text-type-secondary text-slate-600">
        {subtitle}
      </p>
    </div>
  );
}
