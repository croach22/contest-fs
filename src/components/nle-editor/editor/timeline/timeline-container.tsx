import {PlayerRef} from '@remotion/player';
import {DragOverlayProvider} from '../drag-overlay-provider';
import {timelineContainerRef} from '../utils/restore-scroll-after-zoom';
import {useElementSize} from '../utils/use-element-size';
import {TimelineSizeProvider} from './timeline-size-provider';

export const TimelineContainer = ({
    children,
    playerRef,
    provideOverlay = true,
}: {
    children: React.ReactNode;
    playerRef: React.RefObject<PlayerRef | null>;
    provideOverlay?: boolean;
}) => {
	const timelineContainerSize = useElementSize(timelineContainerRef, {
		triggerOnWindowResize: true,
	});
	const timelineContainerWidth = timelineContainerSize?.width ?? null;

    const content = (
        <div
            ref={timelineContainerRef}
            className="border-t-editor-starter-border w-full shrink-0 overflow-hidden border-t shadow-lg"
        >
            {children}
        </div>
    );

    return (
        <TimelineSizeProvider containerWidth={timelineContainerWidth}>
            {provideOverlay ? (
                <DragOverlayProvider playerRef={playerRef}>{content}</DragOverlayProvider>
            ) : (
                content
            )}
        </TimelineSizeProvider>
    );
};
