import React, { useRef, useEffect, useState } from 'react';
import type { SpeedPoint } from '../types';

interface WaveformProps {
  audioUrl: string;
  speedPoints: SpeedPoint[];
  duration: number;
  currentTime: number;
  onSeek: (time: number) => void;
  onAddPoint: (time: number) => void;
}

export const Waveform: React.FC<WaveformProps> = ({
  audioUrl,
  speedPoints,
  duration,
  currentTime,
  onSeek,
  onAddPoint,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [waveform, setWaveform] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const generateWaveform = async () => {
      setIsLoading(true);
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const response = await fetch(audioUrl);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        const rawData = audioBuffer.getChannelData(0);
        const samples = 1000; // Draw 1000 bars
        const blockSize = Math.floor(rawData.length / samples);
        const filteredData: number[] = [];
        for (let i = 0; i < samples; i++) {
          const blockStart = blockSize * i;
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(rawData[blockStart + j] || 0);
          }
          filteredData.push(sum / blockSize);
        }
        
        const maxVal = Math.max(...filteredData);
        if (isMounted) {
            setWaveform(filteredData.map(n => n / maxVal));
        }
      } catch (error) {
        console.error("Error generating waveform:", error);
      } finally {
        if(isMounted) {
            setIsLoading(false);
        }
      }
    };
    if (audioUrl) {
      generateWaveform();
    }

    return () => {
      isMounted = false;
    }
  }, [audioUrl]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || waveform.length === 0 || !duration) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.offsetWidth * dpr;
    canvas.height = canvas.offsetHeight * dpr;
    ctx.scale(dpr, dpr);
    
    const { offsetWidth, offsetHeight } = canvas;
    
    ctx.clearRect(0, 0, offsetWidth, offsetHeight);

    // Draw waveform
    ctx.fillStyle = '#475569'; // slate-600
    const step = offsetWidth / waveform.length;
    waveform.forEach((val, i) => {
      const barHeight = val * offsetHeight * 0.9 + offsetHeight * 0.05;
      const y = (offsetHeight - barHeight) / 2;
      ctx.fillRect(i * step, y, Math.max(1, step * 0.8), barHeight);
    });
    
    // Draw speed points
    speedPoints.forEach(point => {
        const x = (point.time / duration) * offsetWidth;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, offsetHeight);
        ctx.strokeStyle = '#06b6d4'; // cyan-500
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // Draw playhead
    const playheadX = (currentTime / duration) * offsetWidth;
    ctx.strokeStyle = '#f87171'; // red-400
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playheadX, 0);
    ctx.lineTo(playheadX, offsetHeight);
    ctx.stroke();

  }, [waveform, speedPoints, duration, currentTime]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !duration) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = (x / canvas.offsetWidth) * duration;
    onSeek(time);
  };
  
  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !duration) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = (x / canvas.offsetWidth) * duration;
    onAddPoint(time);
  }

  if (isLoading) {
    return <div className="w-full h-[120px] bg-slate-800 rounded-lg flex items-center justify-center text-slate-400">Loading waveform...</div>
  }

  return <canvas ref={canvasRef} style={{width: '100%', height: '120px'}} className="cursor-pointer bg-slate-800 rounded-lg" onClick={handleCanvasClick} onDoubleClick={handleCanvasDoubleClick} />;
};
