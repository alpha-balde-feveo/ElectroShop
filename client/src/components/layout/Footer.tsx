import { Link } from "react-router-dom";
import {
  SHOP_WHATSAPP_DISPLAY,
  SHOP_WHATSAPP_TEL,
  waContactUrl,
} from "../../utils/whatsapp";

const linkCls = "inline-block py-1.5 text-white/75 hover:text-white";

/** Pied de page toujours bleu nuit : couleurs fixes, indépendantes du thème. */
export default function Footer() {
  return (
    <footer className="bg-accent-900 text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-[2fr_1fr_1fr] md:px-8">
        <div>
          <p className="type-title text-2xl">GayeTech Store</p>
          <p className="mt-3 max-w-sm text-white/75">
            Matériel informatique, smartphones, gaming et accessoires à Dakar.
            Paiement à la livraison, en espèces ou par mobile money.
          </p>
        </div>

        <nav aria-label="Pied de page">
          <p className="font-semibold">Boutique</p>
          <ul className="mt-2 text-sm">
            <li>
              <Link to="/shop" className={linkCls}>
                Tous les produits
              </Link>
            </li>
            <li>
              <Link to="/cart" className={linkCls}>
                Mon panier
              </Link>
            </li>
            <li>
              <Link to="/suivre-commande" className={linkCls}>
                Suivre ma commande
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <p className="font-semibold">Contact</p>
          <ul className="mt-2 text-sm">
            <li>
              <a href={`tel:${SHOP_WHATSAPP_TEL}`} className={linkCls}>
                {SHOP_WHATSAPP_DISPLAY}
              </a>
            </li>
            <li>
              <a
                href={waContactUrl()}
                target="_blank"
                rel="noreferrer"
                className={linkCls}
              >
                Écrire sur WhatsApp
              </a>
            </li>
            <li>
              <a href="mailto:contact@gayetechstore.sn" className={linkCls}>
                contact@gayetechstore.sn
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="mx-auto max-w-7xl px-4 pb-8 text-sm text-white/60 md:px-8">
        © {new Date().getFullYear()} GayeTech Store, Dakar, Sénégal
      </p>
    </footer>
  );
}
