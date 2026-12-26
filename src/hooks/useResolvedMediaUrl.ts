import { useEffect, useState } from 'react';
import { getMediaBlobUrl, isIndexedDbMediaUrl } from '../shared/mediaBlobStore';

/**
 * SSR-safe hook that resolves `idb://media/<id>` local mock uploads into browser object URLs
 * while returning regular URLs (`https://`, `/assets/...`, `data:`, `blob:`) synchronously.
 */
export function useResolvedMediaUrl(rawUrl?: string | null): string {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  const needsAsyncResolve = isIndexedDbMediaUrl(trimmed);
  const [resolved, setResolved] = useState<string>(() => (needsAsyncResolve ? '' : trimmed));

  useEffect(() => {
    if (!needsAsyncResolve) {
      setResolved(trimmed);
      return;
    }

    let cancelled = false;
    setResolved('');
    void getMediaBlobUrl(trimmed).then((objectUrl) => {
      if (!cancelled) {
        setResolved(objectUrl ?? '');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [trimmed, needsAsyncResolve]);

  return needsAsyncResolve ? resolved : trimmed;
}
