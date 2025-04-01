import {
  VideoOutline,
  VideoOutlineClip,
} from "@/services/conversation.service";
import { useState, useRef, useEffect } from "react";
import { ArrowUp, Plus, GripVertical, Pencil, Trash2 } from "lucide-react";
import { formatTimeSecond } from "@/lib/utils";
import { useDrag, useDrop } from "react-dnd";
import { Button } from "@/components/ui/button";
import clsx from "clsx";

const DRAG_TYPE_OUTLINE_CHAPTER = "DRAG_TYPE_OUTLINE_CHAPTER";

interface ChapterDragItem {
  index: number;
  id: string;
  type: typeof DRAG_TYPE_OUTLINE_CHAPTER;
}

interface EditableOutlineProps {
  outline: VideoOutline;
  onUpdate: (updatedOutline: VideoOutline) => void;
  editable?: boolean;
}

const calculateRelativeTimeRange = (
  clips: VideoOutlineClip[],
  index: number,
): string => {
  const previousClipsDuration = clips
    .slice(0, index)
    .reduce(
      (total, prevClip) => total + (prevClip.end_time - prevClip.start_time),
      0,
    );

  const relativeStartTime = previousClipsDuration;
  const relativeEndTime =
    relativeStartTime + (clips[index].end_time - clips[index].start_time);

  return `${formatTimeSecond(relativeStartTime)} - ${formatTimeSecond(relativeEndTime)}`;
};

const ChapterCard = ({
  clip,
  allClips,
  index,
  isEditing,
  onEdit,
  onDelete,
  onSave,
  moveChapter,
  onDrop,
  editable,
}: {
  clip: VideoOutlineClip;
  allClips: VideoOutlineClip[];
  index: number;
  isEditing: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSave: (value: string) => void;
  moveChapter: (dragIndex: number, hoverIndex: number) => void;
  onDrop: (index: number) => void;
  editable?: boolean;
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const [value, setValue] = useState(clip.overview);
  const [{ isDragging }, drag] = useDrag({
    type: DRAG_TYPE_OUTLINE_CHAPTER,
    item: { type: DRAG_TYPE_OUTLINE_CHAPTER, index, id: `chapter-${index}` },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
    canDrag: () => editable ?? false,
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

      const hoverMiddleY =
        (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;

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
    drop: () => {
      onDrop(index);
    },
  });

  drag(drop(ref));

  useEffect(() => {
    setValue(clip.overview);
  }, [clip.overview]);

  return (
    <div
      ref={ref}
      className={`bg-black/30 rounded-lg border ${isDragging ? "border-blue-500 opacity-50" : "border-transparent hover:border-gray-700"} relative transition-opacity`}
    >
      <div className="flex items-center justify-between p-3 border-b border-gray-800">
        <div className="flex items-center gap-2">
          {editable && (
            <GripVertical className="w-4 h-4 text-white/70 cursor-move" />
          )}
          <div>
            <span className="text-white text-sm font-bold">{`Chapter ${index + 1}`}</span>
            <span className="mx-2">•</span>
            <span className="text-gray-400 text-sm">
              {calculateRelativeTimeRange(allClips, index)}
            </span>
          </div>
        </div>

        {editable && (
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
        )}
      </div>

      <div className="p-3">
        {isEditing ? (
          <div>
            <textarea
              className="w-full bg-transparent text-white border border-blue-500 focus:outline-none px-3 py-2 rounded resize-none"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onBlur={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                }
              }}
              rows={3}
              autoFocus
            />
            <div className="flex justify-end mt-2">
              <button
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded"
                onClick={() => onSave(value)}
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

const EditableOutline: React.FC<EditableOutlineProps> = ({
  outline,
  onUpdate,
  editable,
}) => {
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
      overview: value,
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

    setEditableOutline({ ...editableOutline, clips: updatedClips });
  };

  const onDrop = () => {
    if (editableOutline === outline) {
      return;
    }
    updateOutline(editableOutline);
  };

  useEffect(() => {
    setEditableOutline(outline);
  }, [outline]);

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold mb-2">{editableOutline.title}</h3>

      <p className="text-gray-300 mb-4">{editableOutline.overview}</p>

      <div className={!editable ? "space-y-4" : ""}>
        {editableOutline.clips?.map((clip, index) => (
          <div key={`chapter-wrapper-${index}`} className="relative">
            <ChapterCard
              editable={editable}
              key={`chapter-${index}`}
              clip={clip}
              allClips={editableOutline.clips}
              index={index}
              isEditing={editState.clipIndex === index}
              onEdit={() => setEditState({ clipIndex: index })}
              onDelete={() => handleDeleteClip(index)}
              onSave={(value) => {
                handleClipDescriptionChange(index, value);
                setEditState({ clipIndex: null });
              }}
              onDrop={onDrop}
              moveChapter={moveChapter}
            />
            {editable && (
              <AddChapterSection
                onAddChapter={(newClip) => {
                  const updatedClips = [...editableOutline.clips];
                  updatedClips.splice(index + 1, 0, newClip);
                  updateOutline({ ...editableOutline, clips: updatedClips });
                }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default EditableOutline;

const AddChapterSection = ({
  onAddChapter,
}: {
  onAddChapter: (newClip: VideoOutlineClip) => void;
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const handleClick = () => {
    setIsAdding(true);
  };

  const handleClipAdd = () => {
    const newClip: VideoOutlineClip = {
      start_time: 0,
      end_time: 5,
      overview: inputValue,
      id: "-1",
      fileId: -1,
      description: inputValue,
      variants: [],
      filename: "",
      fileSizeBytes: 0,
    };
    onAddChapter(newClip);
    setInputValue("");
  };
  return (
    <div
      className={clsx(
        !isAdding && "h-4 hover:h-10",
        "w-full flex justify-center group transition-all",
      )}
    >
      {!isAdding && (
        <Button
          size="sm"
          variant="outline"
          className="bg-transparent border-none text-white text-xs rounded-full group-hover:h-10 h-0 overflow-hidden transition-all"
          onClick={handleClick}
        >
          <Plus className="w-4 h-4 mr-1" />
          Add a New Chapter
        </Button>
      )}
      {isAdding && (
        <div className="flex h-10 py-2 px-4 w-full border-white border text-xs rounded-lg justify-between my-2">
          <input
            type="text"
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                setIsAdding(false);
                handleClipAdd();
              }
              if (e.key === "Escape") {
                setIsAdding(false);
              }
            }}
            onBlur={() => {
              if (inputValue.trim() === "") {
                setIsAdding(false);
              }
              // setTimeout to allow handleClipAdd to finish before clearing input
              setTimeout(() => {
                setInputValue("");
              }, 1000);
            }}
            autoFocus
            placeholder="Enter a prompt to add a section here..."
            className="bg-transparent border border-none focus:outline-none text-neutral-400 px-0 py-3 rounded resize-none w-full"
          />
          <Button
            className="text-xs bg-white hover:neutral-300 text-black p-2 rounded-full h-auto w-auto"
            onClick={() => {
              handleClipAdd();
              setIsAdding(false);
            }}
          >
            <ArrowUp className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
};
