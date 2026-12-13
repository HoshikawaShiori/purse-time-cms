import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import type { ShowroomInitialData } from './context/ShowroomContext';
import type { ResolvedPage } from './types/cms';
import './styles/tailwind.css';

interface InitialStatePayload {
  url: string;
  initialData?: ShowroomInitialData;
  ssrPage?: ResolvedPage | null;
}

function readInitialState(): InitialStatePayload | null {
  const el = document.getElementById('__PURSE_TIME_STATE__');
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as InitialStatePayload;
  } catch {
    return null;
  }
}

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root mount container #root not found.');
}

const initialState = readInitialState();
const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
const prerenderedPath = initialState?.url.replace(/\/+$/, '') || '';
const canHydrate =
  Boolean(initialState) &&
  prerenderedPath === currentPath &&
  container.hasChildNodes() &&
  !container.innerHTML.includes('<!--app-html-->');

const app = (
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App
          initialData={canHydrate ? initialState?.initialData : undefined}
          ssrPage={canHydrate ? initialState?.ssrPage : undefined}
        />
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
);

if (canHydrate) {
  hydrateRoot(container, app);
} else {
  createRoot(container).render(app);
}
