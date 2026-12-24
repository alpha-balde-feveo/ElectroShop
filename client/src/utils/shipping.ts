import type { ShippingMode } from "../types";

/** Tarifs affichés sur l'accueil, la fiche produit et la commande. */
export const SHIPPING_FEES: Record<ShippingMode, number> = {
  STANDARD: 1500,
  EXPRESS: 3000,
  PICKUP: 0,
};
