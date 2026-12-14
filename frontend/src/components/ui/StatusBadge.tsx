import React from "react";
import { cn } from "@/lib/cn";

export type StatusBadgeVariant = "success" | "warning" | "error" | "info" | "neutral" | "primary";

export interface StatusBadgeProps {
  variant?: StatusBadgeVariant;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<StatusBadgeVariant, { container: string; dot: string }> = {
  success: {
    container: "bg-success-soft text-success border-success-border",
    dot: "bg-success",
  },
  warning: {
    container: "bg-warning-soft text-warning border-warning-border",
    dot: "bg-warning",
  },
  error: {
    container: "bg-error-soft text-error border-error-border",
    dot: "bg-error",
  },
  info: {
    container: "bg-info-soft text-info border-info-border",
    dot: "bg-info",
  },
  primary: {
    container: "bg-primary-soft text-primary border-primary-border",
    dot: "bg-primary",
  },
  neutral: {
    container: "bg-table-header text-secondary border-border",
    dot: "bg-secondary",
  },
};

export function StatusBadge({
  variant = "neutral",
  children,
  icon,
  className,
}: StatusBadgeProps) {
  const styles = VARIANT_CLASSES[variant];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-xs font-semibold leading-[1.4]",
        styles.container,
        className
      )}
    >
      {icon ?? <span className={cn("h-1.5 w-1.5 rounded-full", styles.dot)} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
