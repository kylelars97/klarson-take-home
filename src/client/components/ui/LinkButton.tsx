import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./Button.tsx";

interface LinkButtonProps {
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function LinkButton({
  to,
  variant = "primary",
  size = "md",
  icon,
  className,
  children,
}: LinkButtonProps) {
  return (
    <Link to={to} className={buttonClasses({ variant, size, className })}>
      {icon}
      {children}
    </Link>
  );
}
