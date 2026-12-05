import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SolarImageWidget from './SolarImageWidget';

const renderWidget = () => render(
  <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><SolarImageWidget /></MemoryRouter>
);

const image = () => screen.getByAltText('SDO HMI Intensitygram – Flattened');

afterEach(() => {
  jest.useRealTimers();
});

test('loads the solar image through the site cache', () => {
  renderWidget();

  expect(image().getAttribute('src')).toMatch(/^\/sdo\/latest_512_HMIIF\.jpg\?t=\d+$/);
});

test('offers a retry when the image fails and loads it again without a full page reload', () => {
  renderWidget();
  fireEvent.error(image());
  expect(screen.getByText('Unable to load solar image')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

  expect(image().getAttribute('src')).toMatch(/^\/sdo\/latest_512_HMIIF\.jpg\?t=\d+&retry=1$/);
  expect(screen.queryByText('Unable to load solar image')).not.toBeInTheDocument();
});

test('picks up a newer image on a dashboard that stays open', () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-05T15:40:00Z'));
  renderWidget();
  const first = image().getAttribute('src');

  act(() => { jest.advanceTimersByTime(4 * 60 * 1000); });
  expect(image().getAttribute('src')).toBe(first);

  act(() => { jest.advanceTimersByTime(60 * 1000); });
  expect(image().getAttribute('src')).not.toBe(first);
});
