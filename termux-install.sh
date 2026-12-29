#!/data/data/com.termux/usr/bin/bash
set -e
pkg update -y && pkg upgrade -y -o Dpkg::Options::="--force-confnew"
pkg install -y nodejs-lts git
npm install -g pm2
echo
echo "YuuConsole dependencies installed."
echo "Run locally:"
echo "  npm start"
echo "Run with 5-digit PIN (recommended for Cloudflare Tunnel):"
echo "  DASHBOARD_PIN=12345 npm start"
echo "Or keep alive 24/7 with PM2:"
echo "  pm2 start ecosystem.config.cjs"
echo "  pm2 save"
