import React from 'react';
import { renderToString } from 'react-dom/server';
import { HelmetProvider, type HelmetServerState } from 'react-helmet-async';
import { StaticRouter } from 'react-router-dom/server';
import { App } from './App';
import type { ShowroomInitialData } from './context/ShowroomContext';
import type { ResolvedPage } from './types/cms';

export interface PrerenderInput {
  url: string;
  initialData: ShowroomInitialData;
  ssrPage: ResolvedPage | null;
}

export interface PrerenderResult {
  html: string;
  head: string;
  stateScript: string;
}

export function render({ url, initialData, ssrPage }: PrerenderInput): PrerenderResult {
  const helmetContext: { helmet?: HelmetServerState } = {};

  const html = renderToString(
    <React.StrictMode>
      <HelmetProvider context={helmetContext}>
        <StaticRouter location={url}>
          <App initialData={initialData} ssrPage={ssrPage} />
        </StaticRouter>
      </HelmetProvider>
    </React.StrictMode>
  );

  const helmet = helmetContext.helmet;
  const head = helmet
    ? [
        helmet.title.toString(),
        helmet.meta.toString(),
        helmet.link.toString(),
        helmet.script.toString(),
      ]
        .filter(Boolean)
        .join('\n  ')
    : '';

  const serializedState = JSON.stringify({ url, initialData, ssrPage }).replace(/</g, '\\u003c');
  const stateScript = `<script id="__PURSE_TIME_STATE__" type="application/json">${serializedState}</script>`;

  return { html, head, stateScript };
}
