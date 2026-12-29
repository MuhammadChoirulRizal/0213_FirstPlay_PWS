function buildOpenApiSpec(serverUrl = "") {
  const jsonBody = (schema) => ({
    required: true,
    content: { "application/json": { schema } },
  });

  return {
    openapi: "3.0.3",
    info: {
      title: "FirstPlay REST API",
      version: "1.0.0",
      description:
        "Dokumentasi REST API FirstPlay: Aplikasi Pemesanan Ruangan dan Layanan Tontonan (Node.js, Express, Sequelize, PostgreSQL, JWT).",
    },
    servers: serverUrl ? [{ url: serverUrl }] : [{ url: "/" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
    },
    paths: {
      "/api/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Register akun Customer baru",
          requestBody: jsonBody({
            type: "object",
            required: ["nama", "email", "password"],
            properties: {
              nama: { type: "string", example: "Rizal" },
              email: { type: "string", example: "rizal@firstplay.id" },
              password: { type: "string", example: "secret123" },
              no_telepon: { type: "string", example: "081234567890" },
            },
          }),
          responses: { 201: { description: "Registrasi berhasil" }, 409: { description: "Email sudah terdaftar" } },
        },
      },
      "/api/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Login dan dapatkan Access Token + Refresh Token",
          requestBody: jsonBody({
            type: "object",
            required: ["email", "password"],
            properties: {
              email: { type: "string", example: "admin@firstplay.id" },
              password: { type: "string", example: "admin123" },
            },
          }),
          responses: { 200: { description: "Login berhasil" }, 401: { description: "Kredensial salah" } },
        },
      },
      "/api/auth/refresh": {
        post: {
          tags: ["Auth"],
          summary: "Perbarui Access Token menggunakan Refresh Token",
          requestBody: jsonBody({
            type: "object",
            required: ["refreshToken"],
            properties: { refreshToken: { type: "string" } },
          }),
          responses: { 200: { description: "Token diperbarui" } },
        },
      },
      "/api/auth/logout": {
        post: {
          tags: ["Auth"],
          summary: "Logout dan cabut Refresh Token",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Logout berhasil" } },
        },
      },
      "/api/users/me": {
        get: { tags: ["Akun"], summary: "Lihat profil sendiri", security: [{ bearerAuth: [] }], responses: { 200: { description: "OK" } } },
        put: {
          tags: ["Akun"],
          summary: "Perbarui profil / ganti password",
          security: [{ bearerAuth: [] }],
          requestBody: jsonBody({
            type: "object",
            properties: {
              nama: { type: "string", example: "Rizal Baru" },
              no_telepon: { type: "string", example: "081234567890" },
              password_lama: { type: "string", example: "secret123" },
              password_baru: { type: "string", example: "secret456" },
            },
          }),
          responses: { 200: { description: "OK" } },
        },
        delete: { tags: ["Akun"], summary: "Soft delete akun sendiri", security: [{ bearerAuth: [] }], responses: { 200: { description: "OK" } } },
      },
      "/api/users": {
        get: {
          tags: ["Users (Admin)"],
          summary: "Daftar & cari users",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "q", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "OK" } },
        },
        post: {
          tags: ["Users (Admin)"],
          summary: "Tambah user baru",
          security: [{ bearerAuth: [] }],
          requestBody: jsonBody({
            type: "object",
            required: ["nama", "email", "password", "role"],
            properties: {
              nama: { type: "string", example: "Staff Baru" },
              email: { type: "string", example: "staff@firstplay.id" },
              password: { type: "string", example: "secret123" },
              no_telepon: { type: "string", example: "081234567890" },
              role: { type: "string", enum: ["ADMIN", "CUSTOMER"], example: "CUSTOMER" },
            },
          }),
          responses: { 201: { description: "Created" } },
        },
      },
      "/api/users/{id}": {
        get: { tags: ["Users (Admin)"], summary: "Detail user", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        put: {
          tags: ["Users (Admin)"],
          summary: "Update user",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: jsonBody({
            type: "object",
            properties: {
              nama: { type: "string", example: "Nama Update" },
              role: { type: "string", enum: ["ADMIN", "CUSTOMER"] },
              status_akun: { type: "string", enum: ["AKTIF", "NONAKTIF"] },
            },
          }),
          responses: { 200: { description: "OK" } },
        },
        delete: { tags: ["Users (Admin)"], summary: "Nonaktifkan user", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
      },
      "/api/categories": {
        get: {
          tags: ["Categories"],
          summary: "Daftar & cari kategori ruangan",
          parameters: [{ name: "q", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "OK" } },
        },
        post: {
          tags: ["Categories"],
          summary: "Tambah kategori ruangan (Admin)",
          security: [{ bearerAuth: [] }],
          requestBody: jsonBody({
            type: "object",
            required: ["nama", "kapasitas", "harga_per_kursi"],
            properties: {
              nama: { type: "string", example: "VIP 1" },
              deskripsi: { type: "string", example: "Ruangan VIP dengan Netflix & YouTube" },
              kapasitas: { type: "integer", example: 6 },
              harga_per_kursi: { type: "integer", example: 50000 },
              metadata: { type: "object", example: { fasilitas: ["Netflix", "YouTube"], aturan_rokok: "VAPE ONLY" } },
            },
          }),
          responses: { 201: { description: "Created" } },
        },
      },
      "/api/categories/{id}": {
        get: { tags: ["Categories"], summary: "Detail kategori", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        put: {
          tags: ["Categories"],
          summary: "Update kategori (Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: jsonBody({
            type: "object",
            properties: {
              nama: { type: "string", example: "VIP 1 Updated" },
              kapasitas: { type: "integer", example: 8 },
              harga_per_kursi: { type: "integer", example: 60000 },
            },
          }),
          responses: { 200: { description: "OK" } },
        },
        delete: { tags: ["Categories"], summary: "Hapus kategori (Admin)", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
      },
      "/api/movies": {
        get: {
          tags: ["Movies"],
          summary: "Katalog & cari film",
          parameters: [
            { name: "q", in: "query", schema: { type: "string" } },
            { name: "id_category", in: "query", schema: { type: "string" } },
          ],
          responses: { 200: { description: "OK" } },
        },
        post: {
          tags: ["Movies"],
          summary: "Tambah film (Admin)",
          security: [{ bearerAuth: [] }],
          requestBody: jsonBody({
            type: "object",
            required: ["judul", "durasi_menit", "id_category"],
            properties: {
              judul: { type: "string", example: "Interstellar" },
              sinopsis: { type: "string", example: "Perjalanan luar angkasa." },
              durasi_menit: { type: "integer", example: 169 },
              id_category: { type: "string", example: "UUID_CATEGORY" },
              rating_usia: { type: "string", example: "13+" },
              poster_url: { type: "string", example: "https://example.com/poster.jpg" },
              status_tayang: { type: "string", enum: ["AKTIF", "NONAKTIF"], example: "AKTIF" },
            },
          }),
          responses: { 201: { description: "Created" } },
        },
      },
      "/api/movies/{id}": {
        get: { tags: ["Movies"], summary: "Detail film", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        put: {
          tags: ["Movies"],
          summary: "Update film (Admin)",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: jsonBody({
            type: "object",
            properties: {
              judul: { type: "string", example: "Interstellar (Director Cut)" },
              status_tayang: { type: "string", enum: ["AKTIF", "NONAKTIF"] },
            },
          }),
          responses: { 200: { description: "OK" } },
        },
        delete: { tags: ["Movies"], summary: "Hapus film (Admin)", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
      },
      "/api/schedule": {
        get: {
          tags: ["Schedule & Bookings"],
          summary: "Papan jadwal ketersediaan ruangan × slot 30 menit (10.00-03.00)",
          parameters: [{ name: "tanggal", in: "query", schema: { type: "string", example: "2026-12-28" } }],
          responses: { 200: { description: "OK" } },
        },
      },
      "/api/bookings": {
        get: {
          tags: ["Schedule & Bookings"],
          summary: "Daftar & cari booking",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "q", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "OK" } },
        },
        post: {
          tags: ["Schedule & Bookings"],
          summary: "Buat booking baru",
          security: [{ bearerAuth: [] }],
          requestBody: jsonBody({
            type: "object",
            required: ["id_movie", "id_category", "nama_ruang", "tanggal_tayang", "jam_tayang", "jam_selesai", "nomor_kursi"],
            properties: {
              id_movie: { type: "string", example: "UUID_MOVIE" },
              id_category: { type: "string", example: "UUID_CATEGORY" },
              nama_ruang: { type: "string", example: "VIP 1" },
              tanggal_tayang: { type: "string", example: "2026-12-29" },
              jam_tayang: { type: "string", example: "19:00" },
              jam_selesai: { type: "string", example: "21:00" },
              nomor_kursi: { type: "string", example: "A1,A2" },
              metadata: { type: "object", example: { catatan: "Nonton bareng" } },
            },
          }),
          responses: { 201: { description: "Created" } },
        },
      },
      "/api/bookings/{id}": {
        get: { tags: ["Schedule & Bookings"], summary: "Detail booking", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        put: {
          tags: ["Schedule & Bookings"],
          summary: "Update/reschedule/konfirmasi booking",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          requestBody: jsonBody({
            type: "object",
            properties: {
              tanggal_tayang: { type: "string", example: "2026-12-30" },
              jam_tayang: { type: "string", example: "20:00" },
              jam_selesai: { type: "string", example: "22:00" },
              nomor_kursi: { type: "string", example: "A1,A2,A3" },
              status_booking: { type: "string", enum: ["MENUNGGU", "DIKONFIRMASI", "DIBATALKAN"] },
              status_pembayaran: { type: "string", enum: ["BELUM_BAYAR", "LUNAS"] },
            },
          }),
          responses: { 200: { description: "OK" } },
        },
        delete: { tags: ["Schedule & Bookings"], summary: "Batalkan (Customer) / Hapus (Admin) booking", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
      },
    },
  };
}

module.exports = { buildOpenApiSpec };