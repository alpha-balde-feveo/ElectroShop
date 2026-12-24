import type { RequestParamHandler } from "express";
import mongoose from "mongoose";

/**
 * À brancher avec router.param("id", …) : un identifiant mal formé (lien
 * tronqué, robot) répond 404 au lieu de faire échouer Mongoose en 500.
 */
export const requireObjectId: RequestParamHandler = (_req, res, next, id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    res.status(404).json({ message: "Élément introuvable" });
    return;
  }
  next();
};

/**
 * Zod remplit les valeurs par défaut même sur un schéma .partial() : sans ce
 * tri, modifier seulement le prix d'un produit effacerait sa description.
 */
export function onlySentFields<T extends object>(data: T, body: unknown): Partial<T> {
  const sent = Object.keys((body ?? {}) as object);
  return Object.fromEntries(
    Object.entries(data).filter(([k]) => sent.includes(k))
  ) as Partial<T>;
}
