import React, { useState, useRef, useEffect } from 'react';
import type { Song, SpeedPoint } from '../types';
import { AppView } from '../types';
import { Waveform } from './Waveform';
import { getFile } from '../utils/db';
import { formatTime, timeToSeconds } from '../utils/time';
import { BackIcon, PlayIcon, PauseIcon, TrashIcon, PlusIcon } from './icons';

interface TempoEditorScreenProps {
  song: Song;
  updateSong: (song: Song) => void;
  setView: (view: AppView) => void;
}

export const TempoEditorScreen: React.FC<TempoEditorScreenProps> = ({ song, updateSong, setView }) => {
  const [localSong, setLocalSong] = useState<Song>(song);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [songUrl, setSongUrl] = useState('');
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    let objectUrl: string;
    const loadAudio = async () => {
      const file = await getFile(song.id);
      if (file) {
        objectUrl = URL.createObjectURL(file);
        setSongUrl(objectUrl);
      }
    };
    loadAudio();
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [song.id]);
  
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    
    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
    };
  }, []);

  const sortedPoints = React.useMemo(() => {
    return [...localSong.speedPoints].sort((a, b) => a.time - b.time);
  }, [localSong.speedPoints]);

  const handleAddPoint = (time?: number) => {
    const newPoint: SpeedPoint = {
      time: time ?? currentTime,
      speed: 5, // default speed
    };
    setLocalSong(prev => ({
      ...prev,
      speedPoints: [...prev.speedPoints, newPoint],
    }));
  };
  
  // Finds the point in the original array that corresponds to the one at `sortedIndex`.
  const findOriginalIndex = (sortedIndex: number) => {
    if (sortedIndex < 0 || sortedIndex >= sortedPoints.length) return -1;
    const pointToFind = sortedPoints[sortedIndex];
    // This can be brittle with duplicate points, but is a reasonable tradeoff.
    return localSong.speedPoints.findIndex(p => p.time === pointToFind.time && p.speed === pointToFind.speed);
  }

  const handleRemovePoint = (sortedIndex: number) => {
    const originalIndex = findOriginalIndex(sortedIndex);
    if (originalIndex === -1) return;
    setLocalSong(prev => ({
      ...prev,
      speedPoints: prev.speedPoints.filter((_, i) => i !== originalIndex),
    }));
  };

  const handlePointChange = (sortedIndex: number, field: keyof SpeedPoint, value: number) => {
    const originalIndex = findOriginalIndex(sortedIndex);
    if (originalIndex === -1) return;
    setLocalSong(prev => {
      const newPoints = [...prev.speedPoints];
      newPoints[originalIndex] = { ...newPoints[originalIndex], [field]: value };
      return { ...prev, speedPoints: newPoints };
    });
  };

  const handleSave = () => {
    updateSong(localSong);
    setView(AppView.Home);
  };
  
  const togglePlayPause = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (isPlaying) {
          audio.pause();
      } else {
          audio.play();
      }
      setIsPlaying(!isPlaying);
  };

  const handleSeek = (time: number) => {
      const audio = audioRef.current;
      if (audio) {
          audio.currentTime = time;
          setCurrentTime(time);
      }
  };
  
  return (
    <div className="p-4">
      <header className="flex items-center justify-between mb-6">
        <button onClick={() => setView(AppView.Home)} className="p-2 rounded-full hover:bg-slate-700/50 transition-colors">
          <BackIcon />
        </button>
        <div className="text-center">
            <h1 className="text-2xl font-bold">{localSong.name}</h1>
            <p className="text-slate-400">{formatTime(localSong.duration)}</p>
        </div>
        <button onClick={handleSave} className="button-gradient text-slate-900 font-bold py-2 px-5 rounded-full transform hover:scale-105">
          Save
        </button>
      </header>

      <div className="space-y-6">
        <div className="relative">
          <Waveform 
            audioUrl={songUrl}
            speedPoints={sortedPoints}
            duration={localSong.duration}
            currentTime={currentTime}
            onSeek={handleSeek}
            onAddPoint={handleAddPoint}
          />
          <audio ref={audioRef} src={songUrl} onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} />
        </div>
        
        <div className="flex items-center justify-center gap-4">
            <button onClick={togglePlayPause} className="p-3 bg-slate-700 text-white rounded-full transform hover:scale-110">
                {isPlaying ? <PauseIcon /> : <PlayIcon />}
            </button>
            <div className="font-mono text-sm text-slate-300">
              <span>{formatTime(currentTime)}</span> / <span>{formatTime(localSong.duration)}</span>
            </div>
        </div>

        <div className="border-t border-slate-700 pt-6">
          <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Speed Points</h2>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleAddPoint()} 
                  className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 px-4 rounded-full flex items-center gap-2 transform hover:scale-105 transition-all"
                >
                  <PlusIcon className="w-5 h-5" /> Add Point
                </button>
              </div>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
            {sortedPoints.length === 0 && <p className="text-slate-400 text-center py-4">No speed points added yet.</p>}
            {sortedPoints.map((point, index) => {
              const minutes = Math.floor(point.time / 60).toString();
              const seconds = Math.floor(point.time % 60).toString();
              
              return (
                <div key={index} className="flex items-center gap-4 p-3 rounded-lg bg-slate-800/60 border border-transparent hover:border-slate-600">
                    <div className="flex items-center gap-2">
                        <span className="text-slate-300">Time:</span>
                        <input 
                            type="number" 
                            min="0"
                            value={minutes} 
                            onChange={(e) => handlePointChange(index, 'time', timeToSeconds(e.target.value, seconds))}
                            className="input-time"
                        />
                        <span className="text-slate-300">:</span>
                        <input 
                            type="number" 
                            min="0"
                            max="59"
                            value={seconds.padStart(2, '0')} 
                            onChange={(e) => handlePointChange(index, 'time', timeToSeconds(minutes, e.target.value))}
                            className="input-time"
                        />
                    </div>
                    <div className="flex-grow flex items-center gap-2">
                        <span className="text-slate-300">Speed:</span>
                        <input
                          type="range"
                          min="1"
                          max="10"
                          step="1"
                          value={point.speed}
                          onChange={(e) => handlePointChange(index, 'speed', parseInt(e.target.value))}
                          className="w-full"
                        />
                        <span className="font-bold w-8 text-center text-lg">{point.speed}</span>
                    </div>
                    <button onClick={() => handleRemovePoint(index)} className="p-2 rounded-full hover:bg-slate-700 transition-colors text-slate-400 hover:text-red-400">
                        <TrashIcon className="w-5 h-5" />
                    </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <style>{`
        .input-time {
          background: #1e293b; /* slate-800 */
          border: 1px solid #475569; /* slate-600 */
          color: white;
          width: 3.5rem;
          padding: 0.5rem;
          border-radius: 0.5rem;
          text-align: center;
          -moz-appearance: textfield;
        }
        .input-time::-webkit-outer-spin-button,
        .input-time::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
      `}</style>
    </div>
  );
};