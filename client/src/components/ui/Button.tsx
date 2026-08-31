import { Link } from "react-router-dom";
import type { ComponentProps, ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-500 text-white hover:bg-accent-600 shadow-lg shadow-accent-500/20",
  secondary: "bg-card-2 text-app border border-app-strong hover-card-2",
  outline:
    "bg-transparent text-app border border-app-strong hover:border-accent-500/50 hover:text-accent-600",
  ghost: "bg-transparent text-muted hover-text-app",
};

/** Chaîne de classes seule, réutilisable sans le composant (utile pour des cas sur-mesure). */
export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
}: ButtonBaseProps = {}) {
  return [
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-accent-500",
    SIZE_CLASSES[size],
    VARIANT_CLASSES[variant],
    fullWidth ? "w-full" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

type ButtonProps = ButtonBaseProps & ButtonHTMLAttributes<HTMLButtonElement>;

export default function Button({
  variant,
  size,
  fullWidth,
  className = "",
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`${buttonClasses({ variant, size, fullWidth })} ${className}`}
      {...rest}
    />
  );
}

type LinkButtonProps = ButtonBaseProps & ComponentProps<typeof Link>;

/** Même style que Button, mais rendu en <Link> react-router pour les CTA de navigation. */
export function LinkButton({
  variant,
  size,
  fullWidth,
  className = "",
  ...rest
}: LinkButtonProps) {
  return (
    <Link
      className={`${buttonClasses({ variant, size, fullWidth })} ${className}`}
      {...rest}
    />
  );
}
