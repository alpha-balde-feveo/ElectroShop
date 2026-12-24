import { LinkButton } from "./ui/Button";

export default function EmptyCart() {
  return (
    <div className="py-16 md:py-24">
      <h1 className="type-title text-3xl md:text-4xl">Votre panier est vide</h1>
      <p className="mt-3 text-muted">
        Ajoutez un produit pour passer commande. Vous payez à la réception.
      </p>
      <LinkButton to="/shop" size="lg" className="mt-8">
        Voir les produits
      </LinkButton>
    </div>
  );
}
