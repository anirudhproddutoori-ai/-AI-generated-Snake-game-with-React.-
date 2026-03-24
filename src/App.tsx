import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Terminal, AlertTriangle, RefreshCw } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 120;

const TRACKS = [
  {
    id: 1,
    title: "STREAM_0x01",
    artist: "UNKNOWN_NODE",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    color: "text-cyan-400",
    border: "border-cyan-400",
    bg: "bg-cyan-400"
  },
  {
    id: 2,
    title: "STREAM_0x02",
    artist: "CORRUPTED_SECTOR",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    color: "text-fuchsia-500",
    border: "border-fuchsia-500",
    bg: "bg-fuchsia-500"
  },
  {
    id: 3,
    title: "STREAM_0x03",
    artist: "GHOST_IN_MACHINE",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    color: "text-cyan-400",
    border: "border-cyan-400",
    bg: "bg-cyan-400"
  }
];

export default function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGameRunning, setIsGameRunning] = useState(false);
  const [speed, setSpeed] = useState(INITIAL_SPEED);

  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const gameAreaRef = useRef<HTMLDivElement>(null);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameRunning(true);
    setSpeed(INITIAL_SPEED);
    gameAreaRef.current?.focus();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isGameRunning) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      setDirection(prev => {
        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            return prev.y === 1 ? prev : { x: 0, y: -1 };
          case 'ArrowDown':
          case 's':
          case 'S':
            return prev.y === -1 ? prev : { x: 0, y: 1 };
          case 'ArrowLeft':
          case 'a':
          case 'A':
            return prev.x === 1 ? prev : { x: -1, y: 0 };
          case 'ArrowRight':
          case 'd':
          case 'D':
            return prev.x === -1 ? prev : { x: 1, y: 0 };
          default:
            return prev;
        }
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameRunning]);

  useEffect(() => {
    if (!isGameRunning || gameOver) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + direction.x,
          y: head.y + direction.y
        };

        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          setIsGameRunning(false);
          if (score > highScore) setHighScore(score);
          return prevSnake;
        }

        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          setIsGameRunning(false);
          if (score > highScore) setHighScore(score);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
          setSpeed(s => Math.max(50, s - 2));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, speed);
    return () => clearInterval(gameInterval);
  }, [isGameRunning, gameOver, direction, food, score, highScore, speed, generateFood]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      audioRef.current.play().catch(e => console.error("Audio play failed:", e));
    } else if (!isPlaying && audioRef.current) {
      audioRef.current.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const current = audioRef.current.currentTime;
      const duration = audioRef.current.duration;
      if (duration) setProgress((current / duration) * 100);
    }
  };

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-black text-cyan-400 font-mono flex flex-col overflow-hidden crt-flicker selection:bg-fuchsia-500 selection:text-black">
      <div className="static-noise"></div>
      
      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-8 py-4 border-b-4 border-fuchsia-500 bg-black tear-effect">
        <div className="flex items-center gap-4">
          <Terminal className="w-8 h-8 text-fuchsia-500" />
          <h1 className="text-4xl font-bold tracking-widest glitch" data-text="ENTITY_SNAKE.EXE">
            ENTITY_SNAKE.EXE
          </h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-fuchsia-500 border-2 border-fuchsia-500 px-4 py-1">
            <span className="text-xl">MAX_HARVEST:</span>
            <span className="text-2xl font-bold">{highScore.toString().padStart(4, '0')}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative z-10 flex items-center justify-center p-6 gap-8 max-w-7xl mx-auto w-full">
        
        {/* Left Sidebar - Tracklist */}
        <div className="hidden lg:flex flex-col w-72 gap-4 bg-black p-6 border-2 border-cyan-400 tear-effect" style={{ animationDelay: '0.5s' }}>
          <h2 className="text-xl font-bold text-fuchsia-500 tracking-widest mb-2 border-b-2 border-fuchsia-500 pb-2">AUDIO_STREAMS</h2>
          <div className="flex flex-col gap-4">
            {TRACKS.map((track, idx) => (
              <button
                key={track.id}
                onClick={() => {
                  setCurrentTrackIndex(idx);
                  setIsPlaying(true);
                }}
                className={`flex items-center gap-4 p-3 transition-none text-left border-2 ${
                  idx === currentTrackIndex 
                    ? `bg-black ${track.border} ${track.color}` 
                    : 'border-transparent text-cyan-700 hover:border-cyan-700'
                }`}
              >
                <div className={`w-8 h-8 flex items-center justify-center border-2 ${idx === currentTrackIndex ? track.border : 'border-cyan-700'}`}>
                  {idx === currentTrackIndex && isPlaying ? (
                    <div className="w-4 h-4 bg-fuchsia-500 animate-pulse"></div>
                  ) : (
                    <span className="text-lg">0{idx + 1}</span>
                  )}
                </div>
                <div className="overflow-hidden">
                  <p className={`text-xl font-bold truncate ${idx === currentTrackIndex ? track.color : 'text-cyan-700'}`}>
                    {track.title}
                  </p>
                  <p className="text-sm truncate opacity-70">{track.artist}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Center - Game Area */}
        <div className="flex flex-col items-center justify-center">
          <div className="mb-4 flex justify-between w-full px-2 border-b-2 border-cyan-400 pb-2">
            <div className="flex flex-col">
              <span className="text-sm text-fuchsia-500">DATA_HARVESTED</span>
              <span className="text-4xl font-bold text-cyan-400">
                {score.toString().padStart(4, '0')}
              </span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-sm text-fuchsia-500">CLOCK_CYCLES</span>
              <span className="text-4xl font-bold text-cyan-400">
                {Math.round((INITIAL_SPEED - speed) / 2)}
              </span>
            </div>
          </div>

          <div 
            ref={gameAreaRef}
            className={`relative bg-black border-4 focus:outline-none ${
              isGameRunning ? 'border-cyan-400' : 'border-fuchsia-500'
            }`}
            style={{
              width: GRID_SIZE * 20,
              height: GRID_SIZE * 20,
            }}
            tabIndex={0}
          >
            <div className="scanlines"></div>

            {/* Snake */}
            {snake.map((segment, idx) => {
              const isHead = idx === 0;
              return (
                <div
                  key={`${segment.x}-${segment.y}-${idx}`}
                  className={`absolute ${
                    isHead 
                      ? `bg-cyan-400 z-10` 
                      : `bg-cyan-700`
                  }`}
                  style={{
                    left: segment.x * 20,
                    top: segment.y * 20,
                    width: 20,
                    height: 20,
                  }}
                />
              );
            })}

            {/* Food */}
            <div
              className="absolute bg-fuchsia-500 animate-pulse"
              style={{
                left: food.x * 20,
                top: food.y * 20,
                width: 20,
                height: 20,
              }}
            />

            {/* Overlays */}
            {!isGameRunning && !gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20">
                <button
                  onClick={resetGame}
                  className="px-6 py-3 border-4 border-cyan-400 text-cyan-400 text-2xl font-bold hover:bg-cyan-400 hover:text-black transition-none glitch"
                  data-text="INITIALIZE_SEQUENCE"
                >
                  INITIALIZE_SEQUENCE
                </button>
                <p className="mt-8 text-fuchsia-500 text-lg animate-pulse">INPUT_REQUIRED: WASD // ARROWS</p>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 border-4 border-fuchsia-500 tear-effect">
                <AlertTriangle className="w-16 h-16 text-fuchsia-500 mb-4 animate-pulse" />
                <h2 className="text-4xl font-bold text-fuchsia-500 mb-2 glitch" data-text="FATAL_EXCEPTION">FATAL_EXCEPTION</h2>
                <p className="text-cyan-400 mb-8 text-2xl">HARVEST: {score}</p>
                <button
                  onClick={resetGame}
                  className="flex items-center gap-3 px-6 py-3 border-4 border-fuchsia-500 text-fuchsia-500 text-xl font-bold hover:bg-fuchsia-500 hover:text-black transition-none"
                >
                  <RefreshCw className="w-6 h-6" />
                  EXECUTE_REBOOT
                </button>
              </div>
            )}
          </div>
        </div>

      </main>

      {/* Footer - Music Player Controls */}
      <footer className="relative z-20 bg-black border-t-4 border-cyan-400 p-4 sm:p-6 tear-effect" style={{ animationDelay: '1.2s' }}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          
          {/* Now Playing Info */}
          <div className="flex items-center gap-4 w-full sm:w-1/3">
            <div className={`w-16 h-16 bg-black flex items-center justify-center border-2 ${isPlaying ? currentTrack.border : 'border-cyan-700'}`}>
              {isPlaying ? (
                <div className="w-8 h-8 bg-fuchsia-500 animate-pulse"></div>
              ) : (
                <Terminal className="w-8 h-8 text-cyan-700" />
              )}
            </div>
            <div className="overflow-hidden">
              <h3 className={`text-2xl font-bold truncate ${currentTrack.color}`}>
                {currentTrack.title}
              </h3>
              <p className="text-lg text-fuchsia-500 truncate">{currentTrack.artist}</p>
            </div>
          </div>

          {/* Core Controls */}
          <div className="flex flex-col items-center w-full sm:w-1/3 gap-4">
            <div className="flex items-center gap-8">
              <button 
                onClick={prevTrack}
                className="text-cyan-700 hover:text-cyan-400 transition-none"
              >
                <SkipBack className="w-8 h-8" fill="currentColor" />
              </button>
              
              <button 
                onClick={togglePlay}
                className={`w-16 h-16 flex items-center justify-center border-4 ${isPlaying ? currentTrack.border + ' text-fuchsia-500' : 'border-cyan-400 text-cyan-400'} hover:bg-cyan-900 transition-none`}
              >
                {isPlaying ? (
                  <Pause className="w-8 h-8" fill="currentColor" />
                ) : (
                  <Play className="w-8 h-8 ml-2" fill="currentColor" />
                )}
              </button>
              
              <button 
                onClick={nextTrack}
                className="text-cyan-700 hover:text-cyan-400 transition-none"
              >
                <SkipForward className="w-8 h-8" fill="currentColor" />
              </button>
            </div>
            
            {/* Progress Bar */}
            <div className="w-full max-w-md flex items-center gap-3">
              <div className="h-4 flex-1 bg-black border-2 border-cyan-700 overflow-hidden relative">
                <div 
                  className={`h-full ${currentTrack.bg}`}
                  style={{ width: `${progress}%` }}
                />
                <div className="scanlines"></div>
              </div>
            </div>
          </div>

          {/* Volume Control */}
          <div className="hidden sm:flex items-center justify-end gap-4 w-1/3">
            <button 
              onClick={() => setIsMuted(!isMuted)}
              className="text-cyan-700 hover:text-cyan-400 transition-none"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-8 h-8" />
              ) : (
                <Volume2 className="w-8 h-8" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setIsMuted(false);
              }}
              className="w-32 h-4 bg-black border-2 border-cyan-700 appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-8 [&::-webkit-slider-thumb]:bg-fuchsia-500"
            />
          </div>
        </div>
      </footer>

      <audio
        ref={audioRef}
        src={currentTrack.url}
        onTimeUpdate={handleTimeUpdate}
        onEnded={nextTrack}
      />
    </div>
  );
}
