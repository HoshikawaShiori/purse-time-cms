import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Film,
  Image as ImageIcon,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useResolvedMediaUrl } from '../../hooks/useResolvedMediaUrl';
import type { MediaAsset, MediaKind } from '../../providers/types';
import {
  detectMediaKindFromUrl,
  formatFileSize,
  mediaUploadService,
} from '../../services/media/mediaUploadService';
import { adminApiProvider } from '../providers/adminApiProvider';

const BRAND_LOGOS: MediaAsset[] = [
  {
    id: 'logo-color',
    url: '/assets/logo/purse-time-logo-color-512.png',
    alt: 'Purse TIME — Color Emblem',
    kind: 'image',
    storageProvider: 'external-url',
  },
  {
    id: 'logo-white',
    url: '/assets/logo/purse-time-logo-white-512.png',
    alt: 'Purse TIME — White Emblem',
    kind: 'image',
    storageProvider: 'external-url',
  },
  {
    id: 'logo-black',
    url: '/assets/logo/purse-time-logo-black-512.png',
    alt: 'Purse TIME — Black Emblem',
    kind: 'image',
    storageProvider: 'external-url',
  },
];

function getAssetKind(asset: MediaAsset): MediaKind {
  if (asset.kind === 'video' || asset.mimeType?.startsWith('video/')) return 'video';
  return detectMediaKindFromUrl(asset.url);
}

/** Resolves `idb://media/<id>` refs and renders either an `<img>` or muted looping `<video>` preview. */
export const ResolvedMediaThumb: React.FC<{
  url: string;
  alt: string;
  kind?: MediaKind;
  className?: string;
}> = ({ url, alt, kind, className = 'h-full w-full object-cover' }) => {
  const resolved = useResolvedMediaUrl(url);
  const resolvedKind = kind ?? detectMediaKindFromUrl(url);

  if (!resolved) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-raised text-[10px] text-ink-3">
        Loading…
      </div>
    );
  }

  if (resolvedKind === 'video') {
    return (
      <video
        src={resolved}
        muted
        playsInline
        loop
        onMouseEnter={(e) => {
          void e.currentTarget.play().catch(() => undefined);
        }}
        onMouseLeave={(e) => {
          e.currentTarget.pause();
        }}
        className={className}
      />
    );
  }

  return <img src={resolved} alt={alt} loading="lazy" className={className} />;
};

interface MediaPickerModalProps {
  open: boolean;
  selectedUrl?: string;
  acceptKind?: 'all' | MediaKind;
  onSelect: (url: string, alt?: string, kind?: MediaKind) => void;
  onClose: () => void;
}

/**
 * CDN-ready Media Library Picker Modal supporting drag-and-drop / click-to-upload
 * for both images and videos, library filtering, and quick URL saving.
 */
