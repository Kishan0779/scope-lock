'use client';

import { motion } from 'framer-motion';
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
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1a17]/45 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-title"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="surface-card w-full max-w-4xl max-h-[90vh] rounded-2xl border border-[#dfe6e3] shadow-[0_24px_80px_rgba(12,26,23,0.28)] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#ebf0ed]">
          <div className="flex items-center gap-2.5 min-w-0">
            {isPdf ? (
              <FileText className="h-4.5 w-4.5 text-rose-600 shrink-0" aria-hidden="true" />
            ) : (
              <ImageIcon className="h-4.5 w-4.5 text-[#2563eb] shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <h2
                id="lightbox-title"
                className="text-sm font-bold text-[#0c1a17] truncate"
              >
                {attachment.fileName}
              </h2>
              <p className="text-xs font-mono text-[#465b55]">
                {formatBytes(attachment.sizeBytes)} &bull; 15-min signed preview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={attachment.downloadUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary h-8.5 px-3 text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Open in tab</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="text-[#465b55] hover:text-[#0c1a17] p-1.5 rounded-lg hover:bg-[#f1f5f3] transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-[#f4f7f6] flex items-center justify-center overflow-auto p-4 min-h-[280px]">
          {isPdf ? (
            <iframe
              src={attachment.downloadUrl}
              title={`PDF preview: ${attachment.fileName}`}
              className="w-full h-[70vh] rounded-xl border border-[#dfe6e3] bg-white"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={attachment.downloadUrl}
              alt={attachment.fileName}
              className="max-h-[72vh] max-w-full rounded-xl object-contain border border-[#dfe6e3] shadow-sm"
            />
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
