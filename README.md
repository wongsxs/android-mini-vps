# YuuConsole · Android Mini VPS (Dr Wahyu Lab Edition)

Dashboard monitoring server & hosting website statis ringan untuk **Android Termux (Node.js)**. Mengubah HP Android bekas menjadi server mini 24 jam dengan konsumsi listrik rendah, tanpa sewa VPS bulanan.

## Fitur Utama

- **Telemetry Real-Time (Polling 5 Detik):** Memantau Uptime proses Node.js, Uptime OS, Memory, CPU Load, Storage, LAN IP, dan versi Node.js.
- **Grafik Tren 2 Menit (Sparkline):** Grafik garis langsung pada kartu Memory & CPU dari 24 sampel terakhir, lengkap dengan indikator beban (Emerald `< 75%`, Amber `75–89%`, Merah `>= 90%`) dan tombol **Jeda Live / Refresh**.
- **Deploy Website Statis (ZIP):** Unggah atau *drag-and-drop* arsip `.zip` (maksimal 25 MB, berisi `index.html`), langsung online di `/sites/<nama>/` lengkap dengan hitungan file, **Salin URL**, dan tombol **Hapus**.
- **Keamanan PIN 5 Digit (Opsional):** Aktifkan `DASHBOARD_PIN` sebelum menjalankan server bila ingin mengekspos dashboard ke internet lewat Cloudflare Tunnel.

## Persyaratan di Android

- **Termux versi terbaru dari [F-Droid](https://f-droid.org/packages/com.termux/)** *(jangan pakai versi Play Store karena sudah tidak diperbarui).*
- Koneksi internet untuk mengunduh paket Node.js, Git, dan Cloudflare Tunnel.

---

## Tutorial Lengkap Menjalankan di Termux (Terbaru)

### Langkah 1: Install Node.js & Git di Termux

Buka aplikasi Termux dari F-Droid, lalu jalankan perintah ini satu per satu (atau sekaligus):

```bash
pkg update -y && pkg upgrade -y -o Dpkg::Options::="--force-confnew"
pkg install -y git nodejs-lts
```

### Langkah 2: Clone Repo Terbaru & Jalankan YuuConsole

```bash
git clone https://github.com/wongsxs/android-mini-vps.git
cd android-mini-vps
npm start
```

Atau jika ingin menjalankan sambil langsung mengaktifkan **PIN login 5 digit** (wajib jika akan di-online-kan lewat Cloudflare Tunnel):

```bash
DASHBOARD_PIN=12345 npm start
```
*(Ganti `12345` dengan PIN 5 angka pilihanmu.)*

### Langkah 3: Buka Dashboard

- **Di HP yang sama:** buka browser ke <http://127.0.0.1:3000>
- **Di laptop/HP lain dalam satu Wi-Fi:** lihat bagian **`LAN:`** di Host Strip paling atas pada YuuConsole (misal `http://192.168.1.15:3000`).

---

## Agar Tetap Hidup 24 Jam di Background (PM2 + Anti Kill Android)

Supaya server tidak mati saat layar HP dikunci atau aplikasi Termux tertutup:

1. **Install & jalankan lewat PM2:**
   ```bash
   npm install -g pm2
   pm2 start ecosystem.config.cjs
   pm2 save
   ```
   *(Jika ingin pakai PIN bersama PM2: `DASHBOARD_PIN=12345 pm2 start ecosystem.config.cjs --update-env`)*
2. **Aktifkan Wake Lock di Termux:** tarik panel notifikasi Android → di notifikasi Termux klik **`Acquire wakelock`** (atau jalankan `termux-wake-lock` sekali).
3. **Matikan Pembatasan Baterai Android:** buka **Settings → Apps → Termux → Battery → Unrestricted / Don't optimize**.
4. **Cek status & hentikan kapan saja:**
   ```bash
   pm2 status
   pm2 logs android-mini-vps
   pm2 stop android-mini-vps
   ```

---

## Online-kan ke Internet Gratis (Cloudflare Quick Tunnel HTTPS)

Untuk mengakses dashboard atau website statis `/sites/<nama>/` dari luar jaringan rumah tanpa setting router:

1. **Pastikan `DASHBOARD_PIN` sudah aktif** sebelum membuka akses publik.
2. Buka tab sesi Termux baru (geser dari tepi kiri layar → **New session**), lalu install & jalankan `cloudflared`:
   ```bash
   pkg install -y cloudflared
   cloudflared tunnel --url http://127.0.0.1:3000
   ```
3. Salin link **`https://....trycloudflare.com`** yang muncul di terminal dan buka dari browser mana saja.
   *(Quick Tunnel bersifat sementara. Untuk domain permanen seperti `.my.id` atau `.com`, gunakan Named Tunnel dari dashboard Cloudflare Zero Trust).*

---

## Keamanan & Catatan Penggunaan

- **Mode Tanpa PIN (`npm start`):** Aman hanya untuk pemakaian lokal di HP/Wi-Fi rumah sendiri. Jangan bagikan URL tunnel publik tanpa menyalakan `DASHBOARD_PIN`.
- **Mode Dengan PIN (`DASHBOARD_PIN=xxxxx`):** Melindungi akses dashboard dan API upload/hapus website; login dibatasi maksimal 5 kali percobaan gagal tiap 15 menit per IP.
- **Website Statis Saja:** Fitur upload ZIP hanya menayangkan file HTML/CSS/JS/gambar statis di `/sites/<nama>/` dengan header CSP *sandbox* untuk mencegah penyalahgunaan di origin dashboard.
- **Catatan Metrik:** Nilai CPU load di Termux bergantung pada izin kernel Android dan `os.cpus()`, dan kapasitas storage membaca filesystem tempat folder proyek berada.

## Struktur Project

```text
android-mini-vps/
├── public/
│   ├── index.html       # Dashboard YuuConsole (Dr Wahyu Lab Edition)
│   └── login.html       # Halaman login PIN 5 digit
├── server.js            # HTTP server & REST API (stats, upload ZIP, delete site)
├── package.json
├── ecosystem.config.cjs # Konfigurasi PM2 24 jam
├── termux-install.sh    # Skrip instalasi dependensi Termux
├── .gitignore
└── README.md
```
