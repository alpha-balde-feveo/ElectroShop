import { NavLink } from "react-router-dom";
import { House, LayoutGrid, PackageSearch, ShoppingCart } from "lucide-react";
import { useCart } from "../../context/CartContext";

const LINKS = [
  { to: "/", label: "Accueil", icon: House },
  { to: "/shop", label: "Boutique", icon: LayoutGrid },
  { to: "/suivre-commande", label: "Suivi", icon: PackageSearch },
  { to: "/cart", label: "Panier", icon: ShoppingCart },
];

/** Barre de navigation basse, sur téléphone uniquement. */
export default function MobileNav() {
  const { count } = useCart();

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-app bg-app pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {LINKS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          className={({ isActive }) =>
            `relative flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
              isActive ? "text-link" : "text-muted"
            }`
          }
        >
          <span className="relative">
            <Icon size={22} />
            {to === "/cart" && count > 0 && (
              <span className="absolute -right-3 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-accent-500 px-1 text-xs font-bold text-white">
                {count}
              </span>
            )}
          </span>
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
