export function createAudio() {
  let context;
  let master;
  let effects;
  let humGain;
  let motorGain;
  let motor;
  let mix = { volume: 0.45, muted: false };

  function setMix(settings) {
    mix = settings;
    if (master) master.gain.setTargetAtTime(mix.muted ? 0 : mix.volume * 0.56, context.currentTime, 0.045);
  }

  function oscillator(type, frequency, output) {
    const source = context.createOscillator();
    source.type = type;
    source.frequency.value = frequency;
    source.connect(output);
    return source;
  }

  function start() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        context = new Audio();
      } catch {
        return;
      }
      master = context.createGain();
      master.gain.value = mix.muted ? 0 : mix.volume * 0.56;
      master.connect(context.destination);
      effects = context.createGain();
      effects.gain.value = 0;
      effects.connect(master);
      humGain = context.createGain();
      humGain.gain.value = 0;
      humGain.connect(master);
      motorGain = context.createGain();
      motorGain.gain.value = 0;
      motorGain.connect(master);

      oscillator('sine', 59.6, humGain).start();
      const harmonics = context.createGain();
      harmonics.gain.value = 0.13;
      harmonics.connect(humGain);
      oscillator('triangle', 118.8, harmonics).start();
      motor = oscillator('triangle', 42, motorGain);
      motor.start();
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(frequency, target, seconds, volume, waveform = 'sine', delay = 0, pan = null) {
    if (!context || context.state === 'closed') return;
    const now = context.currentTime + delay;
    const envelope = context.createGain();
    envelope.gain.value = 0.0001;
    const stereo = pan === null ? null : context.createStereoPanner?.();
    if (stereo) {
      stereo.pan.value = pan;
      stereo.connect(effects);
    }
    envelope.connect(stereo ?? effects);
    const source = oscillator(waveform, frequency, envelope);
    source.frequency.setValueAtTime(frequency, now);
    source.frequency.exponentialRampToValueAtTime(target, now + seconds);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.055, seconds / 4));
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.start(now);
    source.stop(now + seconds + 0.025);
    source.onended = () => {
      source.disconnect();
      envelope.disconnect();
      stereo?.disconnect();
    };
  }

  return {
    start,
    setMix,
    atmosphere(active, traveling, direction, cleared) {
      if (!context) return;
      const now = context.currentTime;
      humGain.gain.setTargetAtTime(active ? 0.094 : 0, now, 0.085);
      motorGain.gain.setTargetAtTime(traveling ? 0.135 : 0, now, 0.105);
      effects.gain.setTargetAtTime(active || cleared ? 1 : 0, now, 0.038);
      if (traveling) motor.frequency.setTargetAtTime(direction === 'up' ? 54 : 38, now, 0.17);
    },
    press() { tone(268, 214, 0.11, 0.10, 'triangle'); },
    door(opening) { tone(opening ? 76 : 98, opening ? 116 : 66, 0.56, 0.105, 'triangle'); },
    arrival() { tone(680, 668, 0.31, 0.095, 'sine'); },
    footstep(pan) {
      if (mix.muted || mix.volume === 0) return;
      tone(101, 57, 0.17, 0.104, 'triangle', 0, pan);
      tone(337, 137, 0.081, 0.037, 'triangle', 0, pan);
    },
    phoneRing(pan) {
      if (mix.muted || mix.volume === 0) return;
      tone(452, 441, 0.22, 0.070, 'triangle', 0, pan);
      tone(690, 660, 0.18, 0.032, 'sine', 0.013, pan);
    },
    doorStrain(pan) {
      if (mix.muted || mix.volume === 0) return;
      tone(173, 141, 0.42, 0.059, 'triangle', 0, pan);
      tone(421, 289, 0.29, 0.026, 'triangle', 0.032, pan);
      tone(644, 517, 0.13, 0.014, 'sine', 0.086, pan);
    },
    fault() {
      tone(111, 62, 0.72, 0.14, 'triangle');
      tone(54, 48, 0.62, 0.054, 'sine');
    },
    escape() {
      tone(392, 392, 0.88, 0.10);
      tone(523, 523, 1.1, 0.063, 'sine', 0.21);
      tone(659, 659, 1.25, 0.039, 'sine', 0.38);
    },
  };
}
