'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  FileDown,
  History,
  Link2,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { formatCents } from '@/lib/money';
import {
  AttachmentUploader,
  type AttachmentItem,
} from './attachment-uploader';
import {
  AuditTrailDrawer,
  type AuditLogEntry,
} from './audit-trail-drawer';
import { NewChangeRequestModal } from './new-change-request-modal';
import { ApprovalStepper } from './approval-stepper';
import { VerdictBanner } from './verdict-banner';
import { useToast } from './toast-provider';

interface ProjectData {
  id: string;
  name: string;
  clientName: string;
  clientEmail: string | null;
  currency: string;
  originalBudgetCents: number;
  hourlyRateCents: number;
  status: string;
}

interface BudgetRollup {
  originalBudgetCents: number;
  approvedExtrasCents: number;
  pendingExposureCents: number;
  deferredCents: number;
  updatedTotalCents: number;
}

interface ScopeItemData {
  id: string;
  title: string;
  description: string | null;
  isCompleted: boolean;
}

interface ChangeRequestData {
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
  draft: 'bg-[#f1f5f3] text-[#4a5d57] border-[#d5ddd9]',
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  deferred: 'bg-blue-50 text-[#2563eb] border-blue-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_LABELS: Record<ChangeRequestData['status'], string> = {
  draft: 'Draft',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  deferred: 'Deferred',
  rejected: 'Rejected',
};

