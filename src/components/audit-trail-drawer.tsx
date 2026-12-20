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
      className="fixed inset-0 z-50 flex justify-end bg-[#0c1a17]/30 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-drawer-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border-l border-[#e2e7e4] h-full flex flex-col shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-[#e2e7e4] flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#4a5d57]">
              Immutable Audit Trail
            </p>
            <h2
              id="audit-drawer-title"
              className="text-sm font-semibold text-[#0c1a17] mt-0.5 line-clamp-2"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#4a5d57] hover:text-[#0c1a17] p-1.5 rounded-lg hover:bg-[#f1f5f3] transition-colors cursor-pointer"
            aria-label="Close audit trail"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {logs.length === 0 ? (
            <p className="text-xs text-[#4a5d57]">No history recorded.</p>
          ) : (
            <ol className="relative border-l border-[#e2e7e4] ml-2 space-y-5">
              {logs.map((log) => (
                <li key={log.id} className="ml-5">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white ${
                      log.actorType === 'client'
                        ? 'bg-[#2563eb]'
                        : 'bg-[#0f766e]'
                    }`}
                  />
                  <div className="rounded-lg border border-[#e2e7e4] bg-[#f7f9f8] p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#0c1a17]">
                        {log.actorName}{' '}
                        <span className="font-normal text-[#4a5d57]">
                          ({log.actorType})
                        </span>
                      </span>
                      <span className="font-mono text-[#4a5d57]">
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </div>
                    {log.note && (
                      <p className="text-xs text-[#334640] leading-relaxed">
                        {log.note}
                      </p>
                    )}
                    <p className="text-[10px] font-mono text-[#4a5d57] pt-0.5">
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
