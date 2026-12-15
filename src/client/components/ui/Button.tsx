import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../libs/cn.ts";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "warning";
export type ButtonSize = "sm" | "md";

const baseClasses =
  "inline-flex items-center justify-center rounded-md font-medium transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-blue-600 text-white hover:bg-blue-700 border border-transparent shadow-sm disabled:hover:bg-blue-600",
  secondary:
    "bg-white text-slate-700 hover:bg-slate-50 border border-slate-300 shadow-sm disabled:hover:bg-white",
  danger:
    "bg-red-600 text-white hover:bg-red-700 border border-transparent shadow-sm disabled:hover:bg-red-600",
  warning:
    "bg-amber-500 text-white hover:bg-amber-600 border border-transparent shadow-sm disabled:hover:bg-amber-500",
  ghost:
    "bg-transparent text-slate-600 hover:bg-slate-100 border border-transparent disabled:hover:bg-transparent",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 text-xs gap-1.5",
  md: "h-10 px-3.5 text-sm gap-2",
};

export function buttonClasses(
  { variant = "primary", size = "md", className }: {
    variant?: ButtonVariant | undefined;
    size?: ButtonSize | undefined;
    className?: string | undefined;
  } = {},
): string {
  return cn(baseClasses, variantClasses[variant], sizeClasses[size], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClasses({ variant, size, className })}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
