import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SolarImageWidget from './SolarImageWidget';

const renderWidget = () => render(
  <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><SolarImageWidget /></MemoryRouter>
);

test('loads the solar image through the site cache', () => {
  renderWidget();

  expect(screen.getByAltText('SDO HMI Intensitygram – Flattened')).toHaveAttribute('src', '/sdo/latest_512_HMIIF.jpg');
});

test('offers a retry when the image fails and loads it again without a full page reload', () => {
  renderWidget();
  fireEvent.error(screen.getByAltText('SDO HMI Intensitygram – Flattened'));
  expect(screen.getByText('Unable to load solar image')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

  const image = screen.getByAltText('SDO HMI Intensitygram – Flattened');
  expect(image.getAttribute('src')).toMatch(/^\/sdo\/latest_512_HMIIF\.jpg\?retry=1$/);
  expect(screen.queryByText('Unable to load solar image')).not.toBeInTheDocument();
});
