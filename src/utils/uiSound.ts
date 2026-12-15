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

let lastPencilAt = 0;

/**
 * Efecto sonoro orgánico y sutil de lápiz / grafito dibujando sobre papel (~240ms)
 * sintetizado con ruido filtrado (Web Audio API). Incluye cooldown para evitar saturación.
 */
export function playPencilStroke(soft: boolean = false): void {
  try {
    const nowMs = performance.now();
    if (nowMs - lastPencilAt < (soft ? 420 : 280)) return;
    lastPencilAt = nowMs;

    const ctx = getAudioContext();
    if (!ctx) return;

    const duration = soft ? 0.16 : 0.24;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.floor(sampleRate * duration);
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);

    // Ruido granular con micro-modulación que simula la textura del papel de algodón
    let prev = 0;
    for (let i = 0; i < frameCount; i++) {
      const white = Math.random() * 2 - 1;
      const grain = 0.65 + 0.35 * Math.sin((i / sampleRate) * 2 * Math.PI * 34);
      prev = prev * 0.45 + white * 0.55;
      data[i] = prev * grain;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(soft ? 2100 : 1850, ctx.currentTime);
    bandpass.frequency.linearRampToValueAtTime(soft ? 2650 : 2950, ctx.currentTime + duration);
    bandpass.Q.value = 1.5;

    const gain = ctx.createGain();
    const peak = soft ? 0.032 : 0.055;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(peak, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(peak * 0.55, ctx.currentTime + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    noise.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ctx.destination);

    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + duration + 0.01);
  } catch {
    // Ignorar silenciosamente si el navegador aún no desbloquea audio
  }
}
