import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Film,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { MediaAsset, MediaKind } from '../../providers/types';
import {
  detectMediaKindFromUrl,
  formatFileSize,
  mediaUploadService,
} from '../../services/media/mediaUploadService';
import { useAdminDialog } from '../components/AdminDialogContext';
import { ResolvedMediaThumb } from '../components/MediaPickerModal';
import { useAdminToast } from '../components/useAdminToast';
import { adminApiProvider } from '../providers/adminApiProvider';

function getAssetKind(asset: MediaAsset): MediaKind {
  if (asset.kind === 'video' || asset.mimeType?.startsWith('video/')) return 'video';
  return detectMediaKindFromUrl(asset.url);
}

function getProviderLabel(asset: MediaAsset): string {
  if (asset.storageProvider === 'cdn') return 'CDN';
  if (asset.storageProvider === 'local-mock' || asset.url.startsWith('idb://')) return 'Local Mock';
  return 'External';
}

export const MediaLibraryPage: React.FC = () => {
  const { confirm } = useAdminDialog();
  const toast = useAdminToast();
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [kindTab, setKindTab] = useState<'all' | MediaKind>('all');
  const [search, setSearch] = useState('');
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = async () => {
    setAssets(await adminApiProvider.listMedia());
  };

  useEffect(() => {
    void load();
  }, []);

  const handleUploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setUploadError(null);
    setUploading(true);
    let successCount = 0;
    const errors: string[] = [];

    for (let i = 0; i < list.length; i += 1) {
      const file = list[i];
      setUploadStatus(`Uploading ${i + 1} of ${list.length}: ${file.name}…`);
      try {
        await mediaUploadService.uploadFile(file);
        successCount += 1;
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to upload ${file.name}`);
      }
    }

    await load();
    setUploading(false);
    setUploadStatus(null);
    if (successCount > 0 && errors.length === 0) {
      toast.success(
        `Uploaded ${successCount} ${successCount === 1 ? 'file' : 'files'} to the Media Library.`
      );
    } else if (successCount > 0 && errors.length > 0) {
      toast.warning(
        `Uploaded ${successCount} file(s), but ${errors.length} failed: ${errors.join(' ')}`,
        'Partial upload'
      );
      setUploadError(errors.join(' '));
    } else if (errors.length > 0) {
      toast.error(errors.join(' '), 'Upload failed');
      setUploadError(errors.join(' '));
    }
  };

  const handleAddByUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = url.trim();
    if (!raw) {
      toast.error('Enter an image or video URL first.', 'Missing URL');
      return;
    }
    if (!/^(https?:\/\/|\/)/i.test(raw)) {
      toast.error('URL must start with https://, http://, or /.', 'Invalid URL');
      return;
    }
    try {
      const kind = detectMediaKindFromUrl(raw);
      await adminApiProvider.addMedia({
        url: raw,
        alt: alt.trim() || (kind === 'video' ? 'Showroom video' : 'Showroom photograph'),
        kind,
        storageProvider: 'external-url',
      });
      setUrl('');
      setAlt('');
      await load();
      toast.success(`Added ${kind === 'video' ? 'video' : 'image'} URL to Media Library.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save media URL.', 'Save failed');
    }
  };

  const handleCopy = (asset: MediaAsset) => {
    void navigator.clipboard?.writeText(asset.url);
    setCopiedId(asset.id);
    toast.info('Media URL copied to clipboard.');
    setTimeout(() => setCopiedId((c) => (c === asset.id ? null : c)), 1800);
  };

  const handleDelete = async (asset: MediaAsset) => {
    const ok = await confirm({
      title: 'Delete Media Asset',
      message: `Remove "${asset.alt}" from the Media Library? Any section referencing this asset will stop displaying it.`,
      confirmLabel: 'Delete Asset',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApiProvider.deleteMedia(asset.id);
      await load();
      toast.success(`Deleted "${asset.alt}" from Media Library.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete media asset.', 'Delete failed');
    }
  };

  const filtered = assets.filter((asset) => {
    const k = getAssetKind(asset);
    if (kindTab !== 'all' && k !== kindTab) return false;
    return `${asset.alt} ${asset.url} ${asset.fileName ?? ''}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  const imageCount = assets.filter((a) => getAssetKind(a) === 'image').length;
  const videoCount = assets.filter((a) => getAssetKind(a) === 'video').length;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 md:px-8">
      <div className="border-b border-hairline pb-6">
        <h1 className="font-sans text-2xl font-semibold tracking-tight text-heading">
          Media Library
        </h1>
        <p className="mt-1 font-sans text-sm text-ink-2">
          Upload images and videos directly or paste hosted links for pages, product photos, and
          video backgrounds. Uploads are saved locally in demo mode and ready for your CDN backend.
        </p>
      </div>

      {/* Prominent Multi-File Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleUploadFiles(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`mt-6 flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-8 text-center transition-colors ${
          dragging
            ? 'border-rose bg-rose/8'
            : 'border-control bg-surface hover:border-gold hover:bg-subtle'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/mp4,video/webm,video/ogg"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void handleUploadFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <CloudUpload className="h-8 w-8 text-gold-ink" aria-hidden="true" />
        <p className="font-sans text-sm font-semibold text-heading">
          {uploading ? 'Uploading files…' : 'Drag & drop images or videos here, or click to upload'}
        </p>
        <p className="max-w-lg font-sans text-xs text-ink-3">
          Supports PNG, JPG, WebP, GIF, AVIF, SVG (up to 25 MB) and MP4, WebM, OGG videos (up to
          100 MB). Stored locally in IndexedDB in demo mode; ready for multipart CDN upload in
          production.
        </p>
      </div>

      {uploadStatus && (
        <div role="status" className="mt-3 border border-gold/40 bg-[#122A55] px-4 py-2 text-xs text-white">
          {uploadStatus}
        </div>
      )}
      {uploadError && (
        <div role="alert" className="mt-3 border border-error/40 bg-error/10 px-4 py-2 text-xs text-error">
          {uploadError}
        </div>
      )}

      {/* Manual URL Add Fallback */}
      <form
        onSubmit={handleAddByUrl}
        className="mt-4 grid grid-cols-1 gap-3 border border-hairline bg-surface p-4 md:grid-cols-[1fr_1fr_auto]"
      >
        <input
          type="url"
          required
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Or paste a hosted image/video URL (https://...)"
          className="h-10 border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
        />
        <input
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          placeholder="Description / alt text"
          className="h-10 border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 bg-[#122A55] px-4 text-xs font-medium text-white hover:bg-[#B53555]"
        >
          <Plus className="h-4 w-4" />
          Add by URL
        </button>
      </form>

      {/* Filter Tabs + Search */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border border-control bg-surface" role="tablist" aria-label="Filter media by type">
          {(
            [
              ['all', `All (${assets.length})`],
              ['image', `Images (${imageCount})`],
              ['video', `Videos (${videoCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={kindTab === key}
              onClick={() => setKindTab(key)}
              className={`h-9 cursor-pointer px-4 text-xs font-medium transition-colors ${
                kindTab === key ? 'bg-[#122A55] text-white' : 'text-ink-2 hover:text-heading'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-xs">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search library…"
            className="h-9 w-full border border-control bg-surface pr-3 pl-9 text-xs text-ink focus:border-rose focus:outline-none"
          />
        </div>
      </div>

      {/* Reconciled filtered total */}
      <p className="mt-4 text-xs text-ink-3">
        Showing <span className="font-medium text-heading">{filtered.length}</span> of{' '}
        <span className="font-medium text-heading">{assets.length}</span>{' '}
        {assets.length === 1 ? 'file' : 'files'}
      </p>

      {/* Media Grid */}
      {filtered.length === 0 ? (
        <div className="mt-2 border border-dashed border-hairline bg-subtle p-12 text-center text-sm text-ink-3">
          No {kindTab === 'video' ? 'videos' : 'files'} match your filter.
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((asset) => {
            const kind = getAssetKind(asset);
            const provider = getProviderLabel(asset);
            return (
              <div key={asset.id} className="flex flex-col border border-hairline bg-surface">
                <div className="relative aspect-[4/5] overflow-hidden bg-raised">
                  <ResolvedMediaThumb
                    url={asset.url}
                    alt={asset.alt}
                    kind={kind}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-2 left-2 flex flex-wrap gap-1">
                    {kind === 'video' && (
                      <span className="inline-flex items-center gap-1 bg-[#122A55]/92 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-white uppercase">
                        <Film className="h-2.5 w-2.5" /> Video
                      </span>
                    )}
                    <span
                      className={`px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase ${
                        provider === 'CDN'
                          ? 'bg-[#15803D]/90 text-white'
                          : provider === 'Local Mock'
                            ? 'bg-[#B47C2E]/90 text-white'
                            : 'bg-[#1A1918]/80 text-[#FAF8F4]'
                      }`}
                    >
                      {provider}
                    </span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                  <div>
                    <p className="line-clamp-2 text-xs font-medium text-heading">{asset.alt}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-ink-3">
                      {[
                        asset.width && asset.height ? `${asset.width}×${asset.height}` : '',
                        formatFileSize(asset.sizeBytes),
                      ]
                        .filter(Boolean)
                        .join(' · ') || (kind === 'video' ? 'Video asset' : 'Image asset')}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(asset)}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control px-2 text-[11px] font-medium text-heading hover:border-gold"
                    >
                      {copiedId === asset.id ? (
                        <>
                          <Check className="h-3 w-3 text-[#15803D]" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" /> Copy URL
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(asset)}
                      title="Remove from library"
                      aria-label={`Delete ${asset.alt}`}
                      className="inline-grid h-7 w-7 cursor-pointer place-items-center text-ink-3 hover:text-error"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
