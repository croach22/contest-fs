import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
}

export const ProgressBar = React.forwardRef<HTMLDivElement, ProgressProps>(
  ({ className, value, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "h-2 w-full bg-neutral-800 rounded-full overflow-hidden",
          className,
        )}
        {...props}
      >
        <div
          className="h-full bg-green-500 transition-all duration-300 ease-in-out"
          style={{ width: `${value}%` }}
        />
      </div>
    );
  },
);

ProgressBar.displayName = "ProgressBar";
