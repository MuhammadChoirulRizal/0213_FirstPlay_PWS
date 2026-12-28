const express = require("express");
const router = express.Router();

const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const upload = require("../middleware/upload");

const authController = require("../controller/authController");
const userController = require("../controller/userController");
const categoryController = require("../controller/categoryController");
const movieController = require("../controller/movieController");
const bookingController = require("../controller/bookingController");

// 1. Autentikasi & Manajemen Akun (CRUDS)
router.post("/auth/register", authController.register);
router.post("/auth/login", authController.login);
router.post("/auth/refresh", authController.refresh);
router.post("/auth/logout", authenticateToken, authController.logout);

router.get("/users/me", authenticateToken, authController.getProfile);
router.put("/users/me", authenticateToken, authController.updateProfile);
router.delete("/users/me", authenticateToken, authController.deleteOwnAccount);

// 2. Manajemen Data Users (CRUDS - Admin Only)
router.post("/users", authenticateToken, authorizeRoles("ADMIN"), userController.createUser);
router.get("/users", authenticateToken, authorizeRoles("ADMIN"), userController.getAllUsers);
router.get("/users/:id", authenticateToken, authorizeRoles("ADMIN"), userController.getUserById);
router.put("/users/:id", authenticateToken, authorizeRoles("ADMIN"), userController.updateUser);
router.delete("/users/:id", authenticateToken, authorizeRoles("ADMIN"), userController.deleteUser);

// 3. Manajemen Data Categories (CRUDS)
router.post("/categories", authenticateToken, authorizeRoles("ADMIN"), categoryController.createCategory);
router.get("/categories", categoryController.getAllCategories);
router.get("/categories/:id", categoryController.getCategoryById);
router.put("/categories/:id", authenticateToken, authorizeRoles("ADMIN"), categoryController.updateCategory);
router.delete("/categories/:id", authenticateToken, authorizeRoles("ADMIN"), categoryController.deleteCategory);

// 4. Manajemen Data Movies (CRUDS)
router.post("/movies", authenticateToken, authorizeRoles("ADMIN"), upload.single("poster"), movieController.createMovie);
router.get("/movies", movieController.getAllMovies);
router.get("/movies/:id", movieController.getMovieById);
router.put("/movies/:id", authenticateToken, authorizeRoles("ADMIN"), upload.single("poster"), movieController.updateMovie);
router.delete("/movies/:id", authenticateToken, authorizeRoles("ADMIN"), movieController.deleteMovie);

// 5. Papan Jadwal & Manajemen Data Bookings (CRUDS)
router.get("/schedule", bookingController.getScheduleBoard);
router.post("/bookings", authenticateToken, authorizeRoles("CUSTOMER"), bookingController.createBooking);
router.get("/bookings", authenticateToken, bookingController.getAllBookings);
router.get("/bookings/:id", authenticateToken, bookingController.getBookingById);
router.put("/bookings/:id", authenticateToken, bookingController.updateBooking);
router.delete("/bookings/:id", authenticateToken, bookingController.deleteBooking);

// File Upload Endpoint (Opsional)
router.post("/upload", authenticateToken, upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "File tidak ditemukan" });
  }
  return res.status(201).json({
    message: "File berhasil diunggah",
    url: `/uploads/${req.file.filename}`,
    filename: req.file.filename,
  });
});

module.exports = router;
