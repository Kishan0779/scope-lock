'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeDollarSign,
  Building2,
  Calculator,
  CheckCircle2,
  Circle,
  Clock,
  FileDown,
  FileSpreadsheet,
  Filter,
  ListChecks,
  Loader2,
  Mail,
  Plus,
  Tag,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatCents } from '@/lib/money';
import { AuditTrailDrawer } from './audit-trail-drawer';
import {
  ChangeRequestCard,
  type ChangeRequestData,
} from './change-request-card';
import { NewChangeRequestModal } from './new-change-request-modal';
import { BrandLoader } from './premium-loader';
import { SectionDivider } from './ui/section-divider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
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
  const [deletingCrId, setDeletingCrId] = useState<string | null>(null);
  const [historyCr, setHistoryCr] = useState<ChangeRequestData | null>(null);

  function markCopied(id: string) {
    setCopiedCrId(id);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopiedCrId((prev) => (prev === id ? null : prev));
    }, 2000);
  }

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
    return () => {
      cancelled = true;
    };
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
      window.dispatchEvent(new Event('scopelock:projects-updated'));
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
      window.dispatchEvent(new Event('scopelock:projects-updated'));
      await loadProject();
    } catch {
      toast('Could not delete change request.', 'error');
    } finally {
      setDeletingCrId(null);
    }
  }

  if (loading) {
    return (
      <main id="main-content" className="w-full px-5 sm:px-8 lg:px-10 py-10">
        <BrandLoader label="Loading project workspace..." />
      </main>
    );
  }

  if (notFoundError || !project || !budget) {
    return (
      <main
        id="main-content"
        className="w-full px-5 sm:px-8 py-24 text-center space-y-4"
      >
        <h1 className="text-2xl font-bold text-[#0c1a17]">Project not found</h1>
        <p className="text-sm text-[#465b55]">
          This project does not exist or you do not have access to it.
        </p>
        <Link href="/dashboard" className="btn-secondary h-10 px-4 text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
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

  const pendingCrs = changeRequests.filter(
    (cr) => cr.status === 'pending_approval'
  );
  const draftCrs = changeRequests.filter((cr) => cr.status === 'draft');

  return (
    <main
      id="main-content"
      className="w-full px-5 sm:px-8 lg:px-10 py-7 space-y-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-3"
      >
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#465b55] hover:text-[#0f766e] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All Projects
        </Link>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl sm:text-[34px] font-extrabold tracking-tight text-[#0c1a17]">
                {project.name}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border capitalize bg-teal-50 text-[#0f766e] border-teal-200">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {project.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#dfe6e3] px-2.5 py-1 text-xs font-medium text-[#0c1a17]">
                <Building2 className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />
                {project.clientName}
              </span>
              {project.clientEmail && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#dfe6e3] px-2.5 py-1 text-xs font-medium text-[#334640]">
                  <Mail className="h-3.5 w-3.5 text-[#2563eb]" aria-hidden="true" />
                  {project.clientEmail}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#dfe6e3] px-2.5 py-1 text-xs font-mono font-semibold text-[#0c1a17]">
                <BadgeDollarSign className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                {formatCents(project.hourlyRateCents, project.currency)}/hr
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/projects/${project.id}/summary`}
              className="btn-secondary h-10 px-4 text-sm"
            >
              <FileDown className="h-4 w-4 text-[#465b55]" aria-hidden="true" />
              Billing Summary
            </Link>
            <button
              type="button"
              onClick={() => setCrModalOpen(true)}
              className="btn-primary h-10 px-4 text-sm"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log Change Request
            </button>
          </div>
        </div>
      </motion.div>

      {pendingCrs.length > 0 ? (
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
      ) : draftCrs.length > 0 ? (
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
      ) : (
        <VerdictBanner
          tone="clear"
          title="All change requests are resolved"
          description="No pending client approvals or unsent drafts on this project."
        />
      )}

      <section className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              label: 'Original Budget',
              value: formatCents(budget.originalBudgetCents, project.currency),
              accent: 'border-t-[#9fb0a8]',
              iconBg: 'bg-[#f1f5f3] border-[#dfe6e3] text-[#465b55]',
              icon: <Wallet className="h-4.5 w-4.5" aria-hidden="true" />,
              valClass: 'text-[#0c1a17]',
            },
            {
              label: 'Approved Extras',
              value: `+${formatCents(budget.approvedExtrasCents, project.currency)}`,
              accent: 'border-t-[#059669]',
              iconBg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
              icon: <TrendingUp className="h-4.5 w-4.5" aria-hidden="true" />,
              valClass: 'text-emerald-700',
            },
            {
              label: 'Pending Exposure',
              value: formatCents(budget.pendingExposureCents, project.currency),
              accent: 'border-t-[#d97706]',
              iconBg: 'bg-amber-50 border-amber-200 text-amber-700',
              icon: <Clock className="h-4.5 w-4.5" aria-hidden="true" />,
              valClass: 'text-amber-700',
            },
            {
              label: 'Updated Project Total',
              value: formatCents(budget.updatedTotalCents, project.currency),
              accent: 'border-t-[#2563eb]',
              iconBg: 'bg-blue-50 border-blue-200 text-[#2563eb]',
              icon: <Calculator className="h-4.5 w-4.5" aria-hidden="true" />,
              valClass: 'text-[#0c1a17]',
            },
          ].map((kpi, idx) => (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.05 }}
              className={`surface-card rounded-2xl border border-[#dfe6e3] border-t-2 ${kpi.accent} p-5 flex items-start justify-between gap-3`}
            >
              <div>
                <p className="text-sm font-medium text-[#465b55]">{kpi.label}</p>
                <p
                  className={`mt-2 text-2xl font-bold font-mono tabular-nums tracking-tight ${kpi.valClass}`}
                >
                  {kpi.value}
                </p>
              </div>
              <div
                className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${kpi.iconBg}`}
              >
                {kpi.icon}
              </div>
            </motion.div>
          ))}
        </div>

        <div className="h-2.5 w-full rounded-full bg-[#e6ece9] overflow-hidden flex">
          <motion.div initial={{ width: 0 }} animate={{ width: `${originalPct}%` }} transition={{ duration: 0.55 }} className="h-full bg-[#9fb0a8]" />
          <motion.div initial={{ width: 0 }} animate={{ width: `${approvedPct}%` }} transition={{ duration: 0.55, delay: 0.1 }} className="h-full bg-[#059669]" />
          <motion.div initial={{ width: 0 }} animate={{ width: `${pendingPct}%` }} transition={{ duration: 0.55, delay: 0.2 }} className="h-full bg-amber-500" />
        </div>
      </section>

      <SectionDivider />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Project sections"
          className="inline-flex items-center gap-1 rounded-xl bg-[#ebf0ed] p-1 border border-[#dce4e0]"
        >
          {(
            [
              {
                id: 'requests',
                label: `Change Requests (${changeRequests.length})`,
                icon: <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />,
              },
              {
                id: 'scope',
                label: `Baseline Scope (${scopeItems.length})`,
                icon: <ListChecks className="h-4 w-4" aria-hidden="true" />,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0f766e]'
                    : 'text-[#465b55] hover:text-[#0c1a17]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="projectDetailTabPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white shadow-xs border border-[#dce4e0]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  {tab.icon}
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {activeTab === 'requests' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger
                aria-label="Filter by scope classification"
                icon={<Tag className="h-3.5 w-3.5" aria-hidden="true" />}
                className="min-w-[160px]"
              >
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="out_of_scope">Out of Scope</SelectItem>
                <SelectItem value="in_scope">In Scope</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                aria-label="Filter by status"
                icon={<Filter className="h-3.5 w-3.5" aria-hidden="true" />}
                className="min-w-[180px]"
              >
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="pending_approval">Pending Approval</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="deferred">Deferred</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'requests' ? (
          <motion.section
            key="tab-requests"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {filteredRequests.length === 0 ? (
              <div className="surface-card rounded-2xl border border-dashed border-[#cfd9d4] p-12 text-center space-y-2">
                <p className="text-base font-semibold text-[#0c1a17]">
                  No matching change requests
                </p>
                <p className="text-sm text-[#465b55]">
                  Log incoming client requests or adjust the active filters above.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequests.map((cr, idx) => (
                  <ChangeRequestCard
                    key={cr.id}
                    cr={cr}
                    index={idx}
                    currency={project.currency}
                    isDemo={isDemo}
                    sharingId={sharingId}
                    copiedCrId={copiedCrId}
                    deletingCrId={deletingCrId}
                    onShare={handleShareForApproval}
                    onCopyExisting={handleCopyExistingLink}
                    onOpenHistory={setHistoryCr}
                    onDelete={handleDeleteCr}
                    onAttachmentsChange={loadProject}
                  />
                ))}
              </div>
            )}
          </motion.section>
        ) : (
          <motion.section
            key="tab-scope"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <form
              onSubmit={handleAddScopeItem}
              className="surface-card rounded-2xl border border-[#dfe6e3] p-4 flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                required
                aria-label="Deliverable title"
                value={newScopeTitle}
                onChange={(e) => setNewScopeTitle(e.target.value)}
                placeholder="Deliverable title (e.g., Stripe checkout integration)"
                className="flex-1 h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] px-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
              />
              <input
                type="text"
                aria-label="Optional deliverable note"
                value={newScopeDesc}
                onChange={(e) => setNewScopeDesc(e.target.value)}
                placeholder="Optional note"
                className="sm:w-64 h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] px-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
              />
              <button
                type="submit"
                disabled={addingScope}
                className="btn-primary h-10 px-4 text-sm shrink-0"
              >
                {addingScope ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Plus className="h-4 w-4" aria-hidden="true" />
                )}
                Add Deliverable
              </button>
            </form>

            {scopeItems.length === 0 ? (
              <div className="surface-card rounded-2xl border border-dashed border-[#cfd9d4] p-12 text-center">
                <p className="text-sm text-[#465b55]">
                  No baseline deliverables yet. Add originally agreed items above.
                </p>
              </div>
            ) : (
              <div className="surface-card rounded-2xl border border-[#dfe6e3] divide-y divide-[#ebf0ed]">
                {scopeItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 flex items-start justify-between gap-3 hover:bg-[#fafcfb] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleScope(item)}
                      className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                    >
                      {item.isCompleted ? (
                        <CheckCircle2 className="h-5 w-5 text-[#0f766e] shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <Circle className="h-5 w-5 text-[#9fb0a8] shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div>
                        <p
                          className={`text-[15px] font-medium ${
                            item.isCompleted
                              ? 'text-[#647871] line-through'
                              : 'text-[#0c1a17]'
                          }`}
                        >
                          {item.title}
                        </p>
                        {item.description && (
                          <p className="text-sm text-[#465b55] mt-0.5">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteScope(item.id)}
                      className="text-[#647871] hover:text-rose-600 hover:bg-rose-50 transition-colors p-2 rounded-lg cursor-pointer"
                      aria-label={`Remove ${item.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {crModalOpen && (
          <NewChangeRequestModal
            projectId={project.id}
            currency={project.currency}
            hourlyRateCents={project.hourlyRateCents}
            onClose={() => setCrModalOpen(false)}
            onCreated={loadProject}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {historyCr && (
          <AuditTrailDrawer
            title={historyCr.title}
            logs={historyCr.auditLogs}
            onClose={() => setHistoryCr(null)}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
