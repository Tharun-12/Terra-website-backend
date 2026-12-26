import express from "express";
import db from "../db.js";

const router = express.Router();

// Same rules as the frontend
const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
const PHONE_RE = /^\d{10}$/;

const clean = (value, max) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

// POST /api/contact
router.post("/", async (req, res, next) => {
  try {
    const body = req.body || {};

    const name = clean(body.name, 150);
    const email = clean(body.email, 190);
    const phone = clean(body.phone, 30);
    const organization = clean(body.organization, 190);
    // The form sends "subject"; it is stored in the enquiry_type column
    const subject = clean(body.subject || body.type, 100);
    const message = clean(body.message, 5000);
    const source =
      body.source === "voice_assistant" ? "voice_assistant" : "web_form";

    const errors = {};
    if (!name) errors.name = "Please tell us your name.";
    if (!EMAIL_RE.test(email)) errors.email = "Please enter a valid Gmail address.";
    if (!PHONE_RE.test(phone)) errors.phone = "Phone number must be exactly 10 digits.";
    if (!subject) errors.subject = "Please add a subject for your enquiry.";
    if (!message) errors.message = "Message is required.";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: "Please correct the form details.",
        errors,
      });
    }

    const [result] = await db.execute(
      `INSERT INTO contacts
       (name, email, phone, organization, enquiry_type, message, source)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, email, phone, organization || null, subject, message, source]
    );

    return res.status(201).json({
      success: true,
      message: "Contact enquiry submitted successfully.",
      id: result.insertId,
    });
  } catch (err) {
    console.error("[CONTACT] Database submission error:", err);
    next(err);
  }
});

// GET /api/contact  -> list all submissions (for admin panel)
router.get("/", async (_req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, email, phone, organization,
              enquiry_type AS type, enquiry_type AS subject,
              message, source, status, created_at
       FROM contacts
       ORDER BY created_at DESC`
    );
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error("[CONTACT] Fetch error:", err);
    next(err);
  }
});

// DELETE /api/contact/:id  -> remove a submission
router.delete("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: "Invalid id" });
    }

    const [result] = await db.execute("DELETE FROM contacts WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "Not found" });
    }

    return res.json({ success: true, message: "Deleted" });
  } catch (err) {
    console.error("[CONTACT] Delete error:", err);
    next(err);
  }
});

export default router;