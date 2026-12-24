import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Plus } from "lucide-react";
import type { Product } from "../types";
import { buildImageUrl } from "../utils/image";
import { formatPrice } from "../utils/format";
import { useCart } from "../context/CartContext";
import PriceTag from "./PriceTag";

export default function ProductCard({ p }: { p: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const outOfStock = p.stock <= 0;
  const discount =
    p.oldPrice && p.oldPrice > p.price
      ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
      : 0;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleAdd = () => {
    addItem(p);
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <article className="flex min-w-0 flex-col">
      <Link
        to={`/product/${p._id}`}
        className="photo relative block aspect-square rounded-xl"
      >
        <img
          src={buildImageUrl(p.images?.[0]?.url)}
          alt=""
          loading="lazy"
          className={`h-full w-full p-4 pb-9 ${outOfStock ? "opacity-40" : ""}`}
        />
        <PriceTag price={p.price} className="absolute bottom-0 right-0" />
      </Link>

      <div className="mt-3 flex-1">
        {p.brand && <p className="text-sm text-muted">{p.brand}</p>}
        <h3 className="font-semibold leading-snug line-clamp-2">
          <Link to={`/product/${p._id}`} className="hover:text-accent-600">
            {p.name}
          </Link>
        </h3>
        {discount > 0 && !outOfStock && (
          <p className="mt-1 text-sm text-muted">
            <s>{formatPrice(p.oldPrice!)}</s>{" "}
            <span className="font-semibold text-app">-{discount} %</span>
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={handleAdd}
        disabled={outOfStock}
        aria-label={
          outOfStock ? `${p.name} : en rupture` : `Ajouter ${p.name} au panier`
        }
        className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-app-strong px-3 text-sm font-semibold transition-colors hover:border-accent-500 hover:bg-accent-500 hover:text-white disabled:pointer-events-none disabled:text-muted"
      >
        {!outOfStock && (added ? <Check size={16} /> : <Plus size={16} />)}
        {outOfStock ? "En rupture" : added ? "Ajouté" : "Ajouter"}
      </button>
    </article>
  );
}
