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
          wrap: 'border-amber-200 bg-amber-50/80',
          iconWrap: 'bg-amber-100 border-amber-200 text-amber-700',
          btn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs',
          icon: <AlertCircle className="h-4 w-4" aria-hidden="true" />,
        }
      : tone === 'draft'
        ? {
            wrap: 'border-blue-200 bg-blue-50/80',
            iconWrap: 'bg-blue-100 border-blue-200 text-[#2563eb]',
            btn: 'bg-[#2563eb] hover:bg-blue-700 text-white shadow-xs',
            icon: <FileEdit className="h-4 w-4" aria-hidden="true" />,
          }
        : {
            wrap: 'border-teal-200 bg-teal-50/75',
            iconWrap: 'bg-teal-100 border-teal-200 text-[#0f766e]',
            btn: 'bg-[#0f766e] hover:bg-[#115e59] text-white shadow-xs',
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
          <p className="text-sm font-semibold text-[#0c1a17]">{title}</p>
          <p className="text-xs text-[#4a5d57] mt-0.5">{description}</p>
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
