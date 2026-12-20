'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Clock,
  Copy,
  History,
  Link2,
  Loader2,
  MessageSquareQuote,
  Tag,
  Trash2,
} from 'lucide-react';
import { formatCents } from '@/lib/money';
import { ApprovalStepper } from './approval-stepper';
import {
  AttachmentUploader,
  type AttachmentItem,
} from './attachment-uploader';
import type { AuditLogEntry } from './audit-trail-drawer';

export interface ChangeRequestData {
  id: string;
  title: string;
  description: string;
  classification: 'in_scope' | 'out_of_scope';
  estimatedHours: string;
  extraCostCents: number;
  status: 'draft' | 'pending_approval' | 'approved' | 'deferred' | 'rejected';
  approvalToken: string | null;
  clientDecisionNote: string | null;
  auditLogs: AuditLogEntry[];
  attachments: AttachmentItem[];
}

const STATUS_BADGES: Record<ChangeRequestData['status'], string> = {
  draft: 'bg-[#f1f5f3] text-[#465b55] border-[#d1dad6]',
  pending_approval: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  deferred: 'bg-blue-50 text-[#1d4ed8] border-blue-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_LABELS: Record<ChangeRequestData['status'], string> = {
  draft: 'Draft',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  deferred: 'Deferred',
  rejected: 'Rejected',
};

interface ChangeRequestCardProps {
  cr: ChangeRequestData;
  index: number;
  currency: string;
  isDemo: boolean;
  sharingId: string | null;
  copiedCrId: string | null;
  deletingCrId: string | null;
  onShare: (cr: ChangeRequestData) => void;
  onCopyExisting: (crId: string, token: string) => void;
  onOpenHistory: (cr: ChangeRequestData) => void;
  onDelete: (id: string) => void;
  onAttachmentsChange: () => Promise<void>;
}

export function ChangeRequestCard({
  cr,
  index,
  currency,
  isDemo,
  sharingId,
  copiedCrId,
  deletingCrId,
  onShare,
  onCopyExisting,
  onOpenHistory,
  onDelete,
  onAttachmentsChange,
}: ChangeRequestCardProps) {
  const isDecided = cr.status === 'approved' || cr.status === 'deferred';
  const isCopied = copiedCrId === cr.id;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className="surface-card rounded-2xl border border-[#dfe6e3] hover:border-[#b5c5bf] p-5 sm:p-6 space-y-4 transition-colors"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                cr.classification === 'out_of_scope'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-[#f1f5f3] text-[#465b55] border-[#d1dad6]'
              }`}
            >
              <Tag className="h-3 w-3" aria-hidden="true" />
              {cr.classification === 'out_of_scope'
                ? 'Out of Scope'
                : 'In Scope'}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${STATUS_BADGES[cr.status]}`}
            >
              {STATUS_LABELS[cr.status]}
            </span>
          </div>

          <h3 className="text-lg font-bold text-[#0c1a17] leading-snug">
            {cr.title}
          </h3>
          <p className="text-[15px] text-[#465b55] leading-relaxed whitespace-pre-line max-w-3xl">
            {cr.description}
          </p>
          <div className="pt-1">
            <ApprovalStepper status={cr.status} />
          </div>
        </div>

        <div className="text-right shrink-0 rounded-xl bg-[#f4f7f6] border border-[#e2e7e4] px-4 py-2.5">
          <p className="font-mono text-xl font-bold text-[#0c1a17] tabular-nums">
            {cr.classification === 'in_scope'
              ? formatCents(0, currency)
              : `+${formatCents(cr.extraCostCents, currency)}`}
          </p>
          <p className="text-xs font-medium text-[#465b55] inline-flex items-center gap-1 mt-0.5">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {Number(cr.estimatedHours)}h est.
          </p>
        </div>
      </div>

      {cr.clientDecisionNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#e2e7e4] bg-[#f7f9f8] px-4 py-3 text-sm text-[#334640]">
          <MessageSquareQuote
            className="h-4 w-4 text-[#0f766e] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <span className="font-semibold text-[#0c1a17] mr-1">
              Client note:
            </span>
            {cr.clientDecisionNote}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          {!isDecided && (
            <button
              type="button"
              onClick={() => onShare(cr)}
              disabled={sharingId === cr.id}
              className={
                isCopied
                  ? 'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border bg-emerald-50 border-emerald-400 text-emerald-800 text-xs font-semibold shadow-xs transition-all cursor-pointer'
                  : 'btn-blue h-9 px-3.5 text-xs'
              }
            >
              {sharingId === cr.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : isCopied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {isCopied
                  ? 'Copied!'
                  : cr.approvalToken
                    ? 'Copy Approval Link'
                    : 'Share for Approval'}
              </span>
            </button>
          )}
          {cr.approvalToken && isDecided && (
            <button
              type="button"
              onClick={() => onCopyExisting(cr.id, cr.approvalToken!)}
              className={
                isCopied
                  ? 'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border bg-emerald-50 border-emerald-400 text-emerald-800 text-xs font-semibold shadow-xs transition-all cursor-pointer'
                  : 'btn-secondary h-9 px-3.5 text-xs'
              }
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#465b55]" aria-hidden="true" />
              )}
              {isCopied ? 'Copied!' : 'Copy Receipt Link'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenHistory(cr)}
            className="btn-secondary h-9 px-3.5 text-xs"
          >
            <History className="h-3.5 w-3.5 text-[#465b55]" aria-hidden="true" />
            Audit Trail ({cr.auditLogs.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => onDelete(cr.id)}
          disabled={deletingCrId === cr.id}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium text-[#647871] hover:text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
          aria-label="Delete change request"
        >
          {deletingCrId === cr.id ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">Delete</span>
        </button>
      </div>

      <AttachmentUploader
        changeRequestId={cr.id}
        attachments={cr.attachments}
        isDemo={isDemo}
        onChange={onAttachmentsChange}
      />
    </motion.article>
  );
}
