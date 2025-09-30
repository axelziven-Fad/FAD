
export interface SpeedPoint {
  time: number; // in seconds
  speed: number; // 1-10
}

export interface Song {
  id: string;
  name: string;
  duration: number; // in seconds
  speedPoints: SpeedPoint[];
}

export enum AppView {
  Home,
  Editor,
}