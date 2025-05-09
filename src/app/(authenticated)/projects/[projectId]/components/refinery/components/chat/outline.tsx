import { VideoOutline } from "@/services/conversation.service";

interface EditableOutlineProps {
  outline: VideoOutline;
}

const Outline: React.FC<EditableOutlineProps> = ({ outline }) => {
  return (
    <div>
      <h3 className="text-xl font-bold mb-2">{outline.title}</h3>
      <p className="text-neutral-400 mb-4">{outline.overview}</p>

      <p className="text-sm text-neutral-100 mb-4">
        Check it out in the player, or view the outline in the outline tab! Let
        me know if you want me to make any specific changes to it, or if you
        want me to start fresh?
      </p>

      <ol className="space-y-4 list-decimal list-inside text-sm">
        {outline.clips?.map((clip, index) => (
          <li key={`outline-clip-${index}`}>{clip.overview}</li>
        ))}
      </ol>
    </div>
  );
};

export default Outline;
