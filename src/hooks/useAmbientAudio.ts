import { useCallback, useEffect, useRef, useState } from 'react';

interface AmbientAudioState {
  isPlaying: boolean;
  toggle: () => void;
  currentTrackLabel: string;
}

// Escala pentatónica relajante en Re menor / Fa mayor para kalimba electrónica (Hz)
const KALIMBA_NOTES = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
const MELODY_PATTERN = [0, 3, 4, 2, 5, 3, 6, 4, 1, 3, 5, 2, 4, 7, 5, 3];

/**
 * Reproduce las pistas .mp3 configuradas en Supabase o, por defecto,
 * una kalimba electrónica relajante con eco suave (Web Audio API) al activar MÚSICA ON,
 * más un toque suave de kalimba al activar y desactivar.
 */
export function useAmbientAudio(tracks: string[]): AmbientAudioState {
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const delayNodeRef = useRef<DelayNode | null>(null);
  const loopTimerRef = useRef<number | null>(null);
  const stepRef = useRef<number>(0);
  const playingSynthRef = useRef<boolean>(false);

  const ensureAudioGraph = useCallback(() => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current) {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);

      // Eco etéreo suave para sensación de kalimba electrónica relajante
      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.38, ctx.currentTime);

      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.32, ctx.currentTime);

      const echoFilter = ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.setValueAtTime(1600, ctx.currentTime);

      delay.connect(echoFilter);
      echoFilter.connect(feedback);
      feedback.connect(delay);
      echoFilter.connect(master);

      audioCtxRef.current = ctx;
      masterGainRef.current = master;
      delayNodeRef.current = delay;
    }

    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return {
      ctx,
      master: masterGainRef.current!,
      delay: delayNodeRef.current!,
    };
  }, []);

  const pluckKalimba = useCallback(
    (freq: number, volume = 0.09, duration = 1.45, offsetSec = 0) => {
      const graph = ensureAudioGraph();
      if (!graph) return;
      const { ctx, master, delay } = graph;
      const t = ctx.currentTime + offsetSec;

      // Tono fundamental cálido (senoidal pura)
      const oscMain = ctx.createOscillator();
      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(freq, t);

      // Armónico metálico característico de la lengüeta de kalimba electrónica
      const oscTine = ctx.createOscillator();
      oscTine.type = 'triangle';
      oscTine.frequency.setValueAtTime(freq * 2.98, t);

      const noteGain = ctx.createGain();
      noteGain.gain.setValueAtTime(0.0001, t);
      noteGain.gain.linearRampToValueAtTime(volume, t + 0.012);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      const tineGain = ctx.createGain();
      tineGain.gain.setValueAtTime(0.0001, t);
      tineGain.gain.linearRampToValueAtTime(volume * 0.22, t + 0.006);
      tineGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

      oscMain.connect(noteGain);
      oscTine.connect(tineGain);
      tineGain.connect(noteGain);

      noteGain.connect(master);
      noteGain.connect(delay);

      oscMain.start(t);
      oscTine.start(t);
      oscMain.stop(t + duration + 0.05);
      oscTine.stop(t + 0.22);
    },
    [ensureAudioGraph]
  );

  const playToggleChime = useCallback(
    (turningOn: boolean) => {
      const graph = ensureAudioGraph();
      if (!graph) return;
      const { ctx, master } = graph;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.linearRampToValueAtTime(0.9, now + 0.04);

      if (turningOn) {
        // Arpegio ascendente suave de kalimba al activar
        pluckKalimba(440.0, 0.095, 1.3, 0);
        pluckKalimba(587.33, 0.085, 1.4, 0.11);
      } else {
        // Toque descendente suave de kalimba al desactivar y desvanecimiento limpio
        pluckKalimba(523.25, 0.08, 0.85, 0);
        pluckKalimba(349.23, 0.075, 1.0, 0.12);
        master.gain.setValueAtTime(0.9, now + 0.28);
        master.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      }
    },
    [ensureAudioGraph, pluckKalimba]
  );

  const stopKalimbaLoop = useCallback(() => {
    playingSynthRef.current = false;
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
  }, []);

  const startKalimbaLoop = useCallback(() => {
    const graph = ensureAudioGraph();
    if (!graph) return;
    stopKalimbaLoop();
    playingSynthRef.current = true;

    const { ctx, master } = graph;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.linearRampToValueAtTime(0.9, now + 0.35);

    const scheduleNextNote = () => {
      if (!playingSynthRef.current) return;
      const idx = MELODY_PATTERN[stepRef.current % MELODY_PATTERN.length];
      stepRef.current += 1;
      const freq = KALIMBA_NOTES[idx];
      const vol = 0.062 + Math.random() * 0.022;
      pluckKalimba(freq, vol, 1.85, 0);

      // Ocasionalmente acompañar con una nota grave suave (quinta/octava)
      if (stepRef.current % 4 === 0) {
        pluckKalimba(freq * 0.5, 0.045, 2.2, 0.08);
      }

      const nextMs = 780 + Math.random() * 520;
      loopTimerRef.current = window.setTimeout(scheduleNextNote, nextMs);
    };

    loopTimerRef.current = window.setTimeout(scheduleNextNote, 360);
  }, [ensureAudioGraph, pluckKalimba, stopKalimbaLoop]);

  useEffect(() => {
    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      stopKalimbaLoop();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, [stopKalimbaLoop]);

  const playMp3At = useCallback(
    async (index: number) => {
      if (tracks.length === 0) {
        startKalimbaLoop();
        return;
      }
      const safeIndex = index % tracks.length;
      setTrackIndex(safeIndex);

      if (!audioElRef.current) {
        audioElRef.current = new Audio();
        audioElRef.current.volume = 0.55;
      }
      const el = audioElRef.current;
      el.src = tracks[safeIndex];
      el.loop = tracks.length === 1;
      el.onended = () => {
        if (tracks.length > 1) {
          void playMp3At(safeIndex + 1);
        }
      };

      try {
        await el.play();
      } catch {
        startKalimbaLoop();
      }
    },
    [startKalimbaLoop, tracks]
  );

  const toggle = useCallback(() => {
    if (isPlaying) {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      stopKalimbaLoop();
      playToggleChime(false);
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      playToggleChime(true);
      void playMp3At(trackIndex);
    }
  }, [isPlaying, playMp3At, playToggleChime, stopKalimbaLoop, trackIndex]);

  const currentTrackLabel =
    tracks.length > 0
      ? tracks[trackIndex]?.split('/').pop()?.replace(/\.[^/.]+$/, '') || 'Pista instrumental'
      : 'Kalimba electrónica relajante';

  return { isPlaying, toggle, currentTrackLabel };
}
