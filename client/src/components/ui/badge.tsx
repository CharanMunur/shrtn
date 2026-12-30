import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium w-fit whitespace-nowrap leading-4",
  {
    variants: {
      variant: {
        default: "border-brand-border bg-brand-soft text-brand-ink",
        brand: "border-brand-border bg-brand-soft text-brand-ink",
        secondary: "border-border bg-muted text-muted-foreground",
        outline: "border-border bg-panel text-foreground",
        success:
          "border-success-border bg-success-soft text-success",
        warning:
          "border-warning-border bg-warning-soft text-warning",
        destructive:
          "border-destructive/20 bg-destructive/10 text-destructive",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
