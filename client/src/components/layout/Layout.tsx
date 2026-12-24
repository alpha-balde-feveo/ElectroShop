import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import Header from "./Header";
import Footer from "./Footer";
import MobileNav from "./MobileNav";
import WhatsAppButton from "../WhatsAppButton";

export default function Layout() {
  const { pathname } = useLocation();
  const fullBleed = pathname === "/"; // la page d'accueil gère sa propre mise en page
  // Fiche produit et commande : le bas de l'écran est réservé à l'action principale
  const focused = pathname.startsWith("/product/") || pathname === "/checkout";

  return (
    <div className="flex min-h-screen flex-col bg-app pb-[calc(4.5rem+env(safe-area-inset-bottom))] text-app lg:pb-0">
      <Header />
      <main
        className={
          fullBleed
            ? "flex-1"
            : "mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-8 md:py-10"
        }
      >
        <Outlet />
      </main>
      <Footer />
      {!focused && <MobileNav />}
      {/* Au panier, la bulle recouvrirait le bouton « Passer la commande » */}
      <WhatsAppButton hiddenOnMobile={focused || pathname === "/cart"} />
      {/* À l'ouverture directe d'une page, la clé vaut toujours "default" : on se base sur l'adresse */}
      <ScrollRestoration getKey={(l) => (l.key === "default" ? l.pathname : l.key)} />
    </div>
  );
}
