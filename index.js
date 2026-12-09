import "dotenv/config";
import express from "express";
import cors from "cors";
import db from "./db.js";
import contactRoutes from "./routes/contactRoutes.js";
import voiceRoutes from "./routes/voiceRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS blocked: ${origin}`));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/api/contact", contactRoutes);
app.use("/api/voice", voiceRoutes);
app.use("/api/admin", adminRoutes);

app.get("/api/health", async (_req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ success: true, message: "Terra backend and database running" });
  } catch (error) {
    console.error("Database health check failed:", error.message);
    res.status(503).json({ success: false, message: "Database connection failed" });
  }
});

app.use((err, _req, res, _next) => {
  console.error("[BACKEND ERROR]", err.message);
  res.status(500).json({ success: false, message: "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`API:    http://localhost:${PORT}`);
  console.log(`Health: http://localhost:${PORT}/api/health`);
});