const { Op } = require("sequelize");
const { Category, Movie, Booking } = require("../models");

exports.createCategory = async (req, res) => {
  try {
    const { nama, deskripsi, kapasitas, harga_per_kursi, metadata } = req.body;
    if (!nama || kapasitas === undefined || harga_per_kursi === undefined) {
      return res.status(400).json({ message: "Nama, kapasitas, dan harga_per_kursi wajib diisi" });
    }

    const existing = await Category.findOne({ where: { nama: nama.trim() } });
    if (existing) {
      return res.status(409).json({ message: "Nama kategori sudah ada" });
    }

    const category = await Category.create({
      nama: nama.trim(),
      deskripsi: deskripsi || "",
      kapasitas: Number(kapasitas),
      harga_per_kursi: Number(harga_per_kursi),
      metadata: metadata && typeof metadata === "object" ? metadata : {},
    });

    return res.status(201).json({ message: "Kategori berhasil ditambahkan", data: category });
  } catch (err) {
    return res.status(500).json({ message: "Gagal menambahkan kategori", error: err.message });
  }
};

exports.getAllCategories = async (req, res) => {
  try {
    const { q } = req.query;
    const where = {};
    if (q && q.trim()) {
      where[Op.or] = [
        { nama: { [Op.iLike]: `%${q.trim()}%` } },
        { deskripsi: { [Op.iLike]: `%${q.trim()}%` } },
      ];
    }

    const categories = await Category.findAll({
      where,
      order: [["nama", "ASC"]],
    });

    return res.json({ data: categories, total: categories.length });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil data kategori", error: err.message });
  }
};

exports.getCategoryById = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Kategori tidak ditemukan" });
    }
    return res.json({ data: category });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil detail kategori", error: err.message });
  }
};

exports.updateCategory = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Kategori tidak ditemukan" });
    }

    const { nama, deskripsi, kapasitas, harga_per_kursi, metadata } = req.body;
    const updates = {};
    if (nama) updates.nama = nama.trim();
    if (deskripsi !== undefined) updates.deskripsi = deskripsi;
    if (kapasitas !== undefined) updates.kapasitas = Number(kapasitas);
    if (harga_per_kursi !== undefined) updates.harga_per_kursi = Number(harga_per_kursi);
    if (metadata && typeof metadata === "object") updates.metadata = metadata;

    await category.update(updates);
    return res.json({ message: "Kategori berhasil diperbarui", data: category });
  } catch (err) {
    return res.status(500).json({ message: "Gagal memperbarui kategori", error: err.message });
  }
};

exports.deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) {
      return res.status(404).json({ message: "Kategori tidak ditemukan" });
    }

    const movieCount = await Movie.count({ where: { id_category: req.params.id } });
    const bookingCount = await Booking.count({ where: { id_category: req.params.id } });
    if (movieCount > 0 || bookingCount > 0) {
      return res.status(409).json({
        message: "Kategori tidak dapat dihapus karena masih memiliki film atau booking terkait",
      });
    }

    await category.destroy();
    return res.json({ message: "Kategori berhasil dihapus" });
  } catch (err) {
    return res.status(500).json({ message: "Gagal menghapus kategori", error: err.message });
  }
};
