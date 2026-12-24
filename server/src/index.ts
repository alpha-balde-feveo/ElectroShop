// Doit être le tout premier import : plusieurs modules ci-dessous (config/cloudinary
// notamment) lisent process.env dès leur chargement. En CommonJS les imports
// s'exécutent dans l'ordre du fichier, donc dotenv doit être chargé avant eux —
// sinon ces modules se configurent une fois pour toutes avec des valeurs undefined.
import "dotenv/config";

import { app } from "./app";
import { connectDB } from "./config/db";
import { seedAdmin } from "./seed/seedAdmin";
import { seedCategories } from "./seed/seedCategories";

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

async function bootstrap() {
  await connectDB();
  await seedAdmin();
  await seedCategories();

  app.listen(PORT, () => {
    console.log(`API running on http://localhost:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
