#!/data/data/com.termux/files/usr/bin/bash
set -e
pkg update -y
pkg install -y nodejs-lts git
npm install -g pm2
echo
echo "Dependencies installed."
echo "Next: cd to this project folder, then run:"
echo "  npm start"
echo "Or use PM2:"
echo "  pm2 start ecosystem.config.cjs"
echo "  pm2 save"
