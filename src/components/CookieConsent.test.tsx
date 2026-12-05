import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CookieConsent from './CookieConsent';
import { openConsentSettings, readConsent, saveConsent } from '../utils/consent';

const renderBanner = () => render(
  <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><CookieConsent /></MemoryRouter>
);

beforeEach(() => {
  localStorage.clear();
  (window as any).dataLayer = [];
});

test('asks a first-time visitor and offers accepting and rejecting side by side', () => {
  renderBanner();

  const banner = screen.getByRole('dialog', { name: 'Cookie consent' });
  expect(banner).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Accept analytics' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute('href', '/privacy');
});

test('stores an accepted choice and closes', () => {
  renderBanner();

  fireEvent.click(screen.getByRole('button', { name: 'Accept analytics' }));

  expect(readConsent()).toBe(true);
  expect(screen.queryByRole('dialog', { name: 'Cookie consent' })).not.toBeInTheDocument();
});

test('stores a rejected choice and closes', () => {
  renderBanner();

  fireEvent.click(screen.getByRole('button', { name: 'Reject' }));

  expect(readConsent()).toBe(false);
  expect(screen.queryByRole('dialog', { name: 'Cookie consent' })).not.toBeInTheDocument();
});

test('does not ask again once a choice is stored', () => {
  saveConsent(false);

  renderBanner();

  expect(screen.queryByRole('dialog', { name: 'Cookie consent' })).not.toBeInTheDocument();
});

test('opens again from the cookie settings link and shows the current choice', () => {
  saveConsent(true);
  renderBanner();

  act(() => openConsentSettings());

  expect(screen.getByRole('dialog', { name: 'Cookie consent' })).toHaveTextContent('You currently allow analytics.');
});
