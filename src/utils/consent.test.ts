import { CONSENT_STORAGE_KEY, OPEN_CONSENT_EVENT, openConsentSettings, readConsent, saveConsent } from './consent';

const lastGtagCall = () => Array.from((window as any).dataLayer[(window as any).dataLayer.length - 1]);

beforeEach(() => {
  localStorage.clear();
  (window as any).dataLayer = [];
});

test('has no stored choice for a first-time visitor', () => {
  expect(readConsent()).toBeNull();
});

test('remembers an accepted choice and tells the Google tag that analytics storage is granted', () => {
  saveConsent(true);

  expect(readConsent()).toBe(true);
  expect(lastGtagCall()).toEqual(['consent', 'update', {
    analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
});

test('remembers a rejected choice and tells the Google tag that analytics storage is denied', () => {
  saveConsent(true);
  saveConsent(false);

  expect(readConsent()).toBe(false);
  expect(lastGtagCall()).toEqual(['consent', 'update', {
    analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
});

test('asks again once the stored choice is older than twelve months', () => {
  const now = jest.spyOn(Date, 'now');
  now.mockReturnValue(new Date('2026-01-01T00:00:00Z').getTime());
  saveConsent(true);

  now.mockReturnValue(new Date('2026-12-31T00:00:00Z').getTime());
  expect(readConsent()).toBe(true);
  now.mockReturnValue(new Date('2027-01-02T00:00:00Z').getTime());
  expect(readConsent()).toBeNull();
  now.mockRestore();
});

test('ignores a stored value it cannot understand', () => {
  localStorage.setItem(CONSENT_STORAGE_KEY, 'not json');
  expect(readConsent()).toBeNull();

  localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ version: 99, analytics: true, expiresAt: Date.now() + 1000 }));
  expect(readConsent()).toBeNull();
});

test('lets any part of the page ask for the consent settings to be shown again', () => {
  const listener = jest.fn();
  window.addEventListener(OPEN_CONSENT_EVENT, listener);

  openConsentSettings();

  expect(listener).toHaveBeenCalledTimes(1);
  window.removeEventListener(OPEN_CONSENT_EVENT, listener);
});
