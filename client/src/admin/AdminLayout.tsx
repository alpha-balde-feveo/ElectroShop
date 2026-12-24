import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { Command, LogOut, Store } from "lucide-react";
import { clearToken, isLoggedIn } from "./auth";
import CommandPalette from "./CommandPalette";

const LINKS = [
  { to: "/admin", label: "Tableau de bord" },
  { to: "/admin/products", label: "Produits" },
  { to: "/admin/orders", label: "Commandes" },
];

function AdminLinks() {
  return LINKS.map(({ to, label }) => (
    <NavLink
      key={to}
      to={to}
      end={to === "/admin"}
      className={({ isActive }) =>
        `border-b-2 py-3 md:py-1 ${
          isActive
            ? "border-accent-500 text-app"
            : "border-transparent text-muted hover-text-app"
        }`
      }
    >
      {label}
    </NavLink>
  ));
}

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Re-vérifie le token à chaque navigation interne (retour navigateur inclus)
  const authed = isLoggedIn();

  useEffect(() => {
    // Couvre aussi le retour via bfcache (page restaurée depuis le cache)
    const onPageShow = () => {
      if (!isLoggedIn()) navigate("/admin/login", { replace: true });
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [navigate]);

  // Raccourci ⌘K / Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const logout = () => {
    clearToken();
    navigate("/admin/login", { replace: true });
  };

  // Garde au rendu : rien ne s'affiche si non connecté
  if (!authed) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return (
    <div className="min-h-screen bg-app text-app relative">
      {/* ===== NAVBAR (même style que la boutique) ===== */}
      <header className="sticky top-0 z-40 bg-app border-b border-app text-soft">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          {/* Logo */}
          <Link
            to="/admin"
            className="flex items-center gap-2 sm:gap-2.5 type-title text-base sm:text-lg text-app min-w-0"
          >
            <img
              src="/favicon.svg"
              alt=""
              className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg shrink-0"
            />
            <span className="truncate">
              GayeTech Store
            </span>
            <span className="hidden sm:inline-block shrink-0 ml-1 text-xs px-2 py-1 rounded-xl bg-card-2 text-muted font-semibold tracking-normal">
              Admin
            </span>
          </Link>

          <nav
            aria-label="Administration"
            className="hidden md:flex items-center gap-7 text-sm font-semibold"
          >
            <AdminLinks />
          </nav>

          {/* Actions à droite */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              onClick={() => setPaletteOpen(true)}
              aria-label="Recherche (⌘K)"
              className="relative h-11 min-w-11 justify-center px-3 rounded-xl border border-app-strong bg-card hover-card-2 text-app text-sm inline-flex items-center gap-2 transition"
            >
              <Command size={16} />
              <kbd className="hidden sm:inline text-[10px] border border-app-strong rounded px-1.5 py-0.5 text-faint">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/"
              aria-label="Voir la boutique"
              className="h-11 min-w-11 justify-center px-3 rounded-xl border border-app-strong bg-card hover-card-2 text-app text-sm inline-flex items-center transition"
            >
              <Store size={16} />
            </Link>

            <button
              onClick={logout}
              aria-label="Déconnexion"
              className="h-11 min-w-11 justify-center px-3 rounded-xl border border-app-strong bg-card text-app text-sm inline-flex items-center transition hover:bg-red-500/15 hover:border-[var(--app-danger)] hover:text-danger"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
        {/* Sur téléphone, les sections restent accessibles sous l'en-tête */}
        <nav
          aria-label="Administration"
          className="grid grid-cols-3 border-t border-app text-center text-sm font-semibold md:hidden"
        >
          <AdminLinks />
        </nav>
      </header>

      {/* Contenu */}
      <main className="max-w-7xl mx-auto px-4 py-6 md:px-8 md:py-10">
        <Outlet />
      </main>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
