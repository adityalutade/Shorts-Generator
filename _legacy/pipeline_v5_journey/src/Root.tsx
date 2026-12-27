import React from 'react';
import {Composition} from 'remotion';
import timelineRaw from './timeline.json';
import {ChaiVsIronJourney3D} from './scene/ChaiVsIronJourney3D';
import {TimelineDataV5} from './typesV5';

const timeline = timelineRaw as TimelineDataV5;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ChaiVsIronV5Journey"
        component={ChaiVsIronJourney3D}
        durationInFrames={timeline.total_frames}
        fps={timeline.fps}
        width={timeline.width}
        height={timeline.height}
        defaultProps={{enableAudio: false}}
      />
    </>
  );
};
