import { Link, useLocation } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import type { Order } from "../types";
import { LinkButton } from "../components/ui/Button";
import OrderResult from "../components/OrderResult";

export default function OrderSuccess() {
  const location = useLocation();
  const order = (location.state as { order?: Order } | null)?.order;

  const isPickup = order?.shippingMode === "PICKUP";

  return (
    <div className="max-w-xl mx-auto py-6 md:py-10">
      <h1 className="type-title flex items-center gap-3 text-3xl md:text-4xl">
        <CheckCircle size={34} className="shrink-0 text-ok" />
        Commande enregistrée
      </h1>
      <p className="text-muted mt-3">
        {isPickup
          ? "Présentez votre code de retrait au comptoir pour récupérer votre commande."
          : "Merci. Nous vous appelons bientôt pour organiser la livraison."}
      </p>

      {order ? (
        <OrderResult order={order} />
      ) : (
        <p className="mt-8 text-sm text-muted">
          Détails de commande indisponibles ici (page rafraîchie ou lien direct).{" "}
          <Link
            to="/suivre-commande"
            className="text-accent-600 underline underline-offset-4"
          >
            Retrouvez votre commande
          </Link>{" "}
          avec son numéro et votre téléphone.
        </p>
      )}

      <LinkButton to="/shop" size="lg" className="mt-8">
        Retour à la boutique
      </LinkButton>
    </div>
  );
}
