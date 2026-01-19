import React from "react";
import {
  FEATURE_AUDIO_FADE_CONTROL,
  FEATURE_PLAYBACKRATE_CONTROL,
  FEATURE_SOURCE_CONTROL,
  FEATURE_VOLUME_CONTROL,
} from "../flags";
import { AudioItem } from "../items/audio/audio-item-type";
import { InspectorLabel } from "./components/inspector-label";
import { InspectorSection } from "./components/inspector-section";
import { AudioFadeControls } from "./controls/audio-fade-controls";
import { PlaybackRateControls } from "./controls/playback-rate-controls";
import { SourceControls } from "./controls/source-info/source-info";
import { VolumeControls } from "./controls/volume-controls";

const AudioInspectorUnmemoized: React.FC<{
  item: AudioItem;
  selectedItemIds?: string[];
}> = ({ item, selectedItemIds }) => {
  const itemIds = selectedItemIds?.length ? selectedItemIds : [item.id];

  return (
    <div>
      {FEATURE_SOURCE_CONTROL && <SourceControls item={item} />}
      <InspectorSection>
        <InspectorLabel>Audio</InspectorLabel>
        {FEATURE_VOLUME_CONTROL && (
          <VolumeControls
            decibelAdjustment={item.decibelAdjustment}
            itemIds={itemIds}
          />
        )}
        {FEATURE_AUDIO_FADE_CONTROL && (
          <AudioFadeControls
            fadeInDuration={item.audioFadeInDurationInSeconds}
            fadeOutDuration={item.audioFadeOutDurationInSeconds}
            itemId={item.id}
            durationInFrames={item.durationInFrames}
          />
        )}
        {FEATURE_PLAYBACKRATE_CONTROL && (
          <PlaybackRateControls
            playbackRate={item.playbackRate}
            itemId={item.id}
            assetId={item.assetId}
          />
        )}
      </InspectorSection>
    </div>
  );
};

export const AudioInspector = React.memo(AudioInspectorUnmemoized);
