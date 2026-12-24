type Size = "sm" | "md" | "lg";

const SIZE_CLASSES: Record<Size, string> = {
  sm: "text-lg sm:text-xl",
  md: "text-3xl",
  lg: "text-4xl sm:text-5xl",
};

/** Étiquette de prix jaune, seul élément jaune du site. */
export default function PriceTag({
  price,
  size = "sm",
  className = "",
}: {
  price: number;
  size?: Size;
  className?: string;
}) {
  return (
    <span className={`price-tag type-price ${SIZE_CLASSES[size]} ${className}`}>
      {new Intl.NumberFormat("fr-FR").format(price)}
      <span className="ml-1 text-[0.55em] font-bold">FCFA</span>
    </span>
  );
}
