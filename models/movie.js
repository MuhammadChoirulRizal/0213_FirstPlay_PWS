const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Movie = sequelize.define(
    "Movie",
    {
      id_movie: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      judul: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      rating_usia: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "SU",
      },
      sinopsis: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      poster_url: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      durasi_menit: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 120,
      },
      id_category: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      status_tayang: {
        type: DataTypes.ENUM("AKTIF", "NONAKTIF"),
        allowNull: false,
        defaultValue: "AKTIF",
      },
      metadata: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: {},
      },
    },
    {
      tableName: "movies",
      timestamps: true,
      underscored: true,
    }
  );

  return Movie;
};
