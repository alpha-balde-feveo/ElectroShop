import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import type { AxiosError } from "axios";
import { Minus, Plus, RotateCcw, ShoppingCart, Truck } from "lucide-react";
import { api } from "../api/http";
import type { Product } from "../types";
import { buildImageUrl } from "../utils/image";
import { formatPrice } from "../utils/format";
import { useCart } from "../context/CartContext";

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

  if (loading) return <div className="text-muted">Chargement...</div>;
  if (error || !product)
    return (
      <div>
        <div className="text-red-600">{error ?? "Produit introuvable"}</div>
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

  return (
    <div>
      <div className="text-sm text-faint mb-6">
        <Link to="/shop" className="hover-text-app">
          Boutique
        </Link>{" "}
        / {product.name}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Images */}
        <div>
          <div className="aspect-square bg-card-2 rounded-3xl overflow-hidden border border-app">
            <img
              src={mainImg}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-2 flex-wrap">
              {images.map((im, i) => (
                <button
                  key={i}
                  onClick={() => setImgIndex(i)}
                  title={im.label || `${product.name} ${i + 1}`}
                  className={`rounded-xl overflow-hidden border-2 transition ${
                    i === imgIndex
                      ? "border-accent-500 shadow-lg shadow-accent-500/20"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={buildImageUrl(im.url)}
                    alt={im.label || `${product.name} ${i + 1}`}
                    className="h-20 w-20 object-cover"
                  />
                  {im.label && (
                    <span
                      className={`block text-[10px] font-semibold py-0.5 text-center ${
                        i === imgIndex
                          ? "bg-accent-500 text-white"
                          : "bg-card-2 text-muted"
                      }`}
                    >
                      {im.label}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Infos */}
        <div>
          {category && (
            <div className="text-sm text-accent-600 font-semibold uppercase tracking-widest">{category}</div>
          )}
          <h1 className="text-3xl font-bold mt-1">
            {product.name}
            {variant && (
              <span className="ml-3 align-middle text-sm font-semibold px-3 py-1 rounded-full bg-accent-500/15 text-accent-600 border border-accent-500/30">
                {variant}
              </span>
            )}
          </h1>

          {/* Choix de variante */}
          {hasVariants && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted">Version :</span>
              {images.map(
                (im, i) =>
                  im.label && (
                    <button
                      key={i}
                      onClick={() => setImgIndex(i)}
                      className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition ${
                        i === imgIndex
                          ? "bg-accent-500 border-accent-500 text-white"
                          : "border-app-strong text-muted hover-text-app hover:border-accent-500/50"
                      }`}
                    >
                      {im.label}
                    </button>
                  )
              )}
            </div>
          )}
          {product.brand && (
            <div className="text-faint mt-1">Marque : {product.brand}</div>
          )}

          <div className="mt-4 flex items-center gap-3">
            {product.oldPrice && product.oldPrice > product.price && (
              <span className="text-lg text-faint line-through">
                {formatPrice(product.oldPrice)}
              </span>
            )}
            <span className="text-3xl font-extrabold text-accent-600">
              {formatPrice(product.price)}
            </span>
          </div>

          <div className="mt-3 text-sm">
            {outOfStock ? (
              <span className="text-red-400 font-medium">Rupture de stock</span>
            ) : (
              <span className="text-green-400 font-medium">
                En stock ({product.stock} disponibles)
              </span>
            )}
          </div>

          {product.description && (
            <p className="mt-4 text-muted leading-relaxed">
              {product.description}
            </p>
          )}

          {/* Quantité + Ajouter */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center border border-app-strong rounded-xl bg-card-2">
              <button
                className="p-3 hover:text-accent-600 disabled:opacity-40"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={qty <= 1}
                aria-label="Diminuer"
              >
                <Minus size={16} />
              </button>
              <span className="w-10 text-center font-semibold">{qty}</span>
              <button
                className="p-3 hover:text-accent-600 disabled:opacity-40"
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                disabled={qty >= product.stock}
                aria-label="Augmenter"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              onClick={handleBuyNow}
              disabled={outOfStock}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-accent-500 text-white hover:bg-accent-600 transition font-semibold shadow-lg shadow-accent-500/20 disabled:opacity-50 disabled:hover:bg-accent-500"
            >
              Acheter maintenant
            </button>

            <button
              onClick={handleAdd}
              disabled={outOfStock}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-accent-500 text-accent-600 hover:bg-accent-500 hover:text-white transition font-semibold disabled:opacity-50 disabled:hover:bg-transparent disabled:hover:text-accent-600"
            >
              <ShoppingCart size={18} />
              {added ? "Ajouté ✓" : "Ajouter au panier"}
            </button>
          </div>

          {added && (
            <div className="mt-3 text-sm text-green-400">
              Produit ajouté au panier.{" "}
              <Link to="/cart" className="underline font-medium">
                Voir le panier
              </Link>
            </div>
          )}

          {/* Specs */}
          {specs.length > 0 && (
            <div className="mt-6">
              <h2 className="font-bold text-lg mb-3">Caractéristiques</h2>
              <div className="rounded-2xl border border-app bg-card divide-y divide-app overflow-hidden">
                {specs.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between gap-4 px-5 py-3 text-sm odd:bg-card-2"
                  >
                    <span className="text-muted capitalize">{k}</span>
                    <span className="font-semibold text-app text-right">
                      {String(v)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Livraison / retour */}
          <div className="mt-6 rounded-xl border border-app divide-y divide-app text-sm">
            <div className="flex items-center gap-3 p-4">
              <Truck size={18} className="text-accent-600 shrink-0" />
              <div>
                <div className="font-semibold">Livraison à domicile</div>
                <div className="text-faint">
                  24h à Dakar, 2 à 4 jours partout au Sénégal. Payez à la
                  réception.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4">
              <RotateCcw size={18} className="text-accent-600 shrink-0" />
              <div>
                <div className="font-semibold">Besoin d'aide ?</div>
                <div className="text-faint">
                  Produit non conforme à la livraison ? Contactez-nous sur
                  WhatsApp.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
