const bcrypt = require("bcrypt");
const { Op } = require("sequelize");
const { User } = require("../models");

function sanitizeUser(user) {
  const data = user.toJSON ? user.toJSON() : { ...user };
  delete data.password_hash;
  delete data.refresh_token;
  return data;
}

exports.createUser = async (req, res) => {
  try {
    const { nama, email, password, no_telepon, role, status_akun, metadata } = req.body;
    if (!nama || !email || !password || !role) {
      return res.status(400).json({ message: "Nama, email, password, dan role wajib diisi" });
    }

    const existing = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (existing) {
      return res.status(409).json({ message: "Email sudah terdaftar" });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      nama: nama.trim(),
      email: email.toLowerCase().trim(),
      no_telepon: no_telepon || null,
      password_hash,
      role: ["ADMIN", "CUSTOMER"].includes(role) ? role : "CUSTOMER",
      status_akun: ["AKTIF", "NONAKTIF"].includes(status_akun) ? status_akun : "AKTIF",
      metadata: metadata && typeof metadata === "object" ? metadata : {},
    });

    return res.status(201).json({ message: "User berhasil ditambahkan", data: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: "Gagal menambahkan user", error: err.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { q } = req.query;
    const where = {};
    if (q && q.trim()) {
      where[Op.or] = [
        { nama: { [Op.iLike]: `%${q.trim()}%` } },
        { email: { [Op.iLike]: `%${q.trim()}%` } },
      ];
    }

    const users = await User.findAll({
      where,
      attributes: { exclude: ["password_hash", "refresh_token"] },
      order: [["created_at", "DESC"]],
    });

    return res.json({ data: users, total: users.length });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil data users", error: err.message });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id, {
      attributes: { exclude: ["password_hash", "refresh_token"] },
    });
    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }
    return res.json({ data: user });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil detail user", error: err.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    const { nama, no_telepon, role, status_akun, password, metadata } = req.body;
    const updates = {};
    if (nama) updates.nama = nama.trim();
    if (no_telepon !== undefined) updates.no_telepon = no_telepon;
    if (role && ["ADMIN", "CUSTOMER"].includes(role)) updates.role = role;
    if (status_akun && ["AKTIF", "NONAKTIF"].includes(status_akun)) updates.status_akun = status_akun;
    if (metadata && typeof metadata === "object") updates.metadata = metadata;
    if (password) updates.password_hash = await bcrypt.hash(password, 10);

    await user.update(updates);
    return res.json({ message: "User berhasil diperbarui", data: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: "Gagal memperbarui user", error: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    if (req.params.id === req.user.id_user) {
      return res.status(400).json({ message: "Tidak dapat menghapus akun yang sedang digunakan sendiri" });
    }
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }

    await user.update({ status_akun: "NONAKTIF", refresh_token: null });
    return res.json({ message: "User berhasil dinonaktifkan" });
  } catch (err) {
    return res.status(500).json({ message: "Gagal menghapus user", error: err.message });
  }
};