export function ProjectDetailClient({
  projectId,
  isDemo,
}: {
  projectId: string;
  isDemo: boolean;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState(false);

  const [project, setProject] = useState<ProjectData | null>(null);
  const [budget, setBudget] = useState<BudgetRollup | null>(null);
  const [scopeItems, setScopeItems] = useState<ScopeItemData[]>([]);
  const [changeRequests, setChangeRequests] = useState<ChangeRequestData[]>([]);

  const [activeTab, setActiveTab] = useState<'requests' | 'scope'>('requests');
  const [statusFilter, setStatusFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');

  const [newScopeTitle, setNewScopeTitle] = useState('');
  const [newScopeDesc, setNewScopeDesc] = useState('');
  const [addingScope, setAddingScope] = useState(false);

  const [crModalOpen, setCrModalOpen] = useState(false);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [copiedCrId, setCopiedCrId] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function markCopied(id: string) {
    setCopiedCrId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedCrId((prev) => (prev === id ? null : prev));
    }, 2000);
  }
  const [deletingCrId, setDeletingCrId] = useState<string | null>(null);
  const [historyCr, setHistoryCr] = useState<ChangeRequestData | null>(null);

  async function loadProject() {
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      if (res.status === 404) {
        setNotFoundError(true);
        return;
      }
      if (!res.ok) throw new Error('Failed to load project');
      const data = await res.json();
      setProject(data.project);
      setBudget(data.budget);
      setScopeItems(data.scopeItems || []);
      setChangeRequests(data.changeRequests || []);
      setHistoryCr((prev) =>
        prev
          ? (data.changeRequests || []).find(
              (r: ChangeRequestData) => r.id === prev.id
            ) || null
          : null
      );
    } catch {
      toast('Could not load project details.', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}`);
        if (res.status === 404) {
          if (!cancelled) setNotFoundError(true);
          return;
        }
        if (!res.ok) throw new Error('Failed to load project');
        const data = await res.json();
        if (!cancelled) {
          setProject(data.project);
          setBudget(data.budget);
          setScopeItems(data.scopeItems || []);
          setChangeRequests(data.changeRequests || []);
        }
      } catch {
        if (!cancelled) toast('Could not load project details.', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [projectId, toast]);

  async function handleAddScopeItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newScopeTitle.trim()) return;
    setAddingScope(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/scope-items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newScopeTitle.trim(),
          description: newScopeDesc.trim(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast(data.error || 'Could not add deliverable.', 'error');
        return;
      }
      setNewScopeTitle('');
      setNewScopeDesc('');
      toast('Deliverable added to baseline scope.', 'success');
      await loadProject();
    } catch {
      toast('Network error adding deliverable.', 'error');
    } finally {
      setAddingScope(false);
    }
  }

  async function handleToggleScope(item: ScopeItemData) {
    try {
      const res = await fetch(`/api/scope-items/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCompleted: !item.isCompleted }),
      });
      if (!res.ok) throw new Error();
      await loadProject();
    } catch {
      toast('Could not update deliverable.', 'error');
    }
  }

  async function handleDeleteScope(id: string) {
    try {
      const res = await fetch(`/api/scope-items/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error();
      toast('Deliverable removed.', 'success');
      await loadProject();
    } catch {
      toast('Could not remove deliverable.', 'error');
    }
  }

  async function handleShareForApproval(cr: ChangeRequestData) {
    setSharingId(cr.id);
    try {
      const res = await fetch(`/api/change-requests/${cr.id}/share`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not generate approval link.', 'error');
        return;
      }
      const link = `${window.location.origin}${data.approvalPath}`;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link).catch(() => {});
      }
      markCopied(cr.id);
      toast('Client approval link copied to clipboard!', 'success');
      await loadProject();
    } catch {
      toast('Network error generating link.', 'error');
    } finally {
      setSharingId(null);
    }
  }

  async function handleCopyExistingLink(crId: string, token: string) {
    const link = `${window.location.origin}/approve/${token}`;
    try {
      await navigator.clipboard.writeText(link);
      markCopied(crId);
      toast('Approval link copied!', 'success');
    } catch {
      toast(link, 'info');
    }
  }

  async function handleDeleteCr(id: string) {
    setDeletingCrId(id);
    try {
      const res = await fetch(`/api/change-requests/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error();
      toast('Change request deleted.', 'success');
      await loadProject();
    } catch {
      toast('Could not delete change request.', 'error');
    } finally {
      setDeletingCrId(null);
    }
  }

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full space-y-6">
        <div className="h-8 w-48 rounded-lg bg-white animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl bg-white border border-[#e2e7e4] animate-pulse"
            />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-white border border-[#e2e7e4] animate-pulse" />
      </main>
    );
  }

  if (notFoundError || !project || !budget) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="text-xl font-semibold text-[#0c1a17]">Project not found</h1>
        <p className="text-sm text-[#4a5d57]">
          This project does not exist or you do not have access to it.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-lg border border-[#e2e7e4] bg-white px-4 py-2 text-sm text-[#0c1a17] hover:bg-[#eef2f0]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </main>
    );
  }

  const barBase = Math.max(
    budget.originalBudgetCents +
      budget.approvedExtrasCents +
      budget.pendingExposureCents,
    1
  );
  const originalPct = Math.round((budget.originalBudgetCents / barBase) * 100);
  const approvedPct = Math.round((budget.approvedExtrasCents / barBase) * 100);
  const pendingPct = Math.max(0, 100 - originalPct - approvedPct);

  const filteredRequests = changeRequests.filter((cr) => {
    if (statusFilter !== 'all' && cr.status !== statusFilter) return false;
    if (classFilter !== 'all' && cr.classification !== classFilter) return false;
    return true;
  });

  return (
    <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full space-y-7">
      {/* Header */}
      <div className="space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4a5d57] hover:text-[#0f766e] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Projects
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0c1a17]">
                {project.name}
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border bg-teal-50 text-[#0f766e] border-teal-200">
                {project.status}
              </span>
            </div>
            <p className="text-sm text-[#4a5d57] mt-1">
              Client: <span className="text-[#0c1a17]">{project.clientName}</span>
              {project.clientEmail ? ` • ${project.clientEmail}` : ''} &bull;
              Rate:{' '}
              <span className="font-mono text-[#0c1a17]">
                {formatCents(project.hourlyRateCents, project.currency)}/hr
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/projects/${project.id}/summary`}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#e2e7e4] bg-white hover:bg-[#eef2f0] text-xs font-medium text-[#0c1a17] transition-colors"
            >
              <FileDown className="h-3.5 w-3.5" />
              Billing Summary
            </Link>
            <button
              type="button"
              onClick={() => setCrModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Log Change Request
            </button>
          </div>
        </div>
      </div>

      {/* Verdict-First Action Banner */}
      {(() => {
        const pendingCrs = changeRequests.filter((cr) => cr.status === 'pending_approval');
        const draftCrs = changeRequests.filter((cr) => cr.status === 'draft');
        if (pendingCrs.length > 0) {
          return (
            <VerdictBanner
              tone="pending"
              title={`${pendingCrs.length} request${pendingCrs.length === 1 ? '' : 's'} (${formatCents(budget.pendingExposureCents, project.currency)}) awaiting client sign-off`}
              description="Filter pending items to copy or follow up on the approval link."
              actionLabel="Show pending"
              onAction={() => {
                setActiveTab('requests');
                setStatusFilter('pending_approval');
                setClassFilter('all');
              }}
            />
          );
        }
        if (draftCrs.length > 0) {
          return (
            <VerdictBanner
              tone="draft"
              title={`${draftCrs.length} draft request${draftCrs.length === 1 ? '' : 's'} ready to send`}
              description="Share a zero-login approval link so your client can sign off."
              actionLabel="Show drafts"
              onAction={() => {
                setActiveTab('requests');
                setStatusFilter('draft');
                setClassFilter('all');
              }}
            />
          );
        }
        return (
          <VerdictBanner
            tone="clear"
            title="All change requests are resolved"
            description="No pending client approvals or unsent drafts on this project."
          />
        );
      })()}

      {/* Live Budget Impact */}
      <section className="space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="surface-card rounded-xl border border-[#e2e7e4] border-t-2 border-t-[#9fb0a8] p-4">
            <p className="text-xs text-[#334640]">Original Budget</p>
            <p className="mt-1.5 text-lg sm:text-xl font-bold font-mono text-[#0c1a17] tabular-nums">
              {formatCents(budget.originalBudgetCents, project.currency)}
            </p>
          </div>
          <div className="surface-card rounded-xl border border-[#e2e7e4] border-t-2 border-t-[#059669] p-4">
            <p className="text-xs text-emerald-700">Approved Extras</p>
            <p className="mt-1.5 text-lg sm:text-xl font-bold font-mono text-[#0f766e] tabular-nums">
              +{formatCents(budget.approvedExtrasCents, project.currency)}
            </p>
          </div>
          <div className="surface-card rounded-xl border border-[#e2e7e4] border-t-2 border-t-[#d97706] p-4">
            <p className="text-xs text-amber-700">Pending Exposure</p>
            <p className="mt-1.5 text-lg sm:text-xl font-bold font-mono text-amber-700 tabular-nums">
              {formatCents(budget.pendingExposureCents, project.currency)}
            </p>
          </div>
          <div className="surface-card rounded-xl border border-[#e2e7e4] border-t-2 border-t-[#2563eb] p-4">
            <p className="text-xs text-[#2563eb]">Updated Project Total</p>
            <p className="mt-1.5 text-lg sm:text-xl font-bold font-mono text-[#0c1a17] tabular-nums">
              {formatCents(budget.updatedTotalCents, project.currency)}
            </p>
          </div>
        </div>
        <div className="h-2 w-full rounded-full bg-white border border-[#e2e7e4] overflow-hidden flex">
          <div className="h-full bg-[#9fb0a8] transition-all duration-300" style={{ width: `${originalPct}%` }} />
          <div className="h-full bg-[#059669] transition-all duration-300" style={{ width: `${approvedPct}%` }} />
          <div className="h-full bg-amber-500 transition-all duration-300" style={{ width: `${pendingPct}%` }} />
        </div>
      </section>

      {/* Tabs */}
      <div role="tablist" aria-label="Project sections" className="flex items-center gap-1 border-b border-[#e2e7e4]">
        <button
          type="button"
          role="tab" aria-selected={activeTab === 'requests'} onClick={() => setActiveTab('requests')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === 'requests'
              ? 'border-[#0f766e] text-[#0f766e]'
              : 'border-transparent text-[#4a5d57] hover:text-[#0c1a17]'
          }`}
        >
          Change Requests ({changeRequests.length})
        </button>
        <button
          type="button"
          role="tab" aria-selected={activeTab === 'scope'} onClick={() => setActiveTab('scope')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer ${
            activeTab === 'scope'
              ? 'border-[#0f766e] text-[#0f766e]'
              : 'border-transparent text-[#4a5d57] hover:text-[#0c1a17]'
          }`}
        >
          Baseline Scope ({scopeItems.length})
        </button>
      </div>

      {activeTab === 'requests' ? (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by scope classification" value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="h-8 rounded-lg border border-[#e2e7e4] bg-white px-2.5 text-xs text-[#0c1a17] focus:border-[#0f766e] focus:outline-none"
            >
              <option value="all">All Types</option>
              <option value="out_of_scope">Out of Scope</option>
              <option value="in_scope">In Scope</option>
            </select>
            <select
              aria-label="Filter by status" value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-[#e2e7e4] bg-white px-2.5 text-xs text-[#0c1a17] focus:border-[#0f766e] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="pending_approval">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="deferred">Deferred</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {filteredRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#e2e7e4] bg-[#f7f9f8] p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#334640]">
                No matching change requests
              </p>
              <p className="text-xs text-[#647871]">
                Log incoming client requests to classify scope boundaries and
                collect formal approval.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {filteredRequests.map((cr) => {
                const isDecided =
                  cr.status === 'approved' || cr.status === 'deferred';
                return (
                  <article
                    key={cr.id}
                    className="surface-card rounded-xl border border-[#e2e7e4] hover:border-[#c8d3cd] p-4 sm:p-5 space-y-3.5 transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                              cr.classification === 'out_of_scope'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-[#f1f5f3] text-[#4a5d57] border-[#d5ddd9]'
                            }`}
                          >
                            {cr.classification === 'out_of_scope'
                              ? 'Out of Scope'
                              : 'In Scope'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_BADGES[cr.status]}`}
                          >
                            {STATUS_LABELS[cr.status]}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-[#0c1a17]">
                          {cr.title}
                        </h3>
                        <p className="text-xs text-[#4a5d57] leading-relaxed whitespace-pre-line">
                          {cr.description}
                        </p>
                        <ApprovalStepper status={cr.status} />
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-base font-bold text-[#0c1a17] tabular-nums">
                          {cr.classification === 'in_scope'
                            ? formatCents(0, project.currency)
                            : `+${formatCents(cr.extraCostCents, project.currency)}`}
                        </p>
                        <p className="text-[11px] text-[#647871] inline-flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {Number(cr.estimatedHours)}h est.
                        </p>
                      </div>
                    </div>

                    {cr.clientDecisionNote && (
                      <div className="rounded-lg border border-[#e2e7e4] bg-[#f7f9f8] px-3 py-2 text-xs text-[#334640]">
                        <span className="font-semibold text-[#4a5d57] mr-1">
                          Client note:
                        </span>
                        {cr.clientDecisionNote}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!isDecided && (
                          <button
                            type="button"
                            onClick={() => handleShareForApproval(cr)}
                            disabled={sharingId === cr.id}
                            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-xs font-medium transition-all duration-200 disabled:opacity-50 cursor-pointer ${
                              copiedCrId === cr.id
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-800 shadow-xs'
                                : 'bg-blue-50 hover:bg-blue-100 border-blue-200 text-[#2563eb]'
                            }`}
                          >
                            {sharingId === cr.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                            ) : copiedCrId === cr.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {copiedCrId === cr.id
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
                            onClick={() =>
                              handleCopyExistingLink(cr.id, cr.approvalToken!)
                            }
                            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-xs font-medium transition-all duration-200 cursor-pointer ${
                              copiedCrId === cr.id
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-800 shadow-xs'
                                : 'border-[#e2e7e4] bg-[#f7f9f8] hover:bg-[#eef2f0] text-[#334640]'
                            }`}
                          >
                            {copiedCrId === cr.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {copiedCrId === cr.id ? 'Copied!' : 'Copy Receipt Link'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setHistoryCr(cr)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#e2e7e4] bg-[#f7f9f8] hover:bg-[#eef2f0] text-[#334640] text-xs font-medium transition-colors cursor-pointer"
                        >
                          <History className="h-3.5 w-3.5" />
                          Audit Trail ({cr.auditLogs.length})
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCr(cr.id)}
                        disabled={deletingCrId === cr.id}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs text-[#647871] hover:text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                        aria-label="Delete change request"
                      >
                        {deletingCrId === cr.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>

                    <AttachmentUploader
                      changeRequestId={cr.id}
                      attachments={cr.attachments}
                      isDemo={isDemo}
                      onChange={loadProject}
                    />
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-5">
          <form
            onSubmit={handleAddScopeItem}
            className="rounded-xl border border-[#e2e7e4] bg-white p-4 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              required
              value={newScopeTitle}
              onChange={(e) => setNewScopeTitle(e.target.value)}
              placeholder="Deliverable title (e.g., Stripe checkout integration)"
              className="flex-1 h-10 rounded-lg border border-[#e2e7e4] bg-[#f7f9f8] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:border-[#0f766e] focus:outline-none"
            />
            <input
              type="text"
              value={newScopeDesc}
              onChange={(e) => setNewScopeDesc(e.target.value)}
              placeholder="Optional note"
              className="sm:w-56 h-10 rounded-lg border border-[#e2e7e4] bg-[#f7f9f8] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:border-[#0f766e] focus:outline-none"
            />
            <button
              type="submit"
              disabled={addingScope}
              className="h-10 px-4 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer shrink-0"
            >
              {addingScope ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Add Deliverable
            </button>
          </form>

          {scopeItems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#e2e7e4] bg-[#f7f9f8] p-10 text-center">
              <p className="text-sm text-[#4a5d57]">
                No baseline deliverables yet. Add originally agreed items above.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#e2e7e4] bg-white divide-y divide-[#e2e7e4]">
              {scopeItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleScope(item)}
                    className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                  >
                    {item.isCompleted ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-[#0f766e] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="h-4.5 w-4.5 text-[#647871] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-medium ${
                          item.isCompleted
                            ? 'text-[#647871] line-through'
                            : 'text-[#0c1a17]'
                        }`}
                      >
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="text-xs text-[#647871] mt-0.5">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteScope(item.id)}
                    className="text-[#647871] hover:text-rose-600 transition-colors p-1 cursor-pointer"
                    aria-label={`Remove ${item.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {crModalOpen && (
        <NewChangeRequestModal
          projectId={project.id}
          currency={project.currency}
          hourlyRateCents={project.hourlyRateCents}
          onClose={() => setCrModalOpen(false)}
          onCreated={loadProject}
        />
      )}

      {historyCr && (
        <AuditTrailDrawer
          title={historyCr.title}
          logs={historyCr.auditLogs}
          onClose={() => setHistoryCr(null)}
        />
      )}
    </main>
  );
}
