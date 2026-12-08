import { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Volume1 } from 'lucide-react';

interface AudioControlProps {
  volume: number;
  isMuted: boolean;
  onVolumeChange: (volume: number) => void;
  onMuteToggle: () => void;
  className?: string;
}

export const AudioControl = ({ volume, isMuted, onVolumeChange, onMuteToggle, className = '' }: AudioControlProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [previousVolume, setPreviousVolume] = useState(volume);
  const controlRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (controlRef.current && !controlRef.current.contains(event.target as Node)) {
        setIsExpanded(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleVolumeIconClick = () => {
    if (volume === 0 || isMuted) {
      onVolumeChange(previousVolume);
      onMuteToggle();
    } else {
      setPreviousVolume(volume);
      onVolumeChange(0);
      onMuteToggle();
    }
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return <VolumeX className="w-4 h-4 text-white" />;
    if (volume < 0.5) return <Volume1 className="w-4 h-4 text-white" />;
    return <Volume2 className="w-4 h-4 text-white" />;
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: expands the volume slider on hover or keyboard focus, the controls inside are interactive
    <div
      ref={controlRef}
      className={`relative ${className}`}
      onMouseEnter={() => setIsExpanded(true)}
      onMouseLeave={() => setIsExpanded(false)}
      onFocus={() => setIsExpanded(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setIsExpanded(false);
      }}
    >
      <div
        className={`absolute bottom-full left-1/2 -translate-x-1/2 pb-2 transition-opacity duration-200 ${
          isExpanded ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="flex h-28 w-9 items-center justify-center rounded-full bg-black/70 py-4 backdrop-blur-sm">
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={isMuted ? 0 : volume}
            onChange={(e) => {
              const newVolume = parseFloat(e.target.value);
              onVolumeChange(newVolume);
              if (isMuted && newVolume > 0) {
                onMuteToggle();
              }
            }}
            className="
              h-full w-1 bg-white/30 rounded-lg appearance-none cursor-pointer
              [writing-mode:vertical-lr] [direction:rtl]
              focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-3
              [&::-webkit-slider-thumb]:h-3
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-white
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:hover:scale-110
              [&::-webkit-slider-thumb]:transition-transform
              [&::-moz-range-thumb]:w-3
              [&::-moz-range-thumb]:h-3
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:bg-white
              [&::-moz-range-thumb]:border-none
              [&::-moz-range-thumb]:cursor-pointer
              [&::-moz-range-thumb]:hover:scale-110
              [&::-moz-range-thumb]:transition-transform
            "
            aria-label="Громкость"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleVolumeIconClick}
        className="block cursor-pointer rounded-full bg-white/20 p-2 transition-colors hover:bg-white/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        aria-label={isMuted ? 'Включить звук' : 'Выключить звук'}
        title={isMuted ? 'Включить звук' : 'Выключить звук'}
      >
        {getVolumeIcon()}
      </button>
    </div>
  );
};
