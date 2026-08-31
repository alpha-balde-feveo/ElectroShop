import type { HTMLAttributes } from "react";

type CardPadding = "none" | "sm" | "md" | "lg";

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: "",
  sm: "p-3",
  md: "p-5",
  lg: "p-7",
};

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
  /** Ajoute une légère élévation au survol, pour les cartes cliquables/interactives. */
  hover?: boolean;
}

export default function Card({
  padding = "md",
  hover = false,
  className = "",
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        "rounded-2xl border border-app bg-card",
        PADDING_CLASSES[padding],
        hover
          ? "transition hover:border-accent-500/30 hover:-translate-y-0.5 hover:shadow-lg"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    />
  );
}
