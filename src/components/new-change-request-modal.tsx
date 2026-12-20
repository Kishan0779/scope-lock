'use client';

import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { calculateExtraCostCents, formatCents } from '@/lib/money';
import { useEscapeKey } from '@/lib/use-escape-key';
import { useToast } from './toast-provider';

interface NewChangeRequestModalProps {
  projectId: string;
  currency: string;
  hourlyRateCents: number;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function NewChangeRequestModal({
  projectId,
  currency,
  hourlyRateCents,
  onClose,
  onCreated,
}: NewChangeRequestModalProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [classification, setClassification] = useState<
    'out_of_scope' | 'in_scope'
  >('out_of_scope');
  const [hours, setHours] = useState('4');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEscapeKey(true, onClose);

  const previewCostCents =
    classification === 'in_scope'
      ? 0
      : calculateExtraCostCents(Number(hours) || 0, hourlyRateCents);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/change-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          classification,
          estimatedHours: Number(hours) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.details?.[0]?.message ||
            data.error ||
            'Could not log change request.'
        );
        return;
      }
      toast('Change request logged!', 'success');
      await onCreated();
      onClose();
    } catch {
      setError('Network error logging change request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1a17]/30 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cr-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="surface-card w-full max-w-lg rounded-2xl border border-[#e2e7e4] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e2e7e4]">
          <h2 id="cr-modal-title" className="text-base font-semibold text-[#0c1a17]">
            Log Change Request
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-[#4a5d57] hover:text-[#0c1a17] p-1.5 rounded-lg hover:bg-[#f1f5f3] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="cr-title"
              className="block text-xs font-medium text-[#0c1a17] mb-1.5"
            >
              Request Title
            </label>
            <input
              id="cr-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Add Apple Pay express checkout button"
              className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="cr-description"
              className="block text-xs font-medium text-[#0c1a17] mb-1.5"
            >
              Description &amp; Scope Rationale
            </label>
            <textarea
              id="cr-description"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what the client asked for and why it falls outside the original agreement..."
              className="w-full rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] p-3 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="cr-classification"
                className="block text-xs font-medium text-[#0c1a17] mb-1.5"
              >
                Classification
              </label>
              <select
                id="cr-classification"
                value={classification}
                onChange={(e) =>
                  setClassification(
                    e.target.value as 'out_of_scope' | 'in_scope'
                  )
                }
                className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm text-[#0c1a17] focus:bg-white focus:border-[#0f766e] focus:outline-none"
              >
                <option value="out_of_scope">Out of Scope (Billable)</option>
                <option value="in_scope">In Scope (Included)</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="cr-hours"
                className="block text-xs font-medium text-[#0c1a17] mb-1.5"
              >
                Estimated Hours
              </label>
              <input
                id="cr-hours"
                type="number"
                min="0"
                step="0.25"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full h-10 rounded-lg border border-[#d5ddd9] bg-[#f7f9f8] hover:border-[#b5c2bc] px-3 text-sm font-mono text-[#0c1a17] focus:bg-white focus:border-[#0f766e] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 flex items-center justify-between gap-2">
            <span className="text-xs text-[#334640]">
              Calculated Extra Cost ({Number(hours) || 0}h &times;{' '}
              {formatCents(hourlyRateCents, currency)}/hr)
            </span>
            <span className="font-mono text-sm font-bold text-[#0f766e] tabular-nums">
              {formatCents(previewCostCents, currency)}
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[#e2e7e4] text-xs font-medium text-[#0c1a17] hover:bg-[#f1f5f3] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              Save Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
