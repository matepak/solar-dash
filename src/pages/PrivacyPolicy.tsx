import React from 'react';
import {
  Box, Link, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography,
} from '@mui/material';
import { SITE_OPERATOR } from '../utils/siteInfo';
import { openConsentSettings } from '../utils/consent';

const LAST_UPDATED = '5 December 2026';

const browserStorage = [
  { name: 'themeMode', where: 'Local storage', purpose: 'Remembers the light or dark theme you chose.', kept: 'Until you clear it' },
  { name: 'solarDashConsent', where: 'Local storage', purpose: 'Remembers whether you accepted or rejected analytics.', kept: '12 months' },
  { name: 'firebaseLocalStorageDb', where: 'IndexedDB', purpose: 'Keeps you signed in after you log in.', kept: 'Until you log out' },
  { name: 'firebase-heartbeat-database', where: 'IndexedDB', purpose: 'Technical data of the sign-in library (its version and the date it last ran).', kept: 'Up to 30 days' },
  { name: 'demoUserAlertSettings', where: 'Local storage', purpose: 'Alert settings of the demo account. Never leaves your browser.', kept: 'Until you clear it' },
  { name: 'demoUserProfileImage', where: 'Local storage', purpose: 'Profile picture of the demo account. Never leaves your browser.', kept: 'Until you remove it' },
  { name: '_ga, _ga_*', where: 'Cookies', purpose: 'Google Analytics: tells visits and visitors apart. Set only if you accept analytics.', kept: 'Up to 2 years' },
];

const externalServices = [
  { name: 'Cloudflare', role: 'Delivers the site and protects it from attacks. All requests pass through it.' },
  { name: 'Google Analytics and Google Tag Manager', role: 'Visit statistics. The tag is loaded through Cloudflare from this site\'s own address and stores or reads cookies only if you accept analytics.' },
  { name: 'Google Firebase', role: 'Sign-in and storage of account settings. Contacted only when you use an account.' },
  { name: 'Google Fonts', role: 'Delivers the font used on the site.' },
  { name: 'NOAA Space Weather Prediction Center', role: 'Source of space weather data and aurora forecast images, loaded directly by your browser.' },
  { name: 'NASA Solar Dynamics Observatory', role: 'Source of solar images. Our server fetches and caches them, so your browser does not contact NASA.' },
  { name: 'UNIS Kjell Henriksen Observatory and City of Hobart', role: 'Sources of live aurora camera images, loaded directly by your browser.' },
];

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <Box component="section" sx={{ mt: 4 }}>
    <Typography variant="h5" component="h2" gutterBottom>{title}</Typography>
    {children}
  </Box>
);

const Contact = () => <Link href={`mailto:${SITE_OPERATOR.email}`}>{SITE_OPERATOR.email}</Link>;

const PrivacyPolicy: React.FC = () => (
  <Paper sx={{ p: { xs: 2, md: 4 } }}>
    <Typography variant="h4" component="h1" gutterBottom>Privacy Policy</Typography>
    <Typography variant="body2" color="text.secondary">Last updated: {LAST_UPDATED}</Typography>

    <Section title="Who is responsible for your data">
      <Typography paragraph>
        The operator of this site and the controller of your personal data is{' '}
        {SITE_OPERATOR.name}, {SITE_OPERATOR.address}, {SITE_OPERATOR.taxId}. For anything related to your data,
        write to <Contact />.
      </Typography>
    </Section>

    <Section title="Using the dashboard without an account">
      <Typography paragraph>
        You can view the dashboard without an account and without giving us any personal data. As with any website,
        the server and the services listed below receive your IP address and basic browser information in order to
        deliver the pages. We use this only to run and secure the site (legitimate interest, Article 6(1)(f) GDPR).
      </Typography>
    </Section>

    <Section title="Accounts and alerts">
      <Typography paragraph>
        If you create an account, we process your e-mail address, your name, your password (handled by Google
        Firebase Authentication; we never see it), your alert settings and, if you add one, your profile picture.
        We use them to sign you in and to provide the alerts you asked for (performance of a contract,
        Article 6(1)(b) GDPR). If you turn on e-mail alerts, we send messages to your address when the Kp index
        reaches your threshold; you can turn them off at any time in the alert settings.
      </Typography>
      <Typography paragraph>
        We keep account data for as long as you have the account. To delete your account and its data, write
        to <Contact />.
      </Typography>
    </Section>

    <Section title="Cookies and data stored in your browser">
      <Typography paragraph>
        The dashboard itself works without cookies. This site sets analytics cookies only if you accept them in the
        cookie banner. Until then, and if you reject, the Google tag is told not to store or read any cookies or
        other identifiers on your device; it may still send Google basic, cookieless signals such as the page
        address and the time of the visit. Advertising storage and ad personalisation are always switched off.
      </Typography>
      <Typography paragraph>
        Analytics is based on your consent (Article 6(1)(a) GDPR). You can give or withdraw it at any time
        here:{' '}
        <Link component="button" type="button" onClick={openConsentSettings} sx={{ verticalAlign: 'baseline' }}>
          Cookie settings
        </Link>
        . Withdrawing consent stops further use of analytics cookies; cookies already saved can be removed in your
        browser settings. Everything else in the table below is needed for features you use and does not require
        consent.
      </Typography>
      <TableContainer>
        <Table size="small" aria-label="Data stored in your browser">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Where</TableCell>
              <TableCell>Purpose</TableCell>
              <TableCell>Kept</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {browserStorage.map(item => (
              <TableRow key={item.name}>
                <TableCell><code>{item.name}</code></TableCell>
                <TableCell>{item.where}</TableCell>
                <TableCell>{item.purpose}</TableCell>
                <TableCell>{item.kept}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>

    <Section title="External services">
      <Typography paragraph>
        Your browser connects to the services below, which therefore receive your IP address. Google and Cloudflare
        may process data outside the European Economic Area under the safeguards required by the GDPR.
      </Typography>
      <TableContainer>
        <Table size="small" aria-label="External services">
          <TableHead>
            <TableRow>
              <TableCell>Service</TableCell>
              <TableCell>What it does here</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {externalServices.map(service => (
              <TableRow key={service.name}>
                <TableCell>{service.name}</TableCell>
                <TableCell>{service.role}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>

    <Section title="Your rights">
      <Typography paragraph>
        You can ask us for access to your data, its correction, deletion, restriction of processing or a copy in a
        portable format, and you can object to processing based on legitimate interest. Write to <Contact />.
        You also have the right to lodge a complaint with the President of the Personal Data Protection Office
        (UODO), ul. Stawki 2, 00-193 Warsaw, Poland.
      </Typography>
    </Section>

    <Section title="Changes to this policy">
      <Typography paragraph>
        When the site changes how it handles data, we update this page and the date at the top.
      </Typography>
    </Section>
  </Paper>
);

export default PrivacyPolicy;