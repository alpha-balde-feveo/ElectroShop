import type { Order } from "../types";

export const STATUS_LABELS: Record<Order["status"], string> = {
  PENDING: "En attente",
  PAID: "Payée",
  SHIPPED: "Expédiée",
  DELIVERED: "Livrée",
  CANCELED: "Annulée",
};

/** Couleur de la pastille ; le libellé est toujours écrit à côté. */
export const STATUS_DOT: Record<Order["status"], string> = {
  PENDING: "bg-[#e0a100]",
  PAID: "bg-[#3b82d6]",
  SHIPPED: "bg-[#8b5cc7]",
  DELIVERED: "bg-[#2a9d5c]",
  CANCELED: "bg-[#d64545]",
};
