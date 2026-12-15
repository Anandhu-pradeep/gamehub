import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-11 w-full rounded-[12px] border border-white/12 bg-[#080D16]/85 px-3.5 py-2 text-sm text-[#F4F7FA] placeholder:text-[#718096] transition-colors focus-visible:outline-none focus-visible:border-[#00D6A0] focus-visible:ring-2 focus-visible:ring-[#00D6A0]/25 disabled:cursor-not-allowed disabled:opacity-50",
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
