import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import adminRoutes from "./routes/admin.routes.js";
import meRoutes from "./routes/me.routes.js";
import organizacionesRoutes from "./routes/organizaciones.routes.js";
import publicoRoutes from "./routes/publico.routes.js";
import voluntariadosRoutes from "./routes/voluntariados.routes.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || env.CLIENT_ORIGINS.includes(origin)) return cb(null, true);
        cb(new Error(`Origen no permitido por CORS: ${origin}`));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  if (env.NODE_ENV !== "test") app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, servicio: "ayudaperu-api", fecha: new Date().toISOString() });
  });

  app.use("/api", publicoRoutes);
  app.use("/api/voluntariados", voluntariadosRoutes);
  app.use("/api/organizaciones", organizacionesRoutes);
  app.use("/api/me", meRoutes);
  app.use("/api/admin", adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
