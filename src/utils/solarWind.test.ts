import { PlasmaData } from '../api/noaaApi';
import { getEarthArrival, toSeries } from './solarWind';

const MINUTE = 60 * 1000;
const latest = new Date('2026-12-05T13:45:00Z');

const plasma = (minutesAgo: number, speed: number): PlasmaData => ({
  timeTag: new Date(latest.getTime() - minutesAgo * MINUTE),
  protonDensity: 1,
  speed,
  temperature: 100000,
});

test('places the Earth marker one propagation time before the latest speed sample', () => {
  // 1 500 000 km at 500 km/s takes 3000 s = 50 minutes
  expect(getEarthArrival([plasma(1, 400), plasma(0, 500)])).toEqual({
    speed: 500,
    propagationMinutes: 50,
    markerTime: latest.getTime() - 50 * MINUTE,
  });
});

test('uses the most recent valid speed when the newest samples have no measurement', () => {
  expect(getEarthArrival([plasma(2, 500), plasma(1, NaN), plasma(0, 0)])).toEqual({
    speed: 500,
    propagationMinutes: 50,
    markerTime: latest.getTime() - 2 * MINUTE - 50 * MINUTE,
  });
});

test('moves the Earth marker when the spacecraft is closer than the nominal L1 distance', () => {
  // 1 200 000 km at 500 km/s takes 2400 s = 40 minutes
  expect(getEarthArrival([plasma(0, 500)], 1200000)).toEqual({
    speed: 500,
    propagationMinutes: 40,
    markerTime: latest.getTime() - 40 * MINUTE,
  });
});

test('falls back to the nominal L1 distance when the spacecraft position is unknown', () => {
  expect(getEarthArrival([plasma(0, 500)], null)?.propagationMinutes).toBe(50);
});

test('has no Earth marker when no speed has been measured', () => {
  expect(getEarthArrival([plasma(0, NaN)])).toBeNull();
  expect(getEarthArrival([])).toBeNull();
});

test('keeps only samples inside the time window and turns missing values into gaps', () => {
  const samples = [plasma(121, 390), plasma(120, 400), plasma(1, NaN), plasma(0, 420)];

  expect(toSeries(samples, s => s.speed, latest.getTime(), 120 * MINUTE)).toEqual([
    { time: latest.getTime() - 120 * MINUTE, value: 400 },
    { time: latest.getTime() - MINUTE, value: null },
    { time: latest.getTime(), value: 420 },
  ]);
});