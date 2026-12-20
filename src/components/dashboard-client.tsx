'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  FolderPlus,
  Loader2,
  Plus,
  X,
} from 'lucide-react';
import {
  dollarsToCents,
  formatCents,
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from '@/lib/money';
import { useEscapeKey } from '@/lib/use-escape-key';
import { VerdictBanner } from './verdict-banner';
import { useToast } from './toast-provider';

interface ProjectSummary {
  id: string;
  name: string;
  clientName: string;
  clientEmail: string | null;
  currency: string;
  originalBudgetCents: number;
  hourlyRateCents: number;
  status: string;
  updatedAt: string;
  budget: {
    originalBudgetCents: number;
    approvedExtrasCents: number;
    pendingExposureCents: number;
    deferredCents: number;
    updatedTotalCents: number;
  };
  counts: {
    scopeItemsTotal: number;
    scopeItemsCompleted: number;
    changeRequestsTotal: number;
    pendingApproval: number;
  };
}

export function DashboardClient({ userName }: { userName: string }) {
  const { toast } = useToast();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [currency, setCurrency] = useState<SupportedCurrency>('USD');
  const [budgetDollars, setBudgetDollars] = useState('5000');
  const [hourlyRateDollars, setHourlyRateDollars] = useState('120');

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects');
      if (!res.ok) throw new Error('Failed to load projects');
      const data = await res.json();
      setProjects(data.projects || []);
    } catch {
      toast('Could not load projects.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEscapeKey(modalOpen, () => setModalOpen(false));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/projects');
        if (!res.ok) throw new Error('Failed to load projects');
        const data = await res.json();
        if (!cancelled) setProjects(data.projects || []);
      } catch {
        if (!cancelled) toast('Could not load projects.', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [toast]);

  const totals = projects.reduce(
    (acc, p) => {
      acc.original += p.budget.originalBudgetCents;
      acc.approved += p.budget.approvedExtrasCents;
      acc.pending += p.budget.pendingExposureCents;
      acc.updated += p.budget.updatedTotalCents;
      return acc;
    },
    { original: 0, approved: 0, pending: 0, updated: 0 }
  );

  const barBase = Math.max(
    totals.original + totals.approved + totals.pending,
    1
  );
  const originalPct = Math.round((totals.original / barBase) * 100);
  const approvedPct = Math.round((totals.approved / barBase) * 100);
  const pendingPct = Math.max(0, 100 - originalPct - approvedPct);

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          clientName,
          clientEmail,
          currency,
          originalBudgetCents: dollarsToCents(Number(budgetDollars)),
          hourlyRateCents: dollarsToCents(Number(hourlyRateDollars)),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(
          data.details?.[0]?.message ||
            data.error ||
            'Could not create project.'
        );
        return;
      }

      toast('Project created!', 'success');
      setModalOpen(false);
      setName('');
      setClientName('');
      setClientEmail('');
      setBudgetDollars('5000');
      setHourlyRateDollars('120');
      await fetchProjects();
    } catch {
      setFormError('Network error creating project.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 w-full">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-[#647871]">
            Workspace Overview
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0c1a17] mt-1">
            Welcome back, {userName.split(' ')[0]}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white font-semibold text-sm h-10 px-4 transition-colors shadow-sm cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* Verdict-First Action Banner */}
      {!loading && projects.length > 0 && (() => {
        const pendingProject = projects.find((p) => p.counts.pendingApproval > 0);
        const totalPendingCount = projects.reduce((sum, p) => sum + p.counts.pendingApproval, 0);
        if (totalPendingCount > 0 && pendingProject) {
          return (
            <VerdictBanner
              tone="pending"
              title={`${totalPendingCount} change request${totalPendingCount === 1 ? '' : 's'} (${formatCents(totals.pending)}) awaiting client sign-off`}
              description={`Next up: ${pendingProject.name} (${pendingProject.clientName}).`}
              actionLabel="Review pending"
              actionHref={`/projects/${pendingProject.id}`}
            />
          );
        }
        return (
          <VerdictBanner
            tone="clear"
            title="All scope changes are settled"
            description="No pending client approvals across your active projects."
          />
        );
      })()}

      {/* Portfolio KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card rounded-xl border border-[#e2e7e4] border-t-2 border-t-[#9fb0a8] p-4 sm:p-5">
          <p className="text-xs font-medium text-[#334640]">Original Budget</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-[#0c1a17] tabular-nums">
            {formatCents(totals.original)}
          </p>
        </div>
        <div className="surface-card rounded-xl border border-[#e2e7e4] border-t-2 border-t-[#059669] p-4 sm:p-5">
          <p className="text-xs font-medium text-emerald-700">
            Approved Extras
          </p>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-[#0f766e] tabular-nums">
            +{formatCents(totals.approved)}
          </p>
        </div>
        <div className="surface-card rounded-xl border border-[#e2e7e4] border-t-2 border-t-[#d97706] p-4 sm:p-5">
          <p className="text-xs font-medium text-amber-700">Pending Exposure</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-amber-700 tabular-nums">
            {formatCents(totals.pending)}
          </p>
        </div>
        <div className="surface-card rounded-xl border border-[#e2e7e4] border-t-2 border-t-[#2563eb] p-4 sm:p-5">
          <p className="text-xs font-medium text-[#2563eb]">Updated Total</p>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-[#0c1a17] tabular-nums">
            {formatCents(totals.updated)}
          </p>
        </div>
      </section>

      {/* Visual Budget Distribution Bar */}
      {totals.original + totals.approved + totals.pending > 0 && (
        <section className="rounded-xl border border-[#e2e7e4] bg-[#f1f5f3] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#334640]">
              Portfolio Scope Health
            </span>
            <div className="flex flex-wrap items-center gap-4 text-[#4a5d57]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#9fb0a8]" />
                Baseline ({originalPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#059669]" />
                Approved Extras ({approvedPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Pending ({pendingPct}%)
              </span>
            </div>
          </div>
          <div role="progressbar" aria-label="Portfolio budget breakdown" aria-valuemin={0} aria-valuemax={100} aria-valuenow={approvedPct} className="h-2.5 w-full rounded-full bg-[#e2e7e4] overflow-hidden flex">
            <div
              className="h-full bg-[#9fb0a8] transition-all duration-300"
              style={{ width: `${originalPct}%` }}
            />
            <div
              className="h-full bg-[#059669] transition-all duration-300"
              style={{ width: `${approvedPct}%` }}
            />
            <div
              className="h-full bg-amber-500 transition-all duration-300"
              style={{ width: `${pendingPct}%` }}
            />
          </div>
        </section>
      )}

      {/* Projects Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#4a5d57]">
            Client Projects ({projects.length})
          </h2>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 rounded-xl border border-[#e2e7e4] bg-[#f1f5f3] animate-pulse p-5"
              />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#e2e7e4] bg-[#f7f9f8] p-12 text-center space-y-4">
            <div className="mx-auto h-12 w-12 rounded-xl bg-[#059669]/10 border border-emerald-500/20 flex items-center justify-center text-[#0f766e]">
              <FolderPlus className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#0c1a17]">
                No projects yet
              </h3>
              <p className="text-sm text-[#4a5d57] mt-1 max-w-md mx-auto">
                Create your first client project to lock baseline deliverables
                and start tracking out-of-scope requests.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white font-semibold text-sm h-10 px-4 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create First Project</span>
            </button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/projects/${project.id}`}
                className="surface-card group rounded-xl border border-[#e2e7e4] hover:border-[#0f766e]/45 hover:shadow-md hover:-translate-y-0.5 p-5 transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        project.status === 'active'
                          ? 'bg-[#059669]/10 text-emerald-700 border-emerald-500/25'
                          : project.status === 'completed'
                            ? 'bg-sky-500/10 text-[#2563eb] border-sky-500/25'
                            : 'bg-[#f1f5f3] text-[#4a5d57] border-[#e2e7e4]'
                      }`}
                    >
                      {project.status}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#647871] group-hover:text-[#0f766e] transition-colors" />
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-[#0c1a17] group-hover:text-emerald-700 transition-colors line-clamp-1">
                    {project.name}
                  </h3>
                  <p className="text-xs text-[#4a5d57] mt-0.5 line-clamp-1">
                    {project.clientName}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[#e2e7e4]">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-[#647871]">Updated Total</span>
                    <span className="font-mono text-sm font-semibold text-[#0c1a17] tabular-nums">
                      {formatCents(
                        project.budget.updatedTotalCents,
                        project.currency
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#4a5d57]">
                    <span>
                      Scope: {project.counts.scopeItemsCompleted}/
                      {project.counts.scopeItemsTotal}
                    </span>
                    {project.counts.pendingApproval > 0 ? (
                      <span className="text-amber-700 font-medium">
                        {project.counts.pendingApproval} pending approval
                      </span>
                    ) : (
                      <span>
                        {project.counts.changeRequestsTotal} change request
                        {project.counts.changeRequestsTotal === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* New Project Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1a17]/30 backdrop-blur-xs p-4" onClick={() => setModalOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="new-project-modal-title" onClick={(e) => e.stopPropagation()} className="surface-card w-full max-w-lg rounded-2xl border border-[#e2e7e4] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#e2e7e4]">
              <h2 id="new-project-modal-title" className="text-base font-semibold text-[#0c1a17]">
                New Client Project
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#4a5d57] hover:text-zinc-200 transition-colors"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334640] mb-1.5">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="E-commerce Checkout Redesign"
                  className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#334640] mb-1.5">
                    Client Name
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Acme Retail Co."
                    className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334640] mb-1.5">
                    Client Email{' '}
                    <span className="text-[#647871] font-normal">
                      (optional)
                    </span>
                  </label>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="ops@acmeretail.com"
                    className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#334640] mb-1.5">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) =>
                      setCurrency(e.target.value as SupportedCurrency)
                    }
                    className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
                  >
                    {SUPPORTED_CURRENCIES.map((cur) => (
                      <option key={cur} value={cur}>
                        {cur}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334640] mb-1.5">
                    Original Budget
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={budgetDollars}
                    onChange={(e) => setBudgetDollars(e.target.value)}
                    className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm font-mono text-[#0c1a17] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334640] mb-1.5">
                    Hourly Rate
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={hourlyRateDollars}
                    onChange={(e) => setHourlyRateDollars(e.target.value)}
                    className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm font-mono text-[#0c1a17] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/20"
                  />
                </div>
              </div>

              {formError && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-[#e2e7e4] text-xs font-medium text-[#334640] hover:bg-[#f1f5f3] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-4 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Create Project</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
