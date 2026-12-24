import { Link } from "react-router-dom";
import type { ComponentProps, ButtonHTMLAttributes } from "react";

import { buttonClasses } from "./buttonClasses";
import type { ButtonBaseProps } from "./buttonClasses";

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
