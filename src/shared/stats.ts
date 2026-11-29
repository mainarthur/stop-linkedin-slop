import { onStorageChanged, storageLocalGet, storageLocalSet } from './browser-api';
import { BlockingMode } from './settings';

export const STATS_STORAGE_KEY = 'sls_stats';
const MS_PER_DAY = 86_400_000;

export interface ExtensionStats {
  fullBlockStartedAt: number | null;
  hiddenPostsTotal: number;
  hiddenPostsToday: number;
  todayDate: string;
}

export function getLocalDateKey(now = Date.now()): string {
  const d = new Date(now);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createDefaultStats(now = Date.now()): ExtensionStats {
  return {
    fullBlockStartedAt: null,
    hiddenPostsTotal: 0,
    hiddenPostsToday: 0,
    todayDate: getLocalDateKey(now),
  };
}

function toNonNegativeInt(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

export function normalizeStats(raw: unknown, now = Date.now()): ExtensionStats {
  const currentDay = getLocalDateKey(now);
  if (!raw || typeof raw !== 'object') {
    return createDefaultStats(now);
  }
  const obj = raw as Partial<ExtensionStats>;
  const fullBlockStartedAt =
    typeof obj.fullBlockStartedAt === 'number' &&
    Number.isFinite(obj.fullBlockStartedAt) &&
    obj.fullBlockStartedAt > 0
      ? Math.floor(obj.fullBlockStartedAt)
      : null;
  const hiddenPostsTotal = toNonNegativeInt(obj.hiddenPostsTotal);
  const storedDate = typeof obj.todayDate === 'string' ? obj.todayDate : '';
  const hiddenPostsToday =
    storedDate === currentDay ? toNonNegativeInt(obj.hiddenPostsToday) : 0;

  return {
    fullBlockStartedAt,
    hiddenPostsTotal,
    hiddenPostsToday,
    todayDate: currentDay,
  };
}

export function getFullBlockDays(stats: ExtensionStats, now = Date.now()): number {
  if (stats.fullBlockStartedAt === null || now <= stats.fullBlockStartedAt) {
    return 0;
  }
  return Math.floor((now - stats.fullBlockStartedAt) / MS_PER_DAY);
}

let statsQueue: Promise<unknown> = Promise.resolve();

function enqueueStatsUpdate(
  updater: (current: ExtensionStats, now: number) => ExtensionStats | null,
  now = Date.now()
): Promise<ExtensionStats> {
  const run = statsQueue.catch(() => undefined).then(async () => {
    const raw = await storageLocalGet(STATS_STORAGE_KEY);
    const current = normalizeStats(raw, now);
    const nextRaw = updater(current, now);
    if (!nextRaw) {
      return current;
    }
    const next = normalizeStats(nextRaw, now);
    await storageLocalSet(STATS_STORAGE_KEY, next);
    return next;
  });
  statsQueue = run;
  return run;
}

export async function loadStats(now = Date.now()): Promise<ExtensionStats> {
  const raw = await storageLocalGet(STATS_STORAGE_KEY);
  return normalizeStats(raw, now);
}

export function syncStatsForMode(
  mode: BlockingMode,
  now = Date.now()
): Promise<ExtensionStats> {
  return enqueueStatsUpdate((current, ts) => {
    if (mode === 'full-block') {
      if (current.fullBlockStartedAt !== null) {
        return null;
      }
      return { ...current, fullBlockStartedAt: ts };
    }
    if (current.fullBlockStartedAt === null) {
      return null;
    }
    return { ...current, fullBlockStartedAt: null };
  }, now);
}

export function recordHiddenPosts(
  delta: number,
  now = Date.now()
): Promise<ExtensionStats> {
  const increment = Math.floor(delta);
  if (!Number.isFinite(increment) || increment <= 0) {
    return loadStats(now);
  }
  return enqueueStatsUpdate((current, ts) => {
    const todayDate = getLocalDateKey(ts);
    const todayBase = current.todayDate === todayDate ? current.hiddenPostsToday : 0;
    return {
      ...current,
      hiddenPostsTotal: current.hiddenPostsTotal + increment,
      hiddenPostsToday: todayBase + increment,
      todayDate,
    };
  }, now);
}

export function saveStatsSnapshot(
  stats: ExtensionStats,
  now = Date.now()
): Promise<ExtensionStats> {
  const normalized = normalizeStats(stats, now);
  return enqueueStatsUpdate(() => normalized, now);
}

export function resetStats(
  currentMode: BlockingMode,
  now = Date.now()
): Promise<ExtensionStats> {
  return enqueueStatsUpdate(
    () => ({
      fullBlockStartedAt: currentMode === 'full-block' ? now : null,
      hiddenPostsTotal: 0,
      hiddenPostsToday: 0,
      todayDate: getLocalDateKey(now),
    }),
    now
  );
}

export function subscribeStats(callback: (stats: ExtensionStats) => void): () => void {
  return onStorageChanged((changes) => {
    if (STATS_STORAGE_KEY in changes) {
      callback(normalizeStats(changes[STATS_STORAGE_KEY].newValue));
    }
  });
}
