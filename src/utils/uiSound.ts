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

let hoverPadNodes: {
  oscs: OscillatorNode[];
  masterGain: GainNode;
  ctx: AudioContext;
} | null = null;

/**
 * Inicia un sonido ambiental suave, cálido y relajante (acorde armónico cristalino)
 * que se mantiene suavemente mientras el cursor permanece sobre una imagen de la galería.
 */
export function startGalleryHoverAmbience(): void {
  try {
    if (hoverPadNodes) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.028, now + 0.45);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    // Acorde cálido y relajante (La3 + Mi4 + Si4) con ondas senoidales puras
    const freqs = [220, 329.63, 493.88];
    const weights = [0.55, 0.35, 0.22];

    const oscs = freqs.map((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      oscGain.gain.setValueAtTime(weights[idx], now);
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start(now);
      return osc;
    });

    hoverPadNodes = { oscs, masterGain, ctx };
  } catch {
    // Ignorar silenciosamente si el navegador bloquea audio sin gesto previo
  }
}

/**
 * Desvanece y detiene suavemente el sonido relajante al retirar el cursor de la imagen.
 */
export function stopGalleryHoverAmbience(): void {
  try {
    if (!hoverPadNodes) return;
    const { oscs, masterGain, ctx } = hoverPadNodes;
    hoverPadNodes = null;

    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    oscs.forEach((osc) => {
      try {
        osc.stop(now + 0.38);
      } catch {
        // ya detenido
      }
    });
  } catch {
    hoverPadNodes = null;
  }
}
