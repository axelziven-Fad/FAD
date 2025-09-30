
export const formatTime = (totalSeconds: number): string => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

export const timeToSeconds = (minutes: string, seconds: string): number => {
  const mins = parseInt(minutes, 10) || 0;
  const secs = parseInt(seconds, 10) || 0;
  return mins * 60 + secs;
};
