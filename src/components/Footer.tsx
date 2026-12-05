import React from 'react';
import { Box, Divider, Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { SITE_OPERATOR } from '../utils/siteInfo';
import { openConsentSettings } from '../utils/consent';

const Footer: React.FC = () => (
  <Box component="footer" sx={{ mt: 6, pb: 2 }}>
    <Divider sx={{ mb: 2 }} />
    <Typography variant="body2" color="text.secondary" paragraph>
      Data: <Link href="https://www.swpc.noaa.gov/" target="_blank" rel="noopener noreferrer">NOAA SWPC</Link>
      {' · '}
      Solar images: <Link href="https://sdo.gsfc.nasa.gov/" target="_blank" rel="noopener noreferrer">NASA SDO</Link>
      {' · '}
      Aurora cameras: UNIS Kjell Henriksen Observatory, City of Hobart.
      {' '}This dashboard is for information only and is not an official space weather forecast.
    </Typography>
    <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: 3, rowGap: 1 }}>
      <Typography variant="body2" color="text.secondary">
        © {new Date().getFullYear()} {SITE_OPERATOR.brand}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 3, rowGap: 1 }}>
        <Link component={RouterLink} to="/privacy" variant="body2">Privacy Policy</Link>
        <Link component="button" type="button" variant="body2" onClick={openConsentSettings}>Cookie settings</Link>
        <Link href={`mailto:${SITE_OPERATOR.email}`} variant="body2">{SITE_OPERATOR.email}</Link>
        <Link href={SITE_OPERATOR.website} variant="body2" target="_blank" rel="noopener noreferrer">webgrove.pl</Link>
      </Box>
    </Box>
  </Box>
);

export default Footer;