'use client';

import { ExternalLink, FileText, ImageIcon, X } from 'lucide-react';
import { useEscapeKey } from '@/lib/use-escape-key';

export interface LightboxAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentLightbox({
  attachment,
  onClose,
}: {
  attachment: LightboxAttachment;
  onClose: () => void;
}) {
  useEscapeKey(true, onClose);
  const isPdf = attachment.mimeType === 'application/pdf';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-title"
        onClick={(e) => e.stopPropagation()}
        className="surface-card w-full max-w-4xl max-h-[90vh] rounded-2xl border border-[#242b35] shadow-[0_24px_80px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#242b35]">
          <div className="flex items-center gap-2.5 min-w-0">
            {isPdf ? (
              <FileText className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />
            ) : (
              <ImageIcon className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <h2
                id="lightbox-title"
                className="text-sm font-semibold text-white truncate"
              >
                {attachment.fileName}
              </h2>
              <p className="text-[11px] font-mono text-zinc-400">
                {formatBytes(attachment.sizeBytes)} &bull; 15-min signed preview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={attachment.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#242b35] bg-[#0b0d10] hover:bg-[#1b212b] text-xs font-medium text-zinc-200 transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Open in tab</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-[#1b212b] transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Preview Body */}
        <div className="flex-1 bg-[#0b0d10] flex items-center justify-center overflow-auto p-3 sm:p-4 min-h-[280px]">
          {isPdf ? (
            <iframe
              src={attachment.downloadUrl}
              title={`PDF preview: ${attachment.fileName}`}
              className="w-full h-[70vh] rounded-lg border border-[#242b35] bg-white"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={attachment.downloadUrl}
              alt={attachment.fileName}
              className="max-h-[72vh] max-w-full rounded-lg object-contain border border-[#242b35]"
            />
          )}
        </div>
      </div>
    </div>
  );
}
