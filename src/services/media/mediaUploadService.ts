import { env } from '../../config/env';
import type { MediaAsset, MediaKind } from '../../providers/types';
import { adminApiProvider } from '../../admin/providers/adminApiProvider';
import { saveMediaBlob } from '../../shared/mediaBlobStore';
import { httpClient } from '../api/httpClient';

const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm', 'video/ogg']);
const MAX_IMAGE_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

export function detectMediaKindFromFile(file: File): MediaKind | null {
  if (file.type.startsWith('image/')) return 'image';
  if (ALLOWED_VIDEO_TYPES.has(file.type)) return 'video';
  // Fallback by extension if browser omits MIME type
  const lower = file.name.toLowerCase();
  if (/\.(png|jpe?g|webp|gif|avif|svg)$/.test(lower)) return 'image';
  if (/\.(mp4|webm|ogg|mov)$/.test(lower)) return 'video';
  return null;
}

export function detectMediaKindFromUrl(url?: string | null): MediaKind {
  if (!url) return 'image';
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  if (/\.(mp4|webm|ogg|mov)$/.test(clean)) return 'video';
  return 'image';
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function readImageDimensions(file: File): Promise<{ width?: number; height?: number }> {
  if (typeof window === 'undefined') return {};
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth || undefined, height: img.naturalHeight || undefined });
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      resolve({});
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  });
}

function buildDefaultAlt(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '');
  const cleaned = withoutExt.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || 'Uploaded media asset';
}

export interface UploadMediaOptions {
  alt?: string;
  onProgress?: (percent: number) => void;
}

/**
 * CDN-ready media upload abstraction.
 * - In mock-production mode (`env.apiStaticJson === true`): validates file, saves binary Blob in
 *   IndexedDB (`purse_time_cms_media_blobs_v1`), and registers metadata in the Media Library with
 *   `storageProvider: 'local-mock'` and URL `idb://media/<id>`.
 * - When connected to the live REST/CDN backend (`env.apiStaticJson === false`): uploads multipart
 *   `FormData` to `POST /media/upload` and returns the CDN-backed `MediaAsset`.
 */
export const mediaUploadService = {
  maxImageBytes: MAX_IMAGE_BYTES,
  maxVideoBytes: MAX_VIDEO_BYTES,

  validateFile(file: File, expectedKind?: 'all' | MediaKind): { ok: true; kind: MediaKind } | { ok: false; error: string } {
    const kind = detectMediaKindFromFile(file);
    if (!kind) {
      return {
        ok: false,
        error: `Unsupported file type "${file.type || file.name}". Upload an image (PNG, JPG, WebP, GIF, AVIF, SVG) or video (MP4, WebM, OGG).`,
      };
    }
    if (expectedKind && expectedKind !== 'all' && kind !== expectedKind) {
      return {
        ok: false,
        error: expectedKind === 'video' ? 'Please select a video file (MP4, WebM, or OGG).' : 'Please select an image file.',
      };
    }
    const maxBytes = kind === 'video' ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      return {
        ok: false,
        error: `"${file.name}" exceeds the ${kind === 'video' ? '100 MB' : '25 MB'} limit (${formatFileSize(file.size)}).`,
      };
    }
    return { ok: true, kind };
  },

  async uploadFile(file: File, options?: UploadMediaOptions): Promise<MediaAsset> {
    const validation = this.validateFile(file);
    if (!validation.ok) {
      throw new Error(validation.error);
    }
    const { kind } = validation;
    const alt = options?.alt?.trim() || buildDefaultAlt(file.name);

    options?.onProgress?.(10);

    if (!env.apiStaticJson) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('alt', alt);
      formData.append('kind', kind);

      const { data } = await httpClient.post<MediaAsset>('/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total && options?.onProgress) {
            options.onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
      });
      options?.onProgress?.(100);
      return {
        ...data,
        kind: data.kind ?? kind,
        storageProvider: data.storageProvider ?? 'cdn',
      };
    }

    const assetId = `media-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const dimensions = kind === 'image' ? await readImageDimensions(file) : {};
    options?.onProgress?.(45);

    const idbUrl = await saveMediaBlob(assetId, file);
    options?.onProgress?.(85);

    const created = await adminApiProvider.addMedia({
      id: assetId,
      url: idbUrl,
      alt,
      width: dimensions.width,
      height: dimensions.height,
      kind,
      mimeType: file.type || (kind === 'video' ? 'video/mp4' : 'image/octet-stream'),
      fileName: file.name,
      sizeBytes: file.size,
      storageProvider: 'local-mock',
      createdAt: new Date().toISOString(),
    });
    options?.onProgress?.(100);
    return created;
  },
};
