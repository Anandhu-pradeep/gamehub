import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[#080D16]">
      <div className="h-16 border-b border-white/[0.08] bg-[#080D16]" />
      <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-7 sm:px-6 lg:px-8">
        <Skeleton className="h-[300px] sm:h-[340px] w-full rounded-[24px]" />
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[16/11] w-full rounded-[18px]" />
          ))}
        </div>
      </div>
    </div>
  );
}
