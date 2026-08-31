import { Link } from "react-router-dom";
import { ShoppingCart } from "lucide-react";
import type { Product } from "../types";
import { buildImageUrl } from "../utils/image";
import { formatPrice } from "../utils/format";
import { useCart } from "../context/CartContext";

export default function ProductCard({ p }: { p: Product }) {
  const { addItem } = useCart();
  const img = buildImageUrl(p.images?.[0]?.url);
  const outOfStock = p.stock <= 0;
  const discount =
    p.oldPrice && p.oldPrice > p.price
      ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
      : 0;

  return (
    <div className="group/card bg-card border border-app rounded-2xl overflow-hidden hover:border-accent-500/40 hover:shadow-lg transition-all duration-300">
      {/* Image */}
      <Link
        to={`/product/${p._id}`}
        className="block relative aspect-square bg-card-2 overflow-hidden"
      >
        <img
          src={img}
          alt={p.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
        />

        {outOfStock && (
          <span className="absolute top-3 left-3 rounded-full bg-red-600/90 text-white text-xs px-3 py-1 font-medium">
            Rupture
          </span>
        )}

        {discount > 0 && !outOfStock && (
          <span className="absolute top-3 left-3 rounded-full bg-accent-500 text-white text-xs px-3 py-1 font-bold shadow">
            -{discount}%
          </span>
        )}
      </Link>

      {/* Content */}
      <div className="p-4">
        <Link to={`/product/${p._id}`}>
          <h3 className="font-bold line-clamp-1 text-app hover:text-accent-600 transition">
            {p.name}
          </h3>
        </Link>

        {p.brand && <p className="text-xs text-faint mt-0.5">{p.brand}</p>}

        <div className="mt-2 flex items-baseline gap-2">
          {discount > 0 && (
            <span className="text-xs text-faint line-through">
              {formatPrice(p.oldPrice!)}
            </span>
          )}
          <span className="font-extrabold text-accent-600">
            {formatPrice(p.price)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => addItem(p)}
          disabled={outOfStock}
          className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-accent-500 text-accent-600 text-sm font-semibold py-2 hover:bg-accent-500 hover:text-white transition disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-accent-600"
        >
          <ShoppingCart size={15} />
          {outOfStock ? "Indisponible" : "Ajouter au panier"}
        </button>
      </div>
    </div>
  );
}
