import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

const Loading: React.FC = () => {
  return (
    <div className="flex flex-col gap-5 container mx-auto">
      <Skeleton className="h-10 w-72 rounded-xl" />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 gap-y-5">
        {Array.from({ length: 10 }).map((_, index) => (
          <Skeleton className="h-[207px] w-full rounded-xl" key={index} />
        ))}
      </div>
    </div>
  );
};

export default Loading;
