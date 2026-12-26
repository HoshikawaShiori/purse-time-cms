declare const __APP_SITE_URL__: string | undefined;

function readEnv(key: string, fallback: string): string {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const val = metaEnv?.[key] ?? (typeof process !== 'undefined' ? process.env?.[key] : undefined);
  return val && val.trim() !== '' ? val.trim() : fallback;
}

const defaultSiteUrl =
  typeof __APP_SITE_URL__ === 'string' && __APP_SITE_URL__.trim() !== ''
    ? __APP_SITE_URL__
    : 'https://pursetime.example.com';

export const env = {
  apiBaseUrl: readEnv('VITE_API_BASE_URL', '/mock-api').replace(/\/+$/, ''),
  /**
   * Optional GraphQL endpoint (e.g. `https://api.example.com/graphql`).
   * When set and `VITE_API_STATIC_JSON=false`, dynamic catalog elements execute GraphQL POST requests
   * with their configured `{ operationName, query, variables }` payloads.
   */
  graphqlEndpoint: readEnv('VITE_GRAPHQL_ENDPOINT', ''),
  /**
   * When true, Axios requests append `.json` to pull static JSON responses from `public/mock-api/`
   * and apply product query params / GraphQL variables client-side to mirror backend filtering/sorting.
   * Set to `false` once connected to the live REST or GraphQL API.
   */
  apiStaticJson: readEnv('VITE_API_STATIC_JSON', 'true') === 'true',
  siteUrl: readEnv('VITE_SITE_URL', defaultSiteUrl).replace(/\/+$/, ''),
  apiWithCredentials: readEnv('VITE_API_WITH_CREDENTIALS', 'false') === 'true',
} as const;
