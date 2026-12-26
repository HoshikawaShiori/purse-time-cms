import axios from 'axios';
import type { MediaAsset } from '../../providers/types';
import { ApiRequestError, httpClient } from '../api/httpClient';

type UploadKind = 'image' | 'video' | 'font';

interface PresignDirectResponse {
  mode: 'direct';
  method: 'POST';
  uploadUrl: string;
  kind: UploadKind;
}

interface PresignS3Response {
  mode: 'presigned';
  method: 'PUT';
  uploadUrl: string;
  headers: Record<string, string>;
  cdnKey: string;
  publicUrl: string;
  expiresIn: number;
  kind: UploadKind;
}

type PresignResponse = PresignDirectResponse | PresignS3Response;

export interface LiveUploadPayload {
  file: File;
  kind: UploadKind;
  alt?: string;
  name?: string;
  width?: number;
  height?: number;
  onProgress?: (percent: number) => void;
}

async function uploadViaMultipart(payload: LiveUploadPayload): Promise<MediaAsset> {
  const { file, kind, alt, name, onProgress } = payload;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('kind', kind);
  if (alt) formData.append('alt', alt);
  if (name) formData.append('name', name);

  const { data } = await httpClient.post<MediaAsset>('/media/upload', formData, {
    timeout: 0,
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.min(99, Math.round(10 + (evt.loaded / evt.total) * 89)));
      }
    },
  });
  onProgress?.(100);
  return data;
}

/**
 * Uploads an image, video, or font file to the live API.
 * 1. Requests a presigned S3 PUT URL from `POST /media/presign`.
 * 2. When S3 is active (`mode: 'presigned'`), uploads bytes straight from the browser to S3
 *    (no API body-size or timeout bottleneck) and registers metadata via `POST /media/complete`.
 * 3. When running locally (`mode: 'direct'`) or if presign is unavailable, falls back seamlessly
 *    to multipart `POST /media/upload`.
 */
export async function uploadAssetToLiveApi(payload: LiveUploadPayload): Promise<MediaAsset> {
  const { file, kind, alt, name, width, height, onProgress } = payload;
  onProgress?.(8);

  let presign: PresignResponse | null = null;
  try {
    const { data } = await httpClient.post<PresignResponse>('/media/presign', {
      fileName: file.name,
      contentType: file.type || undefined,
      sizeBytes: file.size,
      kind,
    });
    presign = data;
  } catch (err) {
    if (err instanceof ApiRequestError && (err.status === 404 || err.status === 405)) {
      return uploadViaMultipart(payload);
    }
    throw err;
  }

  if (!presign || presign.mode !== 'presigned') {
    return uploadViaMultipart(payload);
  }

  // Raw axios call without Django Authorization header so AWS SigV4 signature matches exactly.
  await axios.put(presign.uploadUrl, file, {
    timeout: 0,
    headers: presign.headers,
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.min(92, Math.round(12 + (evt.loaded / evt.total) * 80)));
      }
    },
  });

  onProgress?.(95);

  const { data: registered } = await httpClient.post<MediaAsset>('/media/complete', {
    cdnKey: presign.cdnKey,
    fileName: file.name,
    mimeType: presign.headers['Content-Type'] || file.type || undefined,
    sizeBytes: file.size,
    kind,
    alt: alt || name,
    width,
    height,
  });

  onProgress?.(100);
  return registered;
}
