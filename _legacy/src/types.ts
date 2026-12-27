export type CharId = 'chai' | 'iron' | 'nimbu';
export type Emotion = 'cocky' | 'annoyed' | 'panicked' | 'heroic' | 'shrug' | 'shock' | 'happy';

export interface MouthCue {
  start: number;
  end: number;
  value: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'X';
}

export interface MouthParams {
  open: number;
  width: number;
  round: number;
  teeth: number;
  tongue: number;
  lipThickness: number;
}

export interface Beat {
  id: number;
  start: number;
  end: number;
}

export interface CaptionWord {
  text: string;
  start: number;
  end: number;
  color?: string | null;
}

export interface CaptionChunk {
  char: CharId;
  start: number;
  end: number;
  words: CaptionWord[];
}

export interface SpeakerWindow {
  char: CharId;
  start: number;
  end: number;
  beat: number;
}

export interface TimelineData {
  fps: number;
  width: number;
  height: number;
  total_duration: number;
  total_frames: number;
  beats: Beat[];
  speaker_windows: SpeakerWindow[];
  captions: CaptionChunk[];
  characters: Record<CharId, {name: string; color: string; bg: string}>;
}
