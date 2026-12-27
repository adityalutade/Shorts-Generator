import React from 'react';
import {Composition} from 'remotion';
import timelineRaw from './timeline.json';
import {ChaiVsIronComedy3D} from './scene/ChaiVsIronComedy3D';
import {TimelineDataV7} from './typesV7';

const timeline = timelineRaw as TimelineDataV7;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ChaiVsIronV7Comedy"
        component={ChaiVsIronComedy3D}
        durationInFrames={timeline.total_frames}
        fps={timeline.fps}
        width={timeline.width}
        height={timeline.height}
        defaultProps={{enableAudio: false}}
      />
    </>
  );
};
