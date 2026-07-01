import { cn } from "@/lib/utils";
import { forwardRef, type HTMLAttributes } from "react";

export const GlassCard = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn("glass rounded-2xl p-5", className)}
      {...props}
    />
  ),
);
GlassCard.displayName = "GlassCard";
