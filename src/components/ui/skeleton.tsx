import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-[#17102B] border border-[#302442]/70", className)}
      {...props}
    />
  );
}

export { Skeleton };
