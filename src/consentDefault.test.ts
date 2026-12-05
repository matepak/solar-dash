import fs from 'fs';
import path from 'path';
import { CONSENT_STORAGE_KEY, saveConsent } from './utils/consent';

// The page template sets the consent default before any tag can run. Cloudflare injects the Google tag at the
// very start of <head> and loads it asynchronously, so this has to be an inline script that runs during parsing.
const template = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
const inlineScript = template.match(/<head>\s*<script>([\s\S]*?)<\/script>/);

const runTemplateScript = () => {
  (window as any).dataLayer = [];
  // eslint-disable-next-line no-new-func
  new Function(inlineScript![1])();
  return (window as any).dataLayer.map((entry: IArguments) => Array.from(entry));
};

beforeEach(() => {
  localStorage.clear();
});

test('the consent default is the first thing in the page head', () => {
  expect(inlineScript).not.toBeNull();
});

test('denies all storage by default for a visitor who has not chosen', () => {
  expect(runTemplateScript()).toEqual([['consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]]);
});

test('grants analytics storage on load for a visitor who accepted earlier', () => {
  saveConsent(true);

  expect(runTemplateScript()[0][2]).toMatchObject({ analytics_storage: 'granted', ad_storage: 'denied' });
});

test('keeps analytics denied on load for a visitor who rejected, or whose choice expired or is unreadable', () => {
  saveConsent(false);
  expect(runTemplateScript()[0][2].analytics_storage).toBe('denied');

  localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify({ version: 1, analytics: true, expiresAt: Date.now() - 1 }));
  expect(runTemplateScript()[0][2].analytics_storage).toBe('denied');

  localStorage.setItem(CONSENT_STORAGE_KEY, '{broken');
  expect(runTemplateScript()[0][2].analytics_storage).toBe('denied');
});
