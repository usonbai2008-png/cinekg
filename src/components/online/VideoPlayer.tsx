// Собственный видеоплеер: прогресс с буфером, перемотка, громкость, скорость,
// полноэкранный режим, картинка-в-картинке, горячие клавиши и «продолжить с места».
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, RotateCw, Volume1, Volume2, VolumeX } from 'lucide-react';

interface Props {
  sources: string[];
  poster?: string;
  title: string;
  startAt?: number;
  onProgress?: (position: number, duration: number) => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const SAVE_EVERY = 10; // секунд

export const formatTime = (s: number) => {
  if (!Number.isFinite(s)) return '0:00';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60).toString().padStart(2, '0');
  return h ? `${h}:${m.toString().padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

export function VideoPlayer({ sources, poster, title, startAt = 0, onProgress }: Props) {
  const { t } = useTranslation();
  const wrap = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<number>(undefined);
  const lastSaved = useRef(0);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  const [srcIndex, setSrcIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [full, setFull] = useState(false);
  const [controls, setControls] = useState(true);
  const [waiting, setWaiting] = useState(true);
  const [failed, setFailed] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const save = useCallback(() => {
    const v = video.current;
    if (v && v.duration && onProgressRef.current) {
      lastSaved.current = v.currentTime;
      onProgressRef.current(Math.floor(v.currentTime), Math.floor(v.duration));
    }
  }, []);

  // сохраняем прогресс при уходе со страницы
  useEffect(() => () => save(), [save]);

  const showFlash = (text: string) => {
    setFlash(text);
    window.setTimeout(() => setFlash(null), 600);
  };

  const toggle = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const seekBy = useCallback((delta: number) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = Math.min(Math.max(0, v.currentTime + delta), v.duration || 0);
    showFlash(delta > 0 ? `+${delta}s` : `${delta}s`);
  }, []);

  const setVol = useCallback((val: number) => {
    const v = video.current;
    if (!v) return;
    v.volume = Math.min(1, Math.max(0, val));
    v.muted = v.volume === 0;
  }, []);

  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else wrap.current?.requestFullscreen?.();
  }, []);

  const wake = useCallback(() => {
    setControls(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => !video.current?.paused && setControls(false), 2500);
  }, []);

  useEffect(() => {
    const onFs = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // горячие клавиши
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select')) return;
      const v = video.current;
      if (!v) return;
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'k') toggle();
      else if (k === 'arrowright' || k === 'l') seekBy(10);
      else if (k === 'arrowleft' || k === 'j') seekBy(-10);
      else if (k === 'arrowup') setVol(v.volume + 0.1);
      else if (k === 'arrowdown') setVol(v.volume - 0.1);
      else if (k === 'm') v.muted = !v.muted;
      else if (k === 'f') toggleFull();
      else return;
      e.preventDefault();
      wake();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle, seekBy, setVol, toggleFull, wake]);

  const v = video.current;
  const pct = duration ? (time / duration) * 100 : 0;
  const VolIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div ref={wrap} className={`player ${controls ? '' : 'player--idle'}`} onMouseMove={wake} onMouseLeave={() => playing && setControls(false)}>
      <video
        ref={video}
        key={sources[srcIndex]}
        src={sources[srcIndex]}
        poster={poster}
        playsInline
        preload="metadata"
        onClick={toggle}
        onDoubleClick={toggleFull}
        onPlay={() => { setPlaying(true); wake(); }}
        onPause={() => { setPlaying(false); setControls(true); save(); }}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          setDuration(el.duration);
          if (startAt > 5 && startAt < el.duration - 10) {
            el.currentTime = startAt;
            showFlash(t('online.resumed', { time: formatTime(startAt) }));
          }
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setTime(el.currentTime);
          if (el.buffered.length) setBuffered(el.buffered.end(el.buffered.length - 1));
          if (Math.abs(el.currentTime - lastSaved.current) >= SAVE_EVERY) save();
        }}
        onVolumeChange={(e) => { setVolume(e.currentTarget.volume); setMuted(e.currentTarget.muted); }}
        onEnded={save}
        onError={() => (srcIndex < sources.length - 1 ? setSrcIndex((i) => i + 1) : setFailed(true))}
      />

      {failed && <div className="player__center player__error">{t('online.failed')}</div>}
      {!failed && waiting && playing && <div className="player__center"><span className="spinner" /></div>}
      {!failed && !playing && (
        <button className="player__big-play" onClick={toggle} aria-label="play">
          <Play size={38} fill="currentColor" />
        </button>
      )}
      <AnimatePresence>
        {flash && (
          <motion.div className="player__flash" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            {flash}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="player__top">
        <b>{title}</b>
      </div>

      <div className="player__bar">
        <div className="player__progress">
          <div className="player__buffered" style={{ width: `${duration ? (buffered / duration) * 100 : 0}%` }} />
          <div className="player__played" style={{ width: `${pct}%` }} />
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={time}
            aria-label={t('online.seek')}
            onChange={(e) => { if (v) v.currentTime = Number(e.target.value); }}
          />
        </div>
        <div className="player__controls">
          <button onClick={toggle} aria-label={playing ? 'pause' : 'play'}>{playing ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}</button>
          <button onClick={() => seekBy(-10)} aria-label="-10s"><RotateCcw size={20} /></button>
          <button onClick={() => seekBy(10)} aria-label="+10s"><RotateCw size={20} /></button>
          <div className="player__volume">
            <button onClick={() => { if (v) v.muted = !v.muted; }} aria-label="mute"><VolIcon size={20} /></button>
            <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={(e) => setVol(Number(e.target.value))} aria-label={t('online.volume')} />
          </div>
          <span className="player__time">{formatTime(time)} / {formatTime(duration)}</span>
          <span className="spacer" />
          <button
            className="player__speed"
            onClick={() => {
              const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
              if (v) v.playbackRate = next;
              setSpeed(next);
            }}
            aria-label={t('online.speed')}
          >
            {speed}×
          </button>
          {'pictureInPictureEnabled' in document && (
            <button onClick={() => v?.requestPictureInPicture?.().catch(() => {})} aria-label="PiP"><PictureInPicture2 size={20} /></button>
          )}
          <button onClick={toggleFull} aria-label="fullscreen">{full ? <Minimize size={20} /> : <Maximize size={20} />}</button>
        </div>
      </div>
    </div>
  );
}
