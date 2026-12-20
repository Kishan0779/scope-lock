'use client';

import { X } from 'lucide-react';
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
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#13171e] border-l border-[#242b35] h-full flex flex-col shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-[#242b35] flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
              Immutable Audit Trail
            </p>
            <h2
              id="audit-drawer-title"
              className="text-sm font-semibold text-white mt-0.5 line-clamp-2"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-[#1b212b] transition-colors cursor-pointer"
            aria-label="Close audit trail"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {logs.length === 0 ? (
            <p className="text-xs text-zinc-400">No history recorded.</p>
          ) : (
            <ol className="relative border-l border-[#242b35] ml-2 space-y-5">
              {logs.map((log) => (
                <li key={log.id} className="ml-5">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-[#13171e] ${
                      log.actorType === 'client'
                        ? 'bg-sky-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                  <div className="rounded-lg border border-[#242b35] bg-[#0b0d10] p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-zinc-100">
                        {log.actorName}{' '}
                        <span className="font-normal text-zinc-400">
                          ({log.actorType})
                        </span>
                      </span>
                      <span className="font-mono text-zinc-400">
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {log.note && (
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {log.note}
                      </p>
                    )}
                    <p className="text-[10px] font-mono text-zinc-400 pt-0.5">
                      {new Date(log.createdAt)
                        .toISOString()
                        .replace('T', ' ')
                        .slice(0, 19)}{' '}
                      UTC
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
