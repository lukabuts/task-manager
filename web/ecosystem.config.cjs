module.exports = {
  apps: [
    {
      name: "organizer-web",
      cwd: "/var/www/task-manager/web",
      script: "/var/www/task-manager/web/node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3010",
      interpreter: "/home/luka/.nvm/versions/node/v24.14.0/bin/node",
      exec_mode: "fork",
      instances: 1,
      env: {
        NODE_ENV: "production",
        PORT: "3010",
        LARAVEL_API_URL: "http://127.0.0.1:8001",
        NEXT_PUBLIC_APP_URL: "https://task-manager.lukabuts.site",
      },
      autorestart: true,
      max_memory_restart: "512M",
    },
  ],
};
