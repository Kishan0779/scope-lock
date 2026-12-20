'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Loader2, Lock, Printer } from 'lucide-react';
import { formatCents } from '@/lib/money';
import { useToast } from './toast-provider';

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
  changeRequests: Array<{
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
  }>;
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
    rows.push([
      'Original Budget',
      '',
      '',
      '',
      (budget.originalBudgetCents / 100).toFixed(2),
      '',
      '',
    ]);
    rows.push([
      'Approved Extras',
      '',
      '',
      '',
      (budget.approvedExtrasCents / 100).toFixed(2),
      '',
      '',
    ]);
    rows.push([
      'Updated Project Total',
      '',
      '',
      '',
      (budget.updatedTotalCents / 100).toFixed(2),
      '',
      '',
    ]);

    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCsv).join(','))
      .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = project.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.download = `${slug || 'project'}-billing-summary.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast('CSV exported!', 'success');
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f9f8] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#0f766e]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-[#4a5d57]">{error || 'Project not found.'}</p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs text-[#0f766e] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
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
    <div className="min-h-screen bg-[#fafcfb] print:bg-white text-[#0c1a17]">
      {/* Screen-only Action Toolbar */}
      <div className="no-print sticky top-0 z-30 border-b border-[#e2e7e4] bg-white/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href={`/projects/${project.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334640] hover:text-[#0f766e] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Project
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#e2e7e4] bg-white hover:bg-[#eef2f0] text-xs font-medium text-[#0c1a17] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-semibold cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>
      </div>

      {/* Printable Invoice-Style Summary */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 print:p-0">
        <article className="rounded-2xl border border-[#e2e7e4] print:border-zinc-300 bg-white print:bg-white p-6 sm:p-10 space-y-8">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e7e4] print:border-zinc-200 pb-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#0f766e] print:text-emerald-700">
                <Lock className="h-4 w-4" />
                <span className="text-xs font-mono uppercase tracking-wider font-semibold">
                  Billing &amp; Scope Summary
                </span>
              </div>
              <h1 className="text-2xl font-bold text-[#0c1a17] print:text-zinc-900">
                {project.name}
              </h1>
              <p className="text-sm text-[#4a5d57] print:text-zinc-600">
                Prepared for <span className="font-medium text-[#0c1a17] print:text-zinc-900">{project.clientName}</span>
                {project.clientEmail ? ` (${project.clientEmail})` : ''}
              </p>
            </div>

            <div className="text-left sm:text-right text-xs text-[#4a5d57] print:text-zinc-600 space-y-1">
              <p className="font-semibold text-[#0c1a17] print:text-zinc-900">
                {ownerBusiness || ownerName}
              </p>
              <p>Generated: {generatedDate}</p>
              <p className="font-mono">
                Rate: {formatCents(project.hourlyRateCents, project.currency)}/hr
              </p>
            </div>
          </header>

          {/* Summary KPI Totals */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-[#e2e7e4] print:border-zinc-200 bg-[#f7f9f8] print:bg-zinc-50 p-3.5">
              <p className="text-[11px] text-[#4a5d57] print:text-zinc-600">
                Original Budget
              </p>
              <p className="mt-1 font-mono text-base font-bold text-[#0c1a17] print:text-zinc-900">
                {formatCents(budget.originalBudgetCents, project.currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#e2e7e4] print:border-zinc-200 bg-[#f7f9f8] print:bg-zinc-50 p-3.5">
              <p className="text-[11px] text-[#0f766e] print:text-emerald-700">
                Approved Extras
              </p>
              <p className="mt-1 font-mono text-base font-bold text-[#0f766e] print:text-emerald-700">
                +{formatCents(budget.approvedExtrasCents, project.currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#e2e7e4] print:border-zinc-200 bg-[#f7f9f8] print:bg-zinc-50 p-3.5">
              <p className="text-[11px] text-amber-700 print:text-amber-700">
                Pending Exposure
              </p>
              <p className="mt-1 font-mono text-base font-bold text-amber-700 print:text-amber-700">
                {formatCents(budget.pendingExposureCents, project.currency)}
              </p>
            </div>
            <div className="rounded-xl border border-teal-200 print:border-zinc-900 bg-teal-50/70 print:bg-zinc-100 p-3.5">
              <p className="text-[11px] font-semibold text-[#334640] print:text-zinc-700">
                Updated Total
              </p>
              <p className="mt-1 font-mono text-base font-bold text-[#0c1a17] print:text-zinc-900">
                {formatCents(budget.updatedTotalCents, project.currency)}
              </p>
            </div>
          </section>

          {/* Approved Billable Change Requests */}
          <section className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4a5d57] print:text-zinc-600">
              Approved Out-of-Scope Extras ({approvedRequests.length})
            </h2>
            {approvedRequests.length === 0 ? (
              <p className="text-xs text-[#647871]">
                No approved out-of-scope extras recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-[#e2e7e4] print:border-zinc-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f7f9f8] print:bg-zinc-100 border-b border-[#e2e7e4] print:border-zinc-200 text-[#4a5d57] print:text-zinc-600 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Item</th>
                      <th className="px-4 py-2.5 font-semibold">Approved On</th>
                      <th className="px-4 py-2.5 font-semibold text-right">
                        Hours
                      </th>
                      <th className="px-4 py-2.5 font-semibold text-right">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e7e4] print:divide-zinc-200">
                    {approvedRequests.map((cr) => (
                      <tr key={cr.id}>
                        <td className="px-4 py-3 font-medium text-[#0c1a17] print:text-zinc-900">
                          {cr.title}
                        </td>
                        <td className="px-4 py-3 font-mono text-[#4a5d57] print:text-zinc-600">
                          {cr.decidedAt
                            ? new Date(cr.decidedAt).toISOString().slice(0, 10)
                            : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-right text-[#334640] print:text-zinc-700">
                          {Number(cr.estimatedHours).toFixed(2)}h
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-right text-[#0f766e] print:text-zinc-900">
                          {formatCents(cr.extraCostCents, project.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* All Change Requests Ledger */}
          {changeRequests.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4a5d57] print:text-zinc-600">
                Complete Change Request Log ({changeRequests.length})
              </h2>
              <div className="overflow-x-auto rounded-xl border border-[#e2e7e4] print:border-zinc-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f7f9f8] print:bg-zinc-100 border-b border-[#e2e7e4] print:border-zinc-200 text-[#4a5d57] print:text-zinc-600 uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">Request</th>
                      <th className="px-4 py-2.5 font-semibold">Type</th>
                      <th className="px-4 py-2.5 font-semibold">Status</th>
                      <th className="px-4 py-2.5 font-semibold text-right">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e7e4] print:divide-zinc-200">
                    {changeRequests.map((cr) => (
                      <tr key={cr.id}>
                        <td className="px-4 py-2.5 text-[#0c1a17] print:text-zinc-900">
                          {cr.title}
                        </td>
                        <td className="px-4 py-2.5 text-[#4a5d57] print:text-zinc-600">
                          {cr.classification === 'out_of_scope'
                            ? 'Out of Scope'
                            : 'In Scope'}
                        </td>
                        <td className="px-4 py-2.5 capitalize text-[#334640] print:text-zinc-700">
                          {cr.status.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-right text-[#0c1a17] print:text-zinc-900">
                          {formatCents(cr.extraCostCents, project.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Baseline Deliverables Reference */}
          {scopeItems.length > 0 && (
            <section className="space-y-2.5 pt-2 border-t border-[#e2e7e4] print:border-zinc-200">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#4a5d57] print:text-zinc-600">
                Original Baseline Deliverables ({scopeItems.length})
              </h2>
              <ul className="grid sm:grid-cols-2 gap-1.5 text-xs text-[#334640] print:text-zinc-700">
                {scopeItems.map((si) => (
                  <li key={si.id}>
                    {si.isCompleted ? '✓' : '○'} {si.title}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </main>
    </div>
  );
}
