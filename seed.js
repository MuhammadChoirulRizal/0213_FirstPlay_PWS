require("dotenv").config();
const bcrypt = require("bcrypt");
const { sequelize, User, Category, Movie } = require("./models");

async function seed() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    // 1. Seed Admin & Customer
    const adminPass = await bcrypt.hash("admin123", 10);
    await User.findOrCreate({
      where: { email: "admin@firstplay.id" },
      defaults: {
        nama: "Admin FirstPlay",
        email: "admin@firstplay.id",
        no_telepon: "081200000001",
        password_hash: adminPass,
        role: "ADMIN",
        status_akun: "AKTIF",
        metadata: { jabatan: "Operator Utama" },
      },
    });

    const custPass = await bcrypt.hash("customer123", 10);
    await User.findOrCreate({
      where: { email: "customer@firstplay.id" },
      defaults: {
        nama: "Rizal Customer",
        email: "customer@firstplay.id",
        no_telepon: "081200000002",
        password_hash: custPass,
        role: "CUSTOMER",
        status_akun: "AKTIF",
        metadata: { member: "Reguler" },
      },
    });

    // 2. Seed Categories sesuai SRS (halaman 19-20)
    const categoriesData = [
      {
        nama: "VIP Vape Edition",
        deskripsi: "Ruang VIP dengan fasilitas Netflix, YouTube, dan konsol pilihan (VAPE ONLY).",
        kapasitas: 6,
        harga_per_kursi: 35000,
        metadata: {
          fasilitas: "PS5, Netflix, YouTube",
          aturan_rokok: "VAPE ONLY",
          daftar_ruangan: ["VIP 1", "VIP 2", "VIP 6", "VIP 8"],
        },
      },
      {
        nama: "VIP Smoking Edition",
        deskripsi: "Ruang VIP khusus area merokok dengan fasilitas lengkap.",
        kapasitas: 6,
        harga_per_kursi: 35000,
        metadata: {
          fasilitas: "PS5, PS4, Netflix, YouTube",
          aturan_rokok: "SMOKING",
          daftar_ruangan: ["VIP 3", "VIP 4", "VIP 5", "VIP 7"],
        },
      },
      {
        nama: "CHAPTER 1 SOFA",
        deskripsi: "Private Room AC dengan sofa nyaman untuk nobar keluarga atau teman.",
        kapasitas: 8,
        harga_per_kursi: 45000,
        metadata: {
          fasilitas: "Private Room AC, Netflix, YouTube",
          aturan_rokok: "NON-SMOKING",
          daftar_ruangan: ["CHAPTER 1 SOFA"],
        },
      },
      {
        nama: "ROOF AC",
        deskripsi: "Ruang terbuka ber-AC dengan suasana santai.",
        kapasitas: 10,
        harga_per_kursi: 30000,
        metadata: {
          fasilitas: "Ruang terbuka ber-AC, Proyektor HD",
          aturan_rokok: "SMOKING",
          daftar_ruangan: ["ROOF AC"],
        },
      },
    ];

    const createdCategories = {};
    for (const cat of categoriesData) {
      const [record] = await Category.findOrCreate({
        where: { nama: cat.nama },
        defaults: cat,
      });
      createdCategories[cat.nama] = record;
    }

    // 3. Seed Movies
    const moviesData = [
      {
        judul: "Avengers: Endgame",
        rating_usia: "13+",
        sinopsis: "Para Avengers yang tersisa bersatu untuk membalikkan kehancuran akibat Thanos.",
        poster_url: "https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg",
        durasi_menit: 180,
        id_category: createdCategories["CHAPTER 1 SOFA"].id_category,
        status_tayang: "AKTIF",
        metadata: { genre: "Action, Sci-Fi", platform: "Netflix / Cinema" },
      },
      {
        judul: "EA Sports FC 25 (PS5)",
        rating_usia: "SU",
        sinopsis: "Mainkan pertandingan sepak bola bersama teman di layar lebar dengan konsol PS5.",
        poster_url: "https://via.placeholder.com/500x300/1e293b/f59e0b?text=EA+FC+25+PS5",
        durasi_menit: 120,
        id_category: createdCategories["VIP Vape Edition"].id_category,
        status_tayang: "AKTIF",
        metadata: { genre: "Sports, Game", platform: "PS5" },
      },
      {
        judul: "Interstellar",
        rating_usia: "13+",
        sinopsis: "Perjalanan melintasi lubang cacing untuk mencari planet baru bagi umat manusia.",
        poster_url: "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg",
        durasi_menit: 150,
        id_category: createdCategories["VIP Smoking Edition"].id_category,
        status_tayang: "AKTIF",
        metadata: { genre: "Sci-Fi, Drama", platform: "Netflix" },
      },
      {
        judul: "Spider-Man: Across the Spider-Verse",
        rating_usia: "SU",
        sinopsis: "Miles Morales melintasi multiverse dan bertemu tim Spider-People.",
        poster_url: "https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg",
        durasi_menit: 120,
        id_category: createdCategories["ROOF AC"].id_category,
        status_tayang: "AKTIF",
        metadata: { genre: "Animation, Action", platform: "Netflix" },
      },
    ];

    for (const mov of moviesData) {
      await Movie.findOrCreate({
        where: { judul: mov.judul },
        defaults: mov,
      });
    }

    console.log("Seed data berhasil dimasukkan!");
    console.log("Admin Login   : admin@firstplay.id / admin123");
    console.log("Customer Login: customer@firstplay.id / customer123");
    process.exit(0);
  } catch (err) {
    console.error("Gagal melakukan seed:", err.message);
    process.exit(1);
  }
}

seed();
