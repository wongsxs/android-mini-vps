# Android Mini VPS

Dashboard VPS-style ringan untuk Node.js di Android melalui Termux. UI klasik gelap, terinspirasi panel server game/VPS, bukan salinan panel tertentu.

## Fitur
- Status proses Node.js dan uptime
- Penggunaan RAM sistem dan RAM proses Node.js
# Android Mini VPS

Dashboard ringan bergaya VPS untuk memantau Node.js yang berjalan di Android melalui Termux. Menampilkan status proses, uptime, memori, estimasi CPU, dan storage.

## Persyaratan

- Android dengan Termux terbaru (disarankan dari F-Droid atau GitHub resmi Termux).
- Node.js 18 atau lebih baru.
- Koneksi internet untuk clone repository atau memakai Cloudflare Tunnel.

## Instalasi dan menjalankan di Termux

```bash
pkg update -y && pkg upgrade -y
pkg install -y git nodejs-lts
git clone https://github.com/wongsxs/android-mini-vps.git
cd android-mini-vps
npm start
```

Buka browser di perangkat yang sama: <http://127.0.0.1:3000>. Biarkan sesi Termux yang menjalankan server tetap aktif. Tekan `Ctrl+C` untuk menghentikannya.

### Login dashboard

Dashboard meminta PIN numerik 5 digit dari environment. PIN pendek lebih mudah ditebak daripada password panjang, jadi batasi akses publik dan jangan bagikan URL tunnel sembarangan. Atur PIN saat menjalankan server:

```bash
read -r -s -p 'Buat PIN dashboard (5 digit): ' DASHBOARD_PIN; printf '\n'
export DASHBOARD_PIN
npm start
```

PIN tidak ditampilkan saat diketik. Cookie sesi berlaku hingga 12 jam; logout akan menghapus sesi browser. Login dibatasi lima kegagalan per alamat klien dalam jangka 15 menit.

### Upload website statis

Login ke dashboard, isi nama website, lalu unggah ZIP maksimal 25 MB. ZIP harus memiliki `index.html` di root atau di dalam satu folder tingkat atas. File ditayangkan di `/sites/NAMA/`. Hanya website statis yang didukung; file Node.js tidak dijalankan. ZIP yang diunggah menggantikan website dengan nama yang sama.

Alternatif: unduh repository sebagai ZIP dari GitHub, ekstrak, lalu jalankan `npm start` dari folder project.

## Publikasi sementara dengan Cloudflare Quick Tunnel

Quick Tunnel meneruskan koneksi publik HTTPS ke server lokal tanpa membuka port router. Server Node.js harus sudah berjalan pada port 3000.

1. Buka sesi Termux kedua; jangan hentikan sesi yang menjalankan `npm start`.
2. Pasang `cloudflared` jika tersedia untuk instalasi Termux Anda:

	```bash
	pkg install cloudflared
	```

3. Jalankan tunnel:

	```bash
	cloudflared tunnel --url http://127.0.0.1:3000
	```

4. Buka URL `https://....trycloudflare.com` yang ditampilkan. Biarkan sesi tunnel tetap aktif. Tekan `Ctrl+C` untuk menutupnya.

Quick Tunnel tidak memerlukan domain, tetapi URL-nya sementara dan biasanya berubah saat tunnel dibuat ulang. Untuk URL tetap dan penggunaan lebih permanen, siapkan named tunnel melalui akun Cloudflare dan domain yang dikelola Cloudflare; langkah tersebut memerlukan konfigurasi tambahan.

Jika `pkg install cloudflared` tidak menemukan paket, ketersediaan dapat berbeda menurut repository/arsitektur Termux. Periksa dokumentasi Cloudflare dan Termux untuk metode pemasangan yang sesuai perangkat; jangan memasang binary dari sumber yang tidak dipercaya.

## Menjalankan dengan PM2 (opsional)

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 status
pm2 logs android-mini-vps
pm2 save
```

PM2 mengelola proses Node.js, tetapi tidak mencegah Android menghentikan proses latar belakang. Jika tersedia, atur penggunaan baterai Termux ke *Unrestricted* dan cegah perangkat terlalu panas. Cloudflare Tunnel juga harus berjalan agar URL publik tetap tersedia; kelola tunnel sebagai proses terpisah.

## Keamanan

- Dashboard ini **tidak memiliki login atau password**. Siapa pun yang memiliki URL publik dapat melihat informasi yang ditampilkan, termasuk metrik perangkat dan hostname.
- Versi sekarang meminta login dashboard. Gunakan password panjang dan unik; layanan tetap terekspos melalui Quick Tunnel dan implementasi ini tidak menggantikan perlindungan produksi.
- Quick Tunnel membuat layanan dapat diakses dari internet. Gunakan hanya bila memahami risikonya dan hentikan tunnel saat tidak diperlukan.
- Jangan tampilkan atau masukkan data rahasia. Jangan gunakan dashboard ini untuk mengelola informasi sensitif.
- Jangan mengekspos port 3000 langsung ke internet. Untuk akses publik yang lebih aman, tambahkan autentikasi dan kontrol akses (misalnya Cloudflare Access) sebelum membagikan layanan.

## Catatan metrik dan troubleshooting

- CPU merupakan estimasi berdasarkan snapshot `os.cpus()`, bukan pengukuran benchmark presisi.
- Storage menunjukkan filesystem tempat folder project berada. Metrik yang tersedia bisa berbeda antarperangkat dan versi Android/Termux.
- Jika halaman tidak terbuka, pastikan server masih berjalan dan coba <http://127.0.0.1:3000> terlebih dahulu.
- Jika tunnel tidak dapat tersambung, pastikan server aktif di port 3000, lalu jalankan kembali perintah tunnel pada sesi kedua.
- Untuk menghentikan PM2: `pm2 stop android-mini-vps`.

## Struktur project

```text
android-mini-vps/
├── public/index.html
├── server.js
├── package.json
├── ecosystem.config.cjs
├── termux-install.sh
├── .gitignore
└── README.md
```
