# Infrastruktur Docker — Texas Holdem Tour (Tugas Besar SJK)

Pengganti XAMPP/Laragon menggunakan **Nginx + Node.js/Express v5 (Vue 3 dist) + MySQL 8.4 + Nagios Core**.

## Arsitektur

```text
Browser / Penguji
       │  HTTP :80
       ▼
  [web: nginx:alpine]  ──reverse proxy──▶  [app: node:22-alpine :3000]
                                                   │  TCP :3306
                                                   ▼
                                            [db: mysql:8.4 + volume]

  [nagios: jasonrivers/nagios :8088 (localhost only)]
       ├── web-nginx   (TCP 80, /nginx-health, /, /api/health via proxy)
       ├── app-express (TCP 3000, /api/health JSON "status":"ok")
       └── db-mysql    (TCP 3306)
```

> **Catatan slide Chapter 21:** nama image Docker Hub yang benar adalah `jasonrivers/nagios` (pakai huruf `s`, bukan `jasonriver/nagios`), dan path config adalah `/opt/nagios/etc/` (bukan `/opt/nagios/etc/s`).

## Setup Awal (Sekali)

1. Salin template environment (kalau belum ada `.env.docker`):
   ```powershell
   Copy-Item .env.docker.example .env.docker
   ```
   Lalu isi password kuat di `.env.docker`. **Jangan commit `.env.docker`!**

2. Build image aplikasi dan jalankan seluruh stack:
   ```powershell
   docker build -t texas-holdem-sjk-app:latest .
   docker compose --env-file .env.docker up -d --no-build
   ```
   *(Catatan: `docker build` + `--no-build` dipakai karena Docker Compose v5.6.0 di Windows bisa meminta flag `--allow=fs.read=Dockerfile` saat build via bake.)*

3. Cek status container:
   ```powershell
   docker compose --env-file .env.docker ps
   ```

## Alamat Akses

- **Website**: `http://localhost`
- **API Health**: `http://localhost/api/health`
- **phpMyAdmin (DB GUI)**: `http://localhost:8085` (login pakai `DB_USER` & `DB_PASSWORD` di `.env.docker`)
- **Nagios Dashboard**: `http://localhost:8088` (login pakai `NAGIOSADMIN_USER` & `NAGIOSADMIN_PASSWORD` di `.env.docker`)

## Pembayaran QRIS via Xendit Sandbox

Sebelum Travel Pass & E-Kupon diterbitkan, wisatawan membayar melalui **Xendit QR Codes API (QRIS Dinamis)**. Isi variabel berikut di `.env.docker` lalu restart container `app`:

```env
XENDIT_SECRET_KEY=xnd_development_...
XENDIT_CALLBACK_TOKEN=...
```

- **Mode otomatis tanpa tombol sukses di UI**: setelah wisatawan memesan paket, kode QRIS tampil dan sistem otomatis mengecek status pembayaran ke Xendit setiap 3 detik. Travel Pass & E-Kupon baru terbit begitu Xendit melaporkan `SUCCEEDED`.
- **Simulasi eksternal Mode Tes (saat `XENDIT_SECRET_KEY` diawali `xnd_development_`)**: picu pembayaran dari dashboard Xendit Mode Tes atau API resmi `POST https://api.xendit.co/qr_codes/<qr_id>/payments/simulate` (atau endpoint internal terproteksi `POST /api/bookings/:code/payment/simulate`, diblokir `403` untuk key live).
- **Webhook Xendit (opsional bila pakai tunnel/domain publik)**: arahkan QR Code callback ke `POST https://<domain>/api/payments/xendit/webhook` dengan verification token yang sama dengan `XENDIT_CALLBACK_TOKEN`.
- **Terapkan perubahan `.env.docker`**:
  ```powershell
  docker compose --env-file .env.docker up -d --no-deps --no-build app
  docker exec texas-web nginx -s reload
  ```

## Alur Kerja Sehari-hari

- **Update foto/aset (`public/assets/`)**: otomatis langsung tampil tanpa rebuild berkat bind mount `./public/assets:/app/public/assets:ro` — cukup `Ctrl+Shift+R` di browser.
- **Rebuild cepat setelah update kode Vue/Express** (data MySQL tetap aman):
  ```powershell
  docker build -t texas-holdem-sjk-app:latest .
  docker compose --env-file .env.docker up -d --no-deps --no-build app
  docker exec texas-web nginx -s reload
  ```
- **Lihat log web server / app / db / nagios**:
  ```powershell
  docker compose --env-file .env.docker logs -f web app
  ```
- **Validasi konfigurasi Nginx & Nagios**:
  ```powershell
  docker exec texas-web nginx -t
  docker exec texas-nagios /opt/nagios/bin/nagios -v /opt/nagios/etc/nagios.cfg
  ```
- **Hentikan stack (data tetap tersimpan)**:
  ```powershell
  docker compose --env-file .env.docker down
  ```
- **Reset database dari nol (`schema.sql` + `seed.sql` ulang)** *(HATI-HATI: menghapus data transaksi di volume!)*:
  ```powershell
  docker compose --env-file .env.docker down -v
  docker compose --env-file .env.docker up -d --build
  ```

## Demo Controlled Failure & Recovery (untuk Nagios)

1. Hentikan container DB saja:
   ```powershell
   docker stop texas-db
   ```
   Amati di Nagios (`Hosts` & `Services`): `db-mysql` menjadi `DOWN` / `CRITICAL`, dan check `API Health via Proxy` & `Express API Health` ikut menjadi `CRITICAL`, sementara `Nginx HTTP Port 80` tetap `OK`.
2. Pulihkan:
   ```powershell
   docker start texas-db
   ```
   Tunggu siklus check (~1–2 menit) atau klik **Re-schedule the next check** di UI Nagios hingga kembali `OK`.

## Migrasi Data dari Laragon (Opsional)

Jika ada akun/booking di MySQL Laragon yang belum ada di `src/db/seed.sql`, backup dulu saat Laragon menyala:
```powershell
& "D:\laragon\bin\mysql\mysql-8.4.3-winx64\bin\mysqldump.exe" -u root texas_holdem_tour > backup-laragon.sql
```
*(Jangan commit file backup SQL jika berisi data pribadi.)*
