import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import inquiryRoutes from "./routes/inquiry.routes.js";

const LOCAL_DEV_ORIGINS = [
  "http://localhost:5500",
  "http://127.0.0.1:5500",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const PRODUCTION_ORIGINS = [
  "https://mirenswan.com",
  "https://www.mirenswan.com",
  "https://mirenswan.vercel.app",
];

function parseAllowedOrigins() {
  const raw = process.env.FRONTEND_URL || "http://localhost:3000";
  const configured = raw
    .split(",")
    .map((item) => item.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  if (process.env.NODE_ENV !== "production") {
    return Array.from(new Set([...configured, ...LOCAL_DEV_ORIGINS]));
  }
  return Array.from(new Set([...configured, ...PRODUCTION_ORIGINS]));
}

const app = express();
const allowedOrigins = parseAllowedOrigins();

app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin not allowed by CORS"));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "x-admin-key"],
  })
);

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: "Too many requests. Please try again later." },
  })
);

app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok", service: "MIRENSWAN API" });
});

app.use("/api/inquiries", inquiryRoutes);

app.use((_req, res) => {
  res.status(404).json({ ok: false, error: "Not found." });
});

app.use((err, _req, res, _next) => {
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ ok: false, error: "Request payload too large." });
  }
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ ok: false, error: "Invalid JSON payload." });
  }
  if (err?.message === "Origin not allowed by CORS") {
    return res.status(403).json({ ok: false, error: "Origin not allowed." });
  }

  console.error("Unhandled server error:", err?.message || "Unknown error");
  return res.status(500).json({ ok: false, error: "Internal server error." });
});

export default app;
