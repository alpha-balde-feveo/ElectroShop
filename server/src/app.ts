import express from "express";
import cors from "cors";
import helmet from "helmet";
import { z } from "zod";
import authRoutes from "./routes/auth";
import categoryRoutes from "./routes/categories";
import productRoutes from "./routes/products";
import path from "path";
import uploadRoutes from "./routes/upload";
import promoRoutes from "./routes/promo";
import { ONLY_IMAGES } from "./middleware/upload";
import orderRoutes from "./routes/orders";
import adminStatsRoutes from "./routes/adminStats";


// Messages de validation en français : le client les affiche
z.config(z.locales.fr());

export const app = express();

// Render (et Vercel) sont derrière un reverse proxy : nécessaire pour que
// express-rate-limit et req.ip lisent la vraie IP du client via X-Forwarded-For.
app.set("trust proxy", 1);

const corsOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

// Les photos de /uploads sont affichées par le client, servi depuis un autre domaine
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/uploads", express.static(path.resolve("uploads")));
app.use("/api/upload", uploadRoutes);
app.use("/api/promo", promoRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin/stats", adminStatsRoutes);

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "electroshop-api" });
});

// 404 JSON
app.use((req, res) => {
  res.status(404).json({ message: "Not Found", path: req.path });
});

// Global error handler
app.use((err: any, _req: any, res: any, _next: any) => {
  if (err?.issues) {
    // Le premier message est affiché tel quel au client
    return res
      .status(400)
      .json({ message: err.issues[0]?.message ?? "Données invalides", issues: err.issues });
  }
  if (err?.name === "MulterError" || err?.message === ONLY_IMAGES) {
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    return res.status(400).json({ message: tooBig ? "Image trop lourde (5 Mo maximum)" : ONLY_IMAGES });
  }
  // Requête illisible (JSON invalide, corps trop gros…) : erreur du client
  if (err?.status >= 400 && err?.status < 500) {
    return res.status(err.status).json({ message: "Requête invalide" });
  }
  // Le détail reste dans les logs du serveur, il n'est pas envoyé au public
  console.error(err);
  res.status(500).json({ message: "Erreur du serveur, réessayez dans un instant" });
});
