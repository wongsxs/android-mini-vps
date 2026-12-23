# Android Mini VPS

Dashboard VPS-style ringan untuk Node.js di Android melalui Termux. UI klasik gelap, terinspirasi panel server game/VPS, bukan salinan panel tertentu.

## Fitur
- Status proses Node.js dan uptime
- Penggunaan RAM sistem dan RAM proses Node.js
- Perkiraan CPU load sistem
- Penggunaan filesystem tempat project berjalan
- Auto-refresh dashboard setiap 5 detik
- Tanpa dependency npm eksternal

## Kebutuhan
- Android dengan Termux
- Node.js 18+
- Jaringan Wi-Fi untuk akses dari perangkat lain

## Instalasi di Termux

```bash
pkg update -y
pkg install nodejs-lts git
```

Clone project:

```bash
git clone https://github.com/USERNAME/android-mini-vps.git
cd android-mini-vps
npm start
```

Buka di HP yang sama: `http://127.0.0.1:3000`

Untuk akses dari laptop pada Wi-Fi yang sama, cari IP lokal HP (misalnya lewat `ip addr`) lalu buka `http://IP-HP:3000`.

## Menjalankan dengan PM2

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 status
pm2 logs android-mini-vps
pm2 save
```

PM2 membantu mengelola proses Node.js, tetapi tidak menjamin Android tidak menghentikan proses. Atur battery usage Termux ke Unrestricted/No restrictions jika tersedia, cegah perangkat terlalu panas, dan pahami bahwa Android tetap dapat membatasi proses latar belakang.

## Catatan keamanan
- Dashboard versi awal ini **belum memiliki login/password**.
- Default bind `0.0.0.0` agar bisa dibuka dari perangkat lain di jaringan lokal.
- Gunakan hanya di jaringan tepercaya. Jangan expose port 3000 langsung ke internet.
- Jangan memasukkan data rahasia ke dashboard.
- Untuk akses internet jarak jauh, tambahkan autentikasi dan lapisan keamanan terlebih dahulu.

## Catatan metrik
CPU load adalah estimasi berbasis snapshot `os.cpus()` saat request; bukan pengukuran benchmark presisi. Storage menunjukkan filesystem tempat folder project berada. Ketersediaan metrik dapat berbeda antarversi Android/Termux.

## Struktur

```text
android-mini-vps/
├── public/
│   └── index.html
├── server.js
├── package.json
├── ecosystem.config.cjs
├── termux-install.sh
├── .gitignore
└── README.md
```
