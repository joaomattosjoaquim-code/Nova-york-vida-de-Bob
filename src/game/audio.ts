import type { ControllerSpeakerMode } from './types';

export interface AudioOutputDeviceInfo {
  deviceId: string;
  label: string;
  isController: boolean;
}

export type SpeakerRouteStatus =
  | 'headset'
  | 'routed'
  | 'unselected'
  | 'unsupported'
  | 'blocked';

type SinkableAudioContext = AudioContext & {
  setSinkId?: (sinkId: string) => Promise<void>;
};

type SinkableAudioElement = HTMLAudioElement & {
  setSinkId?: (sinkId: string) => Promise<void>;
};

function encodeMonoWavUrl(samples: Float32Array, sampleRate: number): string {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

/**
 * Generates a realistic 3.2s looping NYPD / Federal Signal electronic cruiser siren:
 * smooth Wail sweep (640-1520Hz) + resonant dual-harmonic horn timbre + fast Yelp pursuit burst.
 */
function buildRealisticPoliceSirenWav(): string {
  const sr = 22050;
  const dur = 3.2;
  const n = Math.floor(sr * dur);
  const out = new Float32Array(n);
  let phase = 0;
  let lp = 0;
  let hp = 0;
  let prevIn = 0;

  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let freq = 700;
    if (t < 2.0) {
      // Classic slow Wail sweep (0s..2.0s)
      const u = t / 2.0;
      const tri = u < 0.5 ? u * 2 : (1 - u) * 2;
      const eased = tri * tri * (3 - 2 * tri);
      freq = 640 + eased * 880;
    } else {
      // Punchy rapid Yelp pursuit burst (2.0s..3.2s, 4 cycles)
      const u = (t - 2.0) / 1.2;
      const c = (u * 4) % 1;
      const tri = c < 0.5 ? c * 2 : (1 - c) * 2;
      freq = 690 + tri * 790;
    }

    phase += (2 * Math.PI * freq) / sr;
    // Electronic horn waveform: rich fundamental + 2nd/3rd harmonics softly clipped like a PA horn
    const raw =
      Math.sin(phase) * 0.72 +
      Math.sin(phase * 2) * 0.24 +
      Math.sin(phase * 3) * 0.14 +
      Math.sin(phase * 4) * 0.05;
    const driven = Math.tanh(raw * 1.45);

    // Bandpass focus (~420Hz–2800Hz) for realistic megaphone & crisp DualShock 4 speaker clarity
    hp = 0.905 * (hp + driven - prevIn);
    prevIn = driven;
    lp = lp + 0.58 * (hp - lp);

    // Seamless tiny fade at loop edges to eliminate clicks
    const edgeFade = Math.min(1, i / 180, (n - 1 - i) / 180);
    out[i] = lp * 0.78 * edgeFade;
  }
  return encodeMonoWavUrl(out, sr);
}

/**
 * Generates an authentic GTA V / NYPD Motorola walkie-talkie dispatch chirp
 * (talk-permit double beep + brief static squelch + closing roger beep).
 */
function buildPoliceRadioChirpWav(): string {
  const sr = 22050;
  const dur = 0.78;
  const n = Math.floor(sr * dur);
  const out = new Float32Array(n);
  let phase = 0;
  let b0 = 0;
  let hp = 0;
  let prev = 0;

  for (let i = 0; i < n; i++) {
    const t = i / sr;
    let s = 0;

    // Opening double talk-permit chirp (0.00-0.11s)
    if (t < 0.045) {
      phase += (2 * Math.PI * 1480) / sr;
      s += Math.sin(phase) * 0.42;
    } else if (t >= 0.055 && t < 0.105) {
      phase += (2 * Math.PI * 1040) / sr;
      s += Math.sin(phase) * 0.4;
    }

    // Brief radio squelch static + muffled dispatch cadence (0.12-0.60s)
    if (t >= 0.11 && t < 0.62) {
      const white = Math.random() * 2 - 1;
      b0 = b0 * 0.62 + white * 0.38;
      // Modulate gently to evoke clipped police dispatcher speech rhythm
      const env =
        t < 0.16
          ? 0.65
          : 0.25 +
            0.35 * Math.max(0, Math.sin(t * 28)) * (0.6 + 0.4 * Math.sin(t * 9.5));
      s += b0 * env * 0.58;
    }

    // Closing roger beep (0.63-0.72s)
    if (t >= 0.63 && t < 0.72) {
      phase += (2 * Math.PI * 1160) / sr;
      const env = 1 - (t - 0.63) / 0.09;
      s += Math.sin(phase) * 0.36 * env;
    }

    // Walkie-talkie speaker filter
    hp = 0.87 * (hp + s - prev);
    prev = s;
    const edge = Math.min(1, i / 100, (n - 1 - i) / 220);
    out[i] = Math.max(-0.95, Math.min(0.95, hp * 1.15 * edge));
  }
  return encodeMonoWavUrl(out, sr);
}

