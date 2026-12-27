import {Beat, CaptionChunk, Emotion, MouthCue, MouthParams} from '../../src/types';

export type CharIdV6 = 'chai' | 'iron' | 'nimbu' | 'rbc' | 'narrator';
export type {Beat, CaptionChunk, Emotion, MouthCue, MouthParams};

export interface SpeakerWindowV6 {
  char: CharIdV6;
  start: number;
  end: number;
  beat: number;
}

export interface TimelineDataV6 {
  fps: number;
  width: number;
  height: number;
  total_duration: number;
  total_frames: number;
  beats: Beat[];
  speaker_windows: SpeakerWindowV6[];
  captions: CaptionChunk[];
  characters: Record<CharIdV6, {name: string; color: string; bg: string}>;
}
