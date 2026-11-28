import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-medium leading-5 whitespace-nowrap", {
  variants: {
    variant: {
      default: "bg-surface-2 text-muted",
      gain: "bg-gain-soft text-gain",
      loss: "bg-loss-soft text-loss",
      primary: "bg-primary-soft text-primary",
      warn: "bg-warn-soft text-warn",
      outline: "border border-border text-muted",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
