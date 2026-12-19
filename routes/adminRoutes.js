import express from "express";
import db from "../db.js";

const router = express.Router();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@gmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@123";

// POST /api/admin/login
router.post("/login", (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      field: !email ? "email" : "password",
      message: !email ? "Email is required" : "Password is required",
    });
  }

  if (String(email).trim().toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    return res.status(401).json({
      success: false,
      field: "email",
      message: "Email is incorrect",
    });
  }

  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({
      success: false,
      field: "password",
      message: "Password is incorrect",
    });
  }

  return res.json({ success: true });
});

// GET /api/admin/contacts
router.get("/contacts", async (req, res, next) => {
  try {
    const { search = "", source = "" } = req.query;

    let sql = `SELECT id, name, email, phone, organization, enquiry_type, message, source, created_at
               FROM contacts WHERE 1=1`;
    const params = [];

    if (search) {
      sql += ` AND (name LIKE ? OR email LIKE ? OR organization LIKE ? OR message LIKE ?)`;
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }

    if (source) {
      sql += ` AND source = ?`;
      params.push(source);
    }

    sql += ` ORDER BY created_at DESC`;

    const [rows] = await db.execute(sql, params);
    return res.json({ success: true, data: rows, total: rows.length });
  } catch (err) {
    console.error("[ADMIN] Fetch contacts error:", err);
    next(err);
  }
});

// GET /api/admin/contacts/:id
router.get("/contacts/:id", async (req, res, next) => {
  try {
    const [rows] = await db.execute(`SELECT * FROM contacts WHERE id = ?`, [
      req.params.id,
    ]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    return res.json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/contacts/:id
router.delete("/contacts/:id", async (req, res, next) => {
  try {
    const [result] = await db.execute(`DELETE FROM contacts WHERE id = ?`, [
      req.params.id,
    ]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Not found" });
    }
    return res.json({ success: true, message: "Deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;