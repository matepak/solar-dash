import fs from 'fs';
import path from 'path';
import { fetchLatestSolarImages, sdoImageUrl } from './solarDataApi';

test('serves SDO images from the site itself so they come from its cache, not straight from NASA', async () => {
  const images = await fetchLatestSolarImages('1024');

  expect(images).toHaveLength(15);
  expect(images.find(image => image.channel === 'HMIIF')?.url).toMatch(/^\/sdo\/latest_1024_HMIIF\.jpg\?t=\d+$/);
});

// The CDN tells browsers to keep images for hours, so the address itself has to change when a newer image may exist
test('gives an SDO image a new address every five minutes and the same one within them', () => {
  const start = new Date('2026-12-05T15:40:00Z').getTime();
  const url = sdoImageUrl('HMIIF', '512', start);

  expect(url).toMatch(/^\/sdo\/latest_512_HMIIF\.jpg\?t=\d+$/);
  expect(sdoImageUrl('HMIIF', '512', start + 4 * 60 * 1000 + 59 * 1000)).toBe(url);
  expect(sdoImageUrl('HMIIF', '512', start + 5 * 60 * 1000)).not.toBe(url);
});

describe('nginx SDO image cache', () => {
  const config = fs.readFileSync(path.join(__dirname, '..', '..', 'nginx.conf'), 'utf8');
  const block = config.match(/location \^~ \/sdo\/ \{[\s\S]*?\n    \}/)?.[0] ?? '';

  test('forwards /sdo/ to the NASA latest-image directory through a cache', () => {
    expect(config).toMatch(/proxy_cache_path \S+ [^;]*keys_zone=sdo:/);
    expect(config).toMatch(/upstream sdo_nasa \{[^}]*server sdo\.gsfc\.nasa\.gov:443/);
    expect(block).toContain('proxy_pass https://sdo_nasa/assets/img/latest/;');
    expect(block).toContain('proxy_ssl_name sdo.gsfc.nasa.gov;');
    expect(block).toContain('proxy_cache sdo;');
  });

  test('keeps serving the last good image when NASA is slow or unreachable', () => {
    expect(block).toMatch(/proxy_cache_use_stale [^;]*\berror\b[^;]*\btimeout\b/);
    expect(block).toMatch(/proxy_connect_timeout \d+s;/);
  });

  // NASA drops a share of connection attempts; one drop must neither fail the request nor take the upstream offline
  test('retries a dropped connection to NASA instead of failing the request', () => {
    const servers = config.match(/upstream sdo_nasa \{([^}]*)\}/)?.[1].match(/server sdo\.gsfc\.nasa\.gov:443 max_fails=0;/g) ?? [];
    expect(servers.length).toBeGreaterThanOrEqual(2);
    expect(block).toMatch(/proxy_next_upstream [^;]*\berror\b[^;]*\btimeout\b/);
  });

  test('caches despite the no-store headers NASA sends', () => {
    expect(block).toMatch(/proxy_ignore_headers [^;]*Cache-Control[^;]*Expires/);
    expect(block).toMatch(/proxy_cache_valid 200 \d+m;/);
  });

  // A max-age would be raised to hours by the CDN's browser cache setting, freezing a 15-minute image
  test('makes browsers and the CDN revalidate with this server instead of keeping their own copy', () => {
    expect(block).toContain('add_header Cache-Control "no-cache";');
    expect(block).not.toMatch(/max-age/);
  });

  test('only forwards latest-image file names', () => {
    expect(block).toMatch(/if \(\$uri !~ "\^\/sdo\/latest_/);
    expect(block).toContain('return 404;');
  });
});