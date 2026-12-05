import { NOMINAL_L1_DISTANCE_KM, PlasmaData, calculateSolarWindPropagationTime } from '../api/noaaApi';

export const SOLAR_WIND_WINDOW_MS = 2 * 60 * 60 * 1000;

export interface SolarWindPoint {
  time: number;
  value: number | null;
}

export interface EarthArrival {
  speed: number;
  propagationMinutes: number;
  // Wind measured upstream at this moment is the wind reaching Earth right now.
  markerTime: number;
}

const isValidSpeed = (speed: number): boolean => Number.isFinite(speed) && speed > 0;

export const getEarthArrival = (
  plasmaData: PlasmaData[],
  distanceKm: number | null = null
): EarthArrival | null => {
  for (let i = plasmaData.length - 1; i >= 0; i--) {
    const sample = plasmaData[i];
    if (isValidSpeed(sample.speed)) {
      const propagationMinutes = calculateSolarWindPropagationTime([sample], distanceKm ?? NOMINAL_L1_DISTANCE_KM);
      return {
        speed: sample.speed,
        propagationMinutes,
        markerTime: sample.timeTag.getTime() - propagationMinutes * 60 * 1000,
      };
    }
  }
  return null;
};

export const toSeries = <T extends { timeTag: Date }>(
  samples: T[],
  pick: (sample: T) => number,
  endTime: number,
  windowMs: number = SOLAR_WIND_WINDOW_MS
): SolarWindPoint[] =>
  samples
    .map(sample => ({ time: sample.timeTag.getTime(), raw: pick(sample) }))
    .filter(({ time }) => time >= endTime - windowMs && time <= endTime)
    .map(({ time, raw }) => ({ time, value: Number.isFinite(raw) ? raw : null }));

export const latestValue = (series: SolarWindPoint[]): number | null => {
  for (let i = series.length - 1; i >= 0; i--) {
    const { value } = series[i];
    if (value !== null) {
      return value;
    }
  }
  return null;
};