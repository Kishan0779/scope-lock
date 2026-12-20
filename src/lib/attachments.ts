import type { Attachment } from '@/db/schema';
import { createPresignedDownloadUrl } from './storage';

export interface SignedAttachment {
  id: string;
  changeRequestId: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: Date;
  downloadUrl: string | null;
}

/**
 * Enrich attachment rows with fresh 15-minute presigned Tigris GET URLs.
 * Never exposes storageKey to public callers unnecessarily.
 */
export async function signAttachments(
  rows: Attachment[]
): Promise<SignedAttachment[]> {
  return Promise.all(
    rows.map(async (row) => {
      let downloadUrl: string | null = null;
      try {
        downloadUrl = await createPresignedDownloadUrl(row.storageKey);
      } catch (err) {
        console.warn(
          '[Storage] Could not generate presigned GET URL for attachment:',
          row.id,
          err instanceof Error ? err.message : err
        );
      }
      return {
        id: row.id,
        changeRequestId: row.changeRequestId,
        fileName: row.fileName,
        mimeType: row.mimeType,
        sizeBytes: row.sizeBytes,
        createdAt: row.createdAt,
        downloadUrl,
      };
    })
  );
}
