import { cn } from "@/lib/utils";

interface DotLoaderProps {
  className?: string;
  dotClassName?: string;
  fullHeight?: boolean;
}

export function DotLoader({
  className,
  dotClassName,
  fullHeight = false,
}: DotLoaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center",
        fullHeight && "h-full",
        className,
      )}
    >
      <div className="flex gap-2">
        <div
          className={cn(
            "h-3 w-3 rounded-full bg-gray-500 animate-bounce [animation-delay:-0.3s]",
            dotClassName,
          )}
        />
        <div
          className={cn(
            "h-3 w-3 rounded-full bg-gray-500 animate-bounce [animation-delay:-0.15s]",
            dotClassName,
          )}
        />
        <div
          className={cn(
            "h-3 w-3 rounded-full bg-gray-500 animate-bounce",
            dotClassName,
          )}
        />
      </div>
    </div>
  );
}
