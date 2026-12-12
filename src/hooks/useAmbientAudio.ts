import { useCallback, useEffect, useRef, useState } from 'react';

interface AmbientAudioState {
  isPlaying: boolean;
  toggle: () => void;
  currentTrackLabel: string;
}

/**
 * Reproduce en bucle las pistas .mp3 configuradas en Supabase (`configuracion_sitio.pistas_audio`).
 * Si aún no se han agregado archivos .mp3, activa un paisaje sonoro ambiental generativo suave
 * con Web Audio API para que el interruptor MÚSICA ON/OFF siempre ofrezca una experiencia inmersiva.
 */
export function useAmbientAudio(tracks: string[]): AmbientAudioState {
  const [isPlaying, setIsPlaying] = useState(false);
  const [trackIndex, setTrackIndex] = useState(0);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const oscsRef = useRef<OscillatorNode[]>([]);

  const stopSynth = useCallback(() => {
    if (gainRef.current && audioCtxRef.current) {
      const now = audioCtxRef.current.currentTime;
      gainRef.current.gain.cancelScheduledValues(now);
      gainRef.current.gain.linearRampToValueAtTime(0.0001, now + 0.4);
    }
    setTimeout(() => {
      oscsRef.current.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignore
        }
      });
      oscsRef.current = [];
    }, 420);
  }, []);

  const startSynth = useCallback(() => {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 1.4);

    filter.connect(gain);
    gain.connect(ctx.destination);
    gainRef.current = gain;

    // Acorde ambiental menor suave (D2, A2, F3, C4)
    const freqs = [73.42, 110.0, 174.61, 261.63];
    const oscs = freqs.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start();
      return osc;
    });
    oscsRef.current = oscs;
  }, []);

  useEffect(() => {
    return () => {
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      stopSynth();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
      }
    };
  }, [stopSynth]);

  const playMp3At = useCallback(
    async (index: number) => {
      if (tracks.length === 0) {
        startSynth();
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
        // Si el archivo aún no existe o falla, usar paisaje ambiental suave
        startSynth();
      }
    },
    [startSynth, tracks]
  );

  const toggle = useCallback(() => {
    if (isPlaying) {
      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      stopSynth();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      void playMp3At(trackIndex);
    }
  }, [isPlaying, playMp3At, stopSynth, trackIndex]);

  const currentTrackLabel =
    tracks.length > 0
      ? tracks[trackIndex]?.split('/').pop()?.replace(/\.[^/.]+$/, '') || 'Pista instrumental'
      : 'Ambiente MarPled';

  return { isPlaying, toggle, currentTrackLabel };
}
