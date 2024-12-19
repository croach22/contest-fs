import React from "react";
import { useDragLayer } from "react-dnd";

const CustomDragLayer: React.FC = () => {
  const { isDragging, item, currentOffset } = useDragLayer((monitor) => ({
    isDragging: monitor.isDragging(),
    item: monitor.getItem(),
    currentOffset: monitor.getSourceClientOffset(),
  }));

  if (!isDragging || !item || !currentOffset) return null;

  const { x, y } = currentOffset;
  const totalDraggedItemsLength = item?.videos?.length + item?.folders.length;

  return (
    <div
      style={{
        position: "fixed",
        pointerEvents: "none",
        top: 0,
        left: 0,
        transform: `translate(${x}px, ${y + 40}px)`,
        zIndex: 1000,
      }}
    >
      <div className="flex items-center justify-center px-2 py-2 bg-black text-white rounded-md shadow-lg border border-[#727272]">
        {totalDraggedItemsLength} Item
        {totalDraggedItemsLength > 1 ? "s" : ""} selected
      </div>
    </div>
  );
};

export default CustomDragLayer;
