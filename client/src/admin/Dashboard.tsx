import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { api } from "../api/http";
import type { Order, Product } from "../types";
import { formatPrice } from "../utils/format";
import { buildImageUrl } from "../utils/image";
import { StatusBadge } from "./status";

type Stats = { ordersCount: number; revenue: number; lowStock: number };

type Period = "week" | "month" | "year";

type DayStat = {
  label: string; // "lun." / "2 juin" / "juil."
  dateLabel: string; // libellé complet de la période
  total: number;
  count: number;
  isToday: boolean; // période en cours
};

const PERIOD_LABELS: Record<Period, string> = {
  week: "Semaine",
  month: "Mois",
  year: "Année",
};

const PERIOD_TEXT: Record<Period, string> = {
  week: "sur 7 jours",
  month: "sur 6 semaines",
  year: "sur 12 mois",
};

const TREND_LABELS: Record<Period, string> = {
  week: "par rapport aux 7 jours précédents",
  month: "par rapport aux 6 semaines précédentes",
  year: "par rapport aux 12 mois précédents",
};

/** Format compact : 78 000 → "78k", 1 250 000 → "1,3M" */
function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".", ",")}M`;
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("week");
  const [selectedDay, setSelectedDay] = useState(6); // période en cours

  useEffect(() => {
    Promise.all([
      api.get<Stats>("/api/admin/stats"),
      api.get<Order[]>("/api/orders"),
      api.get<Product[]>("/api/products"),
    ])
      .then(([s, o, p]) => {
        setStats(s.data);
        setOrders(o.data);
        setProducts(p.data);
      })
      .catch(() => setError("Erreur de chargement"));
  }, []);

  // CA par période : semaine (7 jours), mois (6 semaines), année (12 mois)
  const { days, prevTotal } = useMemo(() => {
    const valid = orders.filter(
      (o) => o.status !== "CANCELED" && o.createdAt
    );

    // Somme et nombre de commandes sur un intervalle [from, to[
    const sumRange = (from: Date, to: Date) => {
      const f = from.getTime();
      const t = to.getTime();
      let total = 0;
      let count = 0;
      for (const o of valid) {
        const d = new Date(o.createdAt!).getTime();
        if (d >= f && d < t) {
          total += o.total;
          count++;
        }
      }
      return { total, count };
    };

    const startOfDay = (offset: number) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + offset);
      return d;
    };

    const days: DayStat[] = [];
    let prevTotal = 0;

    if (period === "week") {
      for (let i = 6; i >= 0; i--) {
        const from = startOfDay(-i);
        const to = startOfDay(-i + 1);
        const { total, count } = sumRange(from, to);
        days.push({
          label: from.toLocaleDateString("fr-FR", { weekday: "short" }),
          dateLabel: from.toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
          }),
          total,
          count,
          isToday: i === 0,
        });
      }
      prevTotal = sumRange(startOfDay(-13), startOfDay(-6)).total;
    } else if (period === "month") {
      // 6 tranches de 7 jours
      for (let w = 5; w >= 0; w--) {
        const from = startOfDay(-(w * 7 + 6));
        const to = startOfDay(-(w * 7) + 1);
        const { total, count } = sumRange(from, to);
        days.push({
          label: from.toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
          }),
          dateLabel: `${from.toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
          })} → ${new Date(to.getTime() - 1).toLocaleDateString("fr-FR", {
            day: "numeric",
            month: "short",
          })}`,
          total,
          count,
          isToday: w === 0,
        });
      }
      prevTotal = sumRange(startOfDay(-83), startOfDay(-41)).total;
    } else {
      // 12 derniers mois
      const now = new Date();
      for (let m = 11; m >= 0; m--) {
        const from = new Date(now.getFullYear(), now.getMonth() - m, 1);
        const to = new Date(now.getFullYear(), now.getMonth() - m + 1, 1);
        const { total, count } = sumRange(from, to);
        days.push({
          label: from.toLocaleDateString("fr-FR", { month: "short" }),
          dateLabel: from.toLocaleDateString("fr-FR", {
            month: "long",
            year: "numeric",
          }),
          total,
          count,
          isToday: m === 0,
        });
      }
      const prevFrom = new Date(now.getFullYear() - 1, now.getMonth() - 11, 1);
      const prevTo = new Date(now.getFullYear(), now.getMonth() - 11, 1);
      prevTotal = sumRange(prevFrom, prevTo).total;
    }

    return { days, prevTotal };
  }, [orders, period]);

  const periodTotal = days.reduce((s, d) => s + d.total, 0);
  const trend =
    prevTotal > 0 ? Math.round(((periodTotal - prevTotal) / prevTotal) * 100) : null;

  const pending = orders.filter((o) => o.status === "PENDING").length;
  const lowStockProducts = products
    .filter((p) => p.stock <= 3)
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 5);
  const recentOrders = orders.slice(0, 5);

  if (error) return <div className="text-danger">{error}</div>;
  if (!stats) return <div className="text-muted">Chargement...</div>;

  const today = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const sel = days[Math.min(selectedDay, days.length - 1)];

  const changePeriod = (p: Period) => {
    setPeriod(p);
    // Sélectionne la période en cours (dernière barre)
    setSelectedDay(p === "year" ? 11 : p === "month" ? 5 : 6);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-title text-3xl md:text-4xl">Tableau de bord</h1>
          <p className="mt-1 text-muted first-letter:uppercase">{today}</p>
        </div>
        <Link
          to="/admin/products?new=1"
          className="inline-flex min-h-11 items-center rounded-xl bg-accent-500 px-5 text-sm font-semibold text-white hover:bg-accent-700"
        >
          Ajouter un produit
        </Link>
      </div>

      {/* Ce qui demande une action, puis les totaux */}
      <dl className="mt-8 grid grid-cols-2 border-y border-app lg:grid-cols-4">
        <Kpi label="Commandes en attente" value={String(pending)} to="/admin/orders" />
        <Kpi
          label="Produits en stock faible"
          value={String(stats.lowStock)}
          to="/admin/products"
          alert={stats.lowStock > 0}
        />
        <Kpi label="Commandes au total" value={String(stats.ordersCount)} to="/admin/orders" />
        <Kpi
          label="Ventes, hors annulations"
          value={formatPrice(stats.revenue)}
          to="/admin/orders"
        />
      </dl>

      {/* Ventes par période */}
      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="type-title text-xl">Ventes</h2>
          <div className="flex rounded-xl border border-app-strong p-1">
            {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => changePeriod(p)}
                aria-pressed={period === p}
                className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${
                  period === p ? "bg-accent-500 text-white" : "text-muted hover-text-app"
                }`}
              >
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-muted">
          <span className="type-price text-2xl text-app">{formatPrice(periodTotal)}</span>{" "}
          {PERIOD_TEXT[period]}
          {trend !== null &&
            `, ${trend >= 0 ? "+" : ""}${trend} % ${TREND_LABELS[period]}`}
        </p>
        <SalesChart days={days} selected={selectedDay} onSelect={setSelectedDay} />
        {/* Détail de la barre choisie : même information au clavier et au doigt */}
        <p aria-live="polite" className="mt-3 text-sm text-muted">
          <span className="font-semibold text-app">
            {sel.dateLabel}
            {sel.isToday && (period === "week" ? " (aujourd'hui)" : " (en cours)")}
          </span>{" "}
          : {formatPrice(sel.total)}, {sel.count} commande{sel.count > 1 ? "s" : ""}
        </p>
      </section>

      {/* Listes */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Commandes récentes */}
        <div className="lg:col-span-2 rounded-xl border border-app bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Commandes récentes</h2>
            <Link
              to="/admin/orders"
              className="text-xs text-faint hover:text-accent-600 inline-flex items-center gap-1 transition"
            >
              Tout voir <ArrowUpRight size={12} />
            </Link>
          </div>

          <div className="mt-4 space-y-2">
            {recentOrders.length === 0 && (
              <div className="text-sm text-faint py-6 text-center">
                Aucune commande pour le moment.
              </div>
            )}
            {recentOrders.map((o) => (
              <Link
                key={o._id}
                to={`/admin/orders/${o._id}`}
                className="flex items-center gap-4 rounded-xl border border-transparent hover:border-[var(--app-border-strong)] hover-card-2 px-3 py-2.5 transition"
              >
                <span className="h-9 w-9 rounded-xl bg-card border border-app grid place-items-center text-xs font-bold text-muted">
                  {o.customerName.slice(0, 2).toUpperCase()}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-semibold truncate">
                    {o.customerName}
                  </span>
                  <span className="block text-xs text-faint">
                    {o.items.length} article{o.items.length > 1 ? "s" : ""} ·{" "}
                    {o.createdAt
                      ? new Date(o.createdAt).toLocaleDateString("fr-FR")
                      : ""}
                  </span>
                </span>
                <span className="type-price text-lg">
                  {formatPrice(o.total)}
                </span>
                <StatusBadge status={o.status} />
              </Link>
            ))}
          </div>
        </div>

        {/* Alertes stock */}
        <div className="rounded-xl border border-app bg-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Alertes stock</h2>
            <Link
              to="/admin/products"
              className="text-xs text-faint hover:text-accent-600 inline-flex items-center gap-1 transition"
            >
              Gérer <ArrowUpRight size={12} />
            </Link>
          </div>

          <div className="mt-4 space-y-2">
            {lowStockProducts.length === 0 && (
              <div className="text-sm text-faint py-6 text-center">
                Tout va bien, aucun stock critique.
              </div>
            )}
            {lowStockProducts.map((p) => (
              <div
                key={p._id}
                className="flex items-center gap-3 rounded-xl px-2 py-2"
              >
                <img
                  src={buildImageUrl(p.images?.[0]?.url)}
                  alt=""
                  className="h-10 w-10 rounded-lg object-contain bg-photo"
                />
                <span className="flex-1 min-w-0 text-sm font-medium truncate">
                  {p.name}
                </span>
                <span
                  className={`whitespace-nowrap text-sm font-semibold ${
                    p.stock === 0 ? "text-danger" : "text-app"
                  }`}
                >
                  {p.stock} restant{p.stock > 1 ? "s" : ""}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Barres des ventes : hauteur proportionnelle, depuis zéro. */
function SalesChart({
  days,
  selected,
  onSelect,
}: {
  days: DayStat[];
  selected: number;
  onSelect: (i: number) => void;
}) {
  const max = Math.max(...days.map((d) => d.total), 1);

  return (
    <div className="mt-6 flex gap-1 sm:gap-3">
      {days.map((d, i) => (
        <button
          key={d.dateLabel}
          type="button"
          onClick={() => onSelect(i)}
          onMouseEnter={() => onSelect(i)}
          onFocus={() => onSelect(i)}
          aria-label={`${d.dateLabel} : ${formatPrice(d.total)}, ${d.count} commande${d.count > 1 ? "s" : ""}`}
          className="flex min-w-0 flex-1 flex-col items-center"
        >
          <span className="flex h-44 w-full flex-col items-center justify-end border-b border-app-strong">
            {d.total > 0 && (
              <>
                <span className="mb-1 text-xs font-semibold text-app">{compact(d.total)}</span>
                <span
                  className={`w-full max-w-10 rounded-t ${
                    i === selected ? "bg-accent-500" : "bg-[var(--app-bar)]"
                  }`}
                  style={{ height: `${Math.max(2, (d.total / max) * 85)}%` }}
                />
              </>
            )}
          </span>
          <span
            className={`mt-2 w-full truncate text-center text-xs ${
              i === selected ? "font-semibold text-app" : "text-muted"
            }`}
          >
            {d.label}
          </span>
        </button>
      ))}
    </div>
  );
}

function Kpi({
  label,
  value,
  to,
  alert = false,
}: {
  label: string;
  value: string;
  to: string;
  alert?: boolean;
}) {
  return (
    <div className="border-app py-5 pr-4 lg:border-l lg:pl-5 lg:first:border-l-0 lg:first:pl-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`type-price mt-1 text-2xl sm:text-3xl ${alert ? "text-danger" : "text-app"}`}>
        <Link to={to} className="hover:underline">
          {value}
        </Link>
      </dd>
    </div>
  );
}
