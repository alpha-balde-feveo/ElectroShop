import type { ReactNode, SelectHTMLAttributes } from "react";
import { inputBaseClass } from "./Input";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: ReactNode;
}

export default function Select({
  label,
  className = "",
  id,
  children,
  ...rest
}: SelectProps) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-soft">
          {label}
        </span>
      )}
      <select id={id} className={`${inputBaseClass} ${className}`} {...rest}>
        {children}
      </select>
    </label>
  );
}
