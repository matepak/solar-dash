import React, { useEffect, useState } from 'react';
import { Box, Button, Link, Paper, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { OPEN_CONSENT_EVENT, readConsent, saveConsent } from '../utils/consent';

const CookieConsent: React.FC = () => {
  const [choice, setChoice] = useState<boolean | null>(() => readConsent());
  const [open, setOpen] = useState(() => readConsent() === null);

  useEffect(() => {
    const reopen = () => {
      setChoice(readConsent());
      setOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  if (!open) {
    return null;
  }

  const choose = (analytics: boolean) => {
    saveConsent(analytics);
    setChoice(analytics);
    setOpen(false);
  };

  return (
    <Paper
      role="dialog"
      aria-label="Cookie consent"
      elevation={8}
      sx={{
        position: 'fixed',
        bottom: { xs: 8, sm: 16 },
        right: { xs: 8, sm: 16 },
        left: { xs: 8, sm: 'auto' },
        maxWidth: { sm: 440 },
        p: 2,
        zIndex: theme => theme.zIndex.snackbar,
      }}
    >
      <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 'bold' }} gutterBottom>
        Analytics cookies
      </Typography>
      <Typography variant="body2" paragraph>
        The dashboard works without cookies. If you agree, we use Google Analytics to count visits and see which
        parts of the site are used. You can change your mind at any time under Cookie settings. See the{' '}
        <Link component={RouterLink} to="/privacy">Privacy Policy</Link>.
      </Typography>
      {choice !== null && (
        <Typography variant="body2" color="text.secondary" paragraph>
          {choice ? 'You currently allow analytics.' : 'You currently do not allow analytics.'}
        </Typography>
      )}
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Button variant="contained" fullWidth onClick={() => choose(false)}>Reject</Button>
        <Button variant="contained" fullWidth onClick={() => choose(true)}>Accept analytics</Button>
      </Box>
    </Paper>
  );
};

export default CookieConsent;
