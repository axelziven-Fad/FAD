import React, { useState, useEffect, useMemo } from 'react';
import type { Song } from './types';
import { AppView } from './types';
import { HomeScreen } from './components/HomeScreen';
import { TempoEditorScreen } from './components/TempoEditorScreen';
import { Player } from './components/Player';
import { storeFile, deleteFile } from './utils/db';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.Home);
  
  const [songs, setSongs] = useState<Song[]>(() => {
    try {
      const savedSongs = localStorage.getItem('treadbeat_songs');
      return savedSongs ? JSON.parse(savedSongs) : [];
    } catch (error) {
      console.error("Failed to parse songs from localStorage", error);
      return [];
    }
  });

  const [editingSongId, setEditingSongId] = useState<string | null>(null);
  const [activeSongId, setActiveSongId] = useState<string | null>(null);
  const [isChangingSong, setIsChangingSong] = useState(false);
  
  // Persist song metadata to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('treadbeat_songs', JSON.stringify(songs));
  }, [songs]);

  // Handle logic for song changes in the player
  const handleSetActiveSong = (id: string | null) => {
    if (activeSongId && id !== activeSongId) {
        setIsChangingSong(true);
    } else {
        setIsChangingSong(false);
    }
    setActiveSongId(id);
  };
  
  const addSong = async (file: File, duration: number): Promise<Song> => {
    const newSong: Song = {
      id: crypto.randomUUID(),
      name: file.name.replace(/\.mp3$/i, ''),
      duration: duration,
      speedPoints: [],
    };
    await storeFile(newSong.id, file);
    setSongs(prev => [...prev, newSong]);
    return newSong;
  };

  const deleteSong = async (songId: string) => {
    if (window.confirm("Are you sure you want to delete this song? This action cannot be undone.")) {
      if (activeSongId === songId) {
        setActiveSongId(null);
      }
      await deleteFile(songId);
      setSongs(prev => prev.filter(s => s.id !== songId));
    }
  };

  const updateSong = (updatedSong: Song) => {
    setSongs(prevSongs => 
      prevSongs.map(song => song.id === updatedSong.id ? updatedSong : song)
    );
  };

  const editingSong = useMemo(() => songs.find(s => s.id === editingSongId) || null, [songs, editingSongId]);
  const activeSong = useMemo(() => songs.find(s => s.id === activeSongId) || null, [songs, activeSongId]);

  const renderContent = () => {
    switch(view) {
      case AppView.Editor:
        if (editingSong) {
          return <TempoEditorScreen song={editingSong} updateSong={updateSong} setView={setView} />;
        }
        // Fallback to home if no song is being edited
        setView(AppView.Home);
        return null;
      case AppView.Home:
      default:
        return (
          <HomeScreen 
            songs={songs}
            addSong={addSong}
            deleteSong={deleteSong}
            setSongs={setSongs}
            setActiveSongId={handleSetActiveSong}
            setEditingSongId={setEditingSongId}
            setView={setView}
            activeSongId={activeSongId}
          />
        );
    }
  };

  return (
    <div className="antialiased font-sans max-w-4xl mx-auto">
      <main className="pb-32"> {/* Padding bottom to not overlap with player */}
        {renderContent()}
      </main>
      {activeSong && (
        <Player 
            activeSong={activeSong} 
            onClose={() => setActiveSongId(null)}
            isChangingSong={isChangingSong}
        />
      )}
    </div>
  );
};

export default App;
