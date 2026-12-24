import { randomInt } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import asyncHandler from "express-async-handler";
import rateLimit from "express-rate-limit";
import { adminAuth } from "../middleware/adminAuth";
import { OrderModel } from "../models/Order";
import { ProductModel } from "../models/Product";
import { PromoCodeModel } from "../models/PromoCode";
import { clientIpKey } from "../utils/clientIp";
import { requireObjectId } from "../utils/http";
import { releaseStock, reserveStock } from "../utils/stock";

const router = Router();
router.param("id", requireObjectId);

/** Numéro sénégalais : 9 chiffres commençant par 7, indicatif 221 optionnel. */
function isValidSenegalPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("221") ? digits.slice(3) : digits;
  return /^7\d{8}$/.test(local);
}

function localPhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("221") ? digits.slice(3) : digits;
}

/** Code de retrait à 6 chiffres, non-devinable, vérifié par le staff en boutique. */
function generatePickupCode(): string {
  return String(randomInt(100000, 1000000));
}

// 20 recherches / 15 min par IP — évite l'énumération automatisée de commandes.
const lookupLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyGenerator: clientIpKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Trop de tentatives, réessayez dans quelques minutes." }
});

// Chaque commande réserve du stock sans paiement : ces trois plafonds limitent
// ce qu'un plaisantin peut bloquer. Le plafond par IP reste assez haut pour les
// clients mobiles, qui partagent souvent une même adresse publique.
const MAX_ORDERS_PER_IP_PER_HOUR = 10;
const MAX_PENDING_PER_PHONE_PER_DAY = 3;
const MAX_UNITS_PER_ORDER = 10;

const createOrderLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: MAX_ORDERS_PER_IP_PER_HOUR,
  keyGenerator: clientIpKey,
  // Une commande refusée ne réserve rien : elle ne compte pas.
  skipFailedRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Trop de commandes depuis cette connexion. Réessayez plus tard ou contactez-nous sur WhatsApp."
  }
});

const createOrderSchema = z
  .object({
    customerName: z.string().trim().min(2, "Indiquez votre nom complet"),
    phone: z
      .string()
      .refine(isValidSenegalPhone, {
        message: "Numéro de téléphone invalide (9 chiffres, ex : 77 123 45 67)"
      }),
    address: z.string().optional().default(""),
    city: z.string().optional().default(""),
    notes: z.string().optional().default(""),

    shipping: z
      .enum(["STANDARD", "EXPRESS", "PICKUP"])
      .optional()
      .default("STANDARD"),
    paymentMethod: z
      .enum(["ON_DELIVERY", "WAVE", "CASH_ON_SITE"])
      .optional()
      .default("ON_DELIVERY"),
    promoCode: z.string().optional().default(""),

    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          qty: z.coerce.number().int().min(1),
          variant: z.string().optional().default("")
        })
      )
      .min(1)
  })
  .superRefine((data, ctx) => {
    // L'adresse n'est requise que pour une livraison
    if (data.shipping !== "PICKUP") {
      if (data.address.trim().length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["address"],
          message: "Adresse requise pour la livraison"
        });
      }
      if (data.city.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["city"],
          message: "Ville requise pour la livraison"
        });
      }
    }
    // Wave / espèces sur place uniquement pour le retrait en boutique
    if (data.shipping === "PICKUP" && data.paymentMethod === "ON_DELIVERY") {
      ctx.addIssue({
        code: "custom",
        path: ["paymentMethod"],
        message: "Choisissez Wave ou espèces pour un retrait en boutique"
      });
    }
    // TODO: réactiver une fois l'intégration Wave Checkout API finalisée
    // (webhook de confirmation de paiement) — pour l'instant le paiement
    // Wave n'est qu'un QR statique, non vérifié côté serveur.
    if (data.paymentMethod === "WAVE") {
      ctx.addIssue({
        code: "custom",
        path: ["paymentMethod"],
        message: "Le paiement Wave n'est pas encore disponible"
      });
    }
  });

const SHIPPING_FEES: Record<string, number> = {
  STANDARD: 1500,
  EXPRESS: 3000,
  PICKUP: 0
};

