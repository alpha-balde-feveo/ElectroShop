import { formatPrice } from "../utils/format";
import { SHIPPING_FEES } from "../utils/shipping";

const OPTIONS = [
  {
    mode: "PICKUP",
    title: "Retrait en boutique",
    detail: "À Dakar, avec votre code de retrait",
  },
  {
    mode: "STANDARD",
    title: "Livraison standard",
    detail: "2 à 4 jours, partout au Sénégal",
  },
  { mode: "EXPRESS", title: "Livraison express", detail: "24 h, à Dakar" },
] as const;

/** Les trois façons de recevoir une commande, avec leur vrai tarif. */
export default function DeliveryOptions({ large = false }: { large?: boolean }) {
  return (
    <dl className="divide-y divide-[var(--app-border)] border-y border-app">
      {OPTIONS.map((o) => (
        <div
          key={o.mode}
          className={`flex items-center justify-between gap-6 ${large ? "py-5" : "py-3"}`}
        >
          <dt>
            <span
              className={`block font-semibold text-app ${large ? "text-lg" : "text-sm"}`}
            >
              {o.title}
            </span>
            <span className="block text-sm text-muted">{o.detail}</span>
          </dt>
          <dd className={`type-price text-app ${large ? "text-3xl" : "text-lg"}`}>
            {SHIPPING_FEES[o.mode] === 0
              ? "Gratuit"
              : formatPrice(SHIPPING_FEES[o.mode])}
          </dd>
        </div>
      ))}
    </dl>
  );
}
