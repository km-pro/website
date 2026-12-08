import type React from 'react';
import { useRef, useState } from 'react';
import { formatTime } from './formatTime';

type ProgressBarProps = {
  progress: number;
  duration: number;
  onSeek: (time: number) => void;
};

const KEYBOARD_SEEK_STEP = 5;

export const ProgressBar = ({ progress, duration, onSeek }: ProgressBarProps) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoverPosition, setHoverPosition] = useState<number | null>(null);

  const positionAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect?.width) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!duration) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
    onSeek(positionAt(event.clientX) * duration);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const position = positionAt(event.clientX);
    if (event.pointerType === 'mouse') setHoverPosition(position);
    if (isDragging) onSeek(position * duration);
  };

  const stopDragging = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  };

  const currentTime = (progress / 100) * duration;

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowRight: currentTime + KEYBOARD_SEEK_STEP,
      ArrowUp: currentTime + KEYBOARD_SEEK_STEP,
      ArrowLeft: currentTime - KEYBOARD_SEEK_STEP,
      ArrowDown: currentTime - KEYBOARD_SEEK_STEP,
      Home: 0,
      End: duration,
    };
    if (!(event.key in targets)) return;

    event.preventDefault();
    onSeek(Math.max(0, Math.min(duration, targets[event.key])));
  };

  return (
    <div
      ref={trackRef}
      className="group/progress relative py-2 cursor-pointer touch-none rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      role="slider"
      tabIndex={0}
      aria-label="Перемотка видео"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(currentTime)}
      aria-valuetext={`${formatTime(currentTime)} из ${formatTime(duration)}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onPointerLeave={() => setHoverPosition(null)}
      onKeyDown={handleKeyDown}
    >
      <div className="relative h-1 rounded-full bg-white/30 transition-[height] duration-150 group-hover/progress:h-1.5">
        {hoverPosition !== null && (
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white/30"
            style={{ width: `${hoverPosition * 100}%` }}
          />
        )}
        <div className="absolute inset-y-0 left-0 rounded-full bg-blue-500" style={{ width: `${progress}%` }} />
        <div
          className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-md transition-transform duration-150 group-hover/progress:scale-100 ${
            isDragging ? 'scale-100' : 'scale-0'
          }`}
          style={{ left: `${progress}%` }}
        />
      </div>

      {hoverPosition !== null && (
        <div
          className="pointer-events-none absolute bottom-full mb-1 -translate-x-1/2 rounded bg-black/80 px-2 py-1 text-xs text-white tabular-nums"
          style={{ left: `${hoverPosition * 100}%` }}
        >
          {formatTime(hoverPosition * duration)}
        </div>
      )}
    </div>
  );
};
