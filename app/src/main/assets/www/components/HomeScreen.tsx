import React, { useRef, useState } from 'react';
import type { Song } from '../types';
import { AppView } from '../types';
import { PlayIcon, EditIcon, DragHandleIcon, PlusIcon, TrashIcon } from './icons';

interface HomeScreenProps {
  songs: Song[];
  setSongs: React.Dispatch<React.SetStateAction<Song[]>>;
  addSong: (file: File, duration: number) => Promise<Song>;
  deleteSong: (songId: string) => void;
  setActiveSongId: (id: string | null) => void;
  setEditingSongId: (id: string | null) => void;
  setView: (view: AppView) => void;
  activeSongId: string | null;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  songs,
  setSongs,
  addSong,
  deleteSong,
  setActiveSongId,
  setEditingSongId,
  setView,
  activeSongId
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);

  const handleAddSongClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const tempAudio = document.createElement('audio');
      const tempUrl = URL.createObjectURL(file);
      tempAudio.src = tempUrl;
      tempAudio.addEventListener('loadedmetadata', async () => {
        const newSong = await addSong(file, tempAudio.duration);
        setEditingSongId(newSong.id);
        setView(AppView.Editor);
        URL.revokeObjectURL(tempUrl);
      });
    }
    event.target.value = ''; // Reset file input
  };
  
  const handleDragStart = (id: string) => {
    setDraggedItemId(id);
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLLIElement>) => {
    e.preventDefault();
  };

  const handleDrop = (targetId: string) => {
    if (!draggedItemId) return;

    const draggedIndex = songs.findIndex(song => song.id === draggedItemId);
    const targetIndex = songs.findIndex(song => song.id === targetId);
    
    if (draggedIndex !== -1 && targetIndex !== -1) {
        const newSongs = [...songs];
        const [draggedItem] = newSongs.splice(draggedIndex, 1);
        newSongs.splice(targetIndex, 0, draggedItem);
        setSongs(newSongs);
    }
    setDraggedItemId(null);
  };

  return (
    <div className="p-4 min-h-screen">
      <header className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-extrabold text-gradient">TreadBeat</h1>
        <button
          onClick={handleAddSongClick}
          className="button-gradient text-slate-900 font-bold py-2 px-5 rounded-full flex items-center gap-2 transform hover:scale-105"
        >
          <PlusIcon />
          Add Song
        </button>
        <input
          type="file"
          accept=".mp3"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
        />
      </header>

      {songs.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-slate-400 text-lg">Your playlist is empty.</p>
          <p className="text-slate-500">Click "Add Song" to get started!</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {songs.map((song) => (
            <li
              key={song.id}
              draggable
              onDragStart={() => handleDragStart(song.id)}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(song.id)}
              className={`flex items-center bg-slate-800/50 backdrop-blur-sm border border-slate-700 p-3 rounded-xl shadow-lg transition-all duration-300 hover:border-slate-600 hover:bg-slate-800/70 ${draggedItemId === song.id ? 'opacity-30 scale-95' : 'opacity-100'} ${activeSongId === song.id ? 'border-cyan-400 shadow-[0_0_15px_2px_rgba(34,211,238,0.3)]' : ''}`}
            >
              <div className="cursor-grab text-slate-400 hover:text-white transition-colors">
                <DragHandleIcon />
              </div>
              <div className="ml-4 flex-grow">
                <p className="font-semibold text-white">{song.name}</p>
                <p className="text-sm text-slate-400">{song.speedPoints.length} speed points</p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={(e) => { e.stopPropagation(); deleteSong(song.id); }}
                  className="p-2 rounded-full hover:bg-slate-600/50 transition-colors"
                  aria-label="Delete"
                >
                  <TrashIcon className="w-5 h-5 text-slate-300 hover:text-red-400"/>
                </button>
                <button
                  onClick={() => {
                    setEditingSongId(song.id);
                    setView(AppView.Editor);
                  }}
                  className="p-2 rounded-full hover:bg-slate-600/50 transition-colors"
                  aria-label="Edit"
                >
                  <EditIcon className="w-5 h-5 text-slate-300" />
                </button>
                <button
                  onClick={() => setActiveSongId(song.id)}
                  className="p-2 rounded-full bg-cyan-500/80 hover:bg-cyan-500 transition-colors text-white transform hover:scale-110"
                  aria-label="Play"
                >
                  <PlayIcon className="w-6 h-6" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
