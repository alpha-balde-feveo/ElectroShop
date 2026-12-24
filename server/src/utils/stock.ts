import mongoose from "mongoose";
import { ProductModel } from "../models/Product";

export type StockLine = {
  productId: mongoose.Types.ObjectId;
  qty: number;
  nameSnapshot: string;
};

/** Remet en stock les quantités d'une commande. */
export async function releaseStock(lines: StockLine[]): Promise<void> {
  for (const l of lines) {
    await ProductModel.findByIdAndUpdate(l.productId, { $inc: { stock: l.qty } });
  }
}

/**
 * Décrément atomique du stock, article par article : la condition
 * stock >= qty est vérifiée par MongoDB au moment même du $inc, ce qui évite
 * la survente si deux commandes concurrentes visent le dernier exemplaire.
 * Tout ou rien : renvoie la ligne en échec (stock déjà restitué), sinon null.
 */
export async function reserveStock(lines: StockLine[]): Promise<StockLine | null> {
  const reserved: StockLine[] = [];
  for (const l of lines) {
    const updated = await ProductModel.findOneAndUpdate(
      { _id: l.productId, stock: { $gte: l.qty } },
      { $inc: { stock: -l.qty } }
    );
    if (!updated) {
      await releaseStock(reserved);
      return l;
    }
    reserved.push(l);
  }
  return null;
}
