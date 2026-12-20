'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calculator, FilePlus2, Loader2, Tag, X } from 'lucide-react';
import { calculateExtraCostCents, formatCents } from '@/lib/money';
import { useEscapeKey } from '@/lib/use-escape-key';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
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
    'out_of_scope' | 'in_scope' | ''
  >('');
  const [hours, setHours] = useState('');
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
    if (!classification) {
      setError('Please select a classification.');
      return;
    }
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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1a17]/35 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cr-modal-title"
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
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 id="cr-modal-title" className="text-lg font-bold text-[#0c1a17]">
              Log Change Request
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#465b55] hover:text-[#0c1a17] p-1.5 rounded-lg hover:bg-[#f1f5f3] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="cr-title"
              className="block text-sm font-medium text-[#0c1a17] mb-1.5"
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
              placeholder="Enter request title"
              className="w-full h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
            />
          </div>

          <div>
            <label
              htmlFor="cr-description"
              className="block text-sm font-medium text-[#0c1a17] mb-1.5"
            >
              Description &amp; Scope Rationale
            </label>
            <textarea
              id="cr-description"
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter description and scope rationale"
              className="w-full rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 p-3.5 text-sm text-[#0c1a17] placeholder:text-[#647871] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-[#0c1a17] mb-1.5">
                <Tag className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                Classification
              </label>
              <Select
                value={classification}
                onValueChange={(v) =>
                  setClassification(v as 'out_of_scope' | 'in_scope')
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select classification" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="out_of_scope">
                    Out of Scope (Billable)
                  </SelectItem>
                  <SelectItem value="in_scope">In Scope (Included)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label
                htmlFor="cr-hours"
                className="block text-sm font-medium text-[#0c1a17] mb-1.5"
              >
                Estimated Hours
              </label>
              <input
                id="cr-hours"
                type="number"
                min="0"
                step="0.25"
                placeholder="Enter hours"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#d1dad6] bg-[#f7f9f8] hover:border-[#0f766e]/50 px-3.5 text-sm font-mono text-[#0c1a17] focus:bg-white focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15"
              />
            </div>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50/75 px-4 py-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm text-[#334640]">
              <Calculator className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
              {Number(hours) || 0}h &times; {formatCents(hourlyRateCents, currency)}/hr
            </span>
            <span className="font-mono text-base font-bold text-[#0f766e] tabular-nums">
              {formatCents(previewCostCents, currency)}
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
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
              Save Request
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
