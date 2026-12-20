'use client';

import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileEdit,
} from 'lucide-react';

interface VerdictBannerProps {
  tone: 'pending' | 'draft' | 'clear';
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function VerdictBanner({
  tone,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: VerdictBannerProps) {
  const styles =
    tone === 'pending'
      ? {
          wrap: 'border-amber-500/30 bg-amber-500/[0.07]',
          iconWrap: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
          btn: 'bg-amber-400 hover:bg-amber-300 text-zinc-950',
          icon: <AlertCircle className="h-4 w-4" aria-hidden="true" />,
        }
      : tone === 'draft'
        ? {
            wrap: 'border-sky-500/30 bg-sky-500/[0.07]',
            iconWrap: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
            btn: 'bg-sky-400 hover:bg-sky-300 text-zinc-950',
            icon: <FileEdit className="h-4 w-4" aria-hidden="true" />,
          }
        : {
            wrap: 'border-emerald-500/25 bg-emerald-500/[0.06]',
            iconWrap: 'bg-emerald-500/15 border-emerald-500/25 text-emerald-300',
            btn: 'bg-emerald-500 hover:bg-emerald-400 text-[#042f2e]',
            icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
          };

  return (
    <section
      role="status"
      aria-label="Workspace status summary"
      className={`rounded-xl border px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 ${styles.wrap}`}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div
          className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${styles.iconWrap}`}
        >
          {styles.icon}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="text-xs text-zinc-300/90 mt-0.5">{description}</p>
        </div>
      </div>

      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors shrink-0 ${styles.btn}`}
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}

      {actionLabel && !actionHref && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${styles.btn}`}
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
