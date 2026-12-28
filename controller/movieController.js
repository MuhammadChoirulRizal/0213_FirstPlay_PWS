const { Op } = require("sequelize");
const { Movie, Category, Booking } = require("../models");

exports.createMovie = async (req, res) => {
  try {
    const { judul, rating_usia, sinopsis, poster_url, durasi_menit, id_category, status_tayang, metadata } = req.body;
    if (!judul || !id_category || !durasi_menit || isNaN(Number(durasi_menit))) {
      return res.status(400).json({ message: "Judul, id_category, dan durasi_menit (angka) wajib diisi" });
    }

    const category = await Category.findByPk(id_category);
    if (!category) {
      return res.status(404).json({ message: "Kategori tidak ditemukan" });
    }

    const finalPosterUrl = req.file ? `/uploads/${req.file.filename}` : poster_url || null;
    let parsedMetadata = {};
    if (metadata) {
      parsedMetadata = typeof metadata === "string" ? JSON.parse(metadata) : metadata;
    }

    const movie = await Movie.create({
      judul: judul.trim(),
      rating_usia: rating_usia || "SU",
      sinopsis: sinopsis || "",
      poster_url: finalPosterUrl,
      durasi_menit: Number(durasi_menit),
      id_category,
      status_tayang: ["AKTIF", "NONAKTIF"].includes(status_tayang) ? status_tayang : "AKTIF",
      metadata: parsedMetadata,
    });

    return res.status(201).json({ message: "Film berhasil ditambahkan", data: movie });
  } catch (err) {
    return res.status(500).json({ message: "Gagal menambahkan film", error: err.message });
  }
};

exports.getAllMovies = async (req, res) => {
  try {
    const { q, id_category, status_tayang } = req.query;
    const where = {};

    if (q && q.trim()) {
      where[Op.or] = [
        { judul: { [Op.iLike]: `%${q.trim()}%` } },
        { sinopsis: { [Op.iLike]: `%${q.trim()}%` } },
      ];
    }
    if (id_category) where.id_category = id_category;
    if (status_tayang) where.status_tayang = status_tayang;

    const movies = await Movie.findAll({
      where,
      include: [{ model: Category, as: "category", attributes: ["id_category", "nama", "harga_per_kursi", "kapasitas", "metadata"] }],
      order: [["created_at", "DESC"]],
    });

    return res.json({ data: movies, total: movies.length });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil data film", error: err.message });
  }
};

exports.getMovieById = async (req, res) => {
  try {
    const movie = await Movie.findByPk(req.params.id, {
      include: [{ model: Category, as: "category" }],
    });
    if (!movie) {
      return res.status(404).json({ message: "Film tidak ditemukan" });
    }
    return res.json({ data: movie });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil detail film", error: err.message });
  }
};

exports.updateMovie = async (req, res) => {
  try {
    const movie = await Movie.findByPk(req.params.id);
    if (!movie) {
      return res.status(404).json({ message: "Film tidak ditemukan" });
    }

    const { judul, rating_usia, sinopsis, poster_url, durasi_menit, id_category, status_tayang, metadata } = req.body;
    const updates = {};
    if (judul) updates.judul = judul.trim();
    if (rating_usia) updates.rating_usia = rating_usia;
    if (sinopsis !== undefined) updates.sinopsis = sinopsis;
    if (durasi_menit !== undefined) updates.durasi_menit = Number(durasi_menit);
    if (id_category) updates.id_category = id_category;
    if (status_tayang && ["AKTIF", "NONAKTIF"].includes(status_tayang)) updates.status_tayang = status_tayang;
    if (req.file) {
      updates.poster_url = `/uploads/${req.file.filename}`;
    } else if (poster_url !== undefined) {
      updates.poster_url = poster_url;
    }
    if (metadata) {
      updates.metadata = typeof metadata === "string" ? JSON.parse(metadata) : metadata;
    }

    await movie.update(updates);
    return res.json({ message: "Film berhasil diperbarui", data: movie });
  } catch (err) {
    return res.status(500).json({ message: "Gagal memperbarui film", error: err.message });
  }
};

exports.deleteMovie = async (req, res) => {
  try {
    const movie = await Movie.findByPk(req.params.id);
    if (!movie) {
      return res.status(404).json({ message: "Film tidak ditemukan" });
    }

    const activeBookingCount = await Booking.count({
      where: {
        id_movie: req.params.id,
        status_booking: { [Op.ne]: "DIBATALKAN" },
      },
    });
    if (activeBookingCount > 0) {
      return res.status(409).json({
        message: "Film tidak dapat dihapus karena masih memiliki booking aktif",
      });
    }

    await movie.destroy();
    return res.json({ message: "Film berhasil dihapus" });
  } catch (err) {
    return res.status(500).json({ message: "Gagal menghapus film", error: err.message });
  }
};