// PUBLIC - create order
router.post(
  "/",
  createOrderLimiter,
  asyncHandler(async (req, res) => {
    const data = createOrderSchema.parse(req.body);

    const units = data.items.reduce((sum, i) => sum + i.qty, 0);
    if (units > MAX_UNITS_PER_ORDER) {
      res.status(400).json({
        message: `Maximum ${MAX_UNITS_PER_ORDER} articles par commande en ligne. Pour une plus grande quantité, contactez-nous sur WhatsApp.`
      });
      return;
    }

    // Le téléphone est stocké tel que saisi : on compare les chiffres locaux.
    const phoneLocal = localPhoneDigits(data.phone);
    const pending = await OrderModel.find({
      status: "PENDING",
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    }).select("phone");
    const pendingForPhone = pending.filter(
      (o) => localPhoneDigits(String(o.phone)) === phoneLocal
    ).length;
    if (pendingForPhone >= MAX_PENDING_PER_PHONE_PER_DAY) {
      res.status(429).json({
        message: "Vous avez déjà plusieurs commandes en attente. Contactez-nous sur WhatsApp pour les confirmer."
      });
      return;
    }

    const shippingFee = SHIPPING_FEES[data.shipping] ?? 1500;

    const snapshots: any[] = [];
    let subtotal = 0;

    for (const item of data.items) {
      if (!mongoose.Types.ObjectId.isValid(item.productId)) {
        res.status(400).json({ message: "Produit invalide" });
        return;
      }

      const product = await ProductModel.findById(item.productId);
      if (!product) {
        res.status(404).json({ message: "Un produit de votre panier n'est plus en vente" });
        return;
      }

      if (product.stock < item.qty) {
        res.status(400).json({ message: `Stock insuffisant pour ${product.name}` });
        return;
      }

      subtotal += product.price * item.qty;

      snapshots.push({
        productId: product._id,
        nameSnapshot:
          product.name + (item.variant ? ` — ${item.variant}` : ""),
        priceSnapshot: product.price,
        qty: item.qty
      });
    }

    // Promo
    let discount = 0;
    const promoCode = data.promoCode.trim().toUpperCase();

    if (promoCode) {
      const promo = await PromoCodeModel.findOne({ code: promoCode, active: true });
      if (!promo) {
        res.status(400).json({ message: "Code promo invalide" });
        return;
      }

      if (promo.expiry && promo.expiry.getTime() < Date.now()) {
        res.status(400).json({ message: "Ce code promo a expiré" });
        return;
      }

      if (promo.type === "PERCENT") discount = Math.round((subtotal * promo.value) / 100);
      else discount = promo.value;

      if (discount > subtotal) discount = subtotal;
    }

    const total = subtotal - discount + shippingFee;

    const outOfStock = await reserveStock(snapshots);
    if (outOfStock) {
      res
        .status(409)
        .json({ message: `Stock épuisé entre-temps pour ${outOfStock.nameSnapshot}` });
      return;
    }

    try {
      const order = await OrderModel.create({
        customerName: data.customerName,
        phone: data.phone,
        address: data.address,
        city: data.city,
        notes: data.notes,
        items: snapshots,
        shippingMode: data.shipping,
        paymentMethod: data.paymentMethod,
        promoCode,
        subtotal,
        discount,
        shippingFee,
        total,
        status: "PENDING",
        pickupCode: data.shipping === "PICKUP" ? generatePickupCode() : undefined
      });

      res.status(201).json(order);
    } catch (err) {
      // La commande n'a pas pu être créée : on restitue le stock décrémenté.
      await releaseStock(snapshots);
      throw err;
    }
  })
);

// PUBLIC - retrouver sa commande (référence courte + téléphone)
router.post(
  "/lookup",
  lookupLimiter,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      reference: z.string().min(4, "Numéro de commande incomplet"),
      phone: z.string().min(4, "Numéro de téléphone incomplet")
    });
    const { reference, phone } = schema.parse(req.body);

    const ref = reference.replace(/[\s#]/g, "").toUpperCase();
    const phoneLocal = localPhoneDigits(phone);

    // La référence courte = les 8 derniers caractères de l'_id Mongo
    // (celle affichée sur la confirmation / la facture WhatsApp).
    // Le format est imposé : la saisie finit dans une expression régulière, et
    // "...." retrouvait n'importe quelle commande à partir du seul téléphone.
    const candidates = !/^[0-9A-F]{8}$/.test(ref) ? [] : await OrderModel.aggregate([
      { $addFields: { idStr: { $toUpper: { $toString: "$_id" } } } },
      { $match: { idStr: { $regex: `${ref}$` } } }
    ]);

    const match = candidates.find(
      (o) => localPhoneDigits(String(o.phone)) === phoneLocal
    );

    if (!match) {
      res.status(404).json({
        message: "Commande introuvable. Vérifiez le numéro de commande et le téléphone."
      });
      return;
    }

    const order = await OrderModel.findById(match._id);
    res.json(order);
  })
);

// ADMIN - list orders
router.get(
  "/",
  adminAuth,
  asyncHandler(async (_req, res) => {
    const orders = await OrderModel.find().sort({ createdAt: -1 });
    res.json(orders);
  })
);

// ADMIN - order detail
router.get(
  "/:id",
  adminAuth,
  asyncHandler(async (req, res) => {
    const order = await OrderModel.findById(req.params.id);
    if (!order) {
      res.status(404).json({ message: "Commande introuvable" });
      return;
    }
    res.json(order);
  })
);

// ADMIN - update status
router.put(
  "/:id/status",
  adminAuth,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      status: z.enum(["PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELED"])
    });

    const { status } = schema.parse(req.body);

    const order = await OrderModel.findById(req.params.id);
    if (!order) {
      res.status(404).json({ message: "Commande introuvable" });
      return;
    }
    if (order.status === status) {
      res.json(order);
      return;
    }

    const canceling = status === "CANCELED";
    // Réactiver une commande annulée reprend le stock que l'annulation a rendu.
    const reserving = order.status === "CANCELED" && order.stockReleased === true;

    if (reserving) {
      const outOfStock = await reserveStock(order.items);
      if (outOfStock) {
        res.status(409).json({
          message: `Stock insuffisant pour réactiver la commande : ${outOfStock.nameSnapshot}`
        });
        return;
      }
    }

    // Filtrer sur l'ancien statut garantit qu'un double clic ou deux admins
    // simultanés ne remettent pas deux fois les articles en stock.
    const updated = await OrderModel.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { status, ...(canceling || reserving ? { stockReleased: canceling } : {}) },
      { new: true }
    );
    if (!updated) {
      if (reserving) await releaseStock(order.items);
      res.status(409).json({ message: "La commande vient d'être modifiée. Rechargez la page." });
      return;
    }

    if (canceling) await releaseStock(order.items);

    res.json(updated);
  })
);

export default router;
