import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { connectDatabase, getDatabaseStatus } from "./config/db";
import { seedDefaultAdminIfMissing } from "./config/seedAdmin";
import authRouter from "./routes/auth";
import servicesRouter from "./routes/services";
import passRouter from "./routes/pass";
import locationsRouter from "./routes/locations";
import directoryRouter from "./routes/directory";
import adminRouter from "./routes/admin";
import assetsRouter from "./routes/assets";

const app = express();
const port = Number(process.env.PORT) || 4000;

const allowedOrigins = [
  ...(process.env.CORS_ORIGIN || "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
  ...(process.env.VERCEL_BRANCH_URL ? [`https://${process.env.VERCEL_BRANCH_URL}`] : []),
  ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
    : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow Capacitor mobile origins (capacitor://localhost, https://localhost, http://localhost) and same-origin
      if (
        !origin ||
        origin === "null" ||
        allowedOrigins.includes(origin) ||
        origin === "capacitor://localhost" ||
        origin === "http://localhost" ||
        origin === "https://localhost" ||
        origin.startsWith("file://") ||
        origin.endsWith(".vercel.app")
      ) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

let initPromise: Promise<void> | null = null;
let seededAdmin = false;
function ensureInitialized(): Promise<void> {
  if (mongoose.connection.readyState === 1 && seededAdmin && initPromise) {
    return initPromise;
  }
  if (!initPromise || mongoose.connection.readyState === 0) {
    initPromise = (async () => {
      await connectDatabase();
      if (mongoose.connection.readyState === 1) {
        if (!seededAdmin) {
          await seedDefaultAdminIfMissing();
          seededAdmin = true;
        }
      } else {
        initPromise = null;
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

app.use(async (_req, _res, next) => {
  await ensureInitialized();
  next();
});

app.get("/api/health", (_req, res) => {
  const db = getDatabaseStatus();
  res.json({
    ok: true,
    service: "aerodesk-api",
    timestamp: new Date().toISOString(),
    database: db,
  });
});

app.use("/api/auth", authRouter);
app.use("/api/services", servicesRouter);
app.use("/api/pass", passRouter);
app.use("/api/locations", locationsRouter);
app.use("/api/directory", directoryRouter);
app.use("/api/assets", assetsRouter);
app.use("/api/admin", adminRouter);

async function bootstrap() {
  await ensureInitialized();
  app.listen(port, () => {
    console.log(`[api] Portal API listening on http://localhost:${port}`);
  });
}

if (!process.env.VERCEL) {
  void bootstrap();
}

export default app;
