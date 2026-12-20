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
      ? 'bg-teal-50 border-[#0f766e] text-[#0f766e]'
      : status === 'deferred'
        ? 'bg-blue-50 border-[#2563eb] text-[#2563eb]'
        : status === 'rejected'
          ? 'bg-rose-50 border-rose-500 text-rose-600'
          : 'bg-[#f7f9f8] border-[#d5ddd9] text-[#647871]';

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
        <span className="h-4.5 w-4.5 rounded-full bg-emerald-500/20 border border-emerald-400 text-[#0f766e] flex items-center justify-center">
          <Check className="h-2.5 w-2.5" aria-hidden="true" />
        </span>
        <span className="text-[#0c1a17]">Logged</span>
      </li>

      {/* Connector 1 -> 2 */}
      <li
        aria-hidden="true"
        className={`h-px flex-1 max-w-12 transition-colors ${
          isSentOrBeyond ? 'bg-[#0f766e]/70' : 'bg-[#e2e7e4]'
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
              ? 'bg-teal-50 border-[#0f766e] text-[#0f766e]'
              : status === 'pending_approval'
                ? 'bg-amber-50 border-amber-500 text-amber-700'
                : 'bg-[#f7f9f8] border-[#d5ddd9] text-[#647871]'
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
              ? 'text-amber-700'
              : isDecided
                ? 'text-[#0c1a17]'
                : 'text-[#647871]'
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
            ? 'bg-[#0f766e]/70'
            : status === 'deferred'
              ? 'bg-[#2563eb]/60'
              : status === 'rejected'
                ? 'bg-rose-500/60'
                : 'bg-[#e2e7e4]'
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
              ? 'text-[#0f766e]'
              : status === 'deferred'
                ? 'text-[#2563eb]'
                : status === 'rejected'
                  ? 'text-rose-600'
                  : 'text-[#647871]'
          }
        >
          {step3Label}
        </span>
      </li>
    </ol>
  );
}
