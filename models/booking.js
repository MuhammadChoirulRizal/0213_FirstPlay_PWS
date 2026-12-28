const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Booking = sequelize.define(
    "Booking",
    {
      id_booking: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      kode_booking: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true,
      },
      id_user: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      id_movie: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      id_category: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      nama_ruang: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      tanggal_tayang: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      jam_tayang: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      nomor_kursi: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      jumlah_kursi: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      total_harga: {
        type: DataTypes.BIGINT,
        allowNull: false,
      },
      status_booking: {
        type: DataTypes.ENUM("MENUNGGU", "DIKONFIRMASI", "DIBATALKAN"),
        allowNull: false,
        defaultValue: "MENUNGGU",
      },
      status_pembayaran: {
        type: DataTypes.ENUM("BELUM_BAYAR", "LUNAS"),
        allowNull: false,
        defaultValue: "BELUM_BAYAR",
      },
      metadata: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
    },
    {
      tableName: "bookings",
      timestamps: true,
      underscored: true,
    }
  );

  return Booking;
};
