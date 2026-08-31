import type { AxiosError } from "axios";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { api } from "../api/http";
import type { Category, Product } from "../types";
import ProductCard from "../components/ProductCard";
import Card from "../components/ui/Card";
import Select from "../components/ui/Select";
import Input from "../components/ui/Input";

type Sort = "newest" | "price_asc" | "price_desc";

function isSort(v: string): v is Sort {
  return v === "newest" || v === "price_asc" || v === "price_desc";
}

export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [sort, setSort] = useState<Sort>("newest");
  const [perPage, setPerPage] = useState<number>(12);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const category = searchParams.get("category") ?? "";

  const setCategory = (id: string) => {
    setSearchParams(id ? { category: id } : {}, { replace: true });
    setFiltersOpen(false);
  };

  useEffect(() => {
    api
      .get<Category[]>("/api/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await api.get<Product[]>("/api/products", {
          params: category ? { category } : {},
        });

        if (mounted) setProducts(res.data);
      } catch (e: unknown) {
        const err = e as AxiosError<{ message?: string }>;
        const msg =
          err.response?.data?.message ??
          err.message ??
          "Impossible de charger les produits";
        if (mounted) setError(msg);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [category]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    let list = products.filter((p) => p.name.toLowerCase().includes(q));

    if (sort === "price_asc") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price_desc") list = [...list].sort((a, b) => b.price - a.price);

    if (sort === "newest") {
      list = [...list].sort((a, b) => {
        const ad = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bd = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bd - ad;
      });
    }

    return list.slice(0, perPage);
  }, [products, query, sort, perPage]);

  const activeCategoryName =
    categories.find((c) => c._id === category)?.name ?? "Toutes les catégories";

  return (
    <div>
      <div className="mb-6">
        <div className="text-sm text-faint">Accueil / Boutique</div>
        <h1 className="text-3xl md:text-4xl font-extrabold mt-2">
          Tous nos <span className="text-accent-600">produits</span>
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-8">
        {/* Sidebar catégories (desktop) */}
        <aside className="hidden lg:block">
          <Card padding="sm" className="sticky top-24">
            <CategoryFilterList
              category={category}
              setCategory={setCategory}
              categories={categories}
            />
          </Card>
        </aside>

        {/* Accordéon catégories (mobile) */}
        <div className="lg:hidden">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 rounded-2xl border border-app bg-card px-4 py-3 text-sm font-medium text-app"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal size={15} className="text-accent-600" />
              Catégorie : {activeCategoryName}
            </span>
            <ChevronDown
              size={16}
              className={`text-faint transition-transform ${filtersOpen ? "rotate-180" : ""}`}
            />
          </button>
          {filtersOpen && (
            <Card padding="sm" className="mt-2">
              <CategoryFilterList
                category={category}
                setCategory={setCategory}
                categories={categories}
              />
            </Card>
          )}
        </div>

        <div>
          {/* Contrôles secondaires */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="text-sm text-muted">
              <span className="font-semibold text-app">{filtered.length}</span> sur{" "}
              <span className="font-semibold text-app">{products.length}</span> résultats
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Select
                value={sort}
                onChange={(e) => {
                  const v = e.target.value;
                  if (isSort(v)) setSort(v);
                }}
              >
                <option value="newest">Tri : Nouveautés</option>
                <option value="price_asc">Tri : Prix croissant</option>
                <option value="price_desc">Tri : Prix décroissant</option>
              </Select>

              <Select
                value={perPage}
                onChange={(e) => setPerPage(Number(e.target.value))}
              >
                <option value={12}>Afficher : 12</option>
                <option value={24}>Afficher : 24</option>
                <option value={48}>Afficher : 48</option>
              </Select>

              <Input
                className="sm:w-64"
                placeholder="Rechercher un produit..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {loading && <div className="mt-6 text-muted">Chargement...</div>}
          {error && <div className="mt-6 text-red-600">{error}</div>}

          {!loading && !error && filtered.length === 0 && (
            <div className="mt-6 text-muted">Aucun produit trouvé.</div>
          )}

          {!loading && !error && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filtered.map((p) => (
                <ProductCard key={p._id} p={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CategoryFilterList({
  category,
  setCategory,
  categories,
}: {
  category: string;
  setCategory: (id: string) => void;
  categories: Category[];
}) {
  const itemCls = (active: boolean) =>
    `w-full text-left rounded-xl px-3 py-2 text-sm transition ${
      active
        ? "bg-accent-500 text-white font-semibold"
        : "text-soft hover:bg-card-2"
    }`;

  return (
    <div>
      <div className="px-3 pb-2 text-xs font-semibold uppercase tracking-widest text-faint">
        Catégories
      </div>
      <div className="flex flex-col gap-1">
        <button
          type="button"
          className={itemCls(category === "")}
          onClick={() => setCategory("")}
        >
          Toutes les catégories
        </button>
        {categories.map((c) => (
          <button
            key={c._id}
            type="button"
            className={itemCls(category === c._id)}
            onClick={() => setCategory(c._id)}
          >
            {c.name}
          </button>
        ))}
      </div>
    </div>
  );
}
