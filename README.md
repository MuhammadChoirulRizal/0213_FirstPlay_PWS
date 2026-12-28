# FirstPlay Web Service & Web App

Aplikasi pemesanan ruangan dan layanan tontonan **FirstPlay** (Backend REST API + Web UI) yang dibangun sesuai dokumen SRS FirstPlay dan Pedoman Project Akhir Pengembangan Web Service.

## Fitur Utama (5 CRUDS + Papan Jadwal)
1. **Autentikasi & Manajemen Akun (CRUDS)**: Register, Login, JWT Access Token (15m) & Refresh Token (7d) dengan rotasi, Logout, Lihat/Ubah Profil & Password, Soft Delete akun.
2. **Manajemen Users (CRUDS - Admin)**: Tambah, lihat, cari real-time, ubah role/status/metadata, nonaktifkan user.
3. **Manajemen Categories (CRUDS)**: Kategori ruangan/layanan, kapasitas, tarif per kursi, serta field dinamis `metadata` (fasilitas, aturan rokok, daftar ruangan).
4. **Manajemen Movies (CRUDS)**: Katalog layanan tontonan, upload poster (Multer), pencarian judul/sinopsis, dan filter kategori.
5. **Papan Jadwal & Manajemen Bookings (CRUDS)**: Matriks ruangan × slot 30 menit (10.00–03.00 melintasi tengah malam), pencegahan double booking, kalkulasi harga otomatis di server, konfirmasi & pembayaran oleh Admin.

## Cara Menjalankan
1. Salin `.env.example` menjadi `.env` dan isi `DATABASE_URL` (PostgreSQL / Supabase) serta `JWT_SECRET`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Jalankan server:
   ```bash
   npm start
   ```
4. Akses:
   - **Web App**: `http://localhost:3000`
   - **Swagger UI**: `http://localhost:3000/api-docs`
