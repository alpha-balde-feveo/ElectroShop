import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/http";
import type { Category, Product } from "../types";
import DeliveryOptions from "../components/DeliveryOptions";
import PriceTag from "../components/PriceTag";
import ProductCard from "../components/ProductCard";
import { buildImageUrl } from "../utils/image";
import { waContactUrl } from "../utils/whatsapp";

const createdTime = (p: Product) =>
  p.createdAt ? new Date(p.createdAt).getTime() : 0;

const discountRate = (p: Product) =>
  p.oldPrice && p.oldPrice > p.price ? (p.oldPrice - p.price) / p.oldPrice : 0;

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<Product[]>("/api/products")
      .then((res) => setProducts(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
    api
      .get<Category[]>("/api/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  const newest = useMemo(
    () => [...products].sort((a, b) => createdTime(b) - createdTime(a)),
    [products]
  );

  const deals = useMemo(
    () =>
      products
        .filter((p) => discountRate(p) > 0 && p.stock > 0)
        .sort((a, b) => discountRate(b) - discountRate(a)),
    [products]
  );

  const featured = deals[0] ?? newest.find((p) => p.stock > 0) ?? newest[0];
  // Le produit du hero n'est pas répété juste en dessous
  const otherDeals = deals.filter((p) => p !== featured).slice(0, 4);
  const others = newest
    .filter((p) => p !== featured && !otherDeals.includes(p))
    .slice(0, 8);

  // Seuls les rayons qui contiennent au moins un produit sont montrés
  const aisles = useMemo(
    () =>
      categories
        .map((c) => {
          const items = products.filter(
            (p) =>
              (typeof p.categoryId === "object"
                ? p.categoryId?._id
                : p.categoryId) === c._id
          );
          return { category: c, count: items.length, cover: items[0] };
        })
        .filter((a) => a.count > 0),
    [categories, products]
  );

  return (
    <>
      <Hero product={featured} loading={loading} />
      {aisles.length > 1 && <Aisles aisles={aisles} />}
      <ProductRow title="En promotion" products={otherDeals} />
      <ProductRow title="Derniers arrivages" products={others} />
      <Delivery />
      <AskUs />
    </>
  );
}

const container = "mx-auto w-full max-w-7xl px-4 md:px-8";

/* ================= HERO ================= */

function Hero({ product, loading }: { product?: Product; loading: boolean }) {
  return (
    <section className="grid border-b border-app lg:min-h-[34rem] lg:grid-cols-[1.1fr_1fr]">
      {/* Le texte s'aligne sur la grille du site, le bleu va jusqu'au bord */}
      <div className="flex flex-col justify-center bg-accent-500 px-4 pb-14 pt-10 text-white md:px-8 lg:py-20 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-16">
        <h1 className="type-display text-[2.6rem] sm:text-6xl">
          Votre commande arrive, ensuite vous payez
        </h1>
        <p className="mt-5 max-w-md text-lg text-white/85">
          Matériel informatique, smartphones, gaming et accessoires, livrés à
          Dakar et partout au Sénégal.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/shop"
            className="inline-flex min-h-12 items-center rounded-xl bg-white px-6 font-semibold text-accent-500 hover:bg-accent-100"
          >
            Voir les produits
          </Link>
          <a
            href={waContactUrl()}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-12 items-center rounded-xl border border-white/50 px-6 font-semibold hover:border-white"
          >
            Écrire sur WhatsApp
          </a>
        </div>
      </div>

      {(product || loading) && (
        <div className="photo relative min-h-80">
          {product && (
            <Link
              to={`/product/${product._id}`}
              className="absolute inset-0 block text-ink"
            >
              <img
                src={buildImageUrl(product.images?.[0]?.url)}
                alt=""
                className="absolute inset-0 h-full w-full px-8 pb-20 pt-12 lg:px-14 lg:pb-32 lg:pt-10"
              />
              {/* L'étiquette chevauche la couture entre le bleu et la photo */}
              <div className="lg:absolute lg:bottom-9 lg:-left-10 lg:right-8 lg:flex lg:items-center lg:gap-6">
                <PriceTag
                  price={product.price}
                  size="lg"
                  className="absolute -top-7 right-4 shrink-0 lg:static"
                />
                <span className="absolute inset-x-4 bottom-6 text-lg font-semibold leading-snug lg:static">
                  {product.name}
                </span>
              </div>
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

/* ================= RAYONS ================= */

function Aisles({
  aisles,
}: {
  aisles: { category: Category; count: number; cover: Product }[];
}) {
  return (
    <section className={`${container} pt-14`}>
      <h2 className="type-title text-2xl md:text-3xl">Rayons</h2>
      <ul className="scrollbar-hide -mx-4 mt-6 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        {aisles.map(({ category, count, cover }) => (
          <li key={category._id} className="w-36 shrink-0 snap-start md:w-auto md:flex-1">
            <Link
              to={`/shop?category=${category._id}`}
              className="group block"
            >
              <span className="photo block aspect-[4/3] rounded-xl">
                <img
                  src={buildImageUrl(cover.images?.[0]?.url)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full p-3"
                />
              </span>
              <span className="mt-2 block font-semibold group-hover:underline">
                {category.name}
              </span>
              <span className="block text-sm text-muted">
                {count} produit{count > 1 ? "s" : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ================= PRODUITS ================= */

function ProductRow({
  title,
  products,
}: {
  title: string;
  products: Product[];
}) {
  if (products.length === 0) return null;

  return (
    <section className={`${container} pt-16`}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="type-title text-2xl md:text-3xl">{title}</h2>
        <Link to="/shop" className="shrink-0 font-semibold text-link hover:underline">
          Tout voir
        </Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-6 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p._id} p={p} />
        ))}
      </div>
    </section>
  );
}

/* ================= LIVRAISON ================= */

function Delivery() {
  return (
    <section
      className={`${container} grid gap-8 py-16 md:py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-20`}
    >
      <div>
        <h2 className="type-title text-3xl md:text-4xl">
          Combien coûte la livraison ?
        </h2>
        <p className="mt-4 max-w-md text-muted">
          Vous choisissez au moment de commander. Le paiement se fait à la
          réception, en espèces ou par mobile money.
        </p>
      </div>
      <DeliveryOptions large />
    </section>
  );
}

/* ================= DEMANDE ================= */

function AskUs() {
  return (
    <section className="bg-card-2">
      <div
        className={`${container} flex flex-col gap-6 py-14 md:flex-row md:items-center md:justify-between`}
      >
        <div>
          <h2 className="type-title text-2xl md:text-3xl">
            Vous cherchez un autre modèle ?
          </h2>
          <p className="mt-2 max-w-xl text-muted">
            Envoyez-nous la référence ou une photo sur WhatsApp, nous vous
            répondons avec la disponibilité et le prix.
          </p>
        </div>
        <a
          href={waContactUrl()}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl bg-accent-500 px-6 font-semibold text-white hover:bg-accent-700"
        >
          Demander sur WhatsApp
        </a>
      </div>
    </section>
  );
}
