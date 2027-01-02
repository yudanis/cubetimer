import { normalizeCubeEvent, type CubeEvent, type Solve } from "@cubetimer/shared";

const DB_NAME = "cubetimer";
const DB_VERSION = 1;
const STORE_NAME = "solves";
const EVENT_INDEX = "event";
const LEGACY_STORAGE_KEY = "cubetimer.solves.v1";

export const MAX_SOLVES_PER_EVENT = 500;

let dbPromise: Promise<IDBDatabase> | null = null;

function normalizeSolve(solve: Solve): Solve {
  return { ...solve, event: normalizeCubeEvent(solve.event) };
}

function sortNewestFirst(solves: Solve[]): Solve[] {
  return [...solves].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function readLegacySolves(): Solve[] {
  try {
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is Solve =>
          Boolean(item) && typeof item === "object" && "id" in item,
      )
      .map((solve) => normalizeSolve(solve));
  } catch {
    return [];
  }
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("IndexedDB unavailable"));
  }

  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
          store.createIndex(EVENT_INDEX, "event", { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error("Failed to open IndexedDB"));
    }).catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }

  return dbPromise;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB request failed"));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction failed"));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("IndexedDB transaction aborted"));
  });
}

async function replaceAll(db: IDBDatabase, solves: Solve[]): Promise<void> {
  const transaction = db.transaction(STORE_NAME, "readwrite");
  const store = transaction.objectStore(STORE_NAME);
  store.clear();
  for (const solve of solves) {
    store.put(normalizeSolve(solve));
  }
  await transactionDone(transaction);
}

export async function replaceSolves(solves: Solve[]): Promise<void> {
  try {
    const db = await openDatabase();
    await replaceAll(db, solves);
  } catch {
    // Keep in-memory solves if local storage is unavailable.
  }
}

export async function loadSolves(): Promise<Solve[]> {
  try {
    const db = await openDatabase();
    const transaction = db.transaction(STORE_NAME, "readonly");
    const stored = await requestResult(
      transaction.objectStore(STORE_NAME).getAll() as IDBRequest<Solve[]>,
    );

    if (stored.length > 0) {
      return sortNewestFirst(stored.map(normalizeSolve));
    }

    const legacy = readLegacySolves();
    if (legacy.length > 0) {
      await replaceAll(db, legacy);
      try {
        window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch {
        // Ignore unavailable storage.
      }
      return sortNewestFirst(legacy);
    }

    return [];
  } catch {
    return readLegacySolves();
  }
}

export async function addSolve(
  solve: Solve,
  maxPerEvent: number = MAX_SOLVES_PER_EVENT,
): Promise<void> {
  const db = await openDatabase();
  const normalized = normalizeSolve(solve);
  const event = normalizeCubeEvent(normalized.event);
  const transaction = db.transaction(STORE_NAME, "readwrite");
  const store = transaction.objectStore(STORE_NAME);

  store.put(normalized);
  const request = store.index(EVENT_INDEX).getAll(event);
  request.onsuccess = () => {
    const sameEvent = sortNewestFirst(request.result as Solve[]);
    for (const stale of sameEvent.slice(maxPerEvent)) {
      store.delete(stale.id);
    }
  };

  await transactionDone(transaction);
}

export async function saveSolve(solve: Solve): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(STORE_NAME, "readwrite");
  transaction.objectStore(STORE_NAME).put(normalizeSolve(solve));
  await transactionDone(transaction);
}

export async function deleteSolve(id: string): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(STORE_NAME, "readwrite");
  transaction.objectStore(STORE_NAME).delete(id);
  await transactionDone(transaction);
}

export async function clearEvent(event: CubeEvent): Promise<void> {
  const db = await openDatabase();
  const transaction = db.transaction(STORE_NAME, "readwrite");
  const store = transaction.objectStore(STORE_NAME);
  const request = store.index(EVENT_INDEX).getAllKeys(event);

  request.onsuccess = () => {
    for (const key of request.result) {
      store.delete(key);
    }
  };

  await transactionDone(transaction);
}
