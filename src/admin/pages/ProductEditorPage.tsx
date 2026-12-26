import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Image as ImageIcon, Plus, Save, Trash2 } from 'lucide-react';
import { ComboboxInput } from '../components/ComboboxInput';
import { ImageUrlField, MediaPickerModal, ResolvedMediaThumb } from '../components/MediaPickerModal';
import { RichTextEditorField } from '../components/RichTextEditorField';
import { SeoPreviewCard } from '../components/SeoPreviewCard';
import { useAdminToast } from '../components/useAdminToast';
import { adminApiProvider } from '../providers/adminApiProvider';
import type { ProductRecord } from '../../types/catalog';
import { paragraphsToHtml } from '../../utils/sanitizeHtml';

interface ProductEditorPageProps {
  basePath: string;
}

const DEFAULT_MAISON_OPTIONS = [
  { value: 'hermes', label: 'Hermès' },
  { value: 'chanel', label: 'Chanel' },
  { value: 'bottega', label: 'Bottega Veneta' },
  { value: 'loewe', label: 'Loewe' },
];

const DEFAULT_SILHOUETTE_OPTIONS = [
  { value: 'top-handle', label: 'Top handle' },
  { value: 'flap', label: 'Flap' },
  { value: 'crossbody', label: 'Camera & crossbody' },
];

const DEFAULT_HARDWARE_OPTIONS = [
  { value: 'gold', label: 'Gold' },
  { value: 'palladium', label: 'Palladium' },
  { value: 'chain', label: 'Chain' },
];

function createBlankProduct(order: number): ProductRecord {
  const id = `prod-${Date.now().toString(36)}`;
  return {
    id,
    slug: '',
    metaTitle: '',
    metaDescription: '',
    order,
    featured: false,
    maisonKey: 'hermes',
    maison: 'Hermès',
    title: '',
    fullName: '',
    origin: 'Paris, 2024',
    year: 2024,
    silhouette: 'top-handle',
    hardwareType: 'gold',
    material: '',
    hardware: '',
    spec: '',
    condition: '',
    image: '',
    alt: '',
    description: [''],
    gallery: [],
  };
}

