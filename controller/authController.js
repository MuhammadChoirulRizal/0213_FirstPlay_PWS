const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { User } = require("../models");
const { ACCESS_SECRET, REFRESH_SECRET } = require("../middleware/auth");

function generateTokens(user) {
  const payload = {
    id_user: user.id_user,
    email: user.email,
    role: user.role,
    nama: user.nama,
  };
  const accessToken = jwt.sign(payload, ACCESS_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "15m",
  });
  const refreshToken = jwt.sign(payload, REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d",
  });
  return { accessToken, refreshToken };
}

function sanitizeUser(user) {
  const data = user.toJSON ? user.toJSON() : { ...user };
  delete data.password_hash;
  delete data.refresh_token;
  return data;
}

exports.register = async (req, res) => {
  try {
    const { nama, email, password, no_telepon, metadata } = req.body;
    if (!nama || !email || !password) {
      return res.status(400).json({ message: "Nama, email, dan password wajib diisi" });
    }
    if (!/^[A-Za-z\s'.-]+$/.test(nama.trim())) {
      return res.status(400).json({ message: "Nama hanya boleh berisi huruf, tidak boleh angka" });
    }
    if (no_telepon && !/^[0-9+\s-]+$/.test(String(no_telepon).trim())) {
      return res.status(400).json({ message: "Nomor telepon hanya boleh berisi angka" });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter" });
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
      role: "CUSTOMER",
      status_akun: "AKTIF",
      metadata: metadata && typeof metadata === "object" ? metadata : {},
    });

    const { accessToken, refreshToken } = generateTokens(user);
    await user.update({ refresh_token: refreshToken });

    return res.status(201).json({
      message: "Registrasi berhasil",
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return res.status(500).json({ message: "Gagal melakukan registrasi", error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email dan password wajib diisi" });
    }

    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      return res.status(401).json({ message: "Email atau password salah" });
    }

    if (user.status_akun !== "AKTIF") {
      return res.status(403).json({ message: "Akun tidak aktif" });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Email atau password salah" });
    }

    const { accessToken, refreshToken } = generateTokens(user);
    await user.update({ refresh_token: refreshToken });

    return res.json({
      message: "Login berhasil",
      user: sanitizeUser(user),
      accessToken,
      refreshToken,
    });
  } catch (err) {
    return res.status(500).json({ message: "Gagal melakukan login", error: err.message });
  }
};

exports.refresh = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token wajib dikirim" });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, REFRESH_SECRET);
    } catch {
      return res.status(401).json({ message: "Refresh token tidak valid atau kedaluwarsa" });
    }

    const user = await User.findByPk(decoded.id_user);
    if (!user || user.refresh_token !== refreshToken || user.status_akun !== "AKTIF") {
      return res.status(401).json({ message: "Refresh token tidak cocok atau akun nonaktif" });
    }

    const tokens = generateTokens(user);
    await user.update({ refresh_token: tokens.refreshToken });

    return res.json({
      message: "Token berhasil diperbarui",
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (err) {
    return res.status(500).json({ message: "Gagal memperbarui token", error: err.message });
  }
};

exports.logout = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id_user);
    if (user) {
      await user.update({ refresh_token: null });
    }
    return res.json({ message: "Logout berhasil" });
  } catch (err) {
    return res.status(500).json({ message: "Gagal logout", error: err.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id_user);
    if (!user) {
      return res.status(404).json({ message: "Pengguna tidak ditemukan" });
    }
    return res.json({ user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil profil", error: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id_user);
    if (!user) {
      return res.status(404).json({ message: "Pengguna tidak ditemukan" });
    }

    const { nama, no_telepon, metadata, password_lama, password_baru, konfirmasi_password } = req.body;
    const updates = {};
    if (nama) updates.nama = nama.trim();
    if (no_telepon !== undefined) updates.no_telepon = no_telepon;
    if (metadata && typeof metadata === "object") updates.metadata = metadata;

    if (password_baru) {
      if (!password_lama) {
        return res.status(400).json({ message: "Password lama wajib diisi untuk mengganti password" });
      }
      const match = await bcrypt.compare(password_lama, user.password_hash);
      if (!match) {
        return res.status(400).json({ message: "Password lama tidak sesuai" });
      }
      if (password_baru !== konfirmasi_password) {
        return res.status(400).json({ message: "Konfirmasi password baru tidak cocok" });
      }
      if (String(password_baru).length < 6) {
        return res.status(400).json({ message: "Password baru minimal 6 karakter" });
      }
      updates.password_hash = await bcrypt.hash(password_baru, 10);
    }

    await user.update(updates);
    return res.json({ message: "Profil berhasil diperbarui", user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: "Gagal memperbarui profil", error: err.message });
  }
};

exports.deleteOwnAccount = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id_user);
    if (!user) {
      return res.status(404).json({ message: "Pengguna tidak ditemukan" });
    }
    await user.update({ status_akun: "NONAKTIF", refresh_token: null });
    return res.json({ message: "Akun berhasil dinonaktifkan (soft delete)" });
  } catch (err) {
    return res.status(500).json({ message: "Gagal menonaktifkan akun", error: err.message });
  }
};
