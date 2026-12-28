# FirstPlay Web Service & Web App

Aplikasi pemesanan ruangan dan layanan tontonan **FirstPlay** (Backend REST API + Web UI) yang dibangun sesuai dokumen **SRS FirstPlay** dan **Pedoman Project Akhir Pengembangan Web Service**.

- **Live Website**: https://0213-first-play-pws.vercel.app
- **Swagger UI (API Docs)**: https://0213-first-play-pws.vercel.app/api-docs
- **Repository**: https://github.com/MuhammadChoirulRizal/0213_FirstPlay_PWS

---

## Teknologi yang Digunakan
- **Backend**: Node.js, Express.js
- **Database & ORM**: PostgreSQL (Supabase Cloud), Sequelize ORM
- **Keamanan**: JWT (Access Token 15m & Refresh Token 7d), `bcrypt`, Role-Based Authorization (`ADMIN` & `CUSTOMER`)
- **File Upload**: Multer
- **Dokumentasi API**: Swagger / OpenAPI 3.0 (`/api-docs`)
- **Deployment**: Vercel (`vercel.json`)

---

## Progress Mingguan
- **Minggu 1 — Inisialisasi & Struktur Project**: Setup Node.js, Express.js, konfigurasi `.env`, `config/db.js`, dan struktur modular (`config/`, `models/`, `controller/`, `middleware/`, `routes/`).
- **Minggu 2 — Database & Relasi (Sequelize ORM)**: Implementasi 4 entitas utama (`Users`, `Categories`, `Movies`, `Bookings`) beserta relasi `1-to-N` dan kolom dinamis `metadata` (`JSONB`).
- **Minggu 3 — Autentikasi & Keamanan (JWT + RBAC)**: Implementasi Register, Login, Refresh Token rotation, Logout, hashing password `bcrypt`, serta middleware `authenticateToken` dan `authorizeRoles`.
- **Minggu 4 — Fitur CRUDS Lengkap**: Implementasi 5 fitur CRUDS (Autentikasi/Akun, Users, Categories, Movies, Bookings) serta Papan Jadwal matriks ruangan × slot 30 menit (`10.00–03.00`, mendukung lintas tengah malam) dan validasi bentrok slot.
- **Minggu 5 — Swagger UI, Web UI & File Upload**: Integrasi dokumentasi OpenAPI `/api-docs`, upload poster dengan Multer, dan antarmuka Web FirstPlay (`public/`).
- **Minggu 6 — Deployment & Pengujian**: Deployment ke Vercel, integrasi PostgreSQL Cloud (Supabase), auto-seed data awal, serta pengujian endpoint (`npm test`).

---

## Fitur Utama (5 CRUDS + Papan Jadwal)
1. **Autentikasi & Manajemen Akun (CRUDS)**: Register, Login, Refresh Token, Logout, Lihat/Ubah Profil & Password, Soft Delete akun.
2. **Manajemen Users (CRUDS — Admin)**: Tambah, lihat, cari real-time (`?q=`), ubah role/status/metadata, nonaktifkan user.
3. **Manajemen Categories (CRUDS)**: Kategori ruangan/layanan, kapasitas, tarif per kursi, serta field dinamis `metadata` (`fasilitas`, `aturan_rokok`, `daftar_ruangan`).
4. **Manajemen Movies (CRUDS)**: Katalog layanan tontonan, upload poster (Multer), pencarian judul/sinopsis, dan filter kategori.
5. **Papan Jadwal & Manajemen Bookings (CRUDS)**: Matriks ruangan × slot 30 menit (`10.00–03.00`), pencegahan double booking, kalkulasi harga otomatis di server, konfirmasi & pembayaran oleh Admin.

---

## Cara Demo & Penggunaan API (Swagger UI)
1. Buka **Swagger UI**: `https://0213-first-play-pws.vercel.app/api-docs`.
2. **Login** melalui endpoint `POST /api/auth/login`:
   - Akun Admin: `admin@firstplay.id` / `admin123`
   - Akun Customer: `customer@firstplay.id` / `customer123`
3. Salin `accessToken` dari response JSON.
4. Klik tombol **Authorize** (ikon gembok di kanan atas Swagger) → masukkan `accessToken` → klik **Authorize** → **Close**.
5. Uji endpoint CRUDS:
   - `GET /api/schedule?tanggal=2026-12-28` — melihat papan jadwal ruangan.
   - `GET /api/movies` & `GET /api/categories` — melihat katalog film dan kategori.
   - `POST /api/bookings` — membuat pemesanan ruangan baru.
   - `GET /api/bookings` & `PUT /api/bookings/{id}` — melihat riwayat dan konfirmasi booking (Admin).

---

## Menjalankan Secara Lokal
```bash
npm install
npm start
```
Buka `http://localhost:3000` untuk Web UI dan `http://localhost:3000/api-docs` untuk Swagger UI.
