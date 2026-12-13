import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold tracking-wide uppercase transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#302442] bg-[#110D20]/90 text-[#F5F0FF]",
        violet: "border-[#A855F7]/40 bg-[#A855F7]/15 text-[#C4A7FF]",
        red: "border-[#F16B80]/40 bg-[#F16B80]/15 text-[#F16B80]",
        green: "border-[#35C98A]/40 bg-[#35C98A]/15 text-[#35C98A]",
        muted: "border-[#302442] bg-[#17102B] text-[#A69BBE]",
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
