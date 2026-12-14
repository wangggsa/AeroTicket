import React from "react";
import { cn } from "@/lib/cn";

export interface LoadingSkeletonProps {
  lines?: number;
  className?: string;
}

export function LoadingSkeleton({ lines = 3, className }: LoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cn("rounded-card border border-border bg-surface p-5 space-y-3", className)}
    >
      <span className="sr-only">Memuat data...</span>
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className={cn(
            "h-4 animate-pulse rounded bg-border/70",
            idx === 0 ? "w-1/3" : idx === lines - 1 ? "w-2/3" : "w-full"
          )}
        />
      ))}
    </div>
  );
}