export const ProductEditorPage: React.FC<ProductEditorPageProps> = ({ basePath }) => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const toast = useAdminToast();
  const isNew = !productId || productId === 'new';
  const prefix = basePath.replace(/\/+$/, '');

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [product, setProduct] = useState<ProductRecord | null>(null);
  const [allSlugs, setAllSlugs] = useState<string[]>([]);
  const [tab, setTab] = useState<'details' | 'gallery' | 'seo'>('details');
  const [saving, setSaving] = useState(false);
  const [galleryPickerIdx, setGalleryPickerIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    void adminApiProvider
      .listProducts()
      .then((list) => {
        if (!active) return;
        if (isNew) {
          setProduct(createBlankProduct(list.length + 1));
          setAllSlugs(list.map((p) => p.slug.toLowerCase()));
        } else {
          const found = list.find((p) => p.id === productId);
          if (!found) {
            setProduct(null);
            setNotFound(true);
          } else {
            setProduct(found);
            setAllSlugs(
              list.filter((p) => p.id !== productId).map((p) => p.slug.toLowerCase())
            );
          }
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Unable to load handbag.', 'Load failed');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, isNew]);

  if (loading) {
    return <div className="p-8 text-sm text-ink-2">Loading handbag editor…</div>;
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center font-sans">
        <div className="border border-hairline bg-surface p-8">
          <h1 className="text-lg font-semibold text-heading">Handbag not found</h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-2">
            This handbag listing could not be found or may have been removed.
          </p>
          <Link
            to={`${prefix}/products`}
            className="mt-5 inline-flex h-9 items-center gap-1.5 bg-[#122A55] px-4 text-xs font-medium text-white hover:bg-[#B53555]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Handbags
          </Link>
        </div>
      </div>
    );
  }

  const slugCollision = Boolean(
    product.slug.trim() && allSlugs.includes(product.slug.trim().toLowerCase())
  );

  const patch = (partial: Partial<ProductRecord>) => {
    setProduct((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product.title.trim()) {
      setTab('details');
      toast.error('Please enter a Handbag Title before saving.', 'Missing title');
      return;
    }
    const cleanSlug = product.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '');
    if (!cleanSlug) {
      setTab('seo');
      toast.error('Please enter a valid Product Slug (URL) before saving.', 'Missing URL slug');
      return;
    }
    if (allSlugs.includes(cleanSlug)) {
      setTab('seo');
      toast.error(
        `Another handbag already uses "/product/${cleanSlug}". Choose a unique slug.`,
        'Duplicate slug'
      );
      return;
    }
    setSaving(true);
    try {
      const fullName = product.fullName.trim() || `${product.maison} ${product.title.trim()}`;
      const normalized: ProductRecord = {
        ...product,
        fullName,
        slug: cleanSlug,
        metaTitle: product.metaTitle.trim() || `${fullName} | Purse TIME`,
        metaDescription:
          product.metaDescription.trim() ||
          `${fullName} (${product.origin}) — ${product.spec}. Inquire directly with Purse TIME.`,
        gallery:
          product.gallery.length > 0
            ? product.gallery
            : product.image
              ? [{ src: product.image, thumb: product.image, alt: product.alt || fullName }]
              : [],
      };
      const saved = await adminApiProvider.saveProduct(normalized);
      setProduct(saved);
      toast.success(`Saved "${saved.fullName}" — live on /product/${saved.slug}.`);
      if (isNew) {
        navigate(`${prefix}/products/${saved.id}`, { replace: true });
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to save handbag listing.',
        'Save failed'
      );
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'h-10 w-full border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none';

  return (
    <form onSubmit={handleSave} noValidate className="mx-auto max-w-5xl px-6 py-8 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-5">
        <div className="flex items-center gap-3">
          <Link
            to={`${prefix}/products`}
            className="inline-flex h-9 items-center gap-1.5 border border-hairline bg-surface px-3 text-xs font-medium text-ink-2 hover:border-gold hover:text-heading"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Handbags
          </Link>
          <div>
            <h1 className="font-sans text-xl font-semibold text-heading">
              {isNew ? 'Add New Handbag' : product.fullName || product.title}
            </h1>
            {product.slug && (
              <p className="font-mono text-xs text-ink-3">/product/{product.slug}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isNew && product.slug && (
            <a
              href={`/product/${encodeURIComponent(product.slug)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 border border-control bg-surface px-3 text-xs font-medium text-heading hover:border-gold"
            >
              View Live Page <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          <button
            type="submit"
            disabled={saving || slugCollision}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-[#B53555] px-4 text-xs font-medium text-white hover:bg-[#122A55] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving…' : 'Save Handbag'}
          </button>
        </div>
      </div>

      {/* Familiar Tab Bar */}
      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1 border-b border-hairline text-sm">
        {(
          [
            ['details', 'Details'],
            ['gallery', `Photos (${product.gallery.length})`],
            ['seo', 'URL & SEO'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`cursor-pointer pb-3 font-medium transition-colors ${
              tab === key
                ? 'border-b-2 border-[#B53555] text-heading'
                : 'text-ink-3 hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'details' && (
        <div className="mt-6 grid gap-5 border border-hairline bg-surface p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Handbag Title *</label>
              <input
                required
                value={product.title}
                onChange={(e) => {
                  const title = e.target.value;
                  const nextSlug = isNew
                    ? `${product.maisonKey}-${title}`
                        .toLowerCase()
                        .replace(/[^a-z0-9\s-]/g, '')
                        .trim()
                        .replace(/\s+/g, '-')
                    : product.slug;
                  patch({ title, fullName: `${product.maison} ${title}`, slug: nextSlug });
                }}
                placeholder="e.g. Kelly 25"
                className={inputCls}
              />
            </div>
            <ComboboxInput
              label="Brand"
              value={product.maisonKey}
              options={DEFAULT_MAISON_OPTIONS}
              placeholder="Search or add custom brand…"
              onChange={(key, label) =>
                patch({
                  maisonKey: key,
                  maison: label,
                  fullName: `${label} ${product.title}`.trim(),
                })
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Origin &amp; Year Label</label>
              <input
                value={product.origin}
                onChange={(e) => patch({ origin: e.target.value })}
                placeholder="Paris, 2019"
                className={inputCls}
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Year (for sorting)</label>
              <input
                type="number"
                value={product.year}
                onChange={(e) => patch({ year: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <ComboboxInput
              label="Bag Style"
              value={product.silhouette}
              options={DEFAULT_SILHOUETTE_OPTIONS}
              placeholder="Search or add style…"
              onChange={(key) => patch({ silhouette: key })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Material</label>
              <input
                value={product.material}
                onChange={(e) => patch({ material: e.target.value })}
                placeholder="Polished red calfskin"
                className={inputCls}
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Hardware Finish</label>
              <input
                value={product.hardware}
                onChange={(e) => patch({ hardware: e.target.value })}
                placeholder="Palladium-toned clasp"
                className={inputCls}
              />
            </div>
            <ComboboxInput
              label="Hardware Filter Category"
              value={product.hardwareType}
              options={DEFAULT_HARDWARE_OPTIONS}
              placeholder="Search or add hardware…"
              onChange={(key) => patch({ hardwareType: key })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Card Summary Spec</label>
              <input
                value={product.spec}
                onChange={(e) => patch({ spec: e.target.value })}
                placeholder="Polished red calfskin, palladium clasp"
                className={inputCls}
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Condition Notes</label>
              <input
                value={product.condition}
                onChange={(e) => patch({ condition: e.target.value })}
                placeholder="Clean corners, light hairline marks on clasp"
                className={inputCls}
              />
            </div>
          </div>

          <RichTextEditorField
            label="Bag Description"
            value={paragraphsToHtml(product.description)}
            onChange={(html) => patch({ description: [html] })}
            helpText="Use the toolbar to format text, or switch to HTML view for custom formatting."
          />

          <label className="flex cursor-pointer items-start gap-2.5 border border-hairline bg-subtle px-4 py-3 text-sm text-heading">
            <input
              type="checkbox"
              checked={product.featured}
              onChange={(e) => patch({ featured: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#B53555]"
            />
            <span>
              <strong className="block font-medium">
                Feature first in collections &amp; sliders
              </strong>
              <span className="text-xs text-ink-3">
                Featured handbags appear first in galleries and homepage sliders.
              </span>
            </span>
          </label>
        </div>
      )}

      {tab === 'gallery' && (
        <div className="mt-6 grid gap-5 border border-hairline bg-surface p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ImageUrlField
              label="Cover Image URL"
              value={product.image}
              onChange={(url) => patch({ image: url })}
              previewClassName="h-32"
            />
            <div className="grid content-start gap-1.5">
              <label className="text-xs font-medium text-heading">Cover Alt Description</label>
              <input
                value={product.alt}
                onChange={(e) => patch({ alt: e.target.value })}
                placeholder="Hermès Kelly 25 in polished red calfskin"
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-hairline pt-4">
            <h2 className="text-sm font-semibold text-heading">Gallery Photos</h2>
            <button
              type="button"
              onClick={() =>
                patch({
                  gallery: [
                    ...product.gallery,
                    { src: product.image, thumb: product.image, alt: product.fullName, pos: '50% 50%' },
                  ],
                })
              }
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-control px-3 text-xs font-medium text-heading hover:border-rose"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Photo
            </button>
          </div>

          <div className="grid gap-3">
            {product.gallery.map((photo, idx) => (
              <div
                key={idx}
                className="grid grid-cols-[72px_1fr_auto] items-center gap-4 border border-hairline bg-subtle p-3"
              >
                <div className="h-20 w-16 overflow-hidden border border-hairline bg-raised">
                  <ResolvedMediaThumb
                    url={photo.thumb || photo.src}
                    alt={photo.alt}
                    kind="image"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="grid gap-2">
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={photo.src}
                      onChange={(e) => {
                        const next = [...product.gallery];
                        next[idx] = { ...photo, src: e.target.value, thumb: e.target.value };
                        patch({ gallery: next });
                      }}
                      placeholder="Photograph URL"
                      className="h-9 flex-1 border border-control bg-surface px-2.5 text-xs text-ink"
                    />
                    <button
                      type="button"
                      onClick={() => setGalleryPickerIdx(idx)}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 text-xs font-medium text-heading hover:border-rose hover:text-accent-ink"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                      Library
                    </button>
                  </div>
                  <input
                    value={photo.alt}
                    onChange={(e) => {
                      const next = [...product.gallery];
                      next[idx] = { ...photo, alt: e.target.value };
                      patch({ gallery: next });
                    }}
                    placeholder="Caption / Alt text"
                    className="h-9 border border-control bg-surface px-2.5 text-xs text-ink"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    patch({ gallery: product.gallery.filter((_, i) => i !== idx) })
                  }
                  className="inline-grid h-8 w-8 cursor-pointer place-items-center text-ink-3 hover:text-error"
                  title="Remove photo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <MediaPickerModal
            open={galleryPickerIdx !== null}
            selectedUrl={
              galleryPickerIdx !== null ? product.gallery[galleryPickerIdx]?.src : undefined
            }
            onSelect={(url, alt) => {
              if (galleryPickerIdx === null) return;
              const next = [...product.gallery];
              next[galleryPickerIdx] = {
                ...next[galleryPickerIdx],
                src: url,
                thumb: url,
                alt: next[galleryPickerIdx].alt || alt || product.fullName,
              };
              patch({ gallery: next });
            }}
            onClose={() => setGalleryPickerIdx(null)}
          />
        </div>
      )}

      {tab === 'seo' && (
        <div className="mt-6 grid gap-5 border border-hairline bg-surface p-6">
          <SeoPreviewCard
            siteUrl="https://pursetime.example.com"
            path={`/product/${product.slug || 'custom-slug'}`}
            metaTitle={product.metaTitle || `${product.fullName} | Purse TIME`}
            metaDescription={product.metaDescription}
            ogImage={product.image}
          />

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-heading">
              Customizable Product Slug (URL) *
            </label>
            <div className="flex items-center">
              <span className="inline-flex h-10 items-center border border-r-0 border-control bg-subtle px-3 font-mono text-xs text-ink-3">
                /product/
              </span>
              <input
                required
                value={product.slug}
                onChange={(e) =>
                  patch({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })
                }
                placeholder="hermes-kelly-25-red-calfskin"
                className="h-10 flex-1 border border-control bg-bg px-3 font-mono text-xs text-ink focus:border-rose focus:outline-none"
              />
            </div>
            {slugCollision && (
              <p className="text-xs text-error">
                Another handbag already uses this slug. Choose a unique URL slug.
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-heading">Unique Meta Title</label>
            <input
              value={product.metaTitle}
              onChange={(e) => patch({ metaTitle: e.target.value })}
              placeholder="Hermès Kelly 25 in Red Calfskin (2019) | Purse TIME"
              className={inputCls}
            />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-medium text-heading">Unique Meta Description</label>
            <textarea
              rows={3}
              value={product.metaDescription}
              onChange={(e) => patch({ metaDescription: e.target.value })}
              placeholder="Write a concise 140–160 character summary for search engines."
              className="w-full resize-y border border-control bg-bg p-3 text-sm text-ink focus:border-rose focus:outline-none"
            />
          </div>
        </div>
      )}
    </form>
  );
};
