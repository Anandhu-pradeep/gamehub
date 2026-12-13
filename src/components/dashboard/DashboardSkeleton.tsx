import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[#0B0718]">
      <div className="h-16 border-b border-[#302442] bg-[#110D20]" />
      <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-[380px] w-full rounded-2xl" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[16/11] w-full rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
