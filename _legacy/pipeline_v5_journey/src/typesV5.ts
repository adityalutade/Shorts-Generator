import {Beat, CaptionChunk, Emotion, MouthCue, MouthParams} from '../../src/types';

export type CharIdV5 = 'chai' | 'iron' | 'nimbu' | 'rbc';
export type {Beat, CaptionChunk, Emotion, MouthCue, MouthParams};

export interface SpeakerWindowV5 {
  char: CharIdV5;
  start: number;
  end: number;
  beat: number;
}

export interface TimelineDataV5 {
  fps: number;
  width: number;
  height: number;
  total_duration: number;
  total_frames: number;
  beats: Beat[];
  speaker_windows: SpeakerWindowV5[];
  captions: CaptionChunk[];
  characters: Record<CharIdV5, {name: string; color: string; bg: string}>;
}
