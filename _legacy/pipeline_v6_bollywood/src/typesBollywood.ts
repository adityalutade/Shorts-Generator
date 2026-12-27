import type { MouthCue } from '../../src/types';

export type CharIdV6 = 'chai' | 'iron' | 'vitamin_c' | 'rbc';

export type SceneIdV6 =
  | 'scene_01'
  | 'scene_02'
  | 'transition_02_03'
  | 'scene_03'
  | 'scene_04'
  | 'scene_05';

export interface BeatInfoV6 {
  scene_id: SceneIdV6 | string;
  title: string;
  start: number;
  end: number;
  on_screen_text: string;
  sfx: string[];
}

export interface WordTokenV6 {
  text: string;
  start: number;
  end: number;
  color: string | null;
}

export interface CaptionChunkV6 {
  char: CharIdV6;
  start: number;
  end: number;
  words: WordTokenV6[];
}

export interface VoSegmentV6 {
  idx: number;
  line_id: string;
  scene_id: string;
  char: CharIdV6;
  wav: string;
  start: number;
  end: number;
  duration: number;
  caption_text: string;
}

export interface SpeakerWindowV6 {
  char: CharIdV6;
  start: number;
  end: number;
  scene_id: string;
}

export interface CharUiSpecV6 {
  name: string;
  color: string;
  bg: string;
}

export interface TimelineDataBollywood {
  version: number;
  episode_id: string;
  provider: string;
  fps: number;
  width: number;
  height: number;
  total_duration: number;
  total_frames: number;
  characters: Record<CharIdV6, CharUiSpecV6>;
  beats: BeatInfoV6[];
  vo_segments: VoSegmentV6[];
  speaker_windows: SpeakerWindowV6[];
  captions: CaptionChunkV6[];
}

export interface RhubarbFileV6 {
  metadata: {
    provider: string;
    character: CharIdV6;
  };
  mouthCues: MouthCue[];
}
