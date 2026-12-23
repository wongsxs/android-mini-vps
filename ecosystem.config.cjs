module.exports = {
  apps: [{
    name: "android-mini-vps",
    script: "./server.js",
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: "250M",
    env: { NODE_ENV: "production", PORT: 3000, HOST: "0.0.0.0" }
  }]
};
