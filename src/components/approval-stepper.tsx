'use client';

import { Check, Clock, X } from 'lucide-react';

type CrStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'deferred'
  | 'rejected';

export function ApprovalStepper({ status }: { status: CrStatus }) {
  const isSentOrBeyond = status !== 'draft';
  const isDecided =
    status === 'approved' || status === 'deferred' || status === 'rejected';

  const step3Label =
    status === 'approved'
      ? 'Approved'
      : status === 'deferred'
        ? 'Deferred'
        : status === 'rejected'
          ? 'Rejected'
          : 'Sign-Off';

  const step3Tone =
    status === 'approved'
      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
      : status === 'deferred'
        ? 'bg-sky-500/20 border-sky-400 text-sky-300'
        : status === 'rejected'
          ? 'bg-rose-500/20 border-rose-400 text-rose-300'
          : 'bg-[#0b0d10] border-[#242b35] text-zinc-500';

  return (
    <ol
      aria-label="Approval workflow progress"
      className="flex items-center gap-2 text-[11px] font-medium pt-1"
    >
      {/* Step 1: Logged */}
      <li
        aria-current={status === 'draft' ? 'step' : undefined}
        className="flex items-center gap-1.5 shrink-0"
      >
        <span className="h-4.5 w-4.5 rounded-full bg-emerald-500/20 border border-emerald-400 text-emerald-300 flex items-center justify-center">
          <Check className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
        <span className="text-zinc-200">Logged</span>
      </li>

      {/* Connector 1 -> 2 */}
      <li
        aria-hidden="true"
        className={`h-px flex-1 max-w-12 transition-colors ${
          isSentOrBeyond ? 'bg-emerald-500/60' : 'bg-[#242b35]'
        }`}
      />

      {/* Step 2: Sent for Review */}
      <li
        aria-current={status === 'pending_approval' ? 'step' : undefined}
        className="flex items-center gap-1.5 shrink-0"
      >
        <span
          className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center ${
            isDecided
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
              : status === 'pending_approval'
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-[#0b0d10] border-[#242b35] text-zinc-500'
          }`}
        >
          {isDecided ? (
            <Check className="h-2.5 w-2.5" aria-hidden="true" />
          ) : (
            <Clock className="h-2.5 w-2.5" aria-hidden="true" />
          )}
        </span>
        <span
          className={
            status === 'pending_approval'
              ? 'text-amber-200'
              : isDecided
                ? 'text-zinc-200'
                : 'text-zinc-500'
          }
        >
          In Review
        </span>
      </li>

      {/* Connector 2 -> 3 */}
      <li
        aria-hidden="true"
        className={`h-px flex-1 max-w-12 transition-colors ${
          status === 'approved'
            ? 'bg-emerald-500/60'
            : status === 'deferred'
              ? 'bg-sky-500/60'
              : status === 'rejected'
                ? 'bg-rose-500/60'
                : 'bg-[#242b35]'
        }`}
      />

      {/* Step 3: Decision */}
      <li
        aria-current={isDecided ? 'step' : undefined}
        className="flex items-center gap-1.5 shrink-0"
      >
        <span
          className={`h-4.5 w-4.5 rounded-full border flex items-center justify-center ${step3Tone}`}
        >
          {status === 'approved' ? (
            <Check className="h-2.5 w-2.5" aria-hidden="true" />
          ) : status === 'rejected' ? (
            <X className="h-2.5 w-2.5" aria-hidden="true" />
          ) : (
            <Clock className="h-2.5 w-2.5" aria-hidden="true" />
          )}
        </span>
        <span
          className={
            status === 'approved'
              ? 'text-emerald-300'
              : status === 'deferred'
                ? 'text-sky-300'
                : status === 'rejected'
                  ? 'text-rose-300'
                  : 'text-zinc-500'
          }
        >
          {step3Label}
        </span>
      </li>
    </ol>
  );
}
