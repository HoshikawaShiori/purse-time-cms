import React from 'react';
import { ShowroomProvider, type ShowroomInitialData } from './context/ShowroomContext';
import { AppRoutes } from './routes/AppRoutes';
import type { ResolvedPage } from './types/cms';

interface AppProps {
  initialData?: ShowroomInitialData;
  ssrPage?: ResolvedPage | null;
}

export const App: React.FC<AppProps> = ({ initialData, ssrPage }) => (
  <ShowroomProvider initialData={initialData}>
    <AppRoutes ssrPage={ssrPage} />
  </ShowroomProvider>
);