// Procedural Web Audio sound effects for 3D GTA-style NYC game
class CitySoundEngine {
  private ctx: AudioContext | null = null;
  private speakerCtx: SinkableAudioContext | null = null;
  private speakerMode: ControllerSpeakerMode = 'both';
  private speakerDeviceId = '';
  private speakerVolume = 1.25;
  private speakerSinkApplied = '';
  private speakerStatus: SpeakerRouteStatus = 'unselected';
  private speakerStatusDetail = '';
  private sirenWavUrl = '';
  private radioWavUrl = '';
  private mainSirenEl: SinkableAudioElement | null = null;
  private ctrlSirenEl: SinkableAudioElement | null = null;
  private testSirenTimer: number | null = null;
  private enabled = true;
  private volume = 0.45;
  private radioChirpTimer = 0;
  private sirenActive = false;
  private lastCrashAt = 0;
  private lastShotAt = 0;
  private crashNoiseBuffer: AudioBuffer | null = null;
  private gunshotNoiseBuffer: AudioBuffer | null = null;

  // Persistent continuous engine synthesizer nodes
  private engineMaster: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineOscMain: OscillatorNode | null = null;
  private engineOscHarmonic: OscillatorNode | null = null;
  private engineOscSub: OscillatorNode | null = null;
  private engineNoiseFilter: BiquadFilterNode | null = null;
  private engineNoiseGain: GainNode | null = null;
  private engineReady = false;
  private smoothedRpm = 0.15;
  private lastSpeedKmh = 0;
  private engineLevel = 0;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureWavUrls(): void {
    if (typeof window === 'undefined') return;
    if (!this.sirenWavUrl) {
      this.sirenWavUrl = buildRealisticPoliceSirenWav();
    }
    if (!this.radioWavUrl) {
      this.radioWavUrl = buildPoliceRadioChirpWav();
    }
  }

