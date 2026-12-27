import type {VideoProject} from '../types/studio';

const DB_NAME = 'SlidePulseStudioDB';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_MEDIA = 'media';
const STORE_META = 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  if (!isIndexedDbSupported()) {
    return Promise.reject(new Error('IndexedDB tidak didukung di browser ini.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA, {keyPath: 'id'});
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, {keyPath: 'key'});
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Gagal membuka database lokal.'));
    };
  });

  return dbPromise;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Operasi database gagal.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Transaksi database gagal.'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaksi database dibatalkan.'));
  });
}

export async function loadProjectsFromDb(): Promise<VideoProject[]> {
  if (!isIndexedDbSupported()) {
    try {
      const raw = window.localStorage.getItem('slidepulse_projects_v2');
      return raw ? (JSON.parse(raw) as VideoProject[]) : [];
    } catch {
      return [];
    }
  }
  const db = await openDatabase();
  const tx = db.transaction(STORE_PROJECTS, 'readonly');
  const store = tx.objectStore(STORE_PROJECTS);
  const rows = (await requestToPromise(store.getAll())) as VideoProject[];
  await txDone(tx);
  return rows;
}

export async function saveProjectToDb(project: VideoProject): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openDatabase();
  const tx = db.transaction(STORE_PROJECTS, 'readwrite');
  tx.objectStore(STORE_PROJECTS).put(project);
  await txDone(tx);
}

export async function saveAllProjectsToDb(projects: VideoProject[]): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openDatabase();
  const tx = db.transaction(STORE_PROJECTS, 'readwrite');
  const store = tx.objectStore(STORE_PROJECTS);
  for (const project of projects) {
    store.put(project);
  }
  await txDone(tx);
}

export async function deleteProjectFromDb(id: string): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openDatabase();
  const tx = db.transaction(STORE_PROJECTS, 'readwrite');
  tx.objectStore(STORE_PROJECTS).delete(id);
  await txDone(tx);
}

export async function getMeta<T>(key: string): Promise<T | null> {
  if (!isIndexedDbSupported()) {
    try {
      const raw = window.localStorage.getItem(`slidepulse_meta_${key}`);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
  const db = await openDatabase();
  const tx = db.transaction(STORE_META, 'readonly');
  const row = (await requestToPromise(tx.objectStore(STORE_META).get(key))) as
    | {key: string; value: T}
    | undefined;
  await txDone(tx);
  return row ? row.value : null;
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  if (!isIndexedDbSupported()) {
    try {
      window.localStorage.setItem(`slidepulse_meta_${key}`, JSON.stringify(value));
    } catch {
      // Abaikan jika penyimpanan penuh
    }
    return;
  }
  const db = await openDatabase();
  const tx = db.transaction(STORE_META, 'readwrite');
  tx.objectStore(STORE_META).put({key, value});
  await txDone(tx);
}

export async function saveMediaBlob(id: string, blob: Blob, name?: string): Promise<void> {
  if (!isIndexedDbSupported()) {
    throw new Error('Perangkat tidak mendukung penyimpanan video lokal permanen.');
  }
  const db = await openDatabase();
  const tx = db.transaction(STORE_MEDIA, 'readwrite');
  tx.objectStore(STORE_MEDIA).put({
    id,
    blob,
    name: name ?? id,
    savedAt: Date.now(),
  });
  await txDone(tx);
}

export async function getMediaBlob(id: string): Promise<{blob: Blob; name?: string} | null> {
  if (!isIndexedDbSupported()) return null;
  const db = await openDatabase();
  const tx = db.transaction(STORE_MEDIA, 'readonly');
  const row = (await requestToPromise(tx.objectStore(STORE_MEDIA).get(id))) as
    | {id: string; blob: Blob; name?: string}
    | undefined;
  await txDone(tx);
  return row ? {blob: row.blob, name: row.name} : null;
}

export async function deleteMediaBlob(id: string): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openDatabase();
  const tx = db.transaction(STORE_MEDIA, 'readwrite');
  tx.objectStore(STORE_MEDIA).delete(id);
  await txDone(tx);
}

export async function compressImageFile(
  file: File,
  maxDim = 1080,
  quality = 0.78,
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Format gambar tidak dapat dimuat.'));
    el.src = dataUrl;
  });

  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const targetW = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
  const targetH = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.drawImage(img, 0, 0, targetW, targetH);
  return canvas.toDataURL('image/jpeg', quality);
}

export function videoMediaKey(projectId: string): string {
  return `video-${projectId}`;
}

export function slideAudioMediaKey(projectId: string, slideId: string): string {
  return `audio-${projectId}-${slideId}`;
}
