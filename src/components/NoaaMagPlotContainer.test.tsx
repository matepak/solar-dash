import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import NoaaMagPlotContainer from './NoaaMagPlotContainer';
import { useNoaaMagData } from '../hooks/useNoaaMagData';

jest.mock('../hooks/useNoaaMagData');
// Plotly needs a real canvas/WebGL environment that jsdom does not provide.
jest.mock('./MagneticFieldPlot', () => () => <div data-testid="raw-plot" />);

const timeTag = new Date('2026-12-05T13:45:00Z');

beforeAll(() => {
  // Recharts' ResponsiveContainer relies on ResizeObserver, missing in jsdom.
  (global as any).ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  jest.restoreAllMocks();
});

beforeEach(() => {
  // jsdom has no layout, so Recharts warns about a 0x0 chart on every render.
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(useNoaaMagData).mockReturnValue({
    data: [{ timeTag, bx_gsm: 1, by_gsm: 2, bz_gsm: -0.76, lon_gsm: 10, lat_gsm: 5, bt: 6.44 }],
    plasmaData: [{ timeTag, protonDensity: 0.64, speed: 500, temperature: 100000 }],
    l1DistanceKm: null,
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  });
});

test('shows each solar wind parameter in its own panel with the current value', () => {
  render(<NoaaMagPlotContainer />);

  expect(within(screen.getByTestId('panel-speed')).getByText('500.0 km/sec')).toBeInTheDocument();
  expect(within(screen.getByTestId('panel-density')).getByText('0.64 p/cm³')).toBeInTheDocument();
  expect(within(screen.getByTestId('panel-bt')).getByText('6.44 nT')).toBeInTheDocument();
  const bz = within(screen.getByTestId('panel-bz'));
  expect(bz.getByText('-0.76 nT')).toBeInTheDocument();
  expect(bz.getByText('South')).toBeInTheDocument();
});

test('states that chart times are in UTC', () => {
  render(<NoaaMagPlotContainer />);

  expect(screen.getByRole('heading', { name: /Last 2 Hours/ })).toHaveTextContent('Times in UTC');
});

test('reports the propagation time derived from the current solar wind speed', () => {
  render(<NoaaMagPlotContainer />);

  expect(screen.getByTestId('propagation-banner')).toHaveTextContent('50 minutes');
});

test('uses the actual spacecraft distance for the propagation time when it is known', () => {
  jest.mocked(useNoaaMagData).mockReturnValue({
    data: [{ timeTag, bx_gsm: 1, by_gsm: 2, bz_gsm: -0.76, lon_gsm: 10, lat_gsm: 5, bt: 6.44 }],
    plasmaData: [{ timeTag, protonDensity: 0.64, speed: 500, temperature: 100000 }],
    l1DistanceKm: 1200000,
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  });

  render(<NoaaMagPlotContainer />);

  const banner = screen.getByTestId('propagation-banner');
  expect(banner).toHaveTextContent('40 minutes');
  expect(banner).toHaveTextContent('1,200,000 km');
});

test('keeps the combined plot hidden until the raw data switch is turned on', () => {
  render(<NoaaMagPlotContainer />);
  expect(screen.queryByTestId('raw-plot')).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole('checkbox', { name: /raw data/i }));

  expect(screen.getByTestId('raw-plot')).toBeInTheDocument();
});

test('still shows the magnetic field panels when the plasma feed is unavailable', () => {
  jest.mocked(useNoaaMagData).mockReturnValue({
    data: [{ timeTag, bx_gsm: 1, by_gsm: 2, bz_gsm: 1.5, lon_gsm: 10, lat_gsm: 5, bt: 6.44 }],
    plasmaData: null,
    l1DistanceKm: null,
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  });

  render(<NoaaMagPlotContainer />);

  expect(within(screen.getByTestId('panel-bz')).getByText('North')).toBeInTheDocument();
  expect(within(screen.getByTestId('panel-speed')).getByText('—')).toBeInTheDocument();
  expect(screen.queryByTestId('propagation-banner')).not.toBeInTheDocument();
});