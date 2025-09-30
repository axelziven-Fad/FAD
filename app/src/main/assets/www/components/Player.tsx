import React, { useState, useEffect, useRef } from 'react';
import type { Song } from '../types';
import { useBluetoothSimulation } from '../hooks/useBluetoothSimulation';
import { formatTime } from '../utils/time';
import { getFile } from '../utils/db';
import { MusicIcon, PauseIcon, PlayIcon } from './icons';

interface PlayerProps {
  activeSong: Song;
  onClose: () => void;
  isChangingSong: boolean;
}

export const Player: React.FC<PlayerProps> = ({ activeSong, onClose, isChangingSong }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioSrc, setAudioSrc] = useState('');
  const audioRef = useRef<HTMLAudioElement>(null);
  const lastSpeedBeforePause = useRef<number | null>(null);
  const nextSpeedPointIndex = useRef(0);
  const { startTreadmill, setSpeed, pauseTreadmill } = useBluetoothSimulation();

  const sortedPoints = React.useMemo(() => 
    [...activeSong.speedPoints].sort((a, b) => a.time - b.time),
    [activeSong.speedPoints]
  );
  
  // Effect for loading the audio source from DB
  useEffect(() => {
    let objectUrl: string;
    const loadAudio = async () => {
      const file = await getFile(activeSong.id);
      if (file) {
        objectUrl = URL.createObjectURL(file);
        setAudioSrc(objectUrl);
      } else {
        console.error("Could not find audio file in DB for song:", activeSong.name);
        onClose();
      }
    };
    loadAudio();
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [activeSong.id, activeSong.name, onClose]);


  // Effect for handling the main logic once audio source is ready
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !audioSrc) return;

    // Reset state for new song
    setCurrentTime(0);
    audio.currentTime = 0;
    nextSpeedPointIndex.current = 0;

    const initialStartRoutine = () => {
        console.log("Routine: Initial Start");
        startTreadmill();
        const startTimeout = setTimeout(() => {
            const firstPoint = sortedPoints[0];
            if (firstPoint) {
                setSpeed(firstPoint.speed);
                lastSpeedBeforePause.current = firstPoint.speed;
            }
        }, 5000);
        return () => clearTimeout(startTimeout);
    };

    const suddenChangeRoutine = () => {
        console.log("Routine: Sudden Song Change");
        setSpeed(6);
        lastSpeedBeforePause.current = 6;
        const changeTimeout = setTimeout(() => {
            const firstPoint = sortedPoints[0];
            if (firstPoint) {
                setSpeed(firstPoint.speed);
                lastSpeedBeforePause.current = firstPoint.speed;
            } else {
                setSpeed(1); 
                lastSpeedBeforePause.current = 1;
            }
        }, 1000);
        return () => clearTimeout(changeTimeout);
    };
    
    let routineCleanup: () => void;
    audio.play().then(() => {
      setIsPlaying(true);
      if(isChangingSong) {
        routineCleanup = suddenChangeRoutine();
      } else {
        routineCleanup = initialStartRoutine();
      }
    }).catch(e => {
      console.error("Audio play failed:", e)
      setIsPlaying(false);
    });

    return () => {
      if (routineCleanup) routineCleanup();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioSrc, isChangingSong]);


  // Effect for time updates and automatic speed changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      const time = audio.currentTime;
      setCurrentTime(time);

      if (!isPlaying) return;

      const nextPoint = sortedPoints[nextSpeedPointIndex.current];
      if (nextPoint && time >= nextPoint.time) {
        console.log(`Time reached for next speed point: ${formatTime(nextPoint.time)}, Speed: ${nextPoint.speed}`);
        setSpeed(nextPoint.speed);
        lastSpeedBeforePause.current = nextPoint.speed;
        nextSpeedPointIndex.current += 1;
      }
    };
    
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleClose);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleClose);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, sortedPoints, setSpeed]);


  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      console.log("Action: Pause");
      audio.pause();
      pauseTreadmill();
    } else {
      console.log("Action: Resume");
      audio.play();
      if (lastSpeedBeforePause.current !== null) {
        setSpeed(lastSpeedBeforePause.current);
      }
    }
    setIsPlaying(!isPlaying);
  };

  const handleClose = () => {
    pauseTreadmill();
    onClose();
  }

  const currentSpeed = sortedPoints.slice().reverse().find(p => currentTime >= p.time)?.speed || (sortedPoints.length > 0 ? 1 : 0);
  const progress = activeSong.duration > 0 ? (currentTime / activeSong.duration) * 100 : 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-slate-900 via-slate-900/90 to-transparent p-4 animate-slide-up">
      <div className="max-w-4xl mx-auto">
        <div className="w-full bg-slate-700 rounded-full h-1.5 mb-3">
          <div className="bg-gradient-to-r from-cyan-400 to-pink-500 h-1.5 rounded-full" style={{ width: `${progress}%` }}></div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4 w-1/3">
            <div className={`w-14 h-14 rounded-lg bg-slate-700/50 flex items-center justify-center flex-shrink-0 ${isPlaying ? 'animate-spin-slow' : ''}`}>
              <MusicIcon className="w-8 h-8 text-slate-400" />
            </div>
            <div>
              <p className="font-bold text-white truncate">{activeSong.name}</p>
              <p className="text-slate-400 text-sm">Target Speed: {isPlaying ? currentSpeed : 1}</p>
            </div>
          </div>
          
          <div className="flex flex-col items-center gap-1 w-1/3">
            <button onClick={togglePlayPause} className="p-3 button-gradient text-black rounded-full transform hover:scale-110 shadow-[0_0_20px_5px_rgba(34,211,238,0.2)]">
              {isPlaying ? <PauseIcon className="w-8 h-8" /> : <PlayIcon className="w-8 h-8" />}
            </button>
            <div className="font-mono text-xs text-slate-400 mt-1">
              <span>{formatTime(currentTime)}</span> / <span>{formatTime(activeSong.duration)}</span>
            </div>
          </div>

          <div className="flex justify-end w-1/3">
            <button onClick={handleClose} className="text-slate-400 hover:text-white transition-colors p-2 rounded-full hover:bg-slate-700/50">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>
      </div>
      <audio ref={audioRef} src={audioSrc} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} />
      <style>{`
        @keyframes slide-up {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-slide-up {
          animation: slide-up 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
      `}</style>
    </div>
  );
};
