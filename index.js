require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const connectDatabase = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files: Web UI & Uploaded files
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Swagger UI dapat diakses tanpa login dan tanpa koneksi database
app.use(require("./docs/swagger"));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "FirstPlay Web Service" });
});

let databaseReady = false;
let databasePromise = null;

app.use("/api", async (req, res, next) => {
  if (req.path === "/health") return next();
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }
    return next();
  } catch (error) {
    console.error("Database initialization failed:", error.message);
    databasePromise = null;
    return res.status(500).json({
      message: "Database initialization failed. Pastikan PostgreSQL / DATABASE_URL sudah dikonfigurasi di .env",
    });
  }
});

app.use("/api", require("./routes/api"));

if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Web UI: http://localhost:${port}`);
    console.log(`Swagger UI: http://localhost:${port}/api-docs`);
  });
}

module.exports = app;
