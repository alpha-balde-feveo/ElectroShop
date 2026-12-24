import { Link } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { buildImageUrl } from "../utils/image";
import { formatPrice } from "../utils/format";
import { useFreshCart } from "../utils/useFreshCart";
import { LinkButton } from "../components/ui/Button";
import EmptyCart from "../components/EmptyCart";

export default function Cart() {
  const { items, subtotal, setQty, removeItem, clear } = useCart();
  const priceChanged = useFreshCart();

  if (items.length === 0) return <EmptyCart />;

  const unavailable = items.some((i) => i.product.stock <= 0);

  return (
    <div>
      <h1 className="type-title text-3xl md:text-4xl">Mon panier</h1>
      {priceChanged && (
        <p role="status" className="mt-4 rounded-xl bg-card-2 px-4 py-3 text-sm">
          Certains prix ont changé depuis votre dernière visite. Votre panier
          affiche les prix actuels.
        </p>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.7fr_1fr] lg:gap-16">
        <div>
          <ul className="divide-y divide-[var(--app-border)] border-y border-app">
            {items.map(({ product, qty, variant }) => {
              const out = product.stock <= 0;
              return (
                <li key={product._id + (variant ?? "")} className="flex gap-4 py-5">
                  <Link
                    to={`/product/${product._id}`}
                    className="photo h-24 w-24 shrink-0 rounded-xl sm:h-28 sm:w-28"
                  >
                    <img
                      src={buildImageUrl(product.images?.[0]?.url)}
                      alt=""
                      className={`h-full w-full p-2 ${out ? "opacity-40" : ""}`}
                    />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <Link
                        to={`/product/${product._id}`}
                        className="font-semibold leading-snug hover:text-accent-600"
                      >
                        {product.name}
                      </Link>
                      <span className="type-price text-xl">
                        {formatPrice(product.price * qty)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                      {variant && `${variant}, `}
                      {formatPrice(product.price)} l'unité
                    </p>
                    {out && (
                      <p className="mt-1 text-sm font-semibold text-danger">
                        N'est plus disponible, retirez-le pour commander
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex h-11 items-center rounded-xl border border-app-strong">
                        <button
                          type="button"
                          className="grid h-full w-11 place-items-center disabled:opacity-35"
                          onClick={() => setQty(product._id, qty - 1, variant)}
                          disabled={qty <= 1}
                          aria-label={`Diminuer la quantité de ${product.name}`}
                        >
                          <Minus size={15} />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">
                          {qty}
                        </span>
                        <button
                          type="button"
                          className="grid h-full w-11 place-items-center disabled:opacity-35"
                          onClick={() => setQty(product._id, qty + 1, variant)}
                          disabled={qty >= product.stock}
                          aria-label={`Augmenter la quantité de ${product.name}`}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(product._id, variant)}
                        className="grid h-11 w-11 place-items-center rounded-xl text-muted hover-card-2"
                        aria-label={`Retirer ${product.name} du panier`}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={clear}
            className="mt-3 min-h-11 text-sm text-muted hover:underline"
          >
            Vider le panier
          </button>
        </div>

        <aside className="h-fit rounded-xl bg-card-2 p-6 lg:sticky lg:top-28">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-semibold">Sous-total</span>
            <span className="type-price text-3xl">{formatPrice(subtotal)}</span>
          </div>
          <p className="mt-2 text-sm text-muted">
            Livraison en plus, ou retrait gratuit à Dakar. Vous choisissez à
            l'étape suivante.
          </p>
          {unavailable ? (
            <p className="mt-6 text-sm font-semibold text-danger">
              Retirez les articles indisponibles pour continuer.
            </p>
          ) : (
            <LinkButton to="/checkout" size="lg" fullWidth className="mt-6">
              Passer la commande
            </LinkButton>
          )}
          <Link
            to="/shop"
            className="mt-3 flex min-h-11 items-center justify-center text-sm font-semibold text-link hover:underline"
          >
            Continuer mes achats
          </Link>
        </aside>
      </div>
    </div>
  );
}
