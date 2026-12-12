// Cross-session browser media cache (IndexedDB) for public viewer photos and tracks.
// Requires no user permission prompts; silently falls back to network if storage is unavailable.

const DB_NAME = "nfc-album-media-cache-v1";
const STORE_NAME = "media";
const MAX_BYTES = 100 * 1024 * 1024; // 100 MB cap across cached albums
const MAX_ITEMS = 80;
const MAX_SINGLE_BLOB = 30 * 1024 * 1024; // Safety guard per file

let dbPromise;

function openDb() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  dbPromise = new Promise(resolve => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function touchEntry(db, record) {
  try {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put({ ...record, lastUsed: Date.now() });
  } catch { /* Non-fatal LRU touch */ }
}

function trimCache(db, keepId) {
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const entries = [];
      let totalBytes = 0;
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const val = cursor.value;
          const size = Number(val?.size) || val?.blob?.size || 0;
          totalBytes += size;
          entries.push({ id: val.id, size, lastUsed: Number(val?.lastUsed) || 0 });
          cursor.continue();
          return;
        }
        if (totalBytes <= MAX_BYTES && entries.length <= MAX_ITEMS) {
          resolve();
          return;
        }
        entries.sort((a, b) => a.lastUsed - b.lastUsed);
        let remainingCount = entries.length;
        for (const entry of entries) {
          if (totalBytes <= MAX_BYTES && remainingCount <= MAX_ITEMS) break;
          if (entry.id === keepId) continue;
          try { store.delete(entry.id); } catch { /* ignore */ }
          totalBytes -= entry.size;
          remainingCount -= 1;
        }
        resolve();
      };
      cursorReq.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCachedMedia(id) {
  if (!id) return null;
  const db = await openDb();
  if (!db) return null;
  return new Promise(resolve => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const record = req.result;
        if (record?.blob instanceof Blob && record.blob.size > 0) {
          touchEntry(db, record);
          resolve(record.blob);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function putCachedMedia(id, blob) {
  if (!id || !(blob instanceof Blob) || blob.size <= 0 || blob.size > MAX_SINGLE_BLOB) return;
  const db = await openDb();
  if (!db) return;
  const saved = await new Promise(resolve => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put({ id, blob, size: blob.size, lastUsed: Date.now() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
  if (saved) await trimCache(db, id);
}
