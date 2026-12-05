// Development only (used by `npm start`): mirrors the /sdo/ image proxy that nginx provides in production.
const https = require('https');
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  app.use(
    '/sdo',
    createProxyMiddleware({
      target: 'https://sdo.gsfc.nasa.gov',
      changeOrigin: true,
      pathRewrite: { '^/sdo': '/assets/img/latest' },
      // Node gives each address family only 250 ms to connect by default and then reports ETIMEDOUT;
      // NASA often needs longer, so connect over IPv4 without that race.
      agent: new https.Agent({ family: 4, autoSelectFamily: false }),
    })
  );
};
