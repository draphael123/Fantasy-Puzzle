export type MusicTrackId = 'opening' | 'sunlit' | 'elderwood' | 'astral' | 'victory';

const TRACK_URLS: Record<MusicTrackId, string> = {
  opening: '/audio/title-opening.m4a',
  sunlit: '/audio/sunlit-kingdoms.m4a',
  elderwood: '/audio/elderwood-mill.m4a',
  astral: '/audio/astral-spire.m4a',
  victory: '/audio/victory-fanfare.m4a',
};

const GEM_STING_URL = '/audio/super-gem-sting.m4a';

export function getMusicTrackForLevel(levelId: string): MusicTrackId {
  if (levelId === 'elderwood-mill' || levelId === 'sunken-aqueduct') return 'elderwood';
  if (levelId === 'astral-spire') return 'astral';
  return 'sunlit';
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private masterVolume = 0.8;

  // Orchestral Soundtrack Audio Elements
  private activeTrackId: MusicTrackId | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private fadingAudios = new Set<HTMLAudioElement>();
  private fadeTimer: number | null = null;
  private desiredTrackId: MusicTrackId | null = null;
  private unlockBound = false;

  // Super-Gem Musical Sting overlay & BGM ducking
  private stingAudio: HTMLAudioElement | null = null;
  private stingFadeTimer: number | null = null;
  private duckMultiplier = 1.0;

  constructor() {
    this.bindGestureUnlock();
  }

  private bindGestureUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const unlock = () => {
      this.ensureContext();
      if (this.desiredTrackId && this.musicEnabled && !this.muted) {
        if (!this.activeAudio || this.activeAudio.paused) {
          this.playMusicTrack(this.desiredTrackId, true);
        }
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    this.unlockHandler = unlock;
  }

  private unlockHandler: (() => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted || this.masterVolume <= 0.001) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getTargetMusicVolume(): number {
    if (this.muted || !this.musicEnabled) return 0;
    return Math.max(0, Math.min(1, this.masterVolume * 0.56 * this.duckMultiplier));
  }

  private syncActiveMusicVolume() {
    if (this.activeAudio) {
      this.activeAudio.volume = this.getTargetMusicVolume();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      if (this.activeAudio) this.activeAudio.volume = 0;
      if (this.stingAudio) this.stingAudio.volume = 0;
    } else {
      this.syncActiveMusicVolume();
      if (this.desiredTrackId && this.musicEnabled && (!this.activeAudio || this.activeAudio.paused)) {
        this.playMusicTrack(this.desiredTrackId, true);
      }
    }
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    } else if (this.desiredTrackId) {
      this.playMusicTrack(this.desiredTrackId, true);
    }
  }

  public setVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    this.syncActiveMusicVolume();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Plays or crossfades to one of the custom orchestral soundtrack tracks */
  public playMusicTrack(trackId: MusicTrackId, forceRestart = false) {
    this.desiredTrackId = trackId;
    if (typeof window === 'undefined') return;
    if (!this.musicEnabled || this.muted) return;

    if (!forceRestart && this.activeTrackId === trackId && this.activeAudio && !this.activeAudio.paused) {
      this.syncActiveMusicVolume();
      return;
    }

    // Fade out any currently playing track
    if (this.activeAudio) {
      const prev = this.activeAudio;
      this.activeAudio = null;
      this.fadeOutAndStop(prev, 420);
    }

    const audio = new Audio(TRACK_URLS[trackId]);
    audio.loop = trackId !== 'victory';
    audio.preload = 'auto';
    audio.volume = 0;
    this.activeTrackId = trackId;
    this.activeAudio = audio;

    const targetVol = this.getTargetMusicVolume();
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise
        .then(() => {
          this.fadeInAudio(audio, targetVol, trackId === 'victory' ? 140 : 650);
        })
        .catch(() => {
          // Blocked until first user gesture; unlockHandler will resume desiredTrackId cleanly
        });
    } else {
      this.fadeInAudio(audio, targetVol, trackId === 'victory' ? 140 : 650);
    }
  }

  private fadeInAudio(audio: HTMLAudioElement, targetVol: number, durationMs: number) {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    const startTime = performance.now();
    this.fadeTimer = window.setInterval(() => {
      if (this.activeAudio !== audio) {
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        return;
      }
      const t = Math.min(1, (performance.now() - startTime) / Math.max(1, durationMs));
      const desired = this.getTargetMusicVolume();
      audio.volume = Math.min(desired, targetVol * t);
      if (t >= 1) {
        audio.volume = desired;
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
      }
    }, 32);
  }

  private fadeOutAndStop(audio: HTMLAudioElement, durationMs: number) {
    this.fadingAudios.add(audio);
    const startVol = audio.volume;
    const startTime = performance.now();
    const timer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - startTime) / Math.max(1, durationMs));
      audio.volume = Math.max(0, startVol * (1 - t));
      if (t >= 1) {
        window.clearInterval(timer);
        audio.pause();
        audio.currentTime = 0;
        this.fadingAudios.delete(audio);
      }
    }, 32);
  }

  public stopMusic() {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.activeAudio) {
      this.fadeOutAndStop(this.activeAudio, 260);
      this.activeAudio = null;
      this.activeTrackId = null;
    }
    this.stopGemSting();
  }

  private stopGemSting() {
    if (this.stingFadeTimer !== null) {
      window.clearInterval(this.stingFadeTimer);
      this.stingFadeTimer = null;
    }
    if (this.stingAudio) {
      this.stingAudio.pause();
      this.stingAudio.currentTime = 0;
      this.stingAudio = null;
    }
    this.duckMultiplier = 1.0;
    this.syncActiveMusicVolume();
  }

  /** Plays the uploaded Super-Gem orchestral sting while briefly ducking stage BGM */
  private playSuperGemSting() {
    if (this.muted || !this.musicEnabled || this.masterVolume <= 0.01) return;
    if (typeof window === 'undefined') return;

    this.stopGemSting();

    const sting = new Audio(GEM_STING_URL);
    sting.preload = 'auto';
    const peakVol = Math.min(1, this.masterVolume * 0.72);
    sting.volume = peakVol;
    this.stingAudio = sting;

    // Gently duck active stage theme so the gem jingle shines cleanly
    this.duckMultiplier = 0.25;
    this.syncActiveMusicVolume();

    const startTime = performance.now();
    const holdMs = 3400;
    const fadeMs = 950;

    sting.play().catch(() => {
      this.duckMultiplier = 1.0;
      this.syncActiveMusicVolume();
    });

    this.stingFadeTimer = window.setInterval(() => {
      if (this.stingAudio !== sting) {
        if (this.stingFadeTimer !== null) {
          window.clearInterval(this.stingFadeTimer);
          this.stingFadeTimer = null;
        }
        return;
      }
      const elapsed = performance.now() - startTime;
      if (elapsed >= holdMs) {
        const ft = Math.min(1, (elapsed - holdMs) / fadeMs);
        sting.volume = this.muted ? 0 : Math.max(0, peakVol * (1 - ft));
        this.duckMultiplier = 0.25 + ft * 0.75;
        this.syncActiveMusicVolume();
        if (ft >= 1) {
          this.stopGemSting();
        }
      }
    }, 40);
  }

  public dispose() {
    this.stopMusic();
    for (const a of this.fadingAudios) {
      a.pause();
    }
    this.fadingAudios.clear();
    if (this.unlockHandler && typeof window !== 'undefined') {
      window.removeEventListener('pointerdown', this.unlockHandler);
      window.removeEventListener('keydown', this.unlockHandler);
      this.unlockHandler = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0,
    slideTo?: number,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const scaledVol = Math.max(0.0001, volume * this.masterVolume);
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(scaledVol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public playStep(surface: 'grass' | 'stone' | 'wood' = 'stone') {
    if (surface === 'grass') {
      // Soft muffled meadow turf step
      this.playTone(110 + Math.random() * 25, 0.055, 'sine', 0.042, 0, 62);
      this.playTone(460 + Math.random() * 120, 0.025, 'triangle', 0.014, 0, 310);
    } else if (surface === 'wood') {
      // Hollow resonant timber plank thud
      this.playTone(235 + Math.random() * 35, 0.068, 'triangle', 0.06, 0, 118);
      this.playTone(540 + Math.random() * 70, 0.028, 'sine', 0.02, 0, 360);
    } else {
      // Crisp armored sabaton clink on castle flagstones
      this.playTone(165 + Math.random() * 35, 0.055, 'triangle', 0.048, 0, 92);
      this.playTone(940 + Math.random() * 140, 0.022, 'sine', 0.017, 0, 740);
    }
  }

  public playLadderRung() {
    this.playTone(340 + Math.random() * 50, 0.05, 'sine', 0.055, 0, 260);
  }

  public playLand() {
    this.playTone(130, 0.12, 'sine', 0.11, 0, 54);
    this.playTone(620, 0.05, 'triangle', 0.03, 0, 380);
  }

  public playCoin() {
    this.playTone(987.77, 0.08, 'sine', 0.09, 0);
    this.playTone(1318.51, 0.16, 'triangle', 0.08, 0.055);
  }

  public playTug() {
    this.playTone(210, 0.075, 'triangle', 0.07, 0, 290);
  }

  public playPluck() {
    this.playTone(260, 0.09, 'sine', 0.11, 0, 620);
    this.playTone(740, 0.12, 'triangle', 0.08, 0.07, 920);
  }

  public playThrow() {
    this.playTone(340, 0.14, 'sine', 0.09, 0, 660);
    this.playTone(520, 0.1, 'triangle', 0.05, 0.03, 280);
  }

  public playBonk() {
    this.playTone(220, 0.11, 'triangle', 0.12, 0, 110);
    this.playTone(640, 0.16, 'sine', 0.09, 0.04, 980);
  }

  public playWallBreak() {
    // Crunchy stone shatter + hidden discovery shimmer
    this.playTone(135, 0.18, 'sawtooth', 0.09, 0, 48);
    this.playTone(210, 0.14, 'triangle', 0.095, 0.03, 74);
    this.playTone(587.33, 0.14, 'sine', 0.08, 0.08, 880);
    this.playTone(880, 0.22, 'triangle', 0.075, 0.14, 1174.66);
  }

  public playWarpDoor() {
    // Cozy storybook oak creak + twinkling warp chime
    this.playTone(240, 0.11, 'triangle', 0.07, 0, 185);
    this.playTone(523.25, 0.12, 'sine', 0.08, 0.06, 783.99);
    this.playTone(783.99, 0.2, 'sine', 0.085, 0.13, 1046.5);
  }

  public playCheckpoint() {
    // Warm two-note royal pennant trumpet flourish
    this.playTone(440, 0.13, 'triangle', 0.095, 0);
    this.playTone(659.25, 0.26, 'triangle', 0.11, 0.11);
    this.playTone(880, 0.3, 'sine', 0.08, 0.18);
  }

  public playNpcChirp() {
    // Playful cozy greeting chirp
    const base = 480 + Math.random() * 140;
    this.playTone(base, 0.065, 'sine', 0.065, 0, base * 1.24);
    this.playTone(base * 1.15, 0.075, 'triangle', 0.055, 0.065, base * 1.38);
  }

  public playGem(count: number) {
    // Instant tactile chime + uploaded Super-Gem orchestral sting!
    const base = count === 1 ? 523.25 : count === 2 ? 587.33 : 659.25;
    this.playTone(base, 0.12, 'triangle', 0.08, 0);
    this.playTone(base * 1.5, 0.2, 'sine', 0.09, 0.08);
    if (this.musicEnabled) {
      this.playSuperGemSting();
    } else {
      this.playTone(base * 1.25, 0.16, 'triangle', 0.11, 0.09);
      this.playTone(base * 2.0, 0.34, 'sine', 0.11, 0.22);
    }
  }

  public playMechanism() {
    this.playTone(115, 0.22, 'sawtooth', 0.055, 0, 160);
    this.playTone(440, 0.16, 'triangle', 0.08, 0.04, 587);
  }

  public playSnap() {
    this.playTone(580, 0.05, 'triangle', 0.06, 0, 420);
    this.playTone(880, 0.04, 'sine', 0.04, 0.02);
  }

  public playSwitch() {
    this.playTone(392, 0.09, 'triangle', 0.1, 0);
    this.playTone(587.33, 0.18, 'sine', 0.11, 0.07);
  }

  public playLampToggle(on: boolean) {
    // Crisp flint spark / torch ignite or snuff sound
    this.playTone(on ? 460 : 320, 0.08, 'triangle', 0.07, 0, on ? 780 : 190);
    if (on) {
      this.playTone(220, 0.11, 'sine', 0.05, 0.02, 340);
    }
  }

  public playBump() {
    this.playTone(190, 0.16, 'sawtooth', 0.08, 0, 82);
    this.playTone(130, 0.2, 'triangle', 0.08, 0.05, 70);
  }

  public playChestOpen() {
    this.playTone(329.63, 0.12, 'triangle', 0.1, 0, 392);
    this.playTone(493.88, 0.14, 'triangle', 0.11, 0.08);
    this.playTone(659.25, 0.18, 'sine', 0.12, 0.16);
    this.playTone(987.77, 0.34, 'sine', 0.11, 0.24);
  }

  public playConduitPulse() {
    this.playTone(540, 0.14, 'sine', 0.075, 0, 820);
  }

  public playQuestStart() {
    this.playTone(293.66, 0.2, 'triangle', 0.09, 0);
    this.playTone(440.0, 0.22, 'triangle', 0.1, 0.09);
    this.playTone(587.33, 0.36, 'sine', 0.11, 0.18);
  }

  public playStageClear() {
    this.stopGemSting();
    if (this.musicEnabled && !this.muted) {
      this.playMusicTrack('victory', true);
      // Light sparkle accent on frame 0 so impact feels immediate
      this.playTone(783.99, 0.14, 'triangle', 0.08, 0);
      this.playTone(1046.5, 0.26, 'sine', 0.09, 0.08);
      return;
    }
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.6];
    const durs = [0.14, 0.14, 0.16, 0.22, 0.14, 0.55];
    notes.forEach((n, idx) => {
      this.playTone(n, durs[idx], 'triangle', 0.13, times[idx]);
      this.playTone(n * 0.5, durs[idx], 'sine', 0.07, times[idx]);
    });
  }
}
