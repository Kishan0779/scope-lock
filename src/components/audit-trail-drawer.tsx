'use client';

import { motion } from 'framer-motion';
import { History, User, X } from 'lucide-react';
import { useEscapeKey } from '@/lib/use-escape-key';

export interface AuditLogEntry {
  id: string;
  actorType: string;
  actorName: string;
  action: string;
  note: string | null;
  createdAt: string;
}

interface AuditTrailDrawerProps {
  title: string;
  logs: AuditLogEntry[];
  onClose: () => void;
}

export function AuditTrailDrawer({
  title,
  logs,
  onClose,
}: AuditTrailDrawerProps) {
  useEscapeKey(true, onClose);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end bg-[#0c1a17]/35 backdrop-blur-xs"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-drawer-title"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 360, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border-l border-[#dfe6e3] h-full flex flex-col shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-[#ebf0ed] flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-[#0f766e] shrink-0 mt-0.5">
              <History className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#465b55]">
                Immutable Audit Trail
              </p>
              <h2
                id="audit-drawer-title"
                className="text-base font-bold text-[#0c1a17] mt-0.5 line-clamp-2"
              >
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#465b55] hover:text-[#0c1a17] p-1.5 rounded-lg hover:bg-[#f1f5f3] transition-colors cursor-pointer"
            aria-label="Close audit trail"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {logs.length === 0 ? (
            <p className="text-sm text-[#465b55]">No history recorded.</p>
          ) : (
            <ol className="relative border-l-2 border-[#e2e7e4] ml-2.5 space-y-5">
              {logs.map((log, i) => (
                <motion.li
                  key={log.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22, delay: i * 0.04 }}
                  className="ml-5"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[7px] mt-2 h-3 w-3 rounded-full border-2 border-white shadow-xs ${
                      log.actorType === 'client'
                        ? 'bg-[#2563eb]'
                        : 'bg-[#0f766e]'
                    }`}
                  />
                  <div className="rounded-xl border border-[#dfe6e3] bg-[#f7f9f8] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#0c1a17]">
                        <User className="h-3.5 w-3.5 text-[#647871]" aria-hidden="true" />
                        {log.actorName}{' '}
                        <span className="font-normal text-[#465b55]">
                          ({log.actorType})
                        </span>
                      </span>
                      <span className="rounded-md bg-white border border-[#dfe6e3] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#465b55]">
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {log.note && (
                      <p className="text-sm text-[#334640] leading-relaxed">
                        {log.note}
                      </p>
                    )}
                    <p className="text-[11px] font-mono text-[#647871] pt-0.5">
                      {new Date(log.createdAt)
                        .toISOString()
                        .replace('T', ' ')
                        .slice(0, 19)}{' '}
                      UTC
                    </p>
                  </div>
                </motion.li>
              ))}
            </ol>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
