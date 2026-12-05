import { act, renderHook, waitFor } from '@testing-library/react';
import { fetchL1Distance, fetchMagData, fetchPlasmaData } from '../api/noaaApi';
import { useNoaaMagData } from './useNoaaMagData';

jest.mock('../api/noaaApi', () => ({
  fetchMagData: jest.fn(),
  fetchPlasmaData: jest.fn(),
  fetchL1Distance: jest.fn(),
  calculateSolarWindPropagationTime: () => 60,
}));

beforeEach(() => {
  jest.mocked(fetchL1Distance).mockResolvedValue(1500000);
});

afterEach(() => {
  jest.resetAllMocks();
  jest.restoreAllMocks();
});

test('clears the magnetic chart error after a successful refresh', async () => {
  const sample = {
    timeTag: new Date('2026-11-30T23:53:00Z'),
    bx_gsm: -3.09, by_gsm: 2.25, bz_gsm: 0.3, lon_gsm: 143.91, lat_gsm: 4.53, bt: 3.84,
  };
  jest.mocked(fetchMagData).mockRejectedValueOnce(new Error('NOAA unavailable')).mockResolvedValueOnce([sample]);
  jest.mocked(fetchPlasmaData).mockResolvedValue([]);
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});

  const { result } = renderHook(() => useNoaaMagData());
  await waitFor(() => expect(result.current.error).not.toBeNull());
  await act(async () => { await result.current.refetch(); });

  expect(result.current).toMatchObject({ data: [sample], error: null, isLoading: false });
});

test('keeps the magnetic chart available when the separate plasma feed fails', async () => {
  const sample = {
    timeTag: new Date('2026-11-30T23:53:00Z'),
    bx_gsm: -3.09, by_gsm: 2.25, bz_gsm: 0.3, lon_gsm: 143.91, lat_gsm: 4.53, bt: 3.84,
  };
  jest.mocked(fetchMagData).mockResolvedValue([sample]);
  jest.mocked(fetchPlasmaData).mockRejectedValue(new Error('Plasma feed unavailable'));
  jest.spyOn(console, 'error').mockImplementation(() => {});

  const { result } = renderHook(() => useNoaaMagData());
  await waitFor(() => expect(result.current).toMatchObject({ data: [sample], error: null, isLoading: false }));
});

test('exposes the plasma feed so solar wind speed and density can be charted', async () => {
  const plasmaSample = {
    timeTag: new Date('2026-11-30T23:53:00Z'), protonDensity: 1.42, speed: 326.5, temperature: 54913,
  };
  jest.mocked(fetchMagData).mockResolvedValue([]);
  jest.mocked(fetchPlasmaData).mockResolvedValue([plasmaSample]);

  const { result } = renderHook(() => useNoaaMagData());
  await waitFor(() => expect(result.current.plasmaData).toEqual([plasmaSample]));
});
test('exposes the spacecraft distance reported by the ephemeris feed', async () => {
  jest.mocked(fetchMagData).mockResolvedValue([]);
  jest.mocked(fetchPlasmaData).mockResolvedValue([]);
  jest.mocked(fetchL1Distance).mockResolvedValue(1393822);

  const { result } = renderHook(() => useNoaaMagData());
  await waitFor(() => expect(result.current.l1DistanceKm).toBe(1393822));
});

test('keeps the charts available without a distance when the ephemeris feed fails', async () => {
  jest.mocked(fetchMagData).mockResolvedValue([]);
  jest.mocked(fetchPlasmaData).mockResolvedValue([]);
  jest.mocked(fetchL1Distance).mockRejectedValue(new Error('Ephemeris unavailable'));
  const logged = jest.spyOn(console, 'error').mockImplementation(() => {});

  const { result } = renderHook(() => useNoaaMagData());
  await waitFor(() => expect(logged).toHaveBeenCalledWith(expect.stringContaining('ephemeris'), expect.any(Error)));

  expect(result.current).toMatchObject({ data: [], error: null, isLoading: false, l1DistanceKm: null });
});
