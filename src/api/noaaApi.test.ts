import axios from 'axios';
import {
  calculateSolarWindPropagationTime, fetchKpForecastData, fetchKpIndexData, fetchL1Distance, fetchMagData,
  fetchPlasmaData,
} from './noaaApi';

jest.mock('axios', () => ({ get: jest.fn() }));
const get = jest.mocked(axios.get);

afterEach(() => {
  get.mockReset();
  jest.restoreAllMocks();
});

test('loads the replacement NOAA magnetometer feed in active-source chronological order', async () => {
  const latest = {
    time_tag: '2026-11-30T23:53:00', active: true, source: 'SOLAR1',
    bx_gsm: -3.09, by_gsm: 2.25, bz_gsm: 0.3, phi_gsm: 143.91,
    theta_gsm: 4.53, bt: 3.84,
  };
  get.mockImplementation(async url => {
    if (url !== 'https://services.swpc.noaa.gov/json/rtsw/rtsw_mag_1m.json') {
      throw new Error('HTTP 404: retired NOAA product');
    }
    return { data: [
      latest,
      { ...latest, active: false, source: 'ACE', bx_gsm: -4.29 },
      { ...latest, time_tag: '2026-11-30T23:52:00', bx_gsm: -3.1, bz_gsm: null },
    ] };
  });
  jest.spyOn(console, 'error').mockImplementation(() => {});

  await expect(fetchMagData()).resolves.toEqual([
    { timeTag: new Date('2026-11-30T23:52:00Z'), bx_gsm: -3.1, by_gsm: 2.25,
      bz_gsm: NaN, lon_gsm: 143.91, lat_gsm: 4.53, bt: 3.84 },
    { timeTag: new Date('2026-11-30T23:53:00Z'), bx_gsm: -3.09, by_gsm: 2.25,
      bz_gsm: 0.3, lon_gsm: 143.91, lat_gsm: 4.53, bt: 3.84 },
  ]);
});

test('loads the replacement NOAA plasma feed using the active spacecraft proton measurements', async () => {
  const latest = {
    time_tag: '2026-11-30T23:53:00', active: true, source: 'SOLAR1',
    proton_density: 1.42, proton_speed: 326.5, proton_temperature: 54913,
  };
  get.mockImplementation(async url => {
    if (url !== 'https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json') {
      throw new Error('HTTP 404: retired NOAA product');
    }
    return { data: [latest, { ...latest, active: false, proton_speed: 337.79 },
      { ...latest, time_tag: '2026-11-30T23:52:00', proton_speed: null }] };
  });
  jest.spyOn(console, 'error').mockImplementation(() => {});

  await expect(fetchPlasmaData()).resolves.toEqual([
    { timeTag: new Date('2026-11-30T23:52:00Z'), protonDensity: 1.42, speed: NaN, temperature: 54913 },
    { timeTag: new Date('2026-11-30T23:53:00Z'), protonDensity: 1.42, speed: 326.5, temperature: 54913 },
  ]);
});

test('reads the current NOAA Kp row without treating it as a header', async () => {
  get.mockResolvedValue({ data: [
    { time_tag: '2026-11-30T21:00:00', Kp: 5.33, a_running: 48, station_count: 8 },
  ] });

  await expect(fetchKpIndexData()).resolves.toEqual([
    { timeTag: new Date('2026-11-30T21:00:00Z'), kpValue: 5.33, aRunning: 48, stationCount: 8, color: 'orange' },
  ]);
});

test('uses both estimated and predicted NOAA Kp rows, excluding observations', async () => {
  get.mockResolvedValue({ data: [
    { time_tag: '2026-11-30T18:00:00', kp: 1.67, observed: 'observed', noaa_scale: null },
    { time_tag: '2026-11-30T21:00:00', kp: 2.67, observed: 'estimated', noaa_scale: null },
    { time_tag: '2026-12-01T00:00:00', kp: 5, observed: 'predicted', noaa_scale: 'G1' },
  ] });

  await expect(fetchKpForecastData()).resolves.toEqual([
    { timeTag: new Date('2026-11-30T21:00:00Z'), kpValue: 2.67, observed: 'estimated', noaaScale: 'G0' },
    { timeTag: new Date('2026-12-01T00:00:00Z'), kpValue: 5, observed: 'predicted', noaaScale: 'G1' },
  ]);
});
test('reads the upstream distance of the active spacecraft from its newest known position', async () => {
  const position = { time_tag: '2026-12-05T13:00:00', active: true, source: 'SOLAR1', x_gse: 1393893 };
  get.mockImplementation(async url => {
    if (url !== 'https://services.swpc.noaa.gov/json/rtsw/rtsw_ephemerides_1h.json') {
      throw new Error('HTTP 404: unexpected NOAA product');
    }
    return { data: [
      { ...position, time_tag: '2026-12-05T14:00:00', active: false, source: 'ACE', x_gse: 1511586 },
      { ...position, time_tag: '2026-12-05T14:00:00', x_gse: null },
      position,
      { ...position, time_tag: '2026-12-05T12:00:00', x_gse: 1393964 },
    ] };
  });

  await expect(fetchL1Distance()).resolves.toBe(1393893);
});

test('rejects when the ephemeris has no usable position for the active spacecraft', async () => {
  get.mockResolvedValue({ data: [
    { time_tag: '2026-12-05T14:00:00', active: false, source: 'ACE', x_gse: 1511586 },
    { time_tag: '2026-12-05T14:00:00', active: true, source: 'SOLAR1', x_gse: null },
  ] });
  jest.spyOn(console, 'error').mockImplementation(() => {});

  await expect(fetchL1Distance()).rejects.toThrow('No active spacecraft position');
});

test('scales the propagation time with the actual spacecraft distance', () => {
  const sample = { timeTag: new Date('2026-12-05T14:00:00Z'), protonDensity: 1, speed: 500, temperature: 1 };

  expect(calculateSolarWindPropagationTime([sample], 1200000)).toBe(40);
  expect(calculateSolarWindPropagationTime([sample])).toBe(50);
});
