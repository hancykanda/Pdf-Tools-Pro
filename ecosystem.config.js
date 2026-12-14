// PM2 process definition for the ZevPdf web app.
// Start/refresh with:  pm2 start ecosystem.config.js --only zevpdf
// Persist for reboot:  pm2 save
module.exports = {
  apps: [
    {
      name: 'zevpdf',
      cwd: '/www/wwwroot/zevpdf.com',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3001',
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
      },
    },
  ],
};