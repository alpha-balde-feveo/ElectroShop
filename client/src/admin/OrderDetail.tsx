import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { AxiosError } from "axios";
import { Printer } from "lucide-react";
import { api } from "../api/http";
import type { Order } from "../types";
import { formatPrice } from "../utils/format";
import { buildInvoiceText, waUrl } from "../utils/whatsapp";
import InvoicePrint from "../components/InvoicePrint";
import { StatusBadge } from "./status";
import { STATUS_LABELS } from "./statusLabels";

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .get<Order>(`/api/orders/${id}`)
      .then((res) => setOrder(res.data))
      .catch((e: AxiosError<{ message?: string }>) =>
        setError(e.response?.data?.message ?? "Commande introuvable")
      );
  }, [id]);

  const updateStatus = async (status: Order["status"]) => {
    if (!order) return;
    try {
      setUpdating(true);
      const res = await api.put<Order>(`/api/orders/${order._id}/status`, {
        status,
      });
      setOrder(res.data);
    } catch (e: unknown) {
      const err = e as AxiosError<{ message?: string }>;
      alert(err.response?.data?.message ?? "Mise à jour impossible");
    } finally {
      setUpdating(false);
    }
  };

  if (error) return <div className="text-danger">{error}</div>;
  if (!order) return <div className="text-muted">Chargement...</div>;

  return (
    <div>
      <Link
        to="/admin/orders"
        className="text-sm text-faint hover-text-app transition"
      >
        Retour aux commandes
      </Link>

      <div className="flex flex-wrap items-center gap-3 mt-2 mb-6">
        <h1 className="type-title text-2xl">Commande</h1>
        <StatusBadge status={order.status} />

        <div className="ml-auto flex gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-app-strong bg-card text-sm font-medium hover-card-2 transition"
          >
            <Printer size={15} />
            Facture PDF
          </button>
          <a
            href={waUrl(buildInvoiceText(order), order.phone)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#25D366] text-ink text-sm font-semibold hover:brightness-110 transition"
          >
            Envoyer au client
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Articles */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card border border-app rounded-xl p-6">
            <h2 className="font-bold mb-4">Articles</h2>
            <div className="space-y-2 text-sm">
              {order.items.map((it, i) => (
                <div
                  key={i}
                  className="flex justify-between py-2 border-b border-app last:border-0"
                >
                  <span>
                    {it.nameSnapshot}{" "}
                    <span className="text-faint">× {it.qty}</span>
                  </span>
                  <span className="font-medium">
                    {formatPrice(it.priceSnapshot * it.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-app space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Sous-total</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-ok">
                  <span>Réduction {order.promoCode && `(${order.promoCode})`}</span>
                  <span>-{formatPrice(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Livraison</span>
                <span>
                  {order.shippingFee ? formatPrice(order.shippingFee) : "Gratuit"}
                </span>
              </div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-app">
                <span>Total</span>
                <span className="type-price text-2xl">{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>

          {/* Statut */}
          <div className="bg-card border border-app rounded-xl p-6">
            <h2 className="font-bold mb-4">Changer le statut</h2>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(STATUS_LABELS) as Order["status"][]).map((s) => (
                <button
                  key={s}
                  onClick={() => updateStatus(s)}
                  disabled={updating || s === order.status}
                  className={`px-4 py-2 rounded-xl text-sm font-medium border transition ${
                    s === order.status
                      ? "bg-accent-500 text-white border-accent-500"
                      : "border-app-strong bg-card hover-card-2 disabled:opacity-50"
                  }`}
                >
                  {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Client */}
        <div className="bg-card border border-app rounded-xl p-6 h-fit text-sm">
          <h2 className="font-bold mb-4">Client</h2>
          <div className="space-y-3">
            <div>
              <div className="text-faint">Nom</div>
              <div className="font-medium">{order.customerName}</div>
            </div>
            <div>
              <div className="text-faint">Téléphone</div>
              <a
                href={`tel:${order.phone}`}
                className="font-medium text-link"
              >
                {order.phone}
              </a>
            </div>
            {order.shippingMode && (
              <div>
                <div className="text-faint">Réception</div>
                <div className="font-medium">
                  {order.shippingMode === "PICKUP"
                    ? "Retrait en boutique"
                    : order.shippingMode === "EXPRESS"
                    ? "Livraison express (24h)"
                    : "Livraison standard"}
                </div>
              </div>
            )}
            {order.shippingMode === "PICKUP" && order.pickupCode && (
              <div className="rounded-xl bg-accent-500/10 border border-accent-500/30 px-3 py-2.5">
                <div className="text-link text-xs font-semibold">
                  Code de retrait à vérifier
                </div>
                <div className="text-2xl type-price tracking-[0.15em] mt-0.5">
                  {order.pickupCode}
                </div>
              </div>
            )}
            {order.paymentMethod && (
              <div>
                <div className="text-faint">Paiement</div>
                <div className="font-medium">
                  {order.paymentMethod === "WAVE"
                    ? "Wave (QR code)"
                    : order.paymentMethod === "CASH_ON_SITE"
                    ? "Espèces sur place"
                    : "À la livraison"}
                </div>
              </div>
            )}
            {order.shippingMode !== "PICKUP" && (
              <div>
                <div className="text-faint">Adresse</div>
                <div className="font-medium">
                  {order.address}, {order.city}
                </div>
              </div>
            )}
            {order.notes && (
              <div>
                <div className="text-faint">Notes</div>
                <div className="font-medium">{order.notes}</div>
              </div>
            )}
            {order.createdAt && (
              <div>
                <div className="text-faint">Date</div>
                <div className="font-medium">
                  {new Date(order.createdAt).toLocaleString("fr-FR")}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Facture imprimable */}
      <InvoicePrint order={order} />
    </div>
  );
}
