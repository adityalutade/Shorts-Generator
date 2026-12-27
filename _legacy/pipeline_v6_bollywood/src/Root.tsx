import React from 'react';
import { Composition } from 'remotion';
import { ChaiVsIronBollywood3D } from './scene/ChaiVsIronBollywood3D';
import { CharLockSheet2x2 } from './scene/CharLockSheet2x2';
import timelineRaw from './timeline.json';
import type { TimelineDataBollywood } from './typesBollywood';

const timeline = timelineRaw as TimelineDataBollywood;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="ChaiVsIronBollywoodV6"
        component={ChaiVsIronBollywood3D}
        durationInFrames={timeline.total_frames}
        fps={timeline.fps}
        width={timeline.width}
        height={timeline.height}
      />
      <Composition
        id="CharLockSheetV6"
        component={CharLockSheet2x2}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1350}
      />
    </>
  );
};
