// Visitor's choice about optional analytics. The page template (public/index.html) reads the same record
// before any tag runs, so keep the key, version and shape in sync with the inline script there.
export const CONSENT_STORAGE_KEY = 'solarDashConsent';
export const OPEN_CONSENT_EVENT = 'solar-dash:open-consent';

const CONSENT_VERSION = 1;
const CONSENT_LIFETIME_MS = 365 * 24 * 60 * 60 * 1000;

interface StoredConsent {
  version: number;
  analytics: boolean;
  savedAt: number;
  expiresAt: number;
}

// null means the visitor has not chosen yet (or the choice expired) and should be asked
export const readConsent = (): boolean | null => {
  try {
    const stored: StoredConsent | null = JSON.parse(localStorage.getItem(CONSENT_STORAGE_KEY) ?? 'null');
    if (!stored || stored.version !== CONSENT_VERSION || typeof stored.analytics !== 'boolean'
      || !(Date.now() < stored.expiresAt)) {
      return null;
    }
    return stored.analytics;
  } catch {
    return null;
  }
};

// The Google tag only understands consent commands pushed as an `arguments` object
function gtag(..._args: unknown[]) {
  const win = window as unknown as { dataLayer?: unknown[] };
  win.dataLayer = win.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  win.dataLayer.push(arguments);
}

export const saveConsent = (analytics: boolean): void => {
  const savedAt = Date.now();
  const record: StoredConsent = {
    version: CONSENT_VERSION, analytics, savedAt, expiresAt: savedAt + CONSENT_LIFETIME_MS,
  };
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage unavailable (private mode): the choice still applies to this page view
  }
  gtag('consent', 'update', {
    analytics_storage: analytics ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
};

export const openConsentSettings = (): void => {
  window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
};
