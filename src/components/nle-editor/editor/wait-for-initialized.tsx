import { useContext } from "react";
import { DotLoader } from "@/components/loader/dotLoader";
import { StateInitializedContext } from "./context-provider";

export const WaitForInitialized = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const initialized = useContext(StateInitializedContext);
  if (!initialized) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-neutral-300">
          <DotLoader />
          <span className="text-sm">Setting up editor...</span>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
