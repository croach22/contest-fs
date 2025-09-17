import { Skeleton } from "@/components/ui/skeleton";

export default function StoryboardSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {/* Scene skeleton cards */}
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="bg-neutral-900 rounded-lg border border-neutral-700 overflow-hidden"
        >
          {/* Scene header skeleton */}
          <div className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-4 w-16 bg-neutral-700" />
              <Skeleton className="h-5 w-32 bg-neutral-700" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-3 w-20 bg-neutral-700" />
              <Skeleton className="h-4 w-4 bg-neutral-700" />
            </div>
          </div>

          {/* Scene content skeleton */}
          <div className="px-4 pb-4">
            <Skeleton className="h-3 w-24 bg-neutral-700 mb-3" />

            {/* Video segment skeletons */}
            {[1, 2].map((j) => (
              <div
                key={j}
                className="bg-neutral-800 rounded-lg p-4 border border-neutral-700 mb-3"
              >
                <div className="flex items-start justify-between mb-2">
                  <Skeleton className="h-4 w-28 bg-neutral-600" />
                  <Skeleton className="h-3 w-20 bg-neutral-600" />
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <Skeleton className="h-3 w-12 bg-neutral-600" />
                  <Skeleton className="h-3 w-16 bg-neutral-600" />
                </div>
                <Skeleton className="h-12 w-full bg-neutral-600" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
