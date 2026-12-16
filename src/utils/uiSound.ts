let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Sonido corto y sutil tipo burbuja pop-up (~65ms) sintetizado con Web Audio API.
 * Cero archivos externos, latencia instantánea en escritorio y móviles.
 */
export function playBubblePop(pitch: 'normal' | 'soft' = 'normal'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const startFreq = pitch === 'soft' ? 360 : 310;
    const endFreq = pitch === 'soft' ? 620 : 680;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.055);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.072);
  } catch {
    // Ignorar silenciosamente si el navegador bloquea audio sin gesto previo
  }
}

let pencilLoopState: {
  ctx: AudioContext;
  masterGain: GainNode;
  noiseBuffer: AudioBuffer;
  timerId: number | null;
  stopped: boolean;
} | null = null;

function createPaperNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  // Ruido rosa suave (filtro Paul Kellet) sin ninguna frecuencia periódica -> textura pura de papel
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12;
  }
  return buffer;
}

/**
 * Inicia trazos suaves y relajantes de lápiz sobre papel (estilo ASMR orgánico, sin zumbido)
 * mientras el cursor permanece sobre una imagen de la galería.
 */
export function startGalleryHoverAmbience(): void {
  try {
    if (pencilLoopState && !pencilLoopState.stopped) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(1, now + 0.25);
    masterGain.connect(ctx.destination);

    const state = {
      ctx,
      masterGain,
      noiseBuffer: createPaperNoiseBuffer(ctx),
      timerId: null as number | null,
      stopped: false,
    };
    pencilLoopState = state;

    const triggerSoftStroke = () => {
      if (state.stopped) return;
      const t = ctx.currentTime;
      const strokeDur = 0.24 + Math.random() * 0.18; // 240–420ms por trazo lento

      const src = ctx.createBufferSource();
      src.buffer = state.noiseBuffer;
      const offset = Math.random() * 1.2;

      // Filtro suave que emula fricción sedosa de grafito sobre papel algodón (sin efecto motor)
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400 + Math.random() * 600, t);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3800 + Math.random() * 900, t);
      bp.Q.value = 0.75;

      const strokeGain = ctx.createGain();
      const peak = 0.045 + Math.random() * 0.015;
      strokeGain.gain.setValueAtTime(0.0001, t);
      strokeGain.gain.linearRampToValueAtTime(peak, t + strokeDur * 0.32);
      strokeGain.gain.exponentialRampToValueAtTime(0.0001, t + strokeDur);

      src.connect(hp);
      hp.connect(bp);
      bp.connect(strokeGain);
      strokeGain.connect(masterGain);

      src.start(t, offset, strokeDur + 0.03);

      const nextDelayMs = 420 + Math.random() * 260;
      state.timerId = window.setTimeout(triggerSoftStroke, nextDelayMs);
    };

    triggerSoftStroke();
  } catch {
    // Ignorar silenciosamente si el navegador bloquea audio sin gesto previo
  }
}

/**
 * Desvanece suavemente los trazos de lápiz al retirar el cursor de la imagen.
 */
export function stopGalleryHoverAmbience(): void {
  try {
    if (!pencilLoopState) return;
    const state = pencilLoopState;
    state.stopped = true;
    if (state.timerId !== null) {
      window.clearTimeout(state.timerId);
      state.timerId = null;
    }
    pencilLoopState = null;

    const now = state.ctx.currentTime;
    state.masterGain.gain.cancelScheduledValues(now);
    state.masterGain.gain.setValueAtTime(Math.max(0.0001, state.masterGain.gain.value), now);
    state.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
  } catch {
    pencilLoopState = null;
  }
}
