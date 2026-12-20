'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { type ColumnDef } from '@tanstack/react-table';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeDollarSign,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  FileCheck2,
  ListChecks,
  Lock,
  Printer,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatCents } from '@/lib/money';
import { BrandLoader } from './premium-loader';
import { DataTable } from './ui/data-table';
import { SectionDivider } from './ui/section-divider';
import { useToast } from './toast-provider';

interface ChangeRequestRow {
  id: string;
  title: string;
  description: string;
  classification: 'in_scope' | 'out_of_scope';
  estimatedHours: string;
  extraCostCents: number;
  status: string;
  clientDecisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}

interface SummaryPayload {
  project: {
    id: string;
    name: string;
    clientName: string;
    clientEmail: string | null;
    currency: string;
    originalBudgetCents: number;
    hourlyRateCents: number;
    status: string;
  };
  budget: {
    originalBudgetCents: number;
    approvedExtrasCents: number;
    pendingExposureCents: number;
    deferredCents: number;
    updatedTotalCents: number;
  };
  scopeItems: Array<{
    id: string;
    title: string;
    description: string | null;
    isCompleted: boolean;
  }>;
  changeRequests: ChangeRequestRow[];
}

function escapeCsv(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function BillingSummaryClient({
  projectId,
  ownerName,
  ownerBusiness,
}: {
  projectId: string;
  ownerName: string;
  ownerBusiness: string | null;
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<SummaryPayload | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/projects/${projectId}`);
        if (!res.ok) {
          if (!cancelled) setError('Could not load billing summary.');
          return;
        }
        const json = await res.json();
        if (!cancelled) setData(json);
      } catch {
        if (!cancelled) setError('Network error loading billing summary.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const currency = data?.project.currency || 'USD';

  const approvedColumns = useMemo<ColumnDef<ChangeRequestRow>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Item',
        cell: ({ row }) => (
          <span className="font-semibold text-[#0c1a17]">
            {row.original.title}
          </span>
        ),
      },
      {
        accessorKey: 'decidedAt',
        header: 'Approved On',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-[#465b55]">
            {row.original.decidedAt
              ? new Date(row.original.decidedAt).toISOString().slice(0, 10)
              : '—'}
          </span>
        ),
      },
      {
        accessorKey: 'estimatedHours',
        header: () => <span className="block text-right">Hours</span>,
        cell: ({ row }) => (
          <span className="block text-right font-mono text-xs text-[#334640]">
            {Number(row.original.estimatedHours).toFixed(2)}h
          </span>
        ),
      },
      {
        accessorKey: 'extraCostCents',
        header: () => <span className="block text-right">Amount</span>,
        cell: ({ row }) => (
          <span className="block text-right font-mono font-bold text-[#0f766e] tabular-nums">
            {formatCents(row.original.extraCostCents, currency)}
          </span>
        ),
      },
    ],
    [currency]
  );

  const ledgerColumns = useMemo<ColumnDef<ChangeRequestRow>[]>(
    () => [
      {
        accessorKey: 'title',
        header: 'Request',
        cell: ({ row }) => (
          <span className="font-medium text-[#0c1a17]">
            {row.original.title}
          </span>
        ),
      },
      {
        accessorKey: 'classification',
        header: 'Type',
        cell: ({ row }) => (
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              row.original.classification === 'out_of_scope'
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-[#f1f5f3] text-[#465b55] border-[#d1dad6]'
            }`}
          >
            {row.original.classification === 'out_of_scope'
              ? 'Out of Scope'
              : 'In Scope'}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const st = row.original.status;
          const badge =
            st === 'approved'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : st === 'pending_approval'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : st === 'deferred'
                  ? 'bg-blue-50 text-[#1d4ed8] border-blue-200'
                  : st === 'rejected'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-[#f1f5f3] text-[#465b55] border-[#d1dad6]';
          return (
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badge}`}
            >
              {st.replace(/_/g, ' ')}
            </span>
          );
        },
      },
      {
        accessorKey: 'estimatedHours',
        header: () => <span className="block text-right">Hours</span>,
        cell: ({ row }) => (
          <span className="block text-right font-mono text-xs text-[#465b55]">
            {Number(row.original.estimatedHours).toFixed(2)}h
          </span>
        ),
      },
      {
        accessorKey: 'extraCostCents',
        header: () => <span className="block text-right">Amount</span>,
        cell: ({ row }) => (
          <span className="block text-right font-mono font-semibold text-[#0c1a17] tabular-nums">
            {formatCents(row.original.extraCostCents, currency)}
          </span>
        ),
      },
    ],
    [currency]
  );

  function handleExportCsv() {
    if (!data) return;
    const { project, budget, changeRequests } = data;
    const headers = [
      'Title',
      'Classification',
      'Status',
      'Estimated Hours',
      `Extra Cost (${project.currency})`,
      'Decided At (UTC)',
      'Client Decision Note',
    ];

    const rows = changeRequests.map((cr) => [
      cr.title,
      cr.classification === 'out_of_scope' ? 'Out of Scope' : 'In Scope',
      cr.status,
      Number(cr.estimatedHours).toFixed(2),
      (cr.extraCostCents / 100).toFixed(2),
      cr.decidedAt ? new Date(cr.decidedAt).toISOString() : '',
      cr.clientDecisionNote || '',
    ]);

    rows.push([]);
    rows.push(['Original Budget', '', '', '', (budget.originalBudgetCents / 100).toFixed(2), '', '']);
    rows.push(['Approved Extras', '', '', '', (budget.approvedExtrasCents / 100).toFixed(2), '', '']);
    rows.push(['Updated Project Total', '', '', '', (budget.updatedTotalCents / 100).toFixed(2), '', '']);

    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCsv).join(','))
      .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    link.download = `${slug || 'project'}-billing-summary.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast('CSV exported!', 'success');
  }

  if (loading) {
    return (
      <main id="main-content" className="w-full px-5 sm:px-8 lg:px-10 py-10">
        <BrandLoader label="Preparing billing ledger..." />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main id="main-content" className="w-full px-5 sm:px-8 py-20 text-center space-y-4">
        <p className="text-sm text-[#465b55]">{error || 'Project not found.'}</p>
        <Link href="/dashboard" className="btn-secondary h-10 px-4 text-sm">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </main>
    );
  }

  const { project, budget, scopeItems, changeRequests } = data;
  const approvedRequests = changeRequests.filter(
    (cr) => cr.classification === 'out_of_scope' && cr.status === 'approved'
  );
  const generatedDate = new Date().toISOString().slice(0, 10);

  return (
    <main
      id="main-content"
      className="w-full px-5 sm:px-8 lg:px-10 py-7 print:p-0 space-y-6"
    >
      {/* Screen Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${project.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#465b55] hover:text-[#0f766e] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Project
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-secondary h-10 px-4 text-sm"
          >
            <Download className="h-4 w-4 text-[#465b55]" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary h-10 px-4 text-sm"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Printable Invoice-Style Ledger */}
      <motion.article
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="surface-card rounded-2xl border border-[#dfe6e3] print:border-zinc-300 p-6 sm:p-9 space-y-7"
      >
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-[#0f766e] print:border-zinc-300 print:bg-zinc-100 print:text-zinc-800">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Billing &amp; Scope Summary
            </div>
            <h1 className="text-3xl font-extrabold text-[#0c1a17] print:text-zinc-900">
              {project.name}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-sm text-[#465b55] print:text-zinc-600">
              <Building2 className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
              Prepared for{' '}
              <span className="font-semibold text-[#0c1a17] print:text-zinc-900">
                {project.clientName}
              </span>
              {project.clientEmail ? ` (${project.clientEmail})` : ''}
            </p>
          </div>

          <div className="text-left sm:text-right text-sm text-[#465b55] print:text-zinc-600 space-y-1.5">
            <p className="font-bold text-[#0c1a17] print:text-zinc-900">
              {ownerBusiness || ownerName}
            </p>
            <p className="inline-flex items-center gap-1.5 text-xs">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Generated: {generatedDate}
            </p>
            <p className="flex sm:justify-end items-center gap-1.5 font-mono text-xs font-semibold text-[#0c1a17]">
              <BadgeDollarSign className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Rate: {formatCents(project.hourlyRateCents, project.currency)}/hr
            </p>
          </div>
        </header>

        <SectionDivider />

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#dfe6e3] border-t-2 border-t-[#9fb0a8] bg-[#f7f9f8] print:bg-zinc-50 p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-[#465b55]">Original Budget</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#0c1a17]">
                {formatCents(budget.originalBudgetCents, project.currency)}
              </p>
            </div>
            <Wallet className="h-4.5 w-4.5 text-[#647871]" aria-hidden="true" />
          </div>
          <div className="rounded-xl border border-[#dfe6e3] border-t-2 border-t-[#059669] bg-[#f7f9f8] print:bg-zinc-50 p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-emerald-700">Approved Extras</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-emerald-700">
                +{formatCents(budget.approvedExtrasCents, project.currency)}
              </p>
            </div>
            <TrendingUp className="h-4.5 w-4.5 text-emerald-600" aria-hidden="true" />
          </div>
          <div className="rounded-xl border border-[#dfe6e3] border-t-2 border-t-[#d97706] bg-[#f7f9f8] print:bg-zinc-50 p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-amber-700">Pending Exposure</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-amber-700">
                {formatCents(budget.pendingExposureCents, project.currency)}
              </p>
            </div>
            <Clock className="h-4.5 w-4.5 text-amber-600" aria-hidden="true" />
          </div>
          <div className="rounded-xl border border-teal-200 border-t-2 border-t-[#2563eb] bg-teal-50/70 print:bg-zinc-100 p-4 flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold text-[#0c1a17]">Updated Total</p>
              <p className="mt-1.5 font-mono text-xl font-bold text-[#0c1a17]">
                {formatCents(budget.updatedTotalCents, project.currency)}
              </p>
            </div>
            <Calculator className="h-4.5 w-4.5 text-[#2563eb]" aria-hidden="true" />
          </div>
        </section>

        <SectionDivider
          label={`Approved Out-of-Scope Extras (${approvedRequests.length})`}
          icon={<FileCheck2 className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />}
        />
        <DataTable
          columns={approvedColumns}
          data={approvedRequests}
          emptyMessage="No approved out-of-scope extras recorded yet."
        />

        <SectionDivider
          label={`Complete Change Request Ledger (${changeRequests.length})`}
          icon={<ListChecks className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />}
        />
        <DataTable
          columns={ledgerColumns}
          data={changeRequests}
          emptyMessage="No change requests logged for this project."
        />

        {scopeItems.length > 0 && (
          <>
            <SectionDivider
              label={`Original Baseline Deliverables (${scopeItems.length})`}
              icon={<CheckCircle2 className="h-3.5 w-3.5 text-[#2563eb]" aria-hidden="true" />}
            />
            <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-sm text-[#334640] print:text-zinc-700">
              {scopeItems.map((si) => (
                <li
                  key={si.id}
                  className="flex items-start gap-2 rounded-xl border border-[#ebf0ed] bg-[#f7f9f8] px-3.5 py-2.5"
                >
                  {si.isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-[#0f766e] shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <Circle className="h-4 w-4 text-[#9fb0a8] shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span className={si.isCompleted ? 'text-[#465b55]' : 'text-[#0c1a17]'}>
                    {si.title}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </motion.article>
    </main>
  );
}
