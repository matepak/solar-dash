import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import PrivacyPolicy from './PrivacyPolicy';

test('identifies the data controller with a contact address', () => {
  render(<PrivacyPolicy />);

  expect(screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeInTheDocument();
  expect(screen.getByText(/Webgrove Mateusz Szczupak, ul\. Armii Krajowej 16, 59-300 Lubin, Poland/)).toBeInTheDocument();
  expect(screen.getAllByRole('link', { name: 'kontakt@webgrove.pl' })[0]).toHaveAttribute('href', 'mailto:kontakt@webgrove.pl');
});

test('lists every item the site keeps in the browser and what it is for', () => {
  render(<PrivacyPolicy />);

  const storage = within(screen.getByRole('table', { name: 'Data stored in your browser' }));
  ['themeMode', 'solarDashConsent', 'firebaseLocalStorageDb', 'firebase-heartbeat-database', 'demoUserAlertSettings',
    'demoUserProfileImage', '_ga, _ga_*']
    .forEach(name => expect(storage.getByText(name)).toBeInTheDocument());
});

test('explains that analytics cookies are set only after consent and how to withdraw it', () => {
  render(<PrivacyPolicy />);

  expect(screen.getByText(/sets analytics cookies only if you accept them/)).toBeInTheDocument();
  expect(screen.getByText(/Article 6\(1\)\(a\) GDPR/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Cookie settings' })).toBeInTheDocument();
});

test('names the external services that receive the visitor IP address', () => {
  render(<PrivacyPolicy />);

  const recipients = within(screen.getByRole('table', { name: 'External services' }));
  ['Cloudflare', 'Google Analytics and Google Tag Manager', 'Google Firebase', 'Google Fonts', 'NOAA Space Weather Prediction Center', 'NASA Solar Dynamics Observatory']
    .forEach(name => expect(recipients.getByText(name)).toBeInTheDocument());
});

test('explains the rights of the user including the supervisory authority', () => {
  render(<PrivacyPolicy />);

  expect(screen.getByText(/President of the Personal Data Protection Office/)).toBeInTheDocument();
});
