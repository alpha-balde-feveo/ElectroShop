import { useState } from "react";
import type { FormEvent } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Moon, Phone, Search, ShoppingCart, Sun } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useTheme } from "../../context/ThemeContext";
import { SHOP_WHATSAPP_DISPLAY, SHOP_WHATSAPP_TEL } from "../../utils/whatsapp";

export default function Header() {
  const { count } = useCart();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `transition ${
      isActive ? "text-accent-600 font-semibold" : "hover-text-app"
    }`;

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur bg-[color-mix(in_srgb,var(--app-bg)_85%,transparent)]">
      {/* Bandeau promo */}
      <div className="bg-accent-600 text-white text-xs">
        <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-4">
          <a
            href={`tel:${SHOP_WHATSAPP_TEL}`}
            className="hidden sm:inline-flex items-center gap-1.5 hover:text-white/80 transition"
          >
            <Phone size={12} /> {SHOP_WHATSAPP_DISPLAY}
          </a>
          <span className="mx-auto sm:mx-0">
            Livraison 24h à Dakar · Paiement à la livraison
          </span>
          <Link to="/shop" className="hidden sm:inline hover:text-white/80 transition">
            Voir la boutique →
          </Link>
        </div>
      </div>

      <div className="border-b border-app">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-extrabold tracking-wide text-lg text-app shrink-0"
          >
            <img src="/favicon.svg" alt="" className="h-8 w-8 rounded-lg" />
            GAYE<span className="text-accent-600">TECH</span>&nbsp;STORE
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-muted shrink-0">
            <NavLink to="/" end className={navCls}>
              Accueil
            </NavLink>
            <NavLink to="/shop" className={navCls}>
              Boutique
            </NavLink>
          </nav>

          <form onSubmit={submitSearch} className="flex-1 hidden md:block">
            <div className="relative max-w-md">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un produit..."
                className="w-full rounded-xl border border-app bg-card-2 pl-9 pr-3 py-2 text-sm text-app placeholder-gray-500 outline-none focus:ring-2 focus:ring-accent-500/40 transition"
              />
            </div>
          </form>

          <div className="flex items-center gap-3 ml-auto shrink-0">
            {/* Bascule clair / sombre */}
            <button
              onClick={toggle}
              aria-label={
                theme === "dark" ? "Passer en thème clair" : "Passer en thème sombre"
              }
              title={theme === "dark" ? "Thème clair" : "Thème sombre"}
              className="px-3 py-2 rounded-xl border border-app-strong bg-card-2 hover:text-accent-600 text-app text-sm inline-flex items-center transition"
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <Link
              to="/cart"
              aria-label="Panier"
              className="relative px-3 py-2 rounded-xl border border-app-strong bg-card-2 hover:text-accent-600 text-app text-sm inline-flex items-center gap-2 transition"
            >
              <ShoppingCart size={16} />
              {count > 0 && (
                <span className="absolute -top-2 -right-2 inline-flex items-center justify-center text-xs w-5 h-5 rounded-full bg-accent-500 text-white font-bold">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
