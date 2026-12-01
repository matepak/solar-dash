import { act, renderHook, waitFor } from '@testing-library/react';
import { fetchMagData, fetchPlasmaData } from '../api/noaaApi';
import { useNoaaMagData } from './useNoaaMagData';

jest.mock('../api/noaaApi', () => ({
  fetchMagData: jest.fn(),
  fetchPlasmaData: jest.fn(),
  calculateSolarWindPropagationTime: () => 60,
}));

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
