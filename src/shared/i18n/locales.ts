export const SUPPORTED_LOCALES = [
  'en',
  'ar',
  'bn',
  'zh-CN',
  'zh-TW',
  'cs',
  'da',
  'nl',
  'fi',
  'fr',
  'de',
  'el',
  'he',
  'hi',
  'hu',
  'id',
  'it',
  'ja',
  'ko',
  'ms',
  'mr',
  'no',
  'fa',
  'pl',
  'pt',
  'pa',
  'ro',
  'ru',
  'es',
  'sv',
  'tl',
  'te',
  'th',
  'tr',
  'uk',
  'vi',
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
export type LanguagePreference = 'auto' | SupportedLocale;

export const RTL_LOCALES = new Set<SupportedLocale>(['ar', 'he', 'fa']);

export interface LocaleMetadata {
  englishName: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  chromeLocales: readonly string[];
  firefoxLocales: readonly string[];
}

export const LOCALE_INFO: Record<SupportedLocale, LocaleMetadata> = {
  en: {
    englishName: 'English',
    nativeName: 'English',
    dir: 'ltr',
    chromeLocales: ['en'],
    firefoxLocales: ['en'],
  },
  ar: {
    englishName: 'Arabic',
    nativeName: 'العربية',
    dir: 'rtl',
    chromeLocales: ['ar'],
    firefoxLocales: ['ar'],
  },
  bn: {
    englishName: 'Bengali',
    nativeName: 'বাংলা',
    dir: 'ltr',
    chromeLocales: ['bn'],
    firefoxLocales: ['bn'],
  },
  'zh-CN': {
    englishName: 'Chinese (Simplified)',
    nativeName: '简体中文',
    dir: 'ltr',
    chromeLocales: ['zh_CN'],
    firefoxLocales: ['zh_CN'],
  },
  'zh-TW': {
    englishName: 'Chinese (Traditional)',
    nativeName: '繁體中文',
    dir: 'ltr',
    chromeLocales: ['zh_TW'],
    firefoxLocales: ['zh_TW'],
  },
  cs: {
    englishName: 'Czech',
    nativeName: 'Čeština',
    dir: 'ltr',
    chromeLocales: ['cs'],
    firefoxLocales: ['cs'],
  },
  da: {
    englishName: 'Danish',
    nativeName: 'Dansk',
    dir: 'ltr',
    chromeLocales: ['da'],
    firefoxLocales: ['da'],
  },
  nl: {
    englishName: 'Dutch',
    nativeName: 'Nederlands',
    dir: 'ltr',
    chromeLocales: ['nl'],
    firefoxLocales: ['nl'],
  },
  fi: {
    englishName: 'Finnish',
    nativeName: 'Suomi',
    dir: 'ltr',
    chromeLocales: ['fi'],
    firefoxLocales: ['fi'],
  },
  fr: {
    englishName: 'French',
    nativeName: 'Français',
    dir: 'ltr',
    chromeLocales: ['fr'],
    firefoxLocales: ['fr'],
  },
  de: {
    englishName: 'German',
    nativeName: 'Deutsch',
    dir: 'ltr',
    chromeLocales: ['de'],
    firefoxLocales: ['de'],
  },
  el: {
    englishName: 'Greek',
    nativeName: 'Ελληνικά',
    dir: 'ltr',
    chromeLocales: ['el'],
    firefoxLocales: ['el'],
  },
  he: {
    englishName: 'Hebrew',
    nativeName: 'עברית',
    dir: 'rtl',
    chromeLocales: ['he'],
    firefoxLocales: ['he'],
  },
  hi: {
    englishName: 'Hindi',
    nativeName: 'हिन्दी',
    dir: 'ltr',
    chromeLocales: ['hi'],
    firefoxLocales: ['hi'],
  },
  hu: {
    englishName: 'Hungarian',
    nativeName: 'Magyar',
    dir: 'ltr',
    chromeLocales: ['hu'],
    firefoxLocales: ['hu'],
  },
  id: {
    englishName: 'Indonesian',
    nativeName: 'Bahasa Indonesia',
    dir: 'ltr',
    chromeLocales: ['id'],
    firefoxLocales: ['id'],
  },
  it: {
    englishName: 'Italian',
    nativeName: 'Italiano',
    dir: 'ltr',
    chromeLocales: ['it'],
    firefoxLocales: ['it'],
  },
  ja: {
    englishName: 'Japanese',
    nativeName: '日本語',
    dir: 'ltr',
    chromeLocales: ['ja'],
    firefoxLocales: ['ja'],
  },
  ko: {
    englishName: 'Korean',
    nativeName: '한국어',
    dir: 'ltr',
    chromeLocales: ['ko'],
    firefoxLocales: ['ko'],
  },
  ms: {
    englishName: 'Malay',
    nativeName: 'Bahasa Melayu',
    dir: 'ltr',
    chromeLocales: ['ms'],
    firefoxLocales: ['ms'],
  },
  mr: {
    englishName: 'Marathi',
    nativeName: 'मराठी',
    dir: 'ltr',
    chromeLocales: ['mr'],
    firefoxLocales: ['mr'],
  },
  no: {
    englishName: 'Norwegian',
    nativeName: 'Norsk',
    dir: 'ltr',
    chromeLocales: ['nb'],
    firefoxLocales: ['nb'],
  },
  fa: {
    englishName: 'Persian',
    nativeName: 'فارسی',
    dir: 'rtl',
    chromeLocales: ['fa'],
    firefoxLocales: ['fa'],
  },
  pl: {
    englishName: 'Polish',
    nativeName: 'Polski',
    dir: 'ltr',
    chromeLocales: ['pl'],
    firefoxLocales: ['pl'],
  },
  pt: {
    englishName: 'Portuguese',
    nativeName: 'Português',
    dir: 'ltr',
    chromeLocales: ['pt_BR', 'pt_PT'],
    firefoxLocales: ['pt_BR', 'pt_PT'],
  },
  pa: {
    englishName: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    dir: 'ltr',
    chromeLocales: [],
    firefoxLocales: ['pa'],
  },
  ro: {
    englishName: 'Romanian',
    nativeName: 'Română',
    dir: 'ltr',
    chromeLocales: ['ro'],
    firefoxLocales: ['ro'],
  },
  ru: {
    englishName: 'Russian',
    nativeName: 'Русский',
    dir: 'ltr',
    chromeLocales: ['ru'],
    firefoxLocales: ['ru'],
  },
  es: {
    englishName: 'Spanish',
    nativeName: 'Español',
    dir: 'ltr',
    chromeLocales: ['es'],
    firefoxLocales: ['es'],
  },
  sv: {
    englishName: 'Swedish',
    nativeName: 'Svenska',
    dir: 'ltr',
    chromeLocales: ['sv'],
    firefoxLocales: ['sv'],
  },
  tl: {
    englishName: 'Tagalog',
    nativeName: 'Tagalog',
    dir: 'ltr',
    chromeLocales: ['fil'],
    firefoxLocales: ['fil'],
  },
  te: {
    englishName: 'Telugu',
    nativeName: 'తెలుగు',
    dir: 'ltr',
    chromeLocales: ['te'],
    firefoxLocales: ['te'],
  },
  th: {
    englishName: 'Thai',
    nativeName: 'ไทย',
    dir: 'ltr',
    chromeLocales: ['th'],
    firefoxLocales: ['th'],
  },
  tr: {
    englishName: 'Turkish',
    nativeName: 'Türkçe',
    dir: 'ltr',
    chromeLocales: ['tr'],
    firefoxLocales: ['tr'],
  },
  uk: {
    englishName: 'Ukrainian',
    nativeName: 'Українська',
    dir: 'ltr',
    chromeLocales: ['uk'],
    firefoxLocales: ['uk'],
  },
  vi: {
    englishName: 'Vietnamese',
    nativeName: 'Tiếng Việt',
    dir: 'ltr',
    chromeLocales: ['vi'],
    firefoxLocales: ['vi'],
  },
};

const SIMPLE_LOCALE_SET = new Set<string>(
  SUPPORTED_LOCALES.filter((code) => code !== 'zh-CN' && code !== 'zh-TW')
);

export function tryParseLocale(raw?: string | null): SupportedLocale | null {
  if (!raw || typeof raw !== 'string') return null;
  const normalized = raw.trim().replace(/_/g, '-').toLowerCase();
  if (!normalized) return null;

  if (
    normalized === 'zh-tw' ||
    normalized === 'zh-hk' ||
    normalized === 'zh-mo' ||
    normalized.startsWith('zh-hant')
  ) {
    return 'zh-TW';
  }
  if (
    normalized === 'zh' ||
    normalized.startsWith('zh-cn') ||
    normalized.startsWith('zh-sg') ||
    normalized.startsWith('zh-hans')
  ) {
    return 'zh-CN';
  }

  const base = normalized.split('-')[0];
  if (base === 'iw' || base === 'he') return 'he';
  if (base === 'nb' || base === 'nn' || base === 'no') return 'no';
  if (base === 'fil' || base === 'tl') return 'tl';
  if (base === 'in' || base === 'id') return 'id';
  if (base === 'zh') return 'zh-CN';

  if (SIMPLE_LOCALE_SET.has(base)) {
    return base as SupportedLocale;
  }

  return null;
}

export function resolveLocale(raw?: string | null): SupportedLocale {
  return tryParseLocale(raw) ?? 'en';
}

export function resolvePreferredLocale(
  pref: LanguagePreference,
  ...candidates: Array<string | null | undefined>
): SupportedLocale {
  if (pref !== 'auto') return pref;
  for (const candidate of candidates) {
    const parsed = tryParseLocale(candidate);
    if (parsed) return parsed;
  }
  return 'en';
}

export function getLocaleDir(locale: SupportedLocale): 'ltr' | 'rtl' {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr';
}

export function formatMessage(
  template: string,
  params?: Record<string, string>
): string {
  if (!params) return template;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) =>
    key in params ? params[key] : full
  );
}
