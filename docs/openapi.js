function buildOpenApiSpec(serverUrl = "") {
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
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    paths: {
      "/api/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Register akun Customer baru",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["nama", "email", "password"],
                  properties: {
                    nama: { type: "string", example: "Rizal" },
                    email: { type: "string", example: "rizal@firstplay.id" },
                    password: { type: "string", example: "secret123" },
                    no_telepon: { type: "string", example: "081234567890" },
                  },
                },
              },
            },
          },
          responses: { 201: { description: "Registrasi berhasil" }, 409: { description: "Email sudah terdaftar" } },
        },
      },
      "/api/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Login dan dapatkan Access Token + Refresh Token",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: { type: "string", example: "admin@firstplay.id" },
                    password: { type: "string", example: "admin123" },
                  },
                },
              },
            },
          },
          responses: { 200: { description: "Login berhasil" }, 401: { description: "Kredensial salah" } },
        },
      },
      "/api/auth/refresh": {
        post: {
          tags: ["Auth"],
          summary: "Perbarui Access Token menggunakan Refresh Token",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["refreshToken"],
                  properties: { refreshToken: { type: "string" } },
                },
              },
            },
          },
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
        put: { tags: ["Akun"], summary: "Perbarui profil / ganti password", security: [{ bearerAuth: [] }], responses: { 200: { description: "OK" } } },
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
        post: { tags: ["Users (Admin)"], summary: "Tambah user baru", security: [{ bearerAuth: [] }], responses: { 201: { description: "Created" } } },
      },
      "/api/users/{id}": {
        get: { tags: ["Users (Admin)"], summary: "Detail user", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        put: { tags: ["Users (Admin)"], summary: "Update user", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        delete: { tags: ["Users (Admin)"], summary: "Nonaktifkan user", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
      },
      "/api/categories": {
        get: {
          tags: ["Categories"],
          summary: "Daftar & cari kategori ruangan",
          parameters: [{ name: "q", in: "query", schema: { type: "string" } }],
          responses: { 200: { description: "OK" } },
        },
        post: { tags: ["Categories"], summary: "Tambah kategori ruangan (Admin)", security: [{ bearerAuth: [] }], responses: { 201: { description: "Created" } } },
      },
      "/api/categories/{id}": {
        get: { tags: ["Categories"], summary: "Detail kategori", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        put: { tags: ["Categories"], summary: "Update kategori (Admin)", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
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
        post: { tags: ["Movies"], summary: "Tambah film (Admin)", security: [{ bearerAuth: [] }], responses: { 201: { description: "Created" } } },
      },
      "/api/movies/{id}": {
        get: { tags: ["Movies"], summary: "Detail film", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        put: { tags: ["Movies"], summary: "Update film (Admin)", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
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
        post: { tags: ["Schedule & Bookings"], summary: "Buat booking baru", security: [{ bearerAuth: [] }], responses: { 201: { description: "Created" } } },
      },
      "/api/bookings/{id}": {
        get: { tags: ["Schedule & Bookings"], summary: "Detail booking", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        put: { tags: ["Schedule & Bookings"], summary: "Update/reschedule/konfirmasi booking", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
        delete: { tags: ["Schedule & Bookings"], summary: "Batalkan (Customer) / Hapus (Admin) booking", security: [{ bearerAuth: [] }], parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { 200: { description: "OK" } } },
      },
    },
  };
}

module.exports = { buildOpenApiSpec };
