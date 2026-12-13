import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-lg border border-[#302442] bg-[#0B0718] px-3.5 py-2 text-sm text-[#F5F0FF] placeholder:text-[#716783] transition-colors focus-visible:outline-none focus-visible:border-[#A855F7] focus-visible:ring-1 focus-visible:ring-[#A855F7]/40 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
