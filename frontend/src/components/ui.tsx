import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function PulsoMark({ size = 34 }: { size?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-[9px] bg-primary"
      style={{ width: size, height: size }}
    >
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 26 26">
        <polyline
          points="2,14 8,14 11,6 15,20 18,14 24,14"
          fill="none"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function Logo({ to = "/", light = false, size = 34 }: { to?: string; light?: boolean; size?: number }) {
  return (
    <Link to={to} className={`flex items-center gap-2.5 ${light ? "text-white" : "text-ink"}`}>
      <PulsoMark size={size} />
      <span className="font-display text-[19px] font-extrabold tracking-tight">Pulso</span>
    </Link>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent align-middle ${className}`}
    />
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-rose/40 bg-rose/10 px-4 py-3 text-sm font-medium text-rose">
      <span className="flex-1">{message}</span>
      {onRetry && (
        <button
          onClick={onRetry}
          className="rounded-lg border border-rose/40 px-3 py-1 text-xs font-bold hover:bg-rose hover:text-white"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-6"
      onClick={onClose}
    >
      <div
        className="animate-rise w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="font-display text-lg font-bold">{title}</div>
          <button onClick={onClose} className="px-1 text-faint hover:text-ink">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const inputClass =
  "w-full rounded-[10px] border border-ink/15 bg-white px-3.5 py-3 text-[14.5px] outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15";

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-[11px] bg-primary px-6 py-3 text-[15px] font-semibold text-white hover:bg-primary-deep disabled:opacity-50";

export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-[11px] border border-ink/15 bg-white px-6 py-3 text-[15px] font-semibold text-ink hover:border-primary hover:text-primary disabled:opacity-50";
