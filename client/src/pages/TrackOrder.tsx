import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { AxiosError } from "axios";
import { Clock, Search } from "lucide-react";
import { api } from "../api/http";
import type { Order } from "../types";
import { formatPrice } from "../utils/format";
import { loadRecentOrders } from "../utils/orderHistory";
import type { RecentOrder } from "../utils/orderHistory";
import { waContactUrl } from "../utils/whatsapp";
import OrderResult from "../components/OrderResult";
import { inputBaseClass } from "../components/ui/Input";

export default function TrackOrder() {
  const [reference, setReference] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<RecentOrder[]>([]);

  useEffect(() => {
    setRecent(loadRecentOrders());
  }, []);

  const lookup = async (ref: string, tel: string) => {
    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      const res = await api.post<Order>("/api/orders/lookup", {
        reference: ref.trim(),
        phone: tel.trim(),
      });
      setOrder(res.data);
    } catch (e: unknown) {
      const err = e as AxiosError<{ message?: string }>;
      setError(
        err.response?.data?.message ??
          "Commande introuvable. Vérifiez le numéro et le téléphone."
      );
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    lookup(reference, phone);
  };

  const inputCls = inputBaseClass;

  return (
    <div className="max-w-xl mx-auto py-6 md:py-10">
      <h1 className="type-title text-3xl md:text-4xl">Suivre ma commande</h1>
      <p className="mt-3 text-muted">
        Entrez le numéro de commande (reçu sur la page de confirmation ou dans
        la facture WhatsApp) et le téléphone utilisé lors de la commande.
      </p>

      {/* Commandes récentes mémorisées sur cet appareil */}
      {recent.length > 0 && !order && (
        <div className="mt-8 bg-card border border-app rounded-xl p-4 text-left">
          <div className="flex items-center gap-2 text-sm font-semibold text-soft">
            <Clock size={15} />
            Vos commandes récentes sur cet appareil
          </div>
          <div className="mt-3 space-y-2">
            {recent.map((r) => (
              <button
                key={r.reference}
                onClick={() => lookup(r.reference, r.phone)}
                disabled={loading}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl border border-app bg-card-2 hover-card-2 text-sm transition disabled:opacity-50"
              >
                <span>
                  <span className="font-mono font-semibold">{r.reference}</span>
                  <span className="text-muted">
                    {" "}
                    ·{" "}
                    {new Date(r.createdAt).toLocaleDateString("fr-FR", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </span>
                <span className="font-medium">{formatPrice(r.total)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        onSubmit={submit}
        className="mt-8 space-y-4 text-left"
      >
        <div>
          <label
            htmlFor="reference"
            className="block text-sm font-medium mb-1 text-soft"
          >
            N° de commande
          </label>
          <input
            id="reference"
            className={`${inputCls} font-mono uppercase`}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="ex : A1B2C3D4"
          />
        </div>

        <div>
          <label
            htmlFor="telephone"
            className="block text-sm font-medium mb-1 text-soft"
          >
            Téléphone
          </label>
          <input
            id="telephone"
            autoComplete="tel"
            className={inputCls}
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="77 123 45 67"
          />
        </div>

        {error && (
          <div className="text-sm text-danger">
            {error}
            <div className="mt-2 text-muted">
              Vous ne retrouvez pas votre numéro de commande ?{" "}
              <a
                href={waContactUrl()}
                target="_blank"
                rel="noreferrer"
                className="text-accent-600 underline underline-offset-4"
              >
                Contactez-nous sur WhatsApp
              </a>{" "}
              avec votre nom, on la retrouvera pour vous.
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !reference.trim() || !phone.trim()}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-accent-500 text-white font-semibold hover:bg-accent-700 disabled:opacity-50 transition"
        >
          <Search size={16} />
          {loading ? "Recherche..." : "Rechercher"}
        </button>
      </form>

      {order && (
        <div className="mt-8">
          <OrderResult order={order} />
        </div>
      )}
    </div>
  );
}
