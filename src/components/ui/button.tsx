import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00D6A0]/70 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] text-[#080D16] font-bold hover:brightness-110 active:scale-[0.98] shadow-md shadow-[#00D6A0]/15",
        secondary:
          "bg-[#121E2E]/90 text-[#F4F7FA] border border-white/10 hover:bg-[#142638] hover:border-[#00D6A0]/40",
        success:
          "bg-[#00D6A0] text-[#080D16] hover:bg-[#70F0C4] active:scale-[0.98] font-bold",
        ghost:
          "text-[#A6B3C5] hover:text-[#F4F7FA] hover:bg-[#121E2E]/75",
        outline:
          "border border-white/15 bg-transparent text-[#F4F7FA] hover:bg-[#121E2E]/80 hover:border-[#00C8D7]/55",
        destructive:
          "bg-[#FB7185]/15 text-[#FB7185] border border-[#FB7185]/40 hover:bg-[#FB7185]/25",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-[12px] px-3 text-xs",
        lg: "h-11 rounded-[12px] px-6 text-sm sm:text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
