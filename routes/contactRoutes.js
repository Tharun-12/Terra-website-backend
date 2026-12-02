
import express from "express";
import db from "../db.js";

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s-]{6,}$/;

const clean = (value, max) =>
  typeof value === "string"
    ? value.trim().slice(0, max)
    : "";

// POST /api/contact
router.post("/", async (req, res, next) => {
  try {
    const body = req.body || {};

    const name = clean(body.name, 150);
    const email = clean(body.email, 190);
    const phone = clean(body.phone, 30);
    const organization = clean(body.organization, 190);
    const type = clean(body.type, 100);
    const message = clean(body.message, 5000);

    const source =
      body.source === "voice_assistant"
        ? "voice_assistant"
        : "web_form";

    const errors = {};

    if (!name) {
      errors.name = "Name is required";
    }

    if (!EMAIL_RE.test(email)) {
      errors.email = "Valid email is required";
    }

    if (phone && !PHONE_RE.test(phone)) {
      errors.phone = "Invalid phone number";
    }

    if (!message) {
      errors.message = "Message is required";
    }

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
      [
        name,
        email,
        phone || null,
        organization || null,
        type || null,
        message,
        source,
      ]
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

export default router;
