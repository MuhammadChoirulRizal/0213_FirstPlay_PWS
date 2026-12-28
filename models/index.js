const { Sequelize } = require("sequelize");
const pg = require("pg");
const configAll = require("../config/config");

const env = process.env.NODE_ENV || "development";
const config = { ...(configAll[env] || configAll.development), dialectModule: pg };

let sequelize;
const rawUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (rawUrl) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
  const cleanUrl = rawUrl.replace(/([?&])sslmode=[^&]*(&|$)/, "$1").replace(/[?&]$/, "");
  sequelize = new Sequelize(cleanUrl, {
    ...config,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    },
  });
} else {
  sequelize = new Sequelize(config.database, config.username, config.password, config);
}

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

db.User = require("./user")(sequelize);
db.Category = require("./category")(sequelize);
db.Movie = require("./movie")(sequelize);
db.Booking = require("./booking")(sequelize);

// Relations sesuai ERD SRS FirstPlay (Appendix B.2)
db.User.hasMany(db.Booking, { foreignKey: "id_user", as: "bookings" });
db.Booking.belongsTo(db.User, { foreignKey: "id_user", as: "user" });

db.Category.hasMany(db.Movie, { foreignKey: "id_category", as: "movies" });
db.Movie.belongsTo(db.Category, { foreignKey: "id_category", as: "category" });

db.Category.hasMany(db.Booking, { foreignKey: "id_category", as: "bookings" });
db.Booking.belongsTo(db.Category, { foreignKey: "id_category", as: "category" });

db.Movie.hasMany(db.Booking, { foreignKey: "id_movie", as: "bookings" });
db.Booking.belongsTo(db.Movie, { foreignKey: "id_movie", as: "movie" });

module.exports = db;