export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  open,
  selectedUrl,
  acceptKind = 'all',
  onSelect,
  onClose,
}) => {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [kindTab, setKindTab] = useState<'all' | MediaKind>(acceptKind);
  const [search, setSearch] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newAlt, setNewAlt] = useState('');
  const [adding, setAdding] = useState(false);

  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setKindTab(acceptKind);
  }, [acceptKind, open]);

  useEffect(() => {
    if (!open) return;
    setUploadError(null);
    void adminApiProvider.listMedia().then(setAssets);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const allItems = acceptKind === 'video' ? assets : [...BRAND_LOGOS, ...assets];
  const filtered = allItems.filter((a) => {
    const k = getAssetKind(a);
    if (kindTab !== 'all' && k !== kindTab) return false;
    return `${a.alt} ${a.url} ${a.fileName ?? ''}`.toLowerCase().includes(search.trim().toLowerCase());
  });

  const handleUploadFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    const first = list[0];
    const check = mediaUploadService.validateFile(first, acceptKind);
    if (!check.ok) {
      setUploadError(check.error);
      return;
    }

    setUploadError(null);
    setUploading(true);
    setUploadProgress(5);
    try {
      const uploaded = await mediaUploadService.uploadFile(first, {
        onProgress: setUploadProgress,
      });
      setAssets((prev) => [uploaded, ...prev]);
      onSelect(uploaded.url, uploaded.alt, uploaded.kind ?? check.kind);
      onClose();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    setAdding(true);
    setUploadError(null);
    try {
      const detectedKind =
        acceptKind !== 'all' ? acceptKind : detectMediaKindFromUrl(newUrl.trim());
      const added = await adminApiProvider.addMedia({
        url: newUrl.trim(),
        alt: newAlt.trim() || (detectedKind === 'video' ? 'Showroom video' : 'Showroom photograph'),
        kind: detectedKind,
        storageProvider: 'external-url',
      });
      setAssets((prev) => [added, ...prev]);
      setNewUrl('');
      setNewAlt('');
      onSelect(added.url, added.alt, detectedKind);
      onClose();
    } finally {
      setAdding(false);
    }
  };

  const fileAccept =
    acceptKind === 'video'
      ? 'video/mp4,video/webm,video/ogg'
      : acceptKind === 'image'
        ? 'image/*'
        : 'image/*,video/mp4,video/webm,video/ogg';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose or upload media"
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[min(86vh,780px)] w-full max-w-4xl flex-col overflow-hidden border border-gold/50 bg-surface shadow-2xl">
        <div className="flex items-center justify-between border-b border-hairline bg-[#122A55] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            {acceptKind === 'video' ? (
              <Film className="h-4 w-4 text-[#DFB572]" aria-hidden="true" />
            ) : (
              <ImageIcon className="h-4 w-4 text-[#DFB572]" aria-hidden="true" />
            )}
            <div>
              <h2 className="font-sans text-sm font-semibold">
                {acceptKind === 'video' ? 'Choose or Upload Video' : 'Media Library'}
              </h2>
              <p className="text-[11px] text-[#D4DCE8]">
                Upload images or videos directly, or pick an existing asset. CDN-ready storage pipeline.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media picker"
            className="inline-grid h-8 w-8 cursor-pointer place-items-center text-white/80 hover:bg-rose hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-3 border-b border-hairline bg-subtle px-5 py-3.5">
          {/* Drag & Drop Upload Zone */}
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
            className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 border-2 border-dashed px-4 py-4 text-center transition-colors ${
              dragging
                ? 'border-rose bg-rose/10'
                : 'border-control bg-surface hover:border-gold'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={fileAccept}
              className="hidden"
              onChange={(e) => {
                if (e.target.files) void handleUploadFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <Upload className="h-5 w-5 text-gold-ink" aria-hidden="true" />
            <p className="text-xs font-medium text-heading">
              {uploading
                ? `Uploading media… ${uploadProgress}%`
                : acceptKind === 'video'
                  ? 'Drop an MP4, WebM, or OGG video here, or click to browse'
                  : 'Drop an image or video here, or click to upload from your device'}
            </p>
            <p className="text-[10px] text-ink-3">
              Images up to 25 MB · Videos (MP4/WebM/OGG) up to 100 MB · Saved locally now, CDN-ready for backend
            </p>
            {uploading && (
              <div className="mt-1 h-1.5 w-48 overflow-hidden bg-raised">
                <div
                  className="h-full bg-rose transition-[width]"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            )}
          </div>

          {uploadError && (
            <p role="alert" className="border border-error/40 bg-error/10 px-3 py-1.5 text-xs text-error">
              {uploadError}
            </p>
          )}

          {/* Filter tabs + Search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex border border-control bg-surface">
              {(
                [
                  ['all', 'All'],
                  ['image', 'Images'],
                  ['video', 'Videos'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setKindTab(key)}
                  className={`h-8 cursor-pointer px-3 text-[11px] font-medium transition-colors ${
                    kindTab === key ? 'bg-[#122A55] text-white' : 'text-ink-2 hover:text-heading'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative min-w-44 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-3"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search photographs, videos, or logos…"
                className="h-8 w-full border border-control bg-surface pr-3 pl-9 text-xs text-ink focus:border-rose focus:outline-none"
              />
            </div>
          </div>

          {/* URL fallback */}
          <form
            onSubmit={handleQuickAdd}
            className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]"
          >
            <input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder={
                acceptKind === 'video'
                  ? 'Or paste a hosted video URL (https://... .mp4)'
                  : 'Or paste a hosted image/video URL (https://...)'
              }
              className="h-8 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
            />
            <input
              type="text"
              value={newAlt}
              onChange={(e) => setNewAlt(e.target.value)}
              placeholder="Short description (optional)"
              className="h-8 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
            />
            <button
              type="submit"
              disabled={adding || !newUrl.trim()}
              className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 bg-[#122A55] px-3 text-xs font-medium text-white hover:bg-[#B53555] disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Save &amp; Use
            </button>
          </form>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="border border-dashed border-hairline bg-subtle p-10 text-center text-xs text-ink-3">
              No matching {kindTab === 'video' ? 'videos' : 'media'} found. Upload a file above or
              paste a hosted URL.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
              {filtered.map((asset) => {
                const isSelected = selectedUrl === asset.url;
                const isLogo = asset.id.startsWith('logo-');
                const kind = getAssetKind(asset);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelect(asset.url, asset.alt, kind);
                      onClose();
                    }}
                    className={`group relative flex cursor-pointer flex-col border text-left transition-colors ${
                      isSelected
                        ? 'border-[#B53555] ring-1 ring-[#B53555]'
                        : 'border-hairline bg-surface hover:border-gold'
                    }`}
                  >
                    <div
                      className={`relative aspect-square w-full overflow-hidden ${
                        asset.id === 'logo-white'
                          ? 'bg-[#122A55] p-4'
                          : isLogo
                            ? 'bg-white p-4'
                            : 'bg-raised'
                      }`}
                    >
                      <ResolvedMediaThumb
                        url={asset.url}
                        alt={asset.alt}
                        kind={kind}
                        className={`h-full w-full ${isLogo ? 'object-contain' : 'object-cover'}`}
                      />
                      {kind === 'video' && (
                        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-[#122A55]/90 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-white uppercase">
                          <Film className="h-2.5 w-2.5" /> Video
                        </span>
                      )}
                      {isSelected && (
                        <span className="absolute top-2 right-2 inline-grid h-6 w-6 place-items-center bg-[#B53555] text-white">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="line-clamp-2 text-[11px] text-ink-2 group-hover:text-heading">
                        {asset.alt}
                      </p>
                      {asset.sizeBytes ? (
                        <p className="mt-0.5 font-mono text-[9px] text-ink-3">
                          {formatFileSize(asset.sizeBytes)}
                        </p>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface MediaUrlFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  kind?: 'image' | 'video';
  placeholder?: string;
  helpText?: string;
  previewClassName?: string;
}

/**
 * CDN-ready Media URL field with direct **Upload File** button, **Choose from Library** modal,
 * manual URL input, and live preview for both images and videos (including local IndexedDB uploads).
 */
export const MediaUrlField: React.FC<MediaUrlFieldProps> = ({
  label,
  value,
  onChange,
  kind = 'image',
  placeholder,
  helpText,
  previewClassName = 'h-24',
}) => {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleDirectUpload = async (file: File | undefined) => {
    if (!file) return;
    const check = mediaUploadService.validateFile(file, kind);
    if (!check.ok) {
      setUploadErr(check.error);
      return;
    }
    setUploadErr(null);
    setUploading(true);
    try {
      const uploaded = await mediaUploadService.uploadFile(file);
      onChange(uploaded.url);
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <label className="font-sans text-xs font-medium text-heading">{label}</label>
        <div className="flex items-center gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept={kind === 'video' ? 'video/mp4,video/webm,video/ogg' : 'image/*'}
            className="hidden"
            onChange={(e) => {
              void handleDirectUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-6 cursor-pointer items-center gap-1 border border-control bg-[#122A55] px-2 text-[10px] font-medium text-white transition-colors hover:bg-[#B53555] disabled:opacity-50"
          >
            <Upload className="h-3 w-3" aria-hidden="true" />
            {uploading ? 'Uploading…' : 'Upload File'}
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-6 cursor-pointer items-center gap-1 border border-control bg-surface px-2 text-[10px] font-medium text-heading transition-colors hover:border-rose hover:text-accent-ink"
          >
            {kind === 'video' ? (
              <Film className="h-3 w-3 text-gold-ink" aria-hidden="true" />
            ) : (
              <ImageIcon className="h-3 w-3 text-gold-ink" aria-hidden="true" />
            )}
            Library
          </button>
        </div>
      </div>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          placeholder ??
          (kind === 'video'
            ? 'https://...mp4 or upload a video file'
            : 'https://... or upload an image file')
        }
        className="h-9 w-full border border-control bg-surface px-2.5 font-sans text-xs text-ink focus:border-rose focus:outline-none"
      />

      {uploadErr && (
        <p role="alert" className="text-[11px] text-error">
          {uploadErr}
        </p>
      )}

      {value && (
        <div
          className={`relative w-full overflow-hidden border border-hairline bg-subtle ${previewClassName}`}
        >
          <ResolvedMediaThumb
            url={value}
            alt={label}
            kind={kind}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {helpText && <p className="text-[11px] text-ink-3">{helpText}</p>}

      <MediaPickerModal
        open={open}
        acceptKind={kind}
        selectedUrl={value}
        onSelect={(url) => onChange(url)}
        onClose={() => setOpen(false)}
      />
    </div>
  );
};

interface ImageUrlFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  helpText?: string;
  previewClassName?: string;
}

/** Backwards-compatible image field delegating to `MediaUrlField` with upload + library support. */
export const ImageUrlField: React.FC<ImageUrlFieldProps> = (props) => (
  <MediaUrlField {...props} kind="image" />
);
