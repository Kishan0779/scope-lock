import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'node:crypto';

const PRESIGN_EXPIRY_SECONDS = 15 * 60; // 15 minutes

const MIME_EXTENSION_MAP: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

function getStorageConfig() {
  const endpoint =
    process.env.STORAGE_ENDPOINT || 'https://t3.storage.dev';
  const region = process.env.STORAGE_REGION || 'auto';
  const bucket = process.env.STORAGE_BUCKET;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY;

  if (!bucket || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Tigris storage environment variables (STORAGE_BUCKET, STORAGE_ACCESS_KEY_ID, STORAGE_SECRET_ACCESS_KEY) are not configured.'
    );
  }

  return { endpoint, region, bucket, accessKeyId, secretAccessKey };
}

let cachedClient: S3Client | null = null;

function getTigrisClient(): { client: S3Client; bucket: string } {
  const config = getStorageConfig();
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: config.region,
      endpoint: config.endpoint,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      // Tigris supports virtual-hosted & path-style; forcePathStyle: false is standard on t3.storage.dev
      forcePathStyle: false,
    });
  }
  return { client: cachedClient, bucket: config.bucket };
}

/**
 * Generate a collision-free object key decoupled from bucket/domain names.
 */
export function buildAvatarStorageKey(userId: string, mimeType: string): string {
  const ext = MIME_EXTENSION_MAP[mimeType] || 'png';
  return `avatars/${userId}/${crypto.randomUUID()}.${ext}`;
}

export function buildStorageKey(projectId: string, mimeType: string): string {
  const ext = MIME_EXTENSION_MAP[mimeType] || 'bin';
  return `projects/${projectId}/${crypto.randomUUID()}.${ext}`;
}

/**
 * Create a short-lived presigned PUT URL for direct browser-to-Tigris uploads.
 * Bypasses Vercel's 4.5 MB serverless request body limit.
 */
export async function createPresignedUploadUrl(params: {
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
}): Promise<string> {
  const { client, bucket } = getTigrisClient();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.storageKey,
    ContentType: params.mimeType,
    ContentLength: params.sizeBytes,
  });
  return getSignedUrl(client, command, { expiresIn: PRESIGN_EXPIRY_SECONDS });
}

/**
 * Create a short-lived (15 min) presigned GET URL for viewing private proof attachments.
 */
export async function createPresignedDownloadUrl(
  storageKey: string
): Promise<string> {
  const { client, bucket } = getTigrisClient();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: storageKey,
  });
  return getSignedUrl(client, command, { expiresIn: PRESIGN_EXPIRY_SECONDS });
}

/**
 * Delete an object from Tigris when an attachment is removed.
 */
export async function deleteStoredObject(storageKey: string): Promise<void> {
  const { client, bucket } = getTigrisClient();
  const command = new DeleteObjectCommand({
    Bucket: bucket,
    Key: storageKey,
  });
  await client.send(command);
}
