import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  Gamepad2,
  Headphones,
  Laptop,
  Package,
  Router,
  Smartphone,
  Speaker,
  Tv,
  Watch,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api } from "../api/http";
import type { Category, Product } from "../types";
import ProductCard from "../components/ProductCard";
import { buildImageUrl } from "../utils/image";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    api
      .get<Product[]>("/api/products")
      .then((res) => setProducts(res.data))
      .catch(() => {});
    api
      .get<Category[]>("/api/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  const deals = useMemo(
    () =>
      products
        .filter((p) => p.oldPrice && p.oldPrice > p.price && p.stock > 0)
        .sort(
          (a, b) =>
            (b.oldPrice! - b.price) / b.oldPrice! -
            (a.oldPrice! - a.price) / a.oldPrice!
        )
        .slice(0, 8),
    [products]
  );

  const newest = useMemo(
    () =>
      [...products]
        .sort((a, b) => {
          const ad = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bd = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return bd - ad;
        })
        .slice(0, 8),
    [products]
  );

  const countByCategory = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) {
      const id =
        typeof p.categoryId === "object" && p.categoryId
          ? p.categoryId._id
          : (p.categoryId as string);
      if (id) m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [products]);

  return (
    <div className="bg-app">
      <Hero product={deals[0] ?? newest[0]} />
      <CategoryGrid categories={categories} countByCategory={countByCategory} />
      <ProductGrid
        title="Offres du moment"
        subtitle="Remises limitées, tant qu'il y a du stock."
        products={deals}
      />
      <ProductGrid
        title="Nouveautés"
        subtitle="Les derniers produits arrivés en boutique."
        products={newest}
      />
      <Manifesto />
      <FinalCta />
    </div>
  );
}

/* ================= HERO ================= */

function Hero({ product }: { product?: Product }) {
  return (
    <section className="bg-app text-app">
      <div className="max-w-6xl mx-auto px-4 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-10 rounded-4xl bg-card-2 border border-app px-8 py-12 md:px-14 md:py-16 overflow-hidden">
          {/* Texte */}
          <div>
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">
              Jusqu'à <span className="text-accent-600">-50%</span> sur une
              sélection tech
            </h1>
            <p className="mt-5 text-muted max-w-md">
              La tech de demain, livrée aujourd'hui chez vous. Payez à la
              livraison, partout au Sénégal.
            </p>
            <Link
              to="/shop"
              className="mt-8 inline-flex items-center justify-center rounded-xl bg-accent-500 text-white px-7 py-3 font-bold hover:bg-accent-600 transition"
            >
              Acheter maintenant
            </Link>
          </div>

          {/* Image produit */}
          <div className="relative">
            <div className="aspect-square max-w-sm mx-auto rounded-2xl bg-card border border-app overflow-hidden shadow-lg">
              <img
                src={buildImageUrl(product?.images?.[0]?.url)}
                alt={product?.name ?? "Produit en vedette"}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================= CATEGORIES POPULAIRES ================= */

const CATEGORY_ICON_RULES: { icon: LucideIcon; keywords: string[] }[] = [
  { icon: Headphones, keywords: ["casque", "audio", "écouteur", "ecouteur"] },
  { icon: Laptop, keywords: ["informatique", "ordinateur", "laptop", "pc"] },
  { icon: Smartphone, keywords: ["smartphone", "téléphone", "telephone", "mobile"] },
  { icon: Watch, keywords: ["montre", "watch"] },
  { icon: Gamepad2, keywords: ["gaming", "jeu", "manette", "console"] },
  { icon: Camera, keywords: ["caméra", "camera", "photo"] },
  { icon: Tv, keywords: ["tv", "écran", "ecran", "moniteur"] },
  { icon: Speaker, keywords: ["enceinte", "speaker", "haut-parleur"] },
  { icon: Router, keywords: ["réseau", "reseau", "wifi", "routeur"] },
];

function iconForCategory(name: string): LucideIcon {
  const lower = name.toLowerCase();
  const match = CATEGORY_ICON_RULES.find((r) =>
    r.keywords.some((k) => lower.includes(k))
  );
  return match?.icon ?? Package;
}

function CategoryGrid({
  categories,
  countByCategory,
}: {
  categories: Category[];
  countByCategory: Map<string, number>;
}) {
  if (categories.length === 0) return null;

  return (
    <section className="bg-app text-app">
      <div className="max-w-6xl mx-auto px-4 py-14">
        <h2 className="text-2xl md:text-3xl font-extrabold">
          Catégories populaires
        </h2>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {categories.map((c) => {
            const Icon = iconForCategory(c.name);
            return (
              <Link
                key={c._id}
                to={`/shop?category=${c._id}`}
                className="group flex items-center gap-4 rounded-2xl border border-app bg-card p-5 hover:border-accent-500/40 hover:shadow-md transition"
              >
                <span className="h-12 w-12 shrink-0 rounded-xl bg-accent-500/10 text-accent-600 grid place-items-center group-hover:bg-accent-500 group-hover:text-white transition">
                  <Icon size={22} />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold truncate">{c.name}</span>
                  <span className="block text-sm text-faint">
                    {countByCategory.get(c._id) ?? 0} produits
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ================= GRILLE PRODUITS ================= */

function ProductGrid({
  title,
  subtitle,
  products,
}: {
  title: string;
  subtitle: string;
  products: Product[];
}) {
  if (products.length === 0) return null;

  return (
    <section className="bg-app text-app border-t border-app">
      <div className="max-w-6xl mx-auto px-4 py-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold">{title}</h2>
            <p className="mt-1 text-sm text-faint">{subtitle}</p>
          </div>
          <Link
            to="/shop"
            className="hidden md:inline-flex items-center gap-1 text-sm text-muted hover:text-accent-600 transition whitespace-nowrap"
          >
            Tout le catalogue <ArrowRight size={14} />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((p) => (
            <ProductCard key={p._id} p={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================= MANIFESTO ================= */

function Manifesto() {
  const items = [
    { t: "Livraison éclair", d: "24h à Dakar, 2-4 jours partout au Sénégal." },
    { t: "Zéro risque", d: "Payez uniquement à la réception, cash ou mobile money." },
    { t: "Authentique", d: "Chaque produit est vérifié avant expédition." },
    { t: "À vos côtés", d: "Support réactif 7j/7, avant et après l'achat." },
  ];

  return (
    <section className="bg-app text-app border-t border-app">
      <div className="max-w-6xl mx-auto px-4 py-14 grid grid-cols-1 md:grid-cols-4 gap-8">
        {items.map((it) => (
          <div key={it.t}>
            <h3 className="font-extrabold text-lg">{it.t}</h3>
            <p className="mt-2 text-sm text-faint">{it.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ================= CTA FINAL ================= */

function FinalCta() {
  return (
    <section className="bg-app text-app">
      <div className="max-w-6xl mx-auto px-4 pb-14">
        <div className="rounded-4xl bg-accent-500 text-white px-6 py-14 md:py-20 text-center">
          <h2 className="text-3xl md:text-5xl font-extrabold leading-tight">
            Passez au niveau supérieur.
          </h2>
          <p className="mt-4 text-white/80 max-w-md mx-auto">
            Commandez maintenant, recevez en 24h à Dakar et payez à la
            réception.
          </p>
          <Link
            to="/shop"
            className="mt-8 inline-flex items-center justify-center rounded-xl bg-white text-accent-600 px-7 py-3 font-bold hover:scale-105 transition"
          >
            Commander maintenant
          </Link>
        </div>
      </div>
    </section>
  );
}
