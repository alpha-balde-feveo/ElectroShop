import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";

/** Met le panier à jour à l'ouverture de la page ; true si un prix a changé. */
export function useFreshCart(): boolean {
  const { refresh } = useCart();
  const [priceChanged, setPriceChanged] = useState(false);

  useEffect(() => {
    let mounted = true;
    refresh()
      .then((changed) => mounted && changed && setPriceChanged(true))
      .catch(() => {}); // hors ligne : le serveur revérifie à la commande
    return () => {
      mounted = false;
    };
  }, [refresh]);

  return priceChanged;
}
