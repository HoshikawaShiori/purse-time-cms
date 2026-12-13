import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function resolveSiteUrl(): string {
  const explicit = process.env.VITE_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const vercelHost =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercelHost) {
    return (vercelHost.startsWith('http') ? vercelHost : `https://${vercelHost}`).replace(/\/+$/, '');
  }

  return 'https://pursetime.example.com';
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __APP_SITE_URL__: JSON.stringify(resolveSiteUrl()),
  },
  ssr: {
    noExternal: ['react-helmet-async'],
  },
});
