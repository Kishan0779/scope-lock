'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  ImageIcon,
  Loader2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { formatCents } from '@/lib/money';
import { ApprovalStepper } from './approval-stepper';
import { AttachmentLightbox, type LightboxAttachment } from './attachment-lightbox';
import { useToast } from './toast-provider';

interface PublicApprovalPayload {
  project: {
    id: string;
    name: string;
    clientName: string;
    currency: string;
    originalBudgetCents: number;
    hourlyRateCents: number;
  };
  owner: {
    name: string;
    businessName: string | null;
  };
  scopeItems: Array<{
    id: string;
    title: string;
    description: string | null;
    isCompleted: boolean;
  }>;
  changeRequest: {
    id: string;
    title: string;
    description: string;
    classification: 'in_scope' | 'out_of_scope';
    estimatedHours: string;
    extraCostCents: number;
    status: 'draft' | 'pending_approval' | 'approved' | 'deferred' | 'rejected';
    tokenExpiresAt: string | null;
    clientDecisionNote: string | null;
    decidedAt: string | null;
    isExpired: boolean;
    attachments: Array<{
      id: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      downloadUrl: string | null;
    }>;
    auditLogs: Array<{
      id: string;
      actorType: string;
      actorName: string;
      action: string;
      note: string | null;
      createdAt: string;
    }>;
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PublicApprovalClient({ token }: { token: string }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [data, setData] = useState<PublicApprovalPayload | null>(null);

  const [clientName, setClientName] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState<'approved' | 'deferred' | null>(
    null
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [previewAtt, setPreviewAtt] = useState<LightboxAttachment | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/public/approve/${token}`);
        const json = await res.json();
        if (!res.ok) {
          if (!cancelled) {
            setErrorState(
              json.error || 'This approval link is invalid or has expired.'
            );
          }
          return;
        }
        if (!cancelled) {
          setData(json);
          setClientName(json.project?.clientName || '');
        }
      } catch {
        if (!cancelled) {
          setErrorState('Unable to load approval request. Please try again.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function submitDecision(decision: 'approved' | 'deferred') {
    setSubmitError(null);
    if (clientName.trim().length < 2) {
      setSubmitError('Please enter your full name to record this decision.');
      return;
    }

    setSubmitting(decision);
    try {
      const res = await fetch(`/api/public/approve/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          clientName: clientName.trim(),
          note: note.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(
          json.details?.[0]?.message ||
            json.error ||
            'Could not submit your decision.'
        );
        return;
      }

      toast(
        decision === 'approved'
          ? 'Change request approved! Receipt locked.'
          : 'Change request deferred to Phase 2.',
        'success'
      );

      // Update local state immediately to the locked receipt view
      setData((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          changeRequest: {
            ...prev.changeRequest,
            status: json.decision.status,
            clientDecisionNote: json.decision.clientDecisionNote,
            decidedAt: json.decision.decidedAt,
            auditLogs: [...prev.changeRequest.auditLogs, json.auditLog],
          },
        };
      });
    } catch {
      setSubmitError('Network error submitting your decision.');
    } finally {
      setSubmitting(null);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0d10] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-zinc-400">
          <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
          <p className="text-sm">Loading approval request...</p>
        </div>
      </div>
    );
  }

  if (errorState || !data) {
    return (
      <div className="min-h-screen bg-[#0b0d10] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border border-[#242b35] bg-[#13171e] p-8 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400">
            <XCircle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-white">
            Approval Link Unavailable
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            {errorState ||
              'This approval link could not be found. Please contact your developer for an updated link.'}
          </p>
        </div>
      </div>
    );
  }

  const { project, owner, scopeItems, changeRequest: cr } = data;
  const isDecided =
    cr.decidedAt !== null ||
    cr.status === 'approved' ||
    cr.status === 'deferred' ||
    cr.status === 'rejected';
  const canDecide = !isDecided && !cr.isExpired && cr.status === 'pending_approval';
  const updatedTotalCents =
    cr.classification === 'out_of_scope'
      ? project.originalBudgetCents + cr.extraCostCents
      : project.originalBudgetCents;

  return (
    <div className="min-h-screen bg-[#0b0d10] bg-ambient-grid text-zinc-100 flex flex-col">
      {/* Minimal Client Header */}
      <header className="border-b border-[#242b35] bg-[#0b0d10]/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Lock className="h-3.5 w-3.5" />
            </div>
            <span className="font-semibold text-sm tracking-tight">
              ScopeLock
            </span>
          </div>
          <span className="text-xs text-zinc-400 truncate">
            {owner.businessName || owner.name}
          </span>
        </div>
      </header>

      <main id="main-content" className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        {/* Status Banner for Decided / Expired */}
        {isDecided && (
          <div
            className={`rounded-xl border p-4 flex items-start gap-3 ${
              cr.status === 'approved'
                ? 'border-emerald-500/35 bg-emerald-500/10'
                : cr.status === 'deferred'
                  ? 'border-sky-500/35 bg-sky-500/10'
                  : 'border-rose-500/35 bg-rose-500/10'
            }`}
          >
            <ShieldCheck
              className={`h-5 w-5 shrink-0 mt-0.5 ${
                cr.status === 'approved'
                  ? 'text-emerald-400'
                  : cr.status === 'deferred'
                    ? 'text-sky-400'
                    : 'text-rose-400'
              }`}
            />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-white">
                Decision Recorded:{' '}
                {cr.status === 'approved'
                  ? 'Approved Extra Cost'
                  : cr.status === 'deferred'
                    ? 'Deferred to Phase 2'
                    : 'Rejected'}
              </p>
              <p className="text-xs text-zinc-300">
                This approval receipt is locked and read-only
                {cr.decidedAt
                  ? ` • ${new Date(cr.decidedAt).toISOString().replace('T', ' ').slice(0, 19)} UTC`
                  : ''}
                .
              </p>
              {cr.clientDecisionNote && (
                <p className="text-xs text-zinc-200 pt-1">
                  <span className="text-zinc-400">Note:</span>{' '}
                  {cr.clientDecisionNote}
                </p>
              )}
            </div>
          </div>
        )}

        {!isDecided && cr.isExpired && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-sm">
              <p className="font-semibold text-amber-200">
                Approval Link Expired
              </p>
              <p className="text-xs text-amber-100/80">
                This link expired and can no longer accept a decision. Please
                ask {owner.name} to send a refreshed link.
              </p>
            </div>
          </div>
        )}

        {/* Project Summary */}
        <section className="surface-card rounded-2xl border border-[#242b35] p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              Change Request Review &bull; {project.name}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              {cr.title}
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line pt-1">
              {cr.description}
            </p>
            <div className="pt-2">
              <ApprovalStepper status={cr.status} />
            </div>
          </div>

          {/* Cost Delta Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#242b35]">
            <div className="rounded-xl bg-[#0b0d10] border border-[#242b35] p-3.5">
              <p className="text-[11px] text-zinc-400">Original Budget</p>
              <p className="mt-1 font-mono text-base font-semibold text-zinc-200">
                {formatCents(project.originalBudgetCents, project.currency)}
              </p>
            </div>
            <div className="rounded-xl bg-[#0b0d10] border border-emerald-500/25 p-3.5">
              <p className="text-[11px] text-emerald-400">
                Additional Cost ({Number(cr.estimatedHours)}h est.)
              </p>
              <p className="mt-1 font-mono text-base font-bold text-emerald-400">
                {cr.classification === 'in_scope'
                  ? formatCents(0, project.currency)
                  : `+${formatCents(cr.extraCostCents, project.currency)}`}
              </p>
            </div>
            <div className="rounded-xl bg-[#0b0d10] border border-[#242b35] p-3.5">
              <p className="text-[11px] text-zinc-400">Updated If Approved</p>
              <p className="mt-1 font-mono text-base font-semibold text-white">
                {formatCents(updatedTotalCents, project.currency)}
              </p>
            </div>
          </div>

          {/* Read-Only Proof Attachments (15-min Signed Tigris URLs) */}
          {cr.attachments.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-[#242b35]">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Supporting Proof Attachments ({cr.attachments.length})
              </p>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {cr.attachments.map((att) => {
                  const isPdf = att.mimeType === 'application/pdf';
                  return att.downloadUrl ? (
                    <button
                      type="button"
                      key={att.id}
                      onClick={() =>
                        setPreviewAtt({
                          id: att.id,
                          fileName: att.fileName,
                          mimeType: att.mimeType,
                          sizeBytes: att.sizeBytes,
                          downloadUrl: att.downloadUrl!,
                        })
                      }
                      className="w-full text-left flex items-center justify-between gap-2.5 rounded-xl border border-[#242b35] bg-[#0b0d10] hover:border-sky-500/40 px-3.5 py-2.5 text-xs transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isPdf ? (
                          <FileText className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
                        ) : (
                          <ImageIcon className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="text-zinc-200 font-medium truncate">
                            {att.fileName}
                          </p>
                          <p className="text-[10px] font-mono text-zinc-400">
                            {formatBytes(att.sizeBytes)} &bull; preview
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                    </button>
                  ) : (
                    <div
                      key={att.id}
                      className="flex items-center gap-2.5 rounded-xl border border-[#242b35] bg-[#0b0d10] px-3.5 py-2.5 text-xs text-zinc-500"
                    >
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate">{att.fileName}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Action Panel (Only when pending & not expired) */}
        {canDecide && (
          <section className="surface-card rounded-2xl border border-[#242b35] p-5 sm:p-6 space-y-4 shadow-xl">
            <div>
              <h2 className="text-base font-semibold text-white">
                Record Your Decision
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Confirm whether to approve the additional cost now or defer this
                request to Phase 2. Your decision is logged with a UTC
                timestamp.
              </p>
            </div>

            <div className="space-y-3.5">
              <div>
                <label htmlFor="approval-client-name" className="block text-xs font-medium text-zinc-200 mb-1.5">
                  Your Full Name
                </label>
                <input
                  id="approval-client-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full h-10 rounded-lg border border-[#242b35] bg-[#0b0d10] px-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="approval-client-note" className="block text-xs font-medium text-zinc-200 mb-1.5">
                  Optional Note
                </label>
                <textarea
                  id="approval-client-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Any clarifying comment or timeline preference..."
                  className="w-full rounded-lg border border-[#242b35] bg-[#0b0d10] p-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500 focus:outline-none resize-none"
                />
              </div>
            </div>

            {submitError && (
              <p role="alert" className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {submitError}
              </p>
            )}

            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={submitting !== null}
                onClick={() => submitDecision('approved')}
                className="h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#042f2e] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting === 'approved' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Approve Extra Cost
              </button>
              <button
                type="button"
                disabled={submitting !== null}
                onClick={() => submitDecision('deferred')}
                className="h-11 rounded-xl border border-[#242b35] bg-[#0b0d10] hover:bg-[#1b212b] text-zinc-200 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting === 'deferred' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
                Defer to Phase 2
              </button>
            </div>
          </section>
        )}

        {/* Baseline Scope Comparison */}
        {scopeItems.length > 0 && (
          <section className="rounded-2xl border border-[#242b35] bg-[#13171e] p-5 sm:p-6 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Original Agreed Baseline Scope ({scopeItems.length})
            </h2>
            <ul className="divide-y divide-[#242b35]">
              {scopeItems.map((item) => (
                <li key={item.id} className="py-2.5 flex items-start gap-2.5">
                  {item.isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-4 w-4 text-zinc-500 shrink-0 mt-0.5" />
                  )}
                  <div className="text-sm">
                    <p
                      className={
                        item.isCompleted
                          ? 'text-zinc-400 line-through'
                          : 'text-zinc-200'
                      }
                    >
                      {item.title}
                    </p>
                    {item.description && (
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {item.description}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Audit Timeline */}
        {cr.auditLogs.length > 0 && (
          <section className="rounded-2xl border border-[#242b35] bg-[#13171e] p-5 sm:p-6 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Decision History
            </h2>
            <ol className="space-y-2.5">
              {cr.auditLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-[#0b0d10] border border-[#242b35] px-3 py-2"
                >
                  <div>
                    <span className="font-medium text-zinc-200">
                      {log.actorName}
                    </span>{' '}
                    <span className="text-zinc-500">
                      ({log.actorType}) &bull; {log.action.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {new Date(log.createdAt)
                      .toISOString()
                      .replace('T', ' ')
                      .slice(0, 19)}{' '}
                    UTC
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
      {previewAtt && (
        <AttachmentLightbox
          attachment={previewAtt}
          onClose={() => setPreviewAtt(null)}
        />
      )}
    </div>
  );
}
