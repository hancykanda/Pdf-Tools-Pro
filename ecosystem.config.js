// PM2 process definition for the ZevPdf web app.
// Start/refresh with:  pm2 start ecosystem.config.js --only zevpdf
// Persist for reboot:  pm2 save
// `output: "standalone"` is enabled in next.config.ts, so production must run
// `.next/standalone/server.js` (not `next start`), with static assets copied
// into `.next/standalone/.next/static` and `public` into `.next/standalone/public`.
module.exports = {
  apps: [
    {
      name: 'zevpdf',
      cwd: '/www/wwwroot/zevpdf.com/.next-live-build2/standalone',
      script: 'server.js',
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      max_restarts: 20,
      restart_delay: 3000,
      max_memory_restart: '900M',
      kill_timeout: 8000,
      time: true,
      env: {
        NODE_ENV: 'production',
        PORT: '3001',
        HOSTNAME: '127.0.0.1',
      },
    },
  ],
};
