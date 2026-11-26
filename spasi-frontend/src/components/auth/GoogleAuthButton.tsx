interface GoogleAuthButtonProps {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}

export function GoogleAuthButton({ label, onClick, disabled }: GoogleAuthButtonProps) {
  const isDisabled = disabled ?? !onClick;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      title={!onClick ? "Autentikasi Google segera hadir" : undefined}
      className="inline-flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-type-body font-medium text-slate-700 transition-colors duration-150 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
    >
      <span className="inline-flex items-center gap-3">
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.34 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.92 0 12s.45 3.85 1.24 5.42l4.04-3.15z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.93 6.72-4.93z"
          />
        </svg>
        <span>{label}</span>
      </span>
      {!onClick && (
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-type-label font-medium text-slate-500">
          Segera hadir
        </span>
      )}
    </button>
  );
}
