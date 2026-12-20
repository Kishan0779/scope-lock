'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  BadgeDollarSign,
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  FolderPlus,
  Layers,
  Loader2,
  Mail,
  Plus,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  dollarsToCents,
  formatCents,
  SUPPORTED_CURRENCIES,
  type SupportedCurrency,
} from '@/lib/money';
import { useEscapeKey } from '@/lib/use-escape-key';
import { DashboardSkeleton } from './premium-loader';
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
  const [currency, setCurrency] = useState<SupportedCurrency | ''>('');
  const [budgetDollars, setBudgetDollars] = useState('');
  const [hourlyRateDollars, setHourlyRateDollars] = useState('');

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
    return () => {
      cancelled = true;
    };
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
    if (!currency) {
      setFormError('Please select a currency.');
      return;
    }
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
      window.dispatchEvent(new Event('scopelock:projects-updated'));
      setModalOpen(false);
      setName('');
      setClientName('');
      setClientEmail('');
      setCurrency('');
      setBudgetDollars('');
      setHourlyRateDollars('');
      await fetchProjects();
    } catch {
      setFormError('Network error creating project.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main
      id="main-content"
      className="w-full px-5 sm:px-8 lg:px-10 py-7 space-y-7"
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0f766e]">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Portfolio Command Center
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0c1a17]">
            Welcome back,{' '}
            <span className="bg-gradient-to-r from-[#0f766e] to-[#2563eb] bg-clip-text text-transparent">
              {userName.split(' ')[0]}
            </span>
          </h1>
          <p className="text-sm text-[#465b55]">
            Track baseline scope boundaries, pending client approvals, and live billable extras.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          className="btn-primary h-11 px-5 text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Project</span>
        </button>
      </motion.div>

      {loading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {projects.length > 0 && (() => {
            const pendingProject = projects.find(
              (p) => p.counts.pendingApproval > 0
            );
            const totalPendingCount = projects.reduce(
              (sum, p) => sum + p.counts.pendingApproval,
              0
            );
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

          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              {
                label: 'Original Budget',
                value: formatCents(totals.original),
                accent: 'border-t-[#9fb0a8]',
                iconBg: 'bg-[#f1f5f3] border-[#dfe6e3] text-[#465b55]',
                icon: <Wallet className="h-4.5 w-4.5" aria-hidden="true" />,
                valClass: 'text-[#0c1a17]',
              },
              {
                label: 'Approved Extras',
                value: `+${formatCents(totals.approved)}`,
                accent: 'border-t-[#059669]',
                iconBg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
                icon: <TrendingUp className="h-4.5 w-4.5" aria-hidden="true" />,
                valClass: 'text-emerald-700',
              },
              {
                label: 'Pending Exposure',
                value: formatCents(totals.pending),
                accent: 'border-t-[#d97706]',
                iconBg: 'bg-amber-50 border-amber-200 text-amber-700',
                icon: <Clock className="h-4.5 w-4.5" aria-hidden="true" />,
                valClass: 'text-amber-700',
              },
              {
                label: 'Updated Total',
                value: formatCents(totals.updated),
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
                transition={{
                  duration: 0.3,
                  delay: idx * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`surface-card rounded-2xl border border-[#dfe6e3] border-t-2 ${kpi.accent} p-5 flex items-start justify-between gap-3`}
              >
                <div>
                  <p className="text-sm font-medium text-[#465b55]">
                    {kpi.label}
                  </p>
                  <p
                    className={`mt-2 text-2xl sm:text-[26px] font-bold font-mono tabular-nums tracking-tight ${kpi.valClass}`}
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
          </section>

          {totals.original + totals.approved + totals.pending > 0 && (
            <section className="surface-card rounded-2xl border border-[#dfe6e3] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-[#0c1a17]">
                  Portfolio Scope Health
                </span>
                <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#465b55]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#9fb0a8]" />
                    Baseline ({originalPct}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
                    Approved Extras ({approvedPct}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                    Pending ({pendingPct}%)
                  </span>
                </div>
              </div>
              <div
                role="progressbar"
                aria-label="Portfolio budget breakdown"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={approvedPct}
                className="h-3 w-full rounded-full bg-[#edf2f0] overflow-hidden flex"
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${originalPct}%` }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="h-full bg-[#9fb0a8]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${approvedPct}%` }}
                  transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
                  className="h-full bg-[#059669]"
                />
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pendingPct}%` }}
                  transition={{ duration: 0.6, delay: 0.2, ease: 'easeOut' }}
                  className="h-full bg-amber-500"
                />
              </div>
            </section>
          )}

          <SectionDivider
            label={`Client Projects (${projects.length})`}
            icon={<Building2 className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />}
          />

          {projects.length === 0 ? (
            <div className="surface-card rounded-2xl border border-dashed border-[#cfd9d4] p-14 text-center space-y-4">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-[#0f766e]">
                <FolderPlus className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0c1a17]">
                  No projects yet
                </h2>
                <p className="text-sm text-[#465b55] mt-1 max-w-md mx-auto">
                  Create your first client project to lock baseline deliverables
                  and start tracking out-of-scope requests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="btn-primary h-10 px-5 text-sm"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create First Project</span>
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
              {projects.map((project, idx) => {
                const scopePct =
                  project.counts.scopeItemsTotal > 0
                    ? Math.round(
                        (project.counts.scopeItemsCompleted /
                          project.counts.scopeItemsTotal) *
                          100
                      )
                    : 0;
                return (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: idx * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <Link
                      href={`/projects/${project.id}`}
                      className="surface-card group h-full rounded-2xl border border-[#dfe6e3] hover:border-[#0f766e]/45 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_rgba(15,118,110,0.16)] p-6 transition-all flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                              project.status === 'active'
                                ? 'bg-teal-50 text-[#0f766e] border-teal-200'
                                : project.status === 'completed'
                                  ? 'bg-blue-50 text-[#2563eb] border-blue-200'
                                  : 'bg-[#f1f5f3] text-[#465b55] border-[#dfe6e3]'
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {project.status}
                          </span>
                          <span className="h-8 w-8 rounded-lg bg-[#f4f7f6] group-hover:bg-teal-50 flex items-center justify-center text-[#647871] group-hover:text-[#0f766e] transition-colors">
                            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>

                        <div>
                          <h3 className="text-lg font-bold text-[#0c1a17] group-hover:text-[#0f766e] transition-colors line-clamp-1">
                            {project.name}
                          </h3>
                          <p className="text-sm text-[#465b55] mt-1 inline-flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                            <span className="truncate">{project.clientName}</span>
                          </p>
                        </div>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-[#ebf0ed]">
                        <div className="flex items-baseline justify-between">
                          <span className="text-xs font-medium text-[#465b55]">
                            Updated Total
                          </span>
                          <span className="font-mono text-lg font-bold text-[#0c1a17] tabular-nums">
                            {formatCents(
                              project.budget.updatedTotalCents,
                              project.currency
                            )}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-[#465b55]">
                            <span>
                              Scope: {project.counts.scopeItemsCompleted}/
                              {project.counts.scopeItemsTotal} ({scopePct}%)
                            </span>
                            {project.counts.pendingApproval > 0 ? (
                              <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {project.counts.pendingApproval} pending
                              </span>
                            ) : (
                              <span>
                                {project.counts.changeRequestsTotal} request
                                {project.counts.changeRequestsTotal === 1
                                  ? ''
                                  : 's'}
                              </span>
                            )}
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#edf2f0] overflow-hidden">
                            <div
                              className="h-full bg-[#0f766e] rounded-full transition-all duration-500"
                              style={{ width: `${scopePct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1a17]/35 backdrop-blur-xs p-4"
            onClick={() => setModalOpen(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="new-project-modal-title"
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="surface-card w-full max-w-lg rounded-2xl border border-[#dfe6e3] shadow-[0_24px_70px_rgba(12,26,23,0.18)] overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[#ebf0ed]">
                <div className="flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-[#0f766e]">
                    <FolderPlus className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <h2
                    id="new-project-modal-title"
                    className="text-lg font-bold text-[#0c1a17]"
                  >
                    New Client Project
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="text-[#465b55] hover:text-[#0c1a17] hover:bg-[#f1f5f3] p-1.5 rounded-lg transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleCreateProject} className="p-6 space-y-4">
                <div>
                  <label
                    htmlFor="proj-name"
                    className="block text-sm font-medium text-[#0c1a17] mb-1.5"
                  >
                    Project Name
                  </label>
                  <input
                    id="proj-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter project name"
                    className="w-full h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="proj-client"
                      className="flex items-center gap-1.5 text-sm font-medium text-[#0c1a17] mb-1.5"
                    >
                      <Building2 className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                      Client Name
                    </label>
                    <input
                      id="proj-client"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="Enter client name"
                      className="w-full h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="proj-email"
                      className="flex items-center gap-1.5 text-sm font-medium text-[#0c1a17] mb-1.5"
                    >
                      <Mail className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                      Client Email
                    </label>
                    <input
                      id="proj-email"
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="Enter client email"
                      className="w-full h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-sm font-medium text-[#0c1a17] mb-1.5">
                      Currency
                    </label>
                    <Select
                      value={currency}
                      onValueChange={(v) => setCurrency(v as SupportedCurrency)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent>
                        {SUPPORTED_CURRENCIES.map((cur) => (
                          <SelectItem key={cur} value={cur}>
                            {cur}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label
                      htmlFor="proj-budget"
                      className="block text-sm font-medium text-[#0c1a17] mb-1.5"
                    >
                      Budget
                    </label>
                    <input
                      id="proj-budget"
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      placeholder="Enter budget"
                      value={budgetDollars}
                      onChange={(e) => setBudgetDollars(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3 text-sm font-mono text-[#0c1a17] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="proj-rate"
                      className="flex items-center gap-1 text-sm font-medium text-[#0c1a17] mb-1.5"
                    >
                      <BadgeDollarSign className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                      Rate/hr
                    </label>
                    <input
                      id="proj-rate"
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      placeholder="Enter rate"
                      value={hourlyRateDollars}
                      onChange={(e) => setHourlyRateDollars(e.target.value)}
                      className="w-full h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3 text-sm font-mono text-[#0c1a17] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
                    />
                  </div>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
                  >
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-secondary h-10 px-4 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-primary h-10 px-5 text-sm"
                  >
                    {submitting && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>Create Project</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
