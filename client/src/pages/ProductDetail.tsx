import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { AxiosError } from "axios";
import { Minus, Plus } from "lucide-react";
import { api } from "../api/http";
import type { Product } from "../types";
import { buildImageUrl } from "../utils/image";
import { formatPrice } from "../utils/format";
import { SHOP_WHATSAPP, waUrl } from "../utils/whatsapp";
import { useCart } from "../context/CartContext";
import DeliveryOptions from "../components/DeliveryOptions";
import PriceTag from "../components/PriceTag";
import { buttonClasses } from "../components/ui/buttonClasses";

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [imgIndex, setImgIndex] = useState(0);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    if (!id) return;
    let mounted = true;

    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get<Product>(`/api/products/${id}`);
        if (mounted) setProduct(res.data);
      } catch (e: unknown) {
        const err = e as AxiosError<{ message?: string }>;
        if (mounted)
          setError(err.response?.data?.message ?? "Produit introuvable");
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading)
    return (
      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <div className="photo aspect-square rounded-xl" />
        <p className="text-muted" role="status">
          Chargement du produit…
        </p>
      </div>
    );
  if (error || !product)
    return (
      <div>
        <div className="text-danger">{error ?? "Produit introuvable"}</div>
        <Link to="/shop" className="text-accent-600 underline mt-2 inline-block">
          Retour à la boutique
        </Link>
      </div>
    );

  const images: { url: string; label?: string }[] = product.images?.length
    ? product.images
    : [{ url: "" }];
  const mainImg = buildImageUrl(images[imgIndex]?.url);
  const variant = images[imgIndex]?.label ?? "";
  const hasVariants = images.some((im) => im.label && im.label.trim() !== "");
  const outOfStock = product.stock <= 0;
  const category =
    typeof product.categoryId === "object" && product.categoryId
      ? product.categoryId.name
      : null;

  const specs =
    product.specs && typeof product.specs === "object"
      ? Object.entries(product.specs)
      : [];

  const handleAdd = () => {
    addItem(product, qty, variant);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    addItem(product, qty, variant);
    navigate("/checkout");
  };

  const hasDiscount = !!product.oldPrice && product.oldPrice > product.price;
  const askUrl = waUrl(
    `Bonjour GayeTech Store, j'ai une question sur ce produit : ${product.name}`,
    SHOP_WHATSAPP
  );

  return (
    <div>
      <nav aria-label="Fil d'Ariane" className="mb-6 text-sm text-muted">
        <Link to="/shop" className="hover:underline">
          Boutique
        </Link>
        {typeof product.categoryId === "object" && product.categoryId && (
          <>
            {" / "}
            <Link
              to={`/shop?category=${product.categoryId._id}`}
              className="hover:underline"
            >
              {category}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        {/* Photos */}
        <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <div className="photo aspect-square rounded-xl lg:aspect-[8/7]">
            <img
              src={mainImg}
              alt={product.name}
              className="h-full w-full p-6 md:p-10"
            />
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-3">
              {images.map((im, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setImgIndex(i)}
                  aria-pressed={i === imgIndex}
                  aria-label={im.label || `Photo ${i + 1}`}
                  className={`photo h-20 w-20 rounded-lg border-2 ${
                    i === imgIndex ? "border-accent-500" : "border-transparent"
                  }`}
                >
                  <img
                    src={buildImageUrl(im.url)}
                    alt=""
                    className="h-full w-full p-1.5"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Achat */}
        <div className="min-w-0">
          {product.brand && <p className="text-muted">{product.brand}</p>}
          <h1 className="type-title mt-1 text-3xl md:text-4xl">
            {product.name}
          </h1>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            <PriceTag price={product.price} size="lg" />
            {hasDiscount && (
              <s className="type-price text-2xl text-muted">
                {formatPrice(product.oldPrice!)}
              </s>
            )}
          </div>

          <p
            className={`mt-4 font-semibold ${outOfStock ? "text-danger" : "text-ok"}`}
          >
            {outOfStock
              ? "En rupture de stock"
              : `En stock, ${product.stock} disponible${product.stock > 1 ? "s" : ""}`}
          </p>

          {hasVariants && (
            <fieldset className="mt-6">
              <legend className="text-sm font-semibold">Version</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {images.map(
                  (im, i) =>
                    im.label && (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setImgIndex(i)}
                        aria-pressed={i === imgIndex}
                        className={`min-h-11 rounded-xl border px-4 text-sm font-semibold ${
                          i === imgIndex
                            ? "border-accent-500 bg-accent-500 text-white"
                            : "border-app-strong hover:border-accent-500"
                        }`}
                      >
                        {im.label}
                      </button>
                    )
                )}
              </div>
            </fieldset>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex h-12 items-center rounded-xl border border-app-strong">
              <button
                type="button"
                className="grid h-full w-12 place-items-center disabled:opacity-35"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
                aria-label="Diminuer la quantité"
              >
                <Minus size={16} />
              </button>
              <span className="w-8 text-center font-semibold" aria-live="polite">
                {qty}
              </span>
              <button
                type="button"
                className="grid h-full w-12 place-items-center disabled:opacity-35"
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                disabled={qty >= product.stock}
                aria-label="Augmenter la quantité"
              >
                <Plus size={16} />
              </button>
            </div>

            {/* Sur téléphone, ces deux boutons restent fixés en bas de l'écran */}
            <div className="fixed inset-x-0 bottom-0 z-40 flex gap-3 border-t border-app bg-app px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:flex-1 lg:border-0 lg:p-0">
              <button
                type="button"
                onClick={handleAdd}
                disabled={outOfStock}
                className={`${buttonClasses({ variant: "outline" })} min-h-12 flex-1 !px-3 whitespace-nowrap`}
              >
                {added ? "Ajouté" : "Ajouter au panier"}
              </button>
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={outOfStock}
                className={`${buttonClasses()} min-h-12 flex-1 !px-3 whitespace-nowrap`}
              >
                Commander
              </button>
            </div>
          </div>

          <p role="status" className="mt-3 text-sm">
            {added && (
              <>
                Produit ajouté.{" "}
                <Link to="/cart" className="font-semibold text-link underline">
                  Voir le panier
                </Link>
              </>
            )}
          </p>

          <h2 className="mt-6 mb-3 font-semibold">
            Livraison, à payer à la réception
          </h2>
          <DeliveryOptions />

          <a
            href={askUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex min-h-11 items-center font-semibold text-link hover:underline"
          >
            Poser une question sur ce produit (WhatsApp)
          </a>

          {specs.length > 0 && (
            <section className="mt-10">
              <h2 className="type-title text-xl">Caractéristiques</h2>
              <dl className="mt-4 divide-y divide-[var(--app-border)] border-y border-app">
                {specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[2fr_3fr] gap-4 py-3 text-sm">
                    <dt className="capitalize text-muted">{k}</dt>
                    <dd className="font-semibold">{String(v)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {product.description && (
            <section className="mt-10">
              <h2 className="type-title text-xl">Description</h2>
              <p className="mt-4 max-w-prose whitespace-pre-line leading-relaxed text-soft">
                {product.description}
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
