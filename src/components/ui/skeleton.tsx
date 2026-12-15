import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-[16px] bg-[#101B2B] border border-white/[0.08]",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
