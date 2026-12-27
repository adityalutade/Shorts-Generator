import React from 'react';
import {Composition} from 'remotion';
import timelineRaw from './timeline.json';
import {ChaiVsIron3D} from './scene/ChaiVsIron3D';
import {CharacterSheet} from './scene/CharacterSheet';
import {TimelineData} from './types';

const timeline = timelineRaw as TimelineData;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ChaiVsIronV4"
        component={ChaiVsIron3D}
        durationInFrames={timeline.total_frames}
        fps={timeline.fps}
        width={timeline.width}
        height={timeline.height}
        defaultProps={{enableAudio: false}}
      />
      <Composition
        id="CharacterSheet16x9"
        component={CharacterSheet}
        durationInFrames={180}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{layout: '16:9'}}
      />
      <Composition
        id="CharacterSheet9x16"
        component={CharacterSheet}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{layout: '9:16'}}
      />
    </>
  );
};
