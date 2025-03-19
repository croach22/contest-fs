import { VideoOutline, VideoOutlineClip } from "@/services/conversation.service";
import { useState, useRef } from "react";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { formatTimeSecond } from "@/lib/utils";
import { useDrag, useDrop } from "react-dnd";

const DRAG_TYPE_OUTLINE_CHAPTER = "DRAG_TYPE_OUTLINE_CHAPTER";

interface ChapterDragItem {
  index: number;
  id: string;
  type: typeof DRAG_TYPE_OUTLINE_CHAPTER;
}

interface EditableOutlineProps {
  outline: VideoOutline;
  onUpdate: (updatedOutline: VideoOutline) => void;
}

const calculateRelativeTimeRange = (clips: VideoOutlineClip[], index: number): string => {
  const previousClipsDuration = clips
    .slice(0, index)
    .reduce(
      (total, prevClip) => total + (prevClip.end_time - prevClip.start_time),
      0
    );
  
  const relativeStartTime = previousClipsDuration;
  const relativeEndTime = relativeStartTime + (clips[index].end_time - clips[index].start_time);
  
  return `${formatTimeSecond(relativeStartTime)} - ${formatTimeSecond(relativeEndTime)}`;
};

const ChapterCard = ({ 
  clip,
  allClips, 
  index, 
  isEditing, 
  onEdit, 
  onDelete, 
  onChange,
  onSave,
  moveChapter
}: { 
  clip: VideoOutlineClip; 
  allClips: VideoOutlineClip[];
  index: number; 
  isEditing: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onChange: (value: string) => void;
  onSave: () => void;
  moveChapter: (dragIndex: number, hoverIndex: number) => void;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  
  const [{ isDragging }, drag] = useDrag({
    type: DRAG_TYPE_OUTLINE_CHAPTER,
    item: { type: DRAG_TYPE_OUTLINE_CHAPTER, index, id: `chapter-${index}` },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });
  
  const [, drop] = useDrop({
    accept: DRAG_TYPE_OUTLINE_CHAPTER,
    hover(item: ChapterDragItem, monitor) {
      if (!ref.current) {
        return;
      }
      
      const dragIndex = item.index;
      const hoverIndex = index;
      
      if (dragIndex === hoverIndex) {
        return;
      }
      
      const hoverBoundingRect = ref.current?.getBoundingClientRect();
      
      const hoverMiddleY = (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;
      
      const clientOffset = monitor.getClientOffset();
      
      const hoverClientY = clientOffset!.y - hoverBoundingRect.top;
      
      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) {
        return;
      }
      
      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) {
        return;
      }
      
      moveChapter(dragIndex, hoverIndex);
      
      item.index = hoverIndex;
    },
  });
  
  drag(drop(ref));
  
  return (
    <div
      ref={ref}
      className={`bg-black/30 rounded-lg border ${isDragging ? 'border-blue-500 opacity-50' : 'border-transparent hover:border-gray-700'} relative transition-opacity`}
    >
      <div className="flex items-center justify-between p-3 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <GripVertical className="w-4 h-4 text-white/70 cursor-move" />
          <div>
            <span className="text-white text-sm font-bold">{`Chapter ${index + 1}`}</span>
            <span className="mx-2">•</span>
            <span className="text-gray-400 text-sm">
              {calculateRelativeTimeRange(allClips, index)}
            </span>
          </div>
        </div>
        
        <div className="flex gap-2">
          <button 
            className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white"
            onClick={onEdit}
            title="Edit description"
          >
            <Pencil className="w-4 h-4 text-white/70" />
          </button>
          <button 
            className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-red-500"
            onClick={onDelete}
            title="Delete clip"
          >
            <Trash2 className="w-4 h-4 text-white/70" />
          </button>
        </div>
      </div>
      
      <div className="p-3">
        {isEditing ? (
          <div>
            <textarea
              className="w-full bg-transparent text-white border border-blue-500 focus:outline-none px-3 py-2 rounded resize-none"
              value={clip.overview}
              onChange={(e) => onChange(e.target.value)}
              onBlur={onSave}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  onSave();
                }
              }}
              rows={3}
              autoFocus
            />
            <div className="flex justify-end mt-2">
              <button
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded"
                onClick={onSave}
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="text-white">
            <p className="break-words">{clip.overview}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const EditableOutline: React.FC<EditableOutlineProps> = ({ outline, onUpdate }) => {
  const [editState, setEditState] = useState<{
    clipIndex: number | null;
  }>({
    clipIndex: null,
  });
  
  const [editableOutline, setEditableOutline] = useState<VideoOutline>(outline);
  
  const updateOutline = (newOutline: VideoOutline) => {
    setEditableOutline(newOutline);
    onUpdate(newOutline);
  };

  const handleClipDescriptionChange = (index: number, value: string) => {
    const updatedClips = [...editableOutline.clips];
    updatedClips[index] = { 
      ...updatedClips[index], 
      overview: value 
    };
    updateOutline({ ...editableOutline, clips: updatedClips });
  };

  const handleDeleteClip = (index: number) => {
    const updatedClips = editableOutline.clips.filter((_, i) => i !== index);
    updateOutline({ ...editableOutline, clips: updatedClips });
  };
  
  const moveChapter = (dragIndex: number, hoverIndex: number) => {
    const draggedClip = editableOutline.clips[dragIndex];
    const updatedClips = [...editableOutline.clips];
    
    updatedClips.splice(dragIndex, 1);
    updatedClips.splice(hoverIndex, 0, draggedClip);
    
    updateOutline({ ...editableOutline, clips: updatedClips });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold mb-2">
        {editableOutline.title}
      </h3>
      
      <p className="text-gray-300 mb-4">
        {editableOutline.overview}
      </p>

      <div className="space-y-4">
        {editableOutline.clips?.map((clip, index) => (
          <ChapterCard
            key={`chapter-${index}`}
            clip={clip}
            allClips={editableOutline.clips}
            index={index}
            isEditing={editState.clipIndex === index}
            onEdit={() => setEditState({ clipIndex: index })}
            onDelete={() => handleDeleteClip(index)}
            onChange={(value) => handleClipDescriptionChange(index, value)}
            onSave={() => setEditState({ clipIndex: null })}
            moveChapter={moveChapter}
          />
        ))}
      </div>
    </div>
  );
};

export default EditableOutline;