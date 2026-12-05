import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Footer from './Footer';
import { OPEN_CONSENT_EVENT } from '../utils/consent';

const renderFooter = () => render(
  <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><Footer /></MemoryRouter>
);

test('names the site operator by brand only and how to reach them', () => {
  renderFooter();

  expect(screen.getByText(`© ${new Date().getFullYear()} Webgrove`)).toBeInTheDocument();
  expect(screen.getByRole('contentinfo')).not.toHaveTextContent('Szczupak');
  expect(screen.getByRole('link', { name: 'kontakt@webgrove.pl' })).toHaveAttribute('href', 'mailto:kontakt@webgrove.pl');
});

test('links to the privacy policy', () => {
  renderFooter();

  expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
});

test('lets the visitor reopen the cookie settings', () => {
  const listener = jest.fn();
  window.addEventListener(OPEN_CONSENT_EVENT, listener);
  renderFooter();

  fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }));

  expect(listener).toHaveBeenCalledTimes(1);
  window.removeEventListener(OPEN_CONSENT_EVENT, listener);
});

test('credits the data sources and warns that the dashboard is not an official forecast', () => {
  renderFooter();

  expect(screen.getByRole('link', { name: 'NOAA SWPC' })).toHaveAttribute('href', 'https://www.swpc.noaa.gov/');
  expect(screen.getByRole('link', { name: 'NASA SDO' })).toHaveAttribute('href', 'https://sdo.gsfc.nasa.gov/');
  expect(screen.getByRole('contentinfo')).toHaveTextContent('not an official space weather forecast');
});