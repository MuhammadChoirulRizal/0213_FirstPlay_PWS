const { Op } = require("sequelize");
const { Booking, Category, Movie, User } = require("../models");

// Operasional FirstPlay: 10:00 - 03:00 (melintasi tengah malam), interval 30 menit
function generateSlots() {
  const slots = [];
  for (let m = 10 * 60; m < 27 * 60; m += 30) {
    const hour = Math.floor(m / 60) % 24;
    const min = m % 60;
    slots.push(`${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`);
  }
  return slots;
}

function timeToOpMinutes(hhmm) {
  const [hStr, mStr] = String(hhmm).slice(0, 5).split(":");
  let h = Number(hStr);
  const m = Number(mStr);
  if (h < 10) h += 24; // 00:00 - 03:30 dianggap hari operasional yang sama
  return h * 60 + m;
}

function generateBookingCode(tanggal) {
  const datePart = String(tanggal).replace(/-/g, "");
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `FP-${datePart}-${randPart}`;
}

async function hasSlotConflict({ nama_ruang, tanggal_tayang, jam_tayang, durasi_menit, excludeBookingId }) {
  const startNew = timeToOpMinutes(jam_tayang);
  const endNew = startNew + Number(durasi_menit || 60);

  const where = {
    nama_ruang,
    tanggal_tayang,
    status_booking: { [Op.ne]: "DIBATALKAN" },
  };
  if (excludeBookingId) {
    where.id_booking = { [Op.ne]: excludeBookingId };
  }

  const existingBookings = await Booking.findAll({ where });
  for (const b of existingBookings) {
    const startExisting = timeToOpMinutes(b.jam_tayang);
    const durExisting = Number((b.metadata && b.metadata.durasi_menit) || 60);
    const endExisting = startExisting + durExisting;
    if (startNew < endExisting && startExisting < endNew) {
      return true;
    }
  }
  return false;
}

exports.getScheduleBoard = async (req, res) => {
  try {
    const tanggal = req.query.tanggal || new Date().toISOString().slice(0, 10);
    const categories = await Category.findAll({ order: [["nama", "ASC"]] });
    const bookings = await Booking.findAll({
      where: {
        tanggal_tayang: tanggal,
        status_booking: { [Op.ne]: "DIBATALKAN" },
      },
      include: [{ model: Movie, as: "movie", attributes: ["judul"] }],
    });

    const slots = generateSlots();
    const rooms = [];

    for (const cat of categories) {
      const roomNames =
        Array.isArray(cat.metadata?.daftar_ruangan) && cat.metadata.daftar_ruangan.length > 0
          ? cat.metadata.daftar_ruangan
          : [cat.nama];

      for (const roomName of roomNames) {
        const roomBookings = bookings.filter((b) => b.nama_ruang === roomName);
        const slotStatus = slots.map((slot) => {
          const slotMin = timeToOpMinutes(slot);
          const matched = roomBookings.find((b) => {
            const bStart = timeToOpMinutes(b.jam_tayang);
            const bEnd = bStart + Number(b.metadata?.durasi_menit || 60);
            return slotMin >= bStart && slotMin < bEnd;
          });
          return {
            jam: slot,
            tersedia: !matched,
            kode_booking: matched ? matched.kode_booking : null,
          };
        });

        rooms.push({
          id_category: cat.id_category,
          kategori: cat.nama,
          nama_ruang: roomName,
          kapasitas: cat.kapasitas,
          harga_per_kursi: Number(cat.harga_per_kursi),
          fasilitas: cat.metadata?.fasilitas || "-",
          aturan_rokok: cat.metadata?.aturan_rokok || "NON-SMOKING",
          slots: slotStatus,
        });
      }
    }

    return res.json({ tanggal, slots, rooms });
  } catch (err) {
    return res.status(500).json({ message: "Gagal memuat papan jadwal", error: err.message });
  }
};

exports.createBooking = async (req, res) => {
  try {
    const {
      id_movie,
      id_category,
      nama_ruang,
      tanggal_tayang,
      jam_tayang,
      jam_selesai,
      durasi_menit: reqDurasiMenit,
      nomor_kursi,
      jumlah_kursi,
      metadata,
    } = req.body;

    if (!id_movie || !id_category || !nama_ruang || !tanggal_tayang || !jam_tayang || !nomor_kursi) {
      return res.status(400).json({
        message: "id_movie, id_category, nama_ruang, tanggal_tayang, jam_tayang, dan nomor_kursi wajib diisi",
      });
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    if (tanggal_tayang < todayStr) {
      return res.status(400).json({ message: "Tidak dapat memesan untuk tanggal yang sudah lewat" });
    }

    const category = await Category.findByPk(id_category);
    if (!category) return res.status(404).json({ message: "Kategori ruangan tidak ditemukan" });

    const movie = await Movie.findByPk(id_movie);
    if (!movie) return res.status(404).json({ message: "Film tidak ditemukan" });

    const kursiCount = Number(jumlah_kursi || String(nomor_kursi).split(",").filter(Boolean).length || 1);
    if (kursiCount > category.kapasitas) {
      return res.status(400).json({ message: `Jumlah kursi melebihi kapasitas ruangan (${category.kapasitas})` });
    }

    const startMin = timeToOpMinutes(jam_tayang);
    let durasi_menit = 120;
    if (reqDurasiMenit && !isNaN(Number(reqDurasiMenit))) {
      durasi_menit = Math.max(30, Number(reqDurasiMenit));
    } else if (jam_selesai) {
      durasi_menit = Math.max(30, timeToOpMinutes(jam_selesai) - startMin);
    } else {
      durasi_menit = Math.max(30, Math.min(Number(movie.durasi_menit || 120), 240));
    }

    const conflict = await hasSlotConflict({
      nama_ruang,
      tanggal_tayang,
      jam_tayang,
      durasi_menit,
    });
    if (conflict) {
      return res.status(409).json({ message: "Slot ruangan pada jam tersebut sudah terpesan" });
    }

    const total_harga = kursiCount * Number(category.harga_per_kursi);
    const kode_booking = generateBookingCode(tanggal_tayang);

    const booking = await Booking.create({
      kode_booking,
      id_user: req.user.id_user,
      id_movie,
      id_category,
      nama_ruang,
      tanggal_tayang,
      jam_tayang: String(jam_tayang).slice(0, 5),
      nomor_kursi,
      jumlah_kursi: kursiCount,
      total_harga,
      status_booking: "MENUNGGU",
      status_pembayaran: "BELUM_BAYAR",
      metadata: {
        ...(metadata && typeof metadata === "object" ? metadata : {}),
        jam_selesai: jam_selesai || null,
        durasi_menit,
      },
    });

    return res.status(201).json({ message: "Booking berhasil dibuat", data: booking });
  } catch (err) {
    return res.status(500).json({ message: "Gagal membuat booking", error: err.message });
  }
};

exports.getAllBookings = async (req, res) => {
  try {
    const { q, status_booking } = req.query;
    const where = {};

    if (req.user.role !== "ADMIN") {
      where.id_user = req.user.id_user;
    }
    if (status_booking) {
      where.status_booking = status_booking;
    }
    if (q && q.trim()) {
      where[Op.or] = [
        { kode_booking: { [Op.iLike]: `%${q.trim()}%` } },
        { nama_ruang: { [Op.iLike]: `%${q.trim()}%` } },
      ];
    }

    const bookings = await Booking.findAll({
      where,
      include: [
        { model: User, as: "user", attributes: ["id_user", "nama", "email"] },
        { model: Movie, as: "movie", attributes: ["id_movie", "judul", "durasi_menit"] },
        { model: Category, as: "category", attributes: ["id_category", "nama", "harga_per_kursi"] },
      ],
      order: [["created_at", "DESC"]],
    });

    return res.json({ data: bookings, total: bookings.length });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil data booking", error: err.message });
  }
};

exports.getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id, {
      include: [
        { model: User, as: "user", attributes: ["id_user", "nama", "email"] },
        { model: Movie, as: "movie" },
        { model: Category, as: "category" },
      ],
    });
    if (!booking) return res.status(404).json({ message: "Booking tidak ditemukan" });

    if (req.user.role !== "ADMIN" && booking.id_user !== req.user.id_user) {
      return res.status(403).json({ message: "Akses ditolak" });
    }

    return res.json({ data: booking });
  } catch (err) {
    return res.status(500).json({ message: "Gagal mengambil detail booking", error: err.message });
  }
};

exports.updateBooking = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking tidak ditemukan" });

    if (req.user.role !== "ADMIN" && booking.id_user !== req.user.id_user) {
      return res.status(403).json({ message: "Akses ditolak" });
    }

    const {
      nama_ruang,
      tanggal_tayang,
      jam_tayang,
      nomor_kursi,
      jumlah_kursi,
      status_booking,
      status_pembayaran,
      metadata,
    } = req.body;

    const updates = {};
    const targetRoom = nama_ruang || booking.nama_ruang;
    const targetDate = tanggal_tayang || booking.tanggal_tayang;
    const targetTime = jam_tayang || booking.jam_tayang;
    const durasi_menit = Number((metadata && metadata.durasi_menit) || booking.metadata?.durasi_menit || 60);

    if (nama_ruang || tanggal_tayang || jam_tayang) {
      const conflict = await hasSlotConflict({
        nama_ruang: targetRoom,
        tanggal_tayang: targetDate,
        jam_tayang: targetTime,
        durasi_menit,
        excludeBookingId: booking.id_booking,
      });
      if (conflict) {
        return res.status(409).json({ message: "Slot ruangan pada jadwal baru sudah terpesan" });
      }
      updates.nama_ruang = targetRoom;
      updates.tanggal_tayang = targetDate;
      updates.jam_tayang = String(targetTime).slice(0, 5);
    }

    if (nomor_kursi) updates.nomor_kursi = nomor_kursi;
    if (jumlah_kursi !== undefined) {
      const category = await Category.findByPk(booking.id_category);
      updates.jumlah_kursi = Number(jumlah_kursi);
      updates.total_harga = Number(jumlah_kursi) * Number(category.harga_per_kursi);
    }

    if (req.user.role === "ADMIN") {
      if (status_booking) updates.status_booking = status_booking;
      if (status_pembayaran) updates.status_pembayaran = status_pembayaran;
    } else if (status_booking === "DIBATALKAN") {
      updates.status_booking = "DIBATALKAN";
    }

    if (metadata && typeof metadata === "object") {
      updates.metadata = { ...(booking.metadata || {}), ...metadata };
    }

    await booking.update(updates);
    return res.json({ message: "Booking berhasil diperbarui", data: booking });
  } catch (err) {
    return res.status(500).json({ message: "Gagal memperbarui booking", error: err.message });
  }
};

exports.deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findByPk(req.params.id);
    if (!booking) return res.status(404).json({ message: "Booking tidak ditemukan" });

    if (req.user.role !== "ADMIN" && booking.id_user !== req.user.id_user) {
      return res.status(403).json({ message: "Akses ditolak" });
    }

    if (req.user.role === "ADMIN") {
      await booking.destroy();
      return res.json({ message: "Booking berhasil dihapus permanen" });
    } else {
      await booking.update({ status_booking: "DIBATALKAN" });
      return res.json({ message: "Booking berhasil dibatalkan" });
    }
  } catch (err) {
    return res.status(500).json({ message: "Gagal menghapus/membatalkan booking", error: err.message });
  }
};
