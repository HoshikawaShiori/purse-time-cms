const DB_NAME = 'purse_time_cms_media_blobs_v1';
const DB_VERSION = 1;
const STORE_NAME = 'blobs';
const IDB_PREFIX = 'idb://media/';

const objectUrlCache = new Map<string, string>();
let dbPromise: Promise<IDBDatabase> | null = null;

export function isIndexedDbMediaUrl(url?: string | null): boolean {
  return typeof url === 'string' && url.trim().startsWith(IDB_PREFIX);
}

export function extractIndexedDbMediaId(url: string): string {
  return url.trim().slice(IDB_PREFIX.length);
}

export function buildIndexedDbMediaUrl(id: string): string {
  return `${IDB_PREFIX}${id}`;
}

function openBlobDb(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment.'));
  }
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open media blob database.'));
    };
  });
  return dbPromise;
}

/** Saves an uploaded image or video Blob into IndexedDB and returns its `idb://media/<id>` reference. */
export async function saveMediaBlob(id: string, blob: Blob): Promise<string> {
  const db = await openBlobDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save media blob.'));
  });
  const previous = objectUrlCache.get(id);
  if (previous) {
    URL.revokeObjectURL(previous);
  }
  const objectUrl = URL.createObjectURL(blob);
  objectUrlCache.set(id, objectUrl);
  return buildIndexedDbMediaUrl(id);
}

/** Resolves an `idb://media/<id>` ref into a cached browser object URL. */
export async function getMediaBlobUrl(idOrUrl: string): Promise<string | null> {
  if (typeof window === 'undefined' || !window.indexedDB) return null;
  const id = isIndexedDbMediaUrl(idOrUrl) ? extractIndexedDbMediaId(idOrUrl) : idOrUrl;
  if (!id) return null;

  const cached = objectUrlCache.get(id);
  if (cached) return cached;

  try {
    const db = await openBlobDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return null;
    const objectUrl = URL.createObjectURL(blob);
    objectUrlCache.set(id, objectUrl);
    return objectUrl;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(idOrUrl: string): Promise<void> {
  if (typeof window === 'undefined' || !window.indexedDB) return;
  const id = isIndexedDbMediaUrl(idOrUrl) ? extractIndexedDbMediaId(idOrUrl) : idOrUrl;
  if (!id) return;

  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }

  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* Ignore cleanup errors */
  }
}

export async function clearAllMediaBlobs(): Promise<void> {
  for (const url of objectUrlCache.values()) {
    URL.revokeObjectURL(url);
  }
  objectUrlCache.clear();

  if (typeof window === 'undefined' || !window.indexedDB) return;
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* Ignore cleanup errors */
  }
}
