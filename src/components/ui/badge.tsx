import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-[10px] border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase transition-colors",
  {
    variants: {
      variant: {
        default: "border-white/12 bg-[#0D1523]/90 text-[#F4F7FA]",
        violet: "border-[#00C8D7]/35 bg-[#00C8D7]/12 text-[#70F0C4]",
        red: "border-[#FB7185]/40 bg-[#FB7185]/15 text-[#FB7185]",
        green: "border-[#00D6A0]/35 bg-[#00D6A0]/12 text-[#00D6A0]",
        muted: "border-white/10 bg-[#101B2B]/90 text-[#A6B3C5]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
