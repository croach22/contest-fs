import { Icon } from "@iconify/react";
import { cn } from "@/lib/utils";
import { Album } from "@/types/album";

interface FolderItemProps {
  folder: Album;
  onClick?: () => void;
  onDoubleClick?: () => void;
  onContextMenu?: (e: React.MouseEvent<HTMLDivElement>) => void;
  className?: string;
  ref?: React.RefObject<HTMLDivElement>;
  children?: React.ReactNode;
}

export default function FolderItem({
  folder,
  onClick,
  onDoubleClick,
  onContextMenu,
  className,
  ref,
  children,
}: Readonly<FolderItemProps>) {
  return (
    <>
      <div
        className={cn(
          `flex items-center justify-between max-w-[238px] max-h-[52px] w-full border border-[#F9F7F1] rounded-md px-4 py-2 text-base`,
          className,
        )}
        onDoubleClick={onDoubleClick}
        onClick={onClick}
        onContextMenu={onContextMenu}
        ref={ref}
      >
        <div className="flex gap-2 items-center cursor-pointer w-full max-w-[calc(100%-16px)]">
          <Icon
            icon="material-symbols:folder-outline"
            className="min-h-5 min-w-5 text-white"
          />
          <div className="text-white text-sm truncate font-medium">
            {folder.name}
          </div>
        </div>
      </div>
      {children}
    </>
  );
}
