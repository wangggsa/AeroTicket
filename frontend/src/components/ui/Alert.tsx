import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/cn";

export type AlertVariant = "success" | "warning" | "error" | "info";

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const VARIANT_CONFIG: Record<
  AlertVariant,
  { container: string; iconColor: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  success: {
    container: "bg-success-soft border-success-border text-foreground",
    iconColor: "text-success",
    Icon: CheckCircle2,
  },
  warning: {
    container: "bg-warning-soft border-warning-border text-foreground",
    iconColor: "text-warning",
    Icon: AlertTriangle,
  },
  error: {
    container: "bg-error-soft border-error-border text-foreground",
    iconColor: "text-error",
    Icon: AlertCircle,
  },
  info: {
    container: "bg-info-soft border-info-border text-foreground",
    iconColor: "text-info",
    Icon: Info,
  },
};

export function Alert({ variant = "info", title, children, action, className }: AlertProps) {
  const { container, iconColor, Icon } = VARIANT_CONFIG[variant];

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 rounded-card border p-4 text-sm leading-[1.5]",
        container,
        className
      )}
    >
      <Icon className={cn("h-5 w-5 shrink-0 mt-0.5", iconColor)} aria-hidden="true" />
      <div className="flex-1 min-w-0 space-y-1">
        {title && <p className="font-semibold text-foreground">{title}</p>}
        <div className="text-secondary">{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
