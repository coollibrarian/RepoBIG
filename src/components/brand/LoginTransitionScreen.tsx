import { useEffect, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import logoBig from '@/assets/branding/logo-big.png';
import logoLibBig from '@/assets/branding/logo-lib-big.jpg';
import { InstitutionalAccentStrip } from '@/components/brand/GeospatialElements2D';
import type { ReactElement } from 'react';
import type { UserRole } from '@/types/auth';

export interface LoginTransitionScreenProps {
  role: UserRole;
  userName?: string;
  onComplete: () => void;
}

const LOADING_STEPS = [
  'Memverifikasi sesi & hak akses akun...',
  'Menyelaraskan basis data lokal & log keamanan...',
  'Menyiapkan katalog 4 pilar RepoBIG...',
];

const TOTAL_DURATION_MS = 2800;
const TICK_MS = 50;

/**
 * Fullscreen post-login transition animation with large Perpustakaan BIG emblem,
 * 2D orbital graticule rings, live progress bar, countdown, and immediate skip button.
 */
export function LoginTransitionScreen({
  role,
  userName,
  onComplete,
}: LoginTransitionScreenProps): ReactElement {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, Math.round((elapsed / TOTAL_DURATION_MS) * 100));
      setProgress(pct);
      if (pct >= 100) {
        window.clearInterval(timer);
        window.setTimeout(onComplete, 180);
      }
    }, TICK_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [onComplete]);

  const remainingSeconds = Math.max(
    0,
    Math.ceil(((100 - progress) / 100) * (TOTAL_DURATION_MS / 1000))
  );
  const stepIndex =
    progress < 35 ? 0 : progress < 72 ? 1 : 2;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#083A75] text-[#F1F5F9]">
      <InstitutionalAccentStrip />

      {/* Subtle 2D background graticule lines */}
      <svg
        viewBox="0 0 1200 720"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        aria-hidden="true"
      >
        <circle cx="600" cy="360" r="210" stroke="#0095D9" strokeWidth="1" strokeDasharray="6 6" />
        <circle cx="600" cy="360" r="320" stroke="#BFD6F2" strokeWidth="0.8" />
        <circle cx="600" cy="360" r="440" stroke="#0095D9" strokeWidth="0.7" strokeDasharray="4 8" />
        <line x1="0" y1="360" x2="1200" y2="360" stroke="#0095D9" strokeWidth="0.6" opacity="0.4" />
        <line x1="600" y1="0" x2="600" y2="720" stroke="#0095D9" strokeWidth="0.6" opacity="0.4" />
      </svg>

      {/* Top header */}
      <header className="relative z-10 flex items-center justify-between px-8 py-5">
        <div className="flex items-center gap-3">
          <div className="rounded-lg border border-[#3884D8]/40 bg-[#E4EBF2] p-1.5 shadow-sm">
            <img
              src={logoLibBig}
              alt="Logo Perpustakaan BIG"
              className="h-9 w-9 object-contain mix-blend-multiply"
            />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-[#F1F5F9]">RepoBIG</div>
            <div className="text-[11px] text-[#BFD6F2]">Perpustakaan PKIG BIG</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-lg border border-[#3884D8]/40 bg-[#E4EBF2] px-2.5 py-1 sm:flex">
            <img
              src={logoBig}
              alt="Logo Badan Informasi Geospasial"
              className="h-7 w-auto object-contain"
            />
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#3884D8]/60 bg-[#0B4F9E] px-4 py-2 text-xs font-semibold text-[#F1F5F9] transition-colors hover:bg-[#0E5EC0]"
          >
            <span>Lewati &amp; Masuk</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Center emblem + loading progress */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-12 text-center">
        <div className="relative flex h-60 w-60 items-center justify-center">
          {/* Outer rotating 2D coordinate ring */}
          <svg
            viewBox="0 0 240 240"
            className="animate-big-orbit-cw absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r="112"
              fill="none"
              stroke="#0095D9"
              strokeWidth="1.5"
              strokeDasharray="10 8"
              opacity="0.7"
            />
            <circle cx="120" cy="8" r="4" fill="#F5A623" />
            <circle cx="120" cy="232" r="3" fill="#0095D9" />
          </svg>

          {/* Inner counter-rotating ring */}
          <svg
            viewBox="0 0 240 240"
            className="animate-big-orbit-ccw absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r="94"
              fill="none"
              stroke="#F5A623"
              strokeWidth="1.25"
              strokeDasharray="24 14"
              opacity="0.65"
            />
          </svg>

          {/* Large Perpustakaan BIG Logo */}
          <div className="animate-big-float relative flex h-40 w-40 items-center justify-center rounded-2xl border-2 border-[#3884D8]/60 bg-[#E4EBF2] p-3 shadow-lg">
            <img
              src={logoLibBig}
              alt="Logo Perpustakaan Badan Informasi Geospasial"
              className="h-full w-full object-contain mix-blend-multiply"
            />
          </div>
        </div>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#3884D8]/50 bg-[#0B4F9E]/80 px-4 py-1.5 text-xs font-semibold text-[#E6F6FD]">
          <ShieldCheck className="h-4 w-4 text-[#F5A623]" />
          <span>
            {role === 'admin' ? 'Akun Pustakawan (Admin)' : 'Akun Pembaca (User)'}
            {userName ? ` • ${userName}` : ''}
          </span>
        </div>

        <h2 className="mt-5 text-sm font-medium text-[#E4EBF2]">
          {LOADING_STEPS[stepIndex]}
        </h2>

        {/* Progress Bar */}
        <div className="mt-4 w-full max-w-md space-y-2">
          <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#3884D8]/40 bg-[#05254D]">
            <div
              className="h-full rounded-full bg-[#F5A623] transition-all duration-100 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex items-center justify-between font-mono text-xs text-[#BFD6F2]">
            <span>{progress}%</span>
            <span>{remainingSeconds}d</span>
          </div>
        </div>
      </main>
    </div>
  );
}
