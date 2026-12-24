import { useState } from "react";
import type { FormEvent } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Moon, Search, ShoppingCart, Sun } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useTheme } from "../../context/ThemeContext";

export default function Header() {
  const { count } = useCart();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");

  const navCls = ({ isActive }: { isActive: boolean }) =>
    `border-b-2 py-1 ${
      isActive
        ? "border-accent-500 text-app"
        : "border-transparent text-muted hover-text-app"
    }`;

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  const themeLabel =
    theme === "dark" ? "Passer en thème clair" : "Passer en thème sombre";

  return (
    <header className="z-40 border-b border-app bg-app lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3 md:px-8 lg:flex-nowrap lg:py-4">
        <Link
          to="/"
          className="type-title flex shrink-0 items-center gap-2.5 text-lg"
        >
          <img src="/favicon.svg" alt="" className="h-9 w-9" />
          GayeTech Store
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden shrink-0 items-center gap-6 text-sm font-semibold lg:flex"
        >
          <NavLink to="/shop" className={navCls}>
            Boutique
          </NavLink>
          <NavLink to="/suivre-commande" className={navCls}>
            Suivre ma commande
          </NavLink>
        </nav>

        <form
          onSubmit={submitSearch}
          role="search"
          className="relative order-last w-full lg:order-none lg:w-auto lg:flex-1"
        >
          <Search
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          {/* 16 px minimum : en dessous, iOS zoome sur le champ */}
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Rechercher un produit"
            placeholder="Rechercher un produit"
            className="h-11 w-full rounded-xl bg-card-2 pl-11 pr-3 text-base text-app placeholder:text-[var(--app-muted)]"
          />
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
          <button
            onClick={toggle}
            aria-label={themeLabel}
            title={themeLabel}
            className="grid h-11 w-11 place-items-center rounded-xl hover-card-2"
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          <Link
            to="/cart"
            className="hidden h-11 items-center gap-2 rounded-xl bg-accent-500 px-4 text-sm font-semibold text-white hover:bg-accent-700 lg:inline-flex"
          >
            <ShoppingCart size={18} />
            Panier{count > 0 && ` (${count})`}
          </Link>
        </div>
      </div>
    </header>
  );
}
