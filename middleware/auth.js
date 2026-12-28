const jwt = require("jsonwebtoken");

const ACCESS_SECRET = process.env.JWT_SECRET || "firstplay_access_secret_key_change_in_production";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "firstplay_refresh_secret_key_change_in_production";

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ message: "Access token tidak ditemukan" });
  }

  try {
    const decoded = jwt.verify(token, ACCESS_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ message: "Access token tidak valid atau kedaluwarsa" });
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Akses ditolak: peran tidak memiliki izin" });
    }
    return next();
  };
}

module.exports = {
  ACCESS_SECRET,
  REFRESH_SECRET,
  authenticateToken,
  authorizeRoles,
};
