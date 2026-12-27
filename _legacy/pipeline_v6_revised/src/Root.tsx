import React from 'react';
import {Composition} from 'remotion';
import timelineRaw from './timeline.json';
import {ChaiVsIronRevised3D} from './scene/ChaiVsIronRevised3D';
import {TimelineDataV6} from './typesV6';

const timeline = timelineRaw as TimelineDataV6;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ChaiVsIronV6Revised"
        component={ChaiVsIronRevised3D}
        durationInFrames={timeline.total_frames}
        fps={timeline.fps}
        width={timeline.width}
        height={timeline.height}
        defaultProps={{enableAudio: false}}
      />
    </>
  );
};
