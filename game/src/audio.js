// Comet Courier — all sound is synthesised with WebAudio: bleeps, chimes and a tiny
// looping bassline. No audio files anywhere. The context starts on the first user
// gesture (browsers block audio before that) and every call is safe before it exists.
export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    bassTimer: 0,
    bassStep: 0,
  };

  function ensure() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return true;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.32;
      audio.master.connect(audio.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!audio.ctx || audio.muted) return;
    const t0 = audio.ctx.currentTime + when;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  const sfx = {
    unlock() { ensure(); },
    catch() { ensure(); tone(620, 0.09, 'sine', 0.5, 0, 940); },
    perfect() { ensure(); tone(880, 0.1, 'sine', 0.5); tone(1320, 0.14, 'sine', 0.4, 0.06); },
    deliver() {
      ensure();
      tone(523, 0.12, 'triangle', 0.5);
      tone(659, 0.12, 'triangle', 0.5, 0.07);
      tone(784, 0.2, 'triangle', 0.5, 0.14);
    },
    golden() {
      ensure();
      tone(1046, 0.1, 'sine', 0.5);
      tone(1318, 0.1, 'sine', 0.5, 0.05);
      tone(1568, 0.22, 'sine', 0.5, 0.1);
    },
    hit() { ensure(); tone(160, 0.28, 'sawtooth', 0.55, 0, 55); tone(90, 0.3, 'square', 0.3, 0, 40); },
    powerup() { ensure(); tone(440, 0.1, 'square', 0.35, 0, 880); tone(880, 0.16, 'square', 0.3, 0.08); },
    wave() {
      ensure();
      tone(392, 0.14, 'triangle', 0.5);
      tone(523, 0.14, 'triangle', 0.5, 0.11);
      tone(659, 0.24, 'triangle', 0.5, 0.22);
    },
    gameover() {
      ensure();
      tone(392, 0.25, 'triangle', 0.5);
      tone(330, 0.25, 'triangle', 0.5, 0.2);
      tone(262, 0.45, 'triangle', 0.5, 0.4);
    },
    click() { ensure(); tone(700, 0.05, 'sine', 0.35); },
    nearMiss() { ensure(); tone(1200, 0.07, 'sine', 0.3, 0, 1600); },
  };

  // Bassline: a two-bar loop of root notes, stepped from the frame loop.
  const BASS_NOTES = [110, 110, 130.8, 98, 110, 110, 146.8, 123.5];
  function bassTick(dt) {
    if (!audio.ctx || audio.muted) return;
    audio.bassTimer += dt;
    if (audio.bassTimer >= 0.24) {
      audio.bassTimer -= 0.24;
      const freq = BASS_NOTES[audio.bassStep % BASS_NOTES.length];
      audio.bassStep += 1;
      tone(freq, 0.22, 'triangle', 0.16);
    }
  }

  function toggleMute() {
    audio.muted = !audio.muted;
    if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.32;
    return audio.muted;
  }

  return { ...sfx, bassTick, toggleMute, isMuted: () => audio.muted };
}
