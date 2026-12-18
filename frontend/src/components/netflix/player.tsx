import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useUIStore, type PlayerState } from '@/lib/store';

const FAKE_TOTAL_SECONDS = 5400; // 1h 30m
const SPEED = 30;

function formatTime(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function Player() {
  const player = useUIStore((s) => s.player);
  const closePlayer = useUIStore((s) => s.closePlayer);
  const bumpData = useUIStore((s) => s.bumpData);

  if (!player) return null;
  return (
    <PlayerContent
      key={player.title.id}
      player={player}
      onClose={() => {
        bumpData();
        closePlayer();
      }}
    />
  );
}

function PlayerContent({ player, onClose }: { player: PlayerState; onClose: () => void }) {
  const authenticated = useUIStore((s) => s.authenticated);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(() => {
    const pct = Math.min(Math.max(player.startProgress, 0), 95);
    return (pct / 100) * FAKE_TOTAL_SECONDS;
  });
  const [muted, setMuted] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const progressPctRef = useRef(0);
  const closedRef = useRef(false);
  const saveProgressRef = useRef<() => void>(() => {});

  const bump = () => {
    setControlsVisible(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControlsVisible(false), 3000);
  };

  useEffect(() => {
    hideTimer.current = setTimeout(() => setControlsVisible(false), 3000);
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  const pct = Math.min(100, (progress / FAKE_TOTAL_SECONDS) * 100);

  const saveProgress = useCallback(() => {
    if (!authenticated) return;
    apiFetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        titleId: player.title.id,
        progress: Math.round(progressPctRef.current),
      }),
    }).catch(() => {});
  }, [authenticated, player.title.id]);

  const handleClose = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    saveProgress();
    onClose();
  }, [saveProgress, onClose]);

  useEffect(() => {
    progressPctRef.current = Math.round(pct);
    saveProgressRef.current = saveProgress;
  });

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setProgress((p) => (p + SPEED >= FAKE_TOTAL_SECONDS ? FAKE_TOTAL_SECONDS : p + SPEED));
    }, 1000);
    return () => clearInterval(id);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => saveProgressRef.current(), 10_000);
    return () => clearInterval(id);
  }, [playing]);

  useEffect(() => {
    return () => {
      if (!closedRef.current) saveProgressRef.current();
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [handleClose]);

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = barRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setProgress(ratio * FAKE_TOTAL_SECONDS);
  };

  return (
    <div
      className="fixed inset-0 z-[80] select-none bg-black"
      onMouseMove={bump}
      onClick={bump}
      role="dialog"
      aria-modal="true"
      aria-label={`Riproduzione: ${player.title.name}`}
    >
      <img
        src={player.title.image}
        alt={`${player.title.name} — scena in riproduzione`}
        className={cn(
          'absolute inset-0 h-full w-full object-cover nf-kenburns',
          !playing && '[animation-play-state:paused]'
        )}
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/60"
        aria-hidden="true"
      />

      <button
        onClick={handleClose}
        className={cn(
          'absolute left-4 top-4 z-20 flex items-center gap-2 rounded-full bg-black/40 p-2.5 text-white transition hover:bg-black/60 md:left-8 md:top-6',
          controlsVisible ? 'opacity-100' : 'opacity-0'
        )}
        aria-label="Torna al catalogo"
      >
        <ArrowLeft className="h-6 w-6" />
      </button>
      <h2
        className={cn(
          'absolute inset-x-0 top-5 z-10 text-center text-lg font-semibold drop-shadow transition-opacity duration-300 md:text-2xl',
          controlsVisible ? 'opacity-100' : 'opacity-0'
        )}
      >
        {player.title.name}
      </h2>

      {!playing && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setPlaying(true);
          }}
          className="absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/25 p-6 backdrop-blur transition hover:bg-white/35"
          aria-label="Riprendi riproduzione"
        >
          <Play className="h-10 w-10 fill-white text-white" />
        </button>
      )}

      <div
        className={cn(
          'absolute inset-x-0 bottom-0 z-20 px-4 pb-4 transition-opacity duration-300 md:px-8 md:pb-6',
          controlsVisible ? 'opacity-100' : 'opacity-0'
        )}
      >
        <div
          ref={barRef}
          onClick={(e) => {
            e.stopPropagation();
            seek(e);
          }}
          className="group/bar relative mx-auto mb-3 h-1.5 max-w-6xl cursor-pointer rounded-full bg-white/25"
          role="slider"
          aria-label="Avanzamento"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
        >
          <div className="h-full rounded-full bg-[#E50914]" style={{ width: `${pct}%` }} />
          <div
            className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-[#E50914] opacity-0 transition-opacity group-hover/bar:opacity-100"
            style={{ left: `calc(${pct}% - 7px)` }}
          />
        </div>

        <div className="mx-auto flex max-w-6xl items-center gap-4 md:gap-5">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setPlaying((p) => !p);
            }}
            aria-label={playing ? 'Pausa' : 'Riproduci'}
            className="text-white transition hover:scale-110"
          >
            {playing ? <Pause className="h-7 w-7 fill-white" /> : <Play className="h-7 w-7 fill-white" />}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setProgress((p) => Math.max(0, p - 30));
            }}
            aria-label="Indietro di 30 secondi"
            className="text-white transition hover:scale-110"
          >
            <RotateCcw className="h-6 w-6" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setProgress((p) => Math.min(FAKE_TOTAL_SECONDS, p + 30));
            }}
            aria-label="Avanti di 30 secondi"
            className="text-white transition hover:scale-110"
          >
            <RotateCw className="h-6 w-6" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMuted((m) => !m);
            }}
            aria-label={muted ? 'Attiva audio' : 'Disattiva audio'}
            className="text-white transition hover:scale-110"
          >
            {muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}
          </button>
          <span className="text-xs tabular-nums text-white/90 md:text-sm">
            {formatTime(FAKE_TOTAL_SECONDS - progress)} rimanenti
          </span>

          <div className="ml-auto flex items-center gap-4 md:gap-5">
            <button aria-label="Sottotitoli e audio" className="hidden text-white transition hover:scale-110 sm:block">
              <Settings className="h-6 w-6" />
            </button>
            <button
              onClick={(e) => e.stopPropagation()}
              aria-label="Schermo intero"
              className="text-white transition hover:scale-110"
            >
              <Maximize className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
