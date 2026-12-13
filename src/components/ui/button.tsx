import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A855F7]/70 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[#A855F7] to-[#8B5CF6] text-[#F5F0FF] hover:brightness-110 active:scale-[0.98] shadow-md shadow-[#A855F7]/20",
        secondary:
          "bg-[#17102B] text-[#F5F0FF] border border-[#302442] hover:bg-[#21183A] hover:border-[#8B5CF6]/50",
        success:
          "bg-[#35C98A] text-[#0B0718] hover:bg-[#47D99B] active:scale-[0.98] font-bold",
        ghost:
          "text-[#A69BBE] hover:text-[#F5F0FF] hover:bg-[#21183A]/70",
        outline:
          "border border-[#302442] bg-transparent text-[#F5F0FF] hover:bg-[#17102B] hover:border-[#A855F7]/60",
        destructive:
          "bg-[#F16B80]/15 text-[#F16B80] border border-[#F16B80]/40 hover:bg-[#F16B80]/25",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-6 text-base",
        icon: "h-9 w-9",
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
