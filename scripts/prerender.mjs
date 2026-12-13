import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, 'dist');
const SSR_DIR = path.join(ROOT, 'dist-ssr');
const SSR_ENTRY = path.join(SSR_DIR, 'entry-server.js');
const API_DIR = path.join(ROOT, 'public', 'mock-api');

async function readJson(relPath) {
  const raw = await fs.readFile(path.join(API_DIR, relPath), 'utf8');
  return JSON.parse(raw);
}

async function prerender() {
  const template = await fs.readFile(path.join(DIST_DIR, 'index.html'), 'utf8');
  const { render } = await import(pathToFileURL(SSR_ENTRY).href);

  const [navigation, siteSettings, products, pages] = await Promise.all([
    readJson('navigation.json'),
    readJson('site-settings.json'),
    readJson('products.json'),
    readJson('pages.json'),
  ]);

  const initialData = { navigation, siteSettings, ssrProducts: products };

  const routeJobs = [];
  for (const page of pages) {
    if (page.status !== 'published') continue;
    const slugKey = page.slug === '/' ? 'home' : page.slug.replace(/^\//, '');
    const ssrPage = await readJson(path.join('pages', `${slugKey}.json`));

    if (page.slug === '/product') {
      for (const item of products) {
        routeJobs.push({ url: `/product/${item.slug}`, ssrPage });
      }
    } else {
      routeJobs.push({ url: page.slug, ssrPage });
    }
  }

  for (const { url, ssrPage } of routeJobs) {
    const { html, head, stateScript } = render({ url, initialData, ssrPage });

    let output = template;
    if (head) {
      output = output
        .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
        .replace(/<meta\s+name="description"[^>]*>\s*/i, '');
    }

    output = output
      .replace('<!--app-head-->', head)
      .replace('<!--app-html-->', html)
      .replace('</body>', `  ${stateScript}\n</body>`);

    const relPath = url === '/' ? 'index.html' : path.join(url.replace(/^\//, ''), 'index.html');
    const outFile = path.join(DIST_DIR, relPath);
    await fs.mkdir(path.dirname(outFile), { recursive: true });
    await fs.writeFile(outFile, output, 'utf8');
    console.log(`[prerender] Wrote ${relPath}`);
  }

  // Remove temporary SSR build output so only production dist/ remains
  await fs.rm(SSR_DIR, { recursive: true, force: true });
  console.log('[prerender] Cleaned up dist-ssr/');
}

prerender().catch((err) => {
  console.error('[prerender] Failed:', err);
  process.exit(1);
});
