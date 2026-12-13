# Purse TIME — CMS-Ready React + Vite + Tailwind Showroom

A production-structured React + Vite + TypeScript + Tailwind CSS v4 frontend for the **Purse TIME** luxury handbag showroom, designed for a database-driven CMS and visual page builder.

## Quick Start

```bash
npm install
npm run dev      # Start local Vite dev server
npm run build    # Typecheck + client bundle + SSR prerender + cleanup dist-ssr
npm run preview  # Preview the prerendered production build
```

## Project Structure

```text
public/
  assets/logo/          # Unhosted brand logo PNGs (retained for production)
  favicon/              # Complete favicon & webmanifest assets
  mock-api/             # TEMPORARY static JSON API responses (remove when live API is ready)
    pages.json
    pages/{home,gallery,about,product}.json
    products.json
    elements.json
    element-presets.json
    revisions.json
    navigation.json
    site-settings.json
    media.json
scripts/
  prerender.mjs         # Generates crawlable static HTML from API payloads, then removes dist-ssr/
src/
  config/env.ts         # VITE_API_BASE_URL, VITE_API_STATIC_JSON, VITE_SITE_URL
  types/                # Database-compatible CMS, catalog, and site TypeScript contracts
  styles/tailwind.css   # Tailwind CSS v4 entry + Purse TIME @theme tokens
  providers/            # Single Axios-backed apiProvider + repository interface
  services/             # Centralized Axios httpClient + resource service modules
  hooks/                # useProductsQuery for dynamic product-displaying elements
  components/
    common/             # SmartLink, Icons, Loading/Error/Unknown fallbacks
    layout/             # SiteLayout, Header, NavModal (desktop + mobile), Footer, InquiryModal
    sections/           # 11 reusable CMS-driven section components
  registry/
    sectionRegistry.ts  # Typed component_key -> trusted React component registry
  renderer/
    PageRenderer.tsx    # Position-ordered renderer with disabled skip & error boundaries
  seo/SeoHead.tsx       # Dynamic metadata, canonicals, OG, Twitter Card, JSON-LD
  pages/                # DynamicPage (slug-driven) & NotFoundPage
  routes/AppRoutes.tsx  # Static + dynamic slug routes + legacy .html redirects
```

## Mock Production vs. Live Backend API

No mock arrays are bundled into the JavaScript build. All data flows through Axios (`src/services/api/httpClient.ts`) and `src/providers/apiProvider.ts`.

- **Current (Mock Production):** `.env` sets `VITE_API_BASE_URL=/mock-api` and `VITE_API_STATIC_JSON=true` (also the built-in defaults in `src/config/env.ts`), so Axios fetches static JSON files from `public/mock-api/*.json`.
- **Deploy to Vercel (Showcase Mode):**
  1. Push the repository to GitHub/GitLab/Bitbucket and import it in Vercel (no `vercel` npm package required; `vercel.json` is preconfigured).
  2. No environment variables are required for showcase mode — it automatically serves `public/mock-api/*.json`, prerenders all routes into `dist/`, and uses Vercel's deployment domain (`VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`) for canonical SEO URLs.
  3. *(Optional)* Set `VITE_SITE_URL=https://your-custom-domain.com` in Vercel Project Settings if you attach a custom domain.
- **Switch to Live Backend API:**
  1. Update `.env`:
     ```env
     VITE_API_BASE_URL=https://api.your-domain.com/api
     VITE_API_STATIC_JSON=false
     VITE_API_WITH_CREDENTIALS=true
     ```
  2. Delete `public/mock-api/`.
  3. No React components, services, or routes need to change.

## Dynamic Product Elements

Product-displaying elements (**`FeaturedCarouselSection`**, **`CatalogGallerySection`**, and **`ProductDetailSection`**) do not hardcode products or rely on a global static catalog array. Each element dynamically queries `catalogService.listProducts(params)` / `catalogService.getProductBySlug(slug)` via Axios using its CMS `settings.dataSource` configuration (`entity: 'products'`, `featuredOnly`, `maison`, `silhouette`, `hardware`, `sort`, `limit`, `relatedLimit`) and handles its own loading, error (with retry), and empty states. Each product record carries its own customizable `slug`, `metaTitle`, and `metaDescription` for unique URLs and per-product SEO metadata.

## Expected Backend API Contracts (Proposed)

- `GET /pages?status=published` — list published pages
- `GET /pages/:slug?status=published` — fetch `{ page, elements }` (`slug='home'` for `/`)
- `GET /pages/:id/elements` — list element instances for a page
- `GET /pages/:id/revisions` — list page revision snapshots
- `GET /elements`, `GET /elements/:id`, `GET /element-presets` — element library & presets
- `GET /products` — query products (`maison`, `silhouette`, `hardware`, `featuredOnly`, `sort`, `limit`, `excludeId`)
- `GET /products/slug/:slug` — fetch single product dossier by customizable slug (with per-product `metaTitle` and `metaDescription`)
- `GET /products/:id` — fetch single product dossier by internal ID
- `GET /navigation`, `GET /site-settings`, `GET /media` — shell & media
- `POST /inquiries` — submit piece-attached or general showroom inquiry
