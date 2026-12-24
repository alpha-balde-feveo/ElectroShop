import type { InputHTMLAttributes, ReactNode } from "react";

/** Classe de base réutilisable telle quelle par des champs qu'on ne veut pas migrer
 * vers le composant Input (ex. Checkout.tsx, formulaire sensible re-skinné sans être restructuré). */
export const inputBaseClass =
  "w-full rounded-xl border border-app bg-card-2 px-3 py-2.5 text-base text-app placeholder:text-[var(--app-faint)] outline-none focus:ring-2 focus:ring-accent-500/40 transition";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  error?: string | null;
}

export default function Input({
  label,
  error,
  className = "",
  id,
  ...rest
}: InputProps) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-soft">
          {label}
        </span>
      )}
      <input
        id={id}
        className={`${inputBaseClass} ${
          error ? "border-red-500/60 focus:ring-red-500/40" : ""
        } ${className}`}
        {...rest}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </label>
  );
}
