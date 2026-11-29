import { ExtensionSettings, normalizeSettings } from './settings';
import { ExtensionStats, normalizeStats } from './stats';

export interface BackupPayload {
  schemaVersion: 1;
  app: 'stop-linkedin-slop';
  exportedAt: string;
  settings: ExtensionSettings;
  stats: ExtensionStats;
}

const RECOGNIZED_SETTING_KEYS = [
  'mode',
  'language',
  'whitelist',
  'hideNews',
  'hidePuzzles',
  'hideSidebarRecommendations',
  'gateNotificationsInPerPost',
  'gateNotificationsInFullBlock',
  'hideAuthorNames',
] as const;

export function serializeBackupJson(
  settings: ExtensionSettings,
  stats: ExtensionStats,
  now = Date.now()
): string {
  const payload: BackupPayload = {
    schemaVersion: 1,
    app: 'stop-linkedin-slop',
    exportedAt: new Date(now).toISOString(),
    settings: normalizeSettings(settings),
    stats: normalizeStats(stats, now),
  };
  return JSON.stringify(payload, null, 2) + '\n';
}

export function parseBackupJson(
  rawText: string,
  now = Date.now()
): { settings: ExtensionSettings; stats?: ExtensionStats } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;

  if ('settings' in record) {
    const rawSettings = record.settings;
    if (!rawSettings || typeof rawSettings !== 'object' || Array.isArray(rawSettings)) {
      return null;
    }
    const result: { settings: ExtensionSettings; stats?: ExtensionStats } = {
      settings: normalizeSettings(rawSettings),
    };
    if ('stats' in record && record.stats && typeof record.stats === 'object') {
      result.stats = normalizeStats(record.stats, now);
    }
    return result;
  }

  const hasRecognizedKey = RECOGNIZED_SETTING_KEYS.some((key) => key in record);
  if (!hasRecognizedKey) {
    return null;
  }

  return {
    settings: normalizeSettings(record),
  };
}