  public isSinkIdSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const proto = HTMLMediaElement.prototype as unknown as SinkableAudioElement;
    if (typeof proto.setSinkId === 'function') return true;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;
    return typeof (AudioCtx.prototype as SinkableAudioContext).setSinkId === 'function';
  }

  public getSpeakerStatus(): { status: SpeakerRouteStatus; detail: string } {
    return { status: this.speakerStatus, detail: this.speakerStatusDetail };
  }

  private async applySinkToElement(
    el: SinkableAudioElement,
    deviceId: string,
  ): Promise<boolean> {
    if (!deviceId || typeof el.setSinkId !== 'function') return false;
    try {
      await el.setSinkId(deviceId);
      this.speakerStatus = 'routed';
      this.speakerStatusDetail = 'Saída direcionada ao controle!';
      return true;
    } catch (err) {
      this.speakerStatus = 'blocked';
      this.speakerStatusDetail =
        err instanceof Error
          ? `Navegador bloqueou troca de saída (${err.name}).`
          : 'Navegador bloqueou a saída do controle.';
      return false;
    }
  }

  private ensureSpeakerContext(): SinkableAudioContext | null {
    if (!this.enabled || !this.speakerDeviceId) return null;
    if (typeof window === 'undefined') return null;
    if (!this.speakerCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.speakerCtx = new AudioCtx() as SinkableAudioContext;
      }
    }
    if (!this.speakerCtx) return null;
    if (this.speakerCtx.state === 'suspended') {
      this.speakerCtx.resume().catch(() => {});
    }
    if (
      this.speakerSinkApplied !== this.speakerDeviceId &&
      typeof this.speakerCtx.setSinkId === 'function'
    ) {
      const targetId = this.speakerDeviceId;
      this.speakerSinkApplied = targetId;
      this.speakerCtx
        .setSinkId(targetId)
        .then(() => {
          this.speakerStatus = 'routed';
          this.speakerStatusDetail = 'Saída direcionada ao controle!';
        })
        .catch((err) => {
          this.speakerSinkApplied = '';
          this.speakerStatus = 'blocked';
          this.speakerStatusDetail =
            err instanceof Error
              ? `Bloqueado pelo navegador (${err.name}).`
              : 'Bloqueado pelo navegador.';
        });
    }
    return this.speakerCtx;
  }

  public configureControllerSpeaker(
    mode: ControllerSpeakerMode,
    deviceId?: string,
    speakerVolume = 1.25,
  ): void {
    this.speakerMode = mode;
    this.speakerVolume = Math.max(0, Math.min(2, speakerVolume));
    const nextId = typeof deviceId === 'string' ? deviceId : '';
    const changed = nextId !== this.speakerDeviceId;
    if (changed) {
      this.speakerDeviceId = nextId;
      this.speakerSinkApplied = '';
    }

    if (mode === 'headset') {
      this.speakerStatus = 'headset';
      this.speakerStatusDetail = 'Reproduzindo no fone / caixas do PC.';
      this.stopControllerSirenEl();
    } else if (!this.isSinkIdSupported()) {
      this.speakerStatus = 'unsupported';
      this.speakerStatusDetail = 'Navegador não suporta troca de saída de áudio.';
    } else if (!nextId) {
      this.speakerStatus = 'unselected';
      this.speakerStatusDetail = 'Clique em Detectar Controle e escolha Wireless Controller.';
    } else if (changed || this.speakerStatus !== 'routed') {
      this.ensureSpeakerContext();
      if (this.ctrlSirenEl) {
        void this.applySinkToElement(this.ctrlSirenEl, nextId);
      }
    }

    this.updateSirenVolumes();
  }

  private getEffectiveAlertVol(isSmallSpeaker: boolean): number {
    // Dedicated police/alerts volume scaled cleanly (independent of quiet main volume)
    if (isSmallSpeaker) {
      return Math.max(0, Math.min(1, 0.55 * this.speakerVolume));
    }
    return Math.max(0, Math.min(1, Math.max(0.2, this.volume) * 0.42 * this.speakerVolume));
  }

  private updateSirenVolumes(): void {
    if (this.mainSirenEl) {
      this.mainSirenEl.volume = this.enabled ? this.getEffectiveAlertVol(false) : 0;
    }
    if (this.ctrlSirenEl) {
      this.ctrlSirenEl.volume = this.enabled ? this.getEffectiveAlertVol(true) : 0;
    }
  }

  private stopMainSirenEl(): void {
    if (this.mainSirenEl && !this.mainSirenEl.paused) {
      this.mainSirenEl.pause();
      this.mainSirenEl.currentTime = 0;
    }
  }

  private stopControllerSirenEl(): void {
    if (this.ctrlSirenEl && !this.ctrlSirenEl.paused) {
      this.ctrlSirenEl.pause();
      this.ctrlSirenEl.currentTime = 0;
    }
  }

  public stopSiren(): void {
    this.sirenActive = false;
    this.stopMainSirenEl();
    this.stopControllerSirenEl();
  }

  private async startSirenOnTargets(loop: boolean): Promise<boolean> {
    if (!this.enabled || this.speakerVolume <= 0.01) return false;
    this.ensureWavUrls();
    let playedAny = false;

    const wantMain = this.speakerMode === 'headset' || this.speakerMode === 'both';
    const wantCtrl =
      (this.speakerMode === 'controller' || this.speakerMode === 'both') &&
      Boolean(this.speakerDeviceId && this.isSinkIdSupported());

    if (wantMain) {
      if (!this.mainSirenEl) {
        this.mainSirenEl = new Audio(this.sirenWavUrl) as SinkableAudioElement;
        this.mainSirenEl.preload = 'auto';
      }
      this.mainSirenEl.loop = loop;
      this.mainSirenEl.volume = this.getEffectiveAlertVol(false);
      if (this.mainSirenEl.paused) {
        this.mainSirenEl.play().catch(() => {});
      }
      playedAny = true;
    } else {
      this.stopMainSirenEl();
    }

    if (wantCtrl) {
      if (!this.ctrlSirenEl) {
        this.ctrlSirenEl = new Audio(this.sirenWavUrl) as SinkableAudioElement;
        this.ctrlSirenEl.preload = 'auto';
      }
      this.ctrlSirenEl.loop = loop;
      this.ctrlSirenEl.volume = this.getEffectiveAlertVol(true);
      const ok = await this.applySinkToElement(this.ctrlSirenEl, this.speakerDeviceId);
      if (ok && this.ctrlSirenEl.paused) {
        try {
          await this.ctrlSirenEl.play();
          playedAny = true;
        } catch {
          // ignore autoplay block
        }
      }
    } else {
      this.stopControllerSirenEl();
    }

    return playedAny;
  }

  private async playOneShotWav(url: string): Promise<boolean> {
    if (!this.enabled || this.speakerVolume <= 0.01 || !url) return false;
    let playedAny = false;

    const wantMain = this.speakerMode === 'headset' || this.speakerMode === 'both';
    const wantCtrl =
      (this.speakerMode === 'controller' || this.speakerMode === 'both') &&
      Boolean(this.speakerDeviceId && this.isSinkIdSupported());

    if (wantMain) {
      const el = new Audio(url) as SinkableAudioElement;
      el.volume = this.getEffectiveAlertVol(false);
      el.play().catch(() => {});
      playedAny = true;
    }

    if (wantCtrl) {
      const el = new Audio(url) as SinkableAudioElement;
      el.volume = this.getEffectiveAlertVol(true);
      const ok = await this.applySinkToElement(el, this.speakerDeviceId);
      if (ok) {
        try {
          await el.play();
          playedAny = true;
        } catch {
          // ignore autoplay block
        }
      }
    }

    return playedAny;
  }

  public async listAudioOutputs(requestLabelPermission = false): Promise<AudioOutputDeviceInfo[]> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return [];
    }
    if (requestLabelPermission && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        // User denied or no microphone available — still enumerate what we can
      }
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((d) => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications')
        .map((d, idx) => {
          const label = d.label || `Saída de Áudio ${idx + 1}`;
          const lower = label.toLowerCase();
          const isController =
            lower.includes('wireless controller') ||
            lower.includes('dualshock') ||
            lower.includes('dualsense') ||
            lower.includes('ps4') ||
            lower.includes('ps5') ||
            lower.includes('playstation') ||
            lower.includes('054c');
          return { deviceId: d.deviceId, label, isController };
        });
    } catch {
      return [];
    }
  }

  private getControllerAlertTargets(): { ctx: AudioContext; isSmallSpeaker: boolean }[] {
    if (!this.enabled || this.speakerVolume <= 0.01) return [];
    const targets: { ctx: AudioContext; isSmallSpeaker: boolean }[] = [];
    const hasCustomSink = Boolean(this.speakerDeviceId && this.isSinkIdSupported());

    if (this.speakerMode === 'headset') {
      const main = this.ensureContext();
      if (main) targets.push({ ctx: main, isSmallSpeaker: false });
      return targets;
    }

    if (this.speakerMode === 'controller') {
      if (hasCustomSink) {
        const spk = this.ensureSpeakerContext();
        if (spk) targets.push({ ctx: spk, isSmallSpeaker: true });
      }
      return targets;
    }

    // 'both': play on main headset/PC AND on the controller speaker if configured
    const main = this.ensureContext();
    if (main) targets.push({ ctx: main, isSmallSpeaker: false });
    if (hasCustomSink) {
      const spk = this.ensureSpeakerContext();
      if (spk) targets.push({ ctx: spk, isSmallSpeaker: true });
    }
    return targets;
  }

  private ensureEngineGraph(ctx: AudioContext): boolean {
    if (this.engineReady) return true;
    try {
      const now = ctx.currentTime;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.connect(ctx.destination);

      // Warm low-pass filter removes digital buzz so sawtooth/triangle sound like real exhaust
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, now);
      filter.Q.setValueAtTime(1.8, now);
      filter.connect(master);

      const mainGain = ctx.createGain();
      mainGain.gain.setValueAtTime(0.32, now);
      mainGain.connect(filter);

      const oscMain = ctx.createOscillator();
      oscMain.type = 'sawtooth';
      oscMain.frequency.setValueAtTime(50, now);
      oscMain.connect(mainGain);
      oscMain.start(now);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.42, now);
      harmGain.connect(filter);

      const oscHarm = ctx.createOscillator();
      oscHarm.type = 'triangle';
      oscHarm.frequency.setValueAtTime(100, now);
      oscHarm.connect(harmGain);
      oscHarm.start(now);

      // Sub-bass sine rumble bypasses the low-pass filter for rich low-end chest feel
      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.5, now);
      subGain.connect(master);

      const oscSub = ctx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.setValueAtTime(25, now);
      oscSub.connect(subGain);
      oscSub.start(now);

      // Subtle filtered noise buffer for exhaust rush & high-speed tire/wind air
      const sampleRate = ctx.sampleRate;
      const noiseLen = Math.floor(sampleRate * 2);
      const noiseBuffer = ctx.createBuffer(1, noiseLen, sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < noiseLen; i++) {
        const white = Math.random() * 2 - 1;
        // Slightly pink/brown filtered noise feels much softer than raw white static
        data[i] = (lastOut + 0.06 * white) / 1.06;
        lastOut = data[i];
        data[i] *= 2.8;
      }

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuffer;
      noiseSrc.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(420, now);
      noiseFilter.Q.setValueAtTime(0.65, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(master);
      noiseSrc.start(now);

      this.engineMaster = master;
      this.engineFilter = filter;
      this.engineOscMain = oscMain;
      this.engineOscHarmonic = oscHarm;
      this.engineOscSub = oscSub;
      this.engineNoiseFilter = noiseFilter;
      this.engineNoiseGain = noiseGain;
      this.engineReady = true;
      return true;
    } catch {
      return false;
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public configure(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
    if (!this.enabled || this.volume <= 0.01) {
      this.stopEngine();
      this.stopSiren();
    } else {
      this.updateSirenVolumes();
    }
  }

  public stopEngine(): void {
    this.stopSiren();
    if (!this.ctx || !this.engineMaster) return;
    const now = this.ctx.currentTime;
    this.engineMaster.gain.setTargetAtTime(0.0001, now, 0.06);
    if (this.engineNoiseGain) {
      this.engineNoiseGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }
    this.engineLevel = 0;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    lowpassHz?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || this.volume <= 0.01) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(28, freqEnd),
        now + duration,
      );
    }

    const level = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(level, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    if (lowpassHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(lowpassHz, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  private playToneOnContext(
    ctx: AudioContext,
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    isSmallSpeaker: boolean,
    lowpassHz?: number,
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        now + duration,
      );
    }

    const level = Math.max(
      0.001,
      gainPeak *
        (isSmallSpeaker
          ? 0.85 * this.speakerVolume
          : Math.max(0.2, this.volume) * 0.72 * this.speakerVolume),
    );
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.95, level), now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    let lastNode: AudioNode = osc;
    if (isSmallSpeaker) {
      // High-pass + mid-focus filter gives authentic built-in DualShock 4 mini-speaker timbre
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(420, now);
      lastNode.connect(hp);
      lastNode = hp;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lowpassHz ? Math.min(lowpassHz, 2800) : 2800, now);
      lastNode.connect(lp);
      lastNode = lp;
    } else if (lowpassHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(lowpassHz, now);
      lastNode.connect(filter);
      lastNode = filter;
    }
    lastNode.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playAlertTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    lowpassHz?: number,
  ): void {
    const targets = this.getControllerAlertTargets();
    for (const t of targets) {
      this.playToneOnContext(
        t.ctx,
        freqStart,
        freqEnd,
        duration,
        type,
        gainPeak,
        t.isSmallSpeaker,
        lowpassHz,
      );
    }
  }

  /**
   * Authentic GTA V / NYPD walkie-talkie dispatch chirp (Motorola double chirp + squelch static + roger beep).
   * Played through HTMLAudioElement.setSinkId() when routed to the DualShock 4 USB speaker.
   */
  public playPoliceRadioChirp(): void {
    this.ensureWavUrls();
    void this.playOneShotWav(this.radioWavUrl);
  }

  /**
   * Plays a 3.2s realistic NYPD police radio + Wail/Yelp siren preview and reports routing status.
   */
  public async playControllerTestSound(): Promise<{
    played: boolean;
    status: SpeakerRouteStatus;
    detail: string;
  }> {
    this.unlock();
    this.ensureWavUrls();

    if (this.speakerMode === 'controller' && (!this.speakerDeviceId || !this.isSinkIdSupported())) {
      const detail = !this.isSinkIdSupported()
        ? 'Seu navegador não permite mandar som separado para o controle. Use Chrome ou Edge.'
        : 'Selecione a saída do controle PS4 (Wireless Controller) usando o botão Detectar Controle.';
      this.speakerStatus = !this.isSinkIdSupported() ? 'unsupported' : 'unselected';
      this.speakerStatusDetail = detail;
      return { played: false, status: this.speakerStatus, detail };
    }

    if (this.testSirenTimer !== null) {
      window.clearTimeout(this.testSirenTimer);
      this.testSirenTimer = null;
    }

    const radioOk = await this.playOneShotWav(this.radioWavUrl);
    const sirenOk = await new Promise<boolean>((resolve) => {
      window.setTimeout(() => {
        void this.startSirenOnTargets(false).then(resolve);
      }, 420);
    });

    this.testSirenTimer = window.setTimeout(() => {
      if (!this.sirenActive) {
        this.stopSiren();
      }
      this.testSirenTimer = null;
    }, 3650);

    return {
      played: radioOk || sirenOk,
      status: this.speakerStatus,
      detail:
        radioOk || sirenOk
          ? this.speakerStatus === 'routed'
            ? 'Tocando sirene NYPD + rádio direto no controle PS4!'
            : this.speakerMode === 'headset'
              ? 'Tocando sirene NYPD + rádio no fone / PC.'
              : 'Tocando no fone / PC (selecione Wireless Controller para sair no controle).'
          : this.speakerStatusDetail || 'Não foi possível reproduzir na saída selecionada.',
    };
  }

  public updateEngineAndSiren(
    dt: number,
    inVehicle: boolean,
    speedKmh: number,
    wantedStars: number,
    isTwoWheeler = false,
  ): void {
    if (!this.enabled || this.volume <= 0.01) {
      this.stopEngine();
      return;
    }

    if (!inVehicle) {
      this.stopEngine();
      this.lastSpeedKmh = 0;
      this.smoothedRpm = 0.12;
    } else {
      const ctx = this.ensureContext();
      if (ctx && this.ensureEngineGraph(ctx)) {
        const now = ctx.currentTime;
        const speed = Math.max(0, speedKmh);
        const safeDt = Math.max(0.001, Math.min(0.1, dt));
        const accelRate = (speed - this.lastSpeedKmh) / safeDt;
        this.lastSpeedKmh = speed;
        const throttleLoad = Math.max(0, Math.min(1, accelRate / 32));

        // 5-gear RPM curve for realistic acceleration & smooth upshift drops
        const gearStops = isTwoWheeler
          ? [0, 32, 62, 96, 134, 210]
          : [0, 26, 52, 82, 116, 185];
        let gear = 0;
        for (let i = 0; i < gearStops.length - 1; i++) {
          if (speed >= gearStops[i]) gear = i;
        }
        const gStart = gearStops[gear];
        const gEnd = gearStops[gear + 1];
        const gearSpan = Math.max(1, gEnd - gStart);
        const gearRatio = Math.max(0, Math.min(1, (speed - gStart) / gearSpan));

        // Slightly higher base RPM floor in upper gears so car pulls strongly
        const floorRpm = gear === 0 ? 0.06 : 0.28 + gear * 0.05;
        const targetRpm =
          speed < 4
            ? 0.08
            : Math.min(1, floorRpm + gearRatio * (1 - floorRpm) + throttleLoad * 0.1);

        // Smooth glide simulates inertia & crisp automatic gearshift dip
        const smoothRate = targetRpm > this.smoothedRpm ? 6.5 : 4.2;
        this.smoothedRpm += (targetRpm - this.smoothedRpm) * Math.min(1, safeDt * smoothRate);

        const baseIdle = isTwoWheeler ? 68 : 44;
        const redlineSpan = isTwoWheeler ? 105 : 78;
        const fundamental = baseIdle + this.smoothedRpm * redlineSpan;

        const speedNorm = Math.min(1, speed / (isTwoWheeler ? 160 : 145));
        const cutoffBase = isTwoWheeler ? 280 : 185;
        const cutoffSpan = isTwoWheeler ? 660 : 490;
        const cutoff =
          cutoffBase +
          this.smoothedRpm * cutoffSpan +
          throttleLoad * 120 +
          speedNorm * 80;

        this.engineOscMain?.frequency.setTargetAtTime(fundamental, now, 0.045);
        this.engineOscHarmonic?.frequency.setTargetAtTime(
          fundamental * (isTwoWheeler ? 2.0 : 1.502),
          now,
          0.045,
        );
        this.engineOscSub?.frequency.setTargetAtTime(fundamental * 0.5, now, 0.05);
        this.engineFilter?.frequency.setTargetAtTime(cutoff, now, 0.05);

        const noiseCenter = 360 + speedNorm * 950;
        this.engineNoiseFilter?.frequency.setTargetAtTime(noiseCenter, now, 0.08);

        // Soft warm idle purr rising steadily with speed and throttle
        const targetEngineGain =
          this.volume * (0.048 + speedNorm * 0.058 + throttleLoad * 0.024);
        this.engineLevel += (targetEngineGain - this.engineLevel) * Math.min(1, safeDt * 7);
        this.engineMaster?.gain.setTargetAtTime(
          Math.max(0.0001, this.engineLevel),
          now,
          0.04,
        );

        const targetNoiseGain =
          speed < 8 ? 0.0001 : Math.min(0.42, 0.08 + speedNorm * 0.32);
        this.engineNoiseGain?.gain.setTargetAtTime(targetNoiseGain, now, 0.08);
      }
    }

    if (wantedStars > 0) {
      if (!this.sirenActive) {
        this.sirenActive = true;
        void this.startSirenOnTargets(true);
      } else {
        this.updateSirenVolumes();
      }
      this.radioChirpTimer += dt;
      if (this.radioChirpTimer >= 6.8) {
        this.radioChirpTimer = 0;
        this.playPoliceRadioChirp();
      }
    } else {
      if (this.sirenActive) {
        this.stopSiren();
      }
      this.radioChirpTimer = 4.2; // chirp soon when a new chase starts
    }
  }

  public playPunch(): void {
    this.playTone(210, 75, 0.09, 'triangle', 0.16);
  }

  public playHitNpc(): void {
    this.playTone(150, 55, 0.12, 'sawtooth', 0.14, 520);
  }

  public playCarEnter(): void {
    this.playTone(130, 82, 0.085, 'triangle', 0.15, 420);
    setTimeout(() => this.playTone(95, 58, 0.09, 'sine', 0.14), 65);
  }

  public playHorn(): void {
    // Classic warm dual-tone car horn (F4 + A4) filtered to remove harsh fizz
    this.playTone(349.23, 346, 0.22, 'sawtooth', 0.085, 1150);
    this.playTone(440, 436, 0.22, 'sawtooth', 0.07, 1150);
  }

  private ensureCrashNoise(ctx: AudioContext): AudioBuffer {
    if (this.crashNoiseBuffer && this.crashNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.crashNoiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm shaped noise (gentle pink-ish blend) avoids harsh digital static
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.22 * white) / 1.22;
      data[i] = Math.max(-1, Math.min(1, last * 1.9 + white * 0.28));
    }
    this.crashNoiseBuffer = buffer;
    return buffer;
  }

  public playCrash(intensity = 1, surface: 'car' | 'wall' = 'car'): void {
    const nowMs = performance.now();
    if (nowMs - this.lastCrashAt < 210) return;
    this.lastCrashAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || this.volume <= 0.01) return;

    const norm = Math.max(0.16, Math.min(1, intensity));
    const now = ctx.currentTime;
    const isCar = surface === 'car';

    // Gentle master gain envelope — realistic weight without ever blasting/clipping
    const master = ctx.createGain();
    master.gain.setValueAtTime(this.volume, now);
    master.connect(ctx.destination);

    // 1. Low-body mass thud (heavier & deeper on concrete buildings/walls)
    const thudOsc = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    const thudStart = isCar ? 132 : 104;
    const thudEnd = isCar ? 38 : 28;
    const thudDur = (isCar ? 0.14 : 0.18) + norm * 0.07;
    thudOsc.frequency.setValueAtTime(thudStart + norm * 18, now);
    thudOsc.frequency.exponentialRampToValueAtTime(thudEnd, now + thudDur);
    const thudPeak = (isCar ? 0.19 : 0.23) * (0.4 + norm * 0.6);
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime(thudPeak, now + 0.007);
    thudGain.gain.exponentialRampToValueAtTime(0.0008, now + thudDur);
    thudOsc.connect(thudGain);
    thudGain.connect(master);
    thudOsc.start(now);
    thudOsc.stop(now + thudDur + 0.02);

    // 2. Realistic filtered noise crunch (metallic sheet compression vs solid concrete thump)
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.ensureCrashNoise(ctx);
    const noiseFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    const noiseDur = (isCar ? 0.13 : 0.16) + norm * 0.11;

    if (isCar) {
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(520 + norm * 320, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(240, now + noiseDur);
      noiseFilter.Q.setValueAtTime(1.05, now);
    } else {
      noiseFilter.type = 'lowpass';
      noiseFilter.frequency.setValueAtTime(340 + norm * 240, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(135, now + noiseDur);
      noiseFilter.Q.setValueAtTime(0.85, now);
    }

    const noisePeak = (isCar ? 0.145 : 0.16) * (0.32 + norm * 0.68);
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(noisePeak, now + 0.009);
    noiseGain.gain.exponentialRampToValueAtTime(0.0008, now + noiseDur);

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noiseSrc.start(now, Math.random() * 0.18, noiseDur + 0.02);

    // 3. Subtle bumper / sheet-metal secondary knock for car-to-car impacts only
    if (isCar && norm > 0.28) {
      const panelOsc = ctx.createOscillator();
      const panelFilter = ctx.createBiquadFilter();
      const panelGain = ctx.createGain();
      panelOsc.type = 'triangle';
      panelOsc.frequency.setValueAtTime(260 + norm * 90, now + 0.012);
      panelOsc.frequency.exponentialRampToValueAtTime(118, now + 0.11);
      panelFilter.type = 'lowpass';
      panelFilter.frequency.setValueAtTime(760, now);
      panelGain.gain.setValueAtTime(0.001, now + 0.01);
      panelGain.gain.linearRampToValueAtTime(0.068 * norm, now + 0.018);
      panelGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.12);
      panelOsc.connect(panelFilter);
      panelFilter.connect(panelGain);
      panelGain.connect(master);
      panelOsc.start(now + 0.01);
      panelOsc.stop(now + 0.13);

      // Very faint high-mid fender rattle on medium/hard hits (never shrill)
      const rattleSrc = ctx.createBufferSource();
      rattleSrc.buffer = this.ensureCrashNoise(ctx);
      const rattleFilter = ctx.createBiquadFilter();
      const rattleGain = ctx.createGain();
      rattleFilter.type = 'bandpass';
      rattleFilter.frequency.setValueAtTime(1350, now + 0.015);
      rattleFilter.Q.setValueAtTime(2.2, now + 0.015);
      rattleGain.gain.setValueAtTime(0.001, now + 0.012);
      rattleGain.gain.linearRampToValueAtTime(0.036 * norm, now + 0.024);
      rattleGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09 + norm * 0.06);
      rattleSrc.connect(rattleFilter);
      rattleFilter.connect(rattleGain);
      rattleGain.connect(master);
      rattleSrc.start(now + 0.012, Math.random() * 0.25, 0.17);
    }
  }

  public playCash(): void {
    this.playAlertTone(659.25, 659.25, 0.09, 'triangle', 0.14);
    setTimeout(() => this.playAlertTone(987.77, 1046.5, 0.18, 'sine', 0.15), 75);
  }

  public playWantedUp(): void {
    this.playAlertTone(440, 880, 0.22, 'triangle', 0.11);
    setTimeout(() => this.playPoliceRadioChirp(), 140);
  }

  public playKarmaDown(): void {
    this.playTone(240, 110, 0.28, 'sawtooth', 0.11, 560);
  }

  public playPoliceEvaded(): void {
    const notes = [392, 493.88, 587.33];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playAlertTone(n, n * 1.03, 0.16, 'sine', 0.12), idx * 90);
    });
  }

  public playBusted(): void {
    this.playAlertTone(220, 80, 0.45, 'sawtooth', 0.14, 520);
  }

  private ensureGunshotNoise(ctx: AudioContext): AudioBuffer {
    if (this.gunshotNoiseBuffer && this.gunshotNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.gunshotNoiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.36);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Warm pink-tinted crack avoids shrill digital white-noise hiss
    let b0 = 0;
    let b1 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.72 * b0 + white * 0.28;
      b1 = 0.91 * b1 + white * 0.09;
      const env = Math.pow(1 - i / len, 2.2);
      data[i] = Math.max(-1, Math.min(1, (white * 0.42 + b0 * 0.58 + b1 * 0.45) * 1.45 * (0.35 + env * 0.65)));
    }
    this.gunshotNoiseBuffer = buffer;
    return buffer;
  }

  public playGunshot(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastShotAt < 55) return;
    this.lastShotAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || this.volume <= 0.01) return;

    const now = ctx.currentTime;
    const jitter = 0.93 + Math.random() * 0.14;

    // Gentle soft-limiting compressor keeps consecutive shots punchy and never harsh
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-14, now);
    comp.knee.setValueAtTime(16, now);
    comp.ratio.setValueAtTime(4, now);
    comp.attack.setValueAtTime(0.002, now);
    comp.release.setValueAtTime(0.11, now);

    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.min(0.9, this.volume * 0.95), now);
    comp.connect(master);
    master.connect(ctx.destination);

    // 1. Deep chamber chest thump (warm punch, zero annoying buzz)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'sine';
    bodyOsc.frequency.setValueAtTime(168 * jitter, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(42, now + 0.095);
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.36, now + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.105);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(comp);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.115);

    // 2. Warm gunpowder crack (rolled-off bandpass/lowpass noise — crisp, never piercing)
    const blastSrc = ctx.createBufferSource();
    blastSrc.buffer = this.ensureGunshotNoise(ctx);
    blastSrc.playbackRate.setValueAtTime(jitter, now);

    const blastBand = ctx.createBiquadFilter();
    blastBand.type = 'lowpass';
    blastBand.frequency.setValueAtTime(1850 * jitter, now);
    blastBand.frequency.exponentialRampToValueAtTime(340, now + 0.13);
    blastBand.Q.setValueAtTime(0.75, now);

    const blastGain = ctx.createGain();
    blastGain.gain.setValueAtTime(0.001, now);
    blastGain.gain.linearRampToValueAtTime(0.34, now + 0.0025);
    blastGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.145);

    blastSrc.connect(blastBand);
    blastBand.connect(blastGain);
    blastGain.connect(comp);
    blastSrc.start(now, 0, 0.16);

    // 3. Subtle low-mid punch for realistic 9mm snap
    const snapSrc = ctx.createBufferSource();
    snapSrc.buffer = this.ensureGunshotNoise(ctx);
    snapSrc.playbackRate.setValueAtTime(1.18 * jitter, now);

    const snapFilter = ctx.createBiquadFilter();
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(780 * jitter, now);
    snapFilter.Q.setValueAtTime(1.15, now);

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.18, now + 0.002);
    snapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);

    snapSrc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(comp);
    snapSrc.start(now, 0.004, 0.065);

    // 4. Subtle metallic slide click returning forward (~24ms later)
    const slideOsc = ctx.createOscillator();
    const slideFilter = ctx.createBiquadFilter();
    const slideGain = ctx.createGain();
    slideOsc.type = 'triangle';
    slideOsc.frequency.setValueAtTime(420 * jitter, now + 0.022);
    slideOsc.frequency.exponentialRampToValueAtTime(160, now + 0.048);
    slideFilter.type = 'bandpass';
    slideFilter.frequency.setValueAtTime(920, now + 0.022);
    slideFilter.Q.setValueAtTime(1.6, now + 0.022);
    slideGain.gain.setValueAtTime(0.0001, now + 0.02);
    slideGain.gain.linearRampToValueAtTime(0.055, now + 0.025);
    slideGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.052);
    slideOsc.connect(slideFilter);
    slideFilter.connect(slideGain);
    slideGain.connect(comp);
    slideOsc.start(now + 0.02);
    slideOsc.stop(now + 0.056);

    // 5. Soft distant street echo tail (makes shooting in NYC streets feel spacious)
    const echoSrc = ctx.createBufferSource();
    echoSrc.buffer = this.ensureGunshotNoise(ctx);
    echoSrc.playbackRate.setValueAtTime(0.86 * jitter, now + 0.095);

    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(520, now + 0.095);
    echoFilter.frequency.exponentialRampToValueAtTime(190, now + 0.34);

    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.0001, now + 0.09);
    echoGain.gain.linearRampToValueAtTime(0.068, now + 0.11);
    echoGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);

    echoSrc.connect(echoFilter);
    echoFilter.connect(echoGain);
    echoGain.connect(comp);
    echoSrc.start(now + 0.09, 0.02, 0.27);
  }

  public playCleanTask(): void {
    this.playAlertTone(440, 660, 0.12, 'triangle', 0.12);
    setTimeout(() => this.playAlertTone(660, 880, 0.14, 'sine', 0.12), 85);
  }
}

export const cityAudio = new CitySoundEngine();
