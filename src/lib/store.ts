import { promises as fs } from "node:fs";
import path from "node:path";
import { createSeedStore } from "./seed";
import type { TableFlowStore } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "tableflow-store.json");

let writeQueue: Promise<unknown> = Promise.resolve();
let lastKnownGood: TableFlowStore | null = null;

function isEnoent(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as NodeJS.ErrnoException).code === "ENOENT"
  );
}

async function ensureStoreFile(): Promise<TableFlowStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    const parsed = JSON.parse(raw) as TableFlowStore;
    if (!parsed || typeof parsed.version !== "number" || !Array.isArray(parsed.orders)) {
      throw new Error("Invalid store shape");
    }
    lastKnownGood = parsed;
    return parsed;
  } catch (err) {
    // Only seed when the file genuinely does not exist yet.
    // Never wipe existing orders on a transient read/parse race.
    if (isEnoent(err)) {
      const seeded = createSeedStore();
      await fs.mkdir(DATA_DIR, { recursive: true });
      await writeAtomic(seeded);
      lastKnownGood = seeded;
      return seeded;
    }
    if (lastKnownGood) {
      return lastKnownGood;
    }
    throw err;
  }
}

async function writeAtomic(store: TableFlowStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
  const payload = JSON.stringify(store, null, 2);
  await fs.writeFile(tmpPath, payload, "utf-8");
  try {
    await fs.rename(tmpPath, STORE_PATH);
  } catch {
    // Windows fallback when target briefly locked
    await fs.writeFile(STORE_PATH, payload, "utf-8");
    await fs.unlink(tmpPath).catch(() => {});
  }
  lastKnownGood = store;
}

export async function readStore(): Promise<TableFlowStore> {
  return ensureStoreFile();
}

export async function mutateStore<T>(
  mutator: (store: TableFlowStore) => T | Promise<T>
): Promise<{ result: T; store: TableFlowStore }> {
  let outResult!: T;
  let outStore!: TableFlowStore;

  const task = writeQueue.then(async () => {
    const current = await ensureStoreFile();
    const res = await mutator(current);
    current.revision += 1;
    await writeAtomic(current);
    outResult = res;
    outStore = current;
  });

  // Keep queue alive even if a mutation throws
  writeQueue = task.catch(() => {});
  await task;

  return { result: outResult, store: outStore };
}

export async function resetDemoStore(): Promise<TableFlowStore> {
  const fresh = createSeedStore();
  await mutateStore(async (s) => {
    s.version = fresh.version;
    s.nextOrderSeq = fresh.nextOrderSeq;
    s.restaurant = fresh.restaurant;
    s.tables = fresh.tables;
    s.categories = fresh.categories;
    s.menuItems = fresh.menuItems;
    s.orders = fresh.orders;
  });
  return readStore();
}
