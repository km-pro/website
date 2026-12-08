import type React from 'react';
import { useCallback, useRef, useState, useEffect } from 'react';
import { Minimize, Maximize, Pause, Play, LoaderCircle } from 'lucide-react';
import { VideoControlButton } from './Video/VideoControlButton';
import { AudioControl } from './Video/AudioControl';
import { ProgressBar } from './Video/ProgressBar.tsx';
import { formatTime } from './Video/formatTime';

type VideoProps = {
  src: string;
  poster?: string;
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
  label?: string;
  className?: string;
  videoClassName?: string;
};

type VideoWithWebkitFullscreen = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

const HIDE_CONTROLS_DELAY_MS = 2500;

const VideoPlayer = ({
  src,
  poster,
  autoplay = false,
  muted = false,
  loop = false,
  label = 'Видео',
  className = 'w-full rounded-lg shadow-lg',
  videoClassName = 'w-full aspect-video',
}: VideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hideControlsTimerRef = useRef<number | undefined>(undefined);
  const lastPointerTypeRef = useRef('mouse');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isPointerActive, setIsPointerActive] = useState(true);
  const [isMuted, setIsMuted] = useState(muted);
  const [volume, setVolume] = useState(1);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);

  const progress = duration ? (currentTime / duration) * 100 : 0;
  const areControlsVisible = !isPlaying || isPointerActive;

  const revealControls = useCallback(() => {
    setIsPointerActive(true);
    window.clearTimeout(hideControlsTimerRef.current);
    hideControlsTimerRef.current = window.setTimeout(() => setIsPointerActive(false), HIDE_CONTROLS_DELAY_MS);
  }, []);

  const hideControls = useCallback(() => {
    window.clearTimeout(hideControlsTimerRef.current);
    setIsPointerActive(false);
  }, []);

  useEffect(() => () => window.clearTimeout(hideControlsTimerRef.current), []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncTime = () => setCurrentTime(video.currentTime);
    const syncDuration = () => setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    const handlePlay = () => {
      setIsPlaying(true);
      revealControls();
    };
    const handlePause = () => setIsPlaying(false);
    const handleWaiting = () => setIsBuffering(true);
    const handleReady = () => setIsBuffering(false);

    syncDuration();
    syncTime();
    setIsPlaying(!video.paused);

    const listeners: [string, () => void][] = [
      ['timeupdate', syncTime],
      ['seeked', syncTime],
      ['loadedmetadata', syncDuration],
      ['durationchange', syncDuration],
      ['play', handlePlay],
      ['pause', handlePause],
      ['waiting', handleWaiting],
      ['playing', handleReady],
      ['canplay', handleReady],
    ];
    for (const [event, listener] of listeners) video.addEventListener(event, listener);
    return () => {
      for (const [event, listener] of listeners) video.removeEventListener(event, listener);
    };
  }, [revealControls]);

  useEffect(() => {
    if (!isPlaying) return;

    const video = videoRef.current;
    let frame = 0;
    const tick = () => {
      if (video) setCurrentTime(video.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch(() => setIsPlaying(false));
    } else {
      video.pause();
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((muted) => !muted);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, select, button, a, [contenteditable], [role="slider"]')
      ) {
        return;
      }

      if (event.key === ' ') {
        event.preventDefault();
        togglePlay();
      } else if (event.key === 'm') {
        toggleMute();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [togglePlay, toggleMute]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === container);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    const container = containerRef.current;
    const video = videoRef.current as VideoWithWebkitFullscreen | null;
    if (!container || !video) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.fullscreenEnabled) {
        await container.requestFullscreen();
      } else {
        video.webkitEnterFullscreen?.();
      }
    } catch (error) {
      console.error('Error toggling fullscreen:', error);
    }
  };

  const handleSurfaceClick = () => {
    if (lastPointerTypeRef.current !== 'mouse' && !areControlsVisible) {
      revealControls();
      return;
    }

    togglePlay();
    revealControls();
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse') revealControls();
  };

  const handlePointerLeave = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse') hideControls();
  };

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-black not-prose ${isFullscreen ? 'flex items-center justify-center' : className}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <video
        ref={videoRef}
        src={src}
        className={isFullscreen ? 'h-full w-full object-contain' : `block ${videoClassName}`}
        poster={poster}
        autoPlay={autoplay}
        muted={muted}
        loop={loop}
        playsInline
        preload="metadata"
        aria-label={label}
      />

      <button
        type="button"
        className={`absolute inset-0 flex items-center justify-center focus:outline-none ${
          areControlsVisible ? 'cursor-pointer' : 'cursor-none'
        }`}
        onPointerDown={(event) => {
          lastPointerTypeRef.current = event.pointerType;
        }}
        onClick={handleSurfaceClick}
        onDoubleClick={toggleFullscreen}
        aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
        tabIndex={-1}
      >
        {isBuffering && isPlaying && <LoaderCircle className="h-12 w-12 animate-spin text-white drop-shadow-lg" />}
        {!isPlaying && (
          <span className="rounded-full bg-black/50 p-5 backdrop-blur-sm transition-transform duration-200 hover:scale-110">
            <Play className="h-10 w-10 fill-white text-white" />
          </span>
        )}
      </button>

      <div
        className={`absolute bottom-0 left-0 right-0 bg-linear-to-t from-black/80 via-black/40 to-transparent px-3 pt-10 pb-3 transition-opacity duration-300 has-focus-visible:opacity-100 ${
          areControlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <ProgressBar
          progress={progress}
          duration={duration}
          onSeek={(time) => {
            if (videoRef.current) {
              videoRef.current.currentTime = time;
              setCurrentTime(time);
            }
            revealControls();
          }}
        />

        <div className="mt-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <VideoControlButton
              icon={Play}
              activeIcon={Pause}
              isActive={isPlaying}
              onClick={togglePlay}
              label={isPlaying ? 'Пауза' : 'Воспроизвести'}
            />

            <AudioControl
              volume={volume}
              isMuted={isMuted}
              onVolumeChange={(newVolume) => {
                setVolume(newVolume);
                if (videoRef.current) {
                  videoRef.current.volume = newVolume;
                }
              }}
              onMuteToggle={toggleMute}
            />

            <div className="whitespace-nowrap text-sm text-white tabular-nums">
              {formatTime(currentTime)} / {formatTime(duration)}
            </div>
          </div>

          <VideoControlButton
            icon={Maximize}
            activeIcon={Minimize}
            isActive={isFullscreen}
            onClick={toggleFullscreen}
            label={isFullscreen ? 'Выйти из полноэкранного режима' : 'Во весь экран'}
          />
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;
