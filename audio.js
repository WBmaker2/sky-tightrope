// 줄 위의 광대 — WebAudio 합성 엔진 (외부 음원 없음)
// 축제 장단(장구·북·징·꽹과리·가야금풍 멜로디) BGM + 균형·돌풍·획득 효과음

const MUSIC_BPM_MENU = 90;
const RUN_BASE_BPM = 104;

const MELODY = [
  [[0, 1, "G4"], [1, 1, "A4"], [2, 1, "C5"], [3, 0.5, "D5"], [3.5, 0.5, "E5"]],
  [[0, 1.5, "D5"], [1.5, 0.5, "C5"], [2, 2, "A4"]],
  [[0, 1, "C5"], [1, 0.5, "D5"], [1.5, 0.5, "E5"], [2, 1, "G5"], [3, 1, "E5"]],
  [[0, 1.5, "D5"], [1.5, 0.5, "C5"], [2, 2, "A4"]],
  [[0, 1, "E5"], [1, 0.5, "D5"], [1.5, 0.5, "C5"], [2, 1, "A4"], [3, 1, "C5"]],
  [[0, 1, "D5"], [1, 1, "E5"], [2, 0.5, "D5"], [2.5, 0.5, "C5"], [3, 1, "A4"]],
  [[0, 1, "C5"], [1, 0.5, "D5"], [1.5, 0.5, "E5"], [2, 1, "G5"], [3, 0.5, "E5"], [3.5, 0.5, "D5"]],
  [[0, 1.5, "C5"], [1.5, 0.5, "A4"], [2, 2, "G4"]],
];
const BASS_ROOTS = ["G2", "A2", "C3", "G2", "D3", "C3", "G2", "D3"];
const NOTE_HZ = {
  G2: 98.0, A2: 110.0, C3: 130.81, D3: 146.83, E3: 164.81,
  G4: 392.0, A4: 440.0, C5: 523.25, D5: 587.33, E5: 659.25,
  G5: 783.99, A5: 880.0, C6: 1046.5, D6: 1174.66, E6: 1318.51,
  G6: 1567.98, A6: 1760.0, C7: 2093.0,
};
const SPARKLE = ["E6", "G6", "A6", "C7"];

export function createAudioEngine() {
  let ac = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let bgmBus = null;
  let noiseBuf = null;
  let pumpTimer = null;
  let muted = false;
  const vols = { master: 0.9, music: 0.72, sfx: 0.95 };

  let musicOn = false;
  let musicTheme = "menu"; // "menu" | "run"
  let musicStage = 0;
  let nextBarTime = 0;
  let barIndex = 0;
  let wantRun = true;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number.isFinite(Number(v)) ? Number(v) : lo));

  function ensure() {
    if (ac) {
      wantRun = true;
      if (ac.state === "suspended") {
        try {
          const p = ac.resume();
          if (p && p.catch) p.catch(() => {});
        } catch {
          /* ignore */
        }
      }
      return ac;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
    } catch {
      ac = null;
      return null;
    }
    master = ac.createGain();
    master.gain.value = muted ? 0 : vols.master;
    master.connect(ac.destination);
    musicBus = ac.createGain();
    musicBus.gain.value = vols.music;
    musicBus.connect(master);
    sfxBus = ac.createGain();
    sfxBus.gain.value = vols.sfx;
    sfxBus.connect(master);
    pumpTimer = setInterval(pump, 90);
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }

  function noise() {
    if (!ac) return null;
    if (!noiseBuf) {
      const len = Math.floor(ac.sampleRate * 1.2);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      let seed = 12345;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        d[i] = (seed / 4294967296) * 2 - 1;
      }
    }
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    return src;
  }

  // -------------------------------------------------------------------------
  // 합성 악기
  // -------------------------------------------------------------------------
  function toneOn(bus, t, freq, dur, vol, type = "sine") {
    if (!ac || !bus) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, dur));
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + Math.max(0.08, dur) + 0.03);
  }
  function noiseOn(bus, t, dur, vol, type, f0, f1, q = 1.0) {
    if (!ac || !bus) return;
    const src = noise();
    if (!src) return;
    const filt = ac.createBiquadFilter();
    const g = ac.createGain();
    filt.type = type;
    filt.Q.value = q;
    filt.frequency.setValueAtTime(Math.max(30, f0), t);
    if (f1 && f1 !== f0) filt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + Math.max(0.02, dur));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.03, dur));
    src.connect(filt);
    filt.connect(g);
    g.connect(bus);
    src.start(t);
    src.stop(t + Math.max(0.04, dur) + 0.02);
  }
  function pitchDrop(bus, t, f0, f1, dur, vol, type = "sine") {
    if (!ac || !bus) return;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.08);
  }
  function pluckGayageum(bus, t, freq, durBeats, beat, vol) {
    if (!ac || !bus) return;
    const length = Math.max(0.28, durBeats * beat + 0.35);
    const o1 = ac.createOscillator();
    const o2 = ac.createOscillator();
    const g = ac.createGain();
    const g2 = ac.createGain();
    o1.type = "triangle";
    o2.type = "sine";
    o1.frequency.setValueAtTime(freq, t);
    o1.frequency.linearRampToValueAtTime(freq * 0.995, t + length);
    o2.frequency.setValueAtTime(freq * 2, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(vol * 0.42, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.linearRampToValueAtTime(vol * 0.24, t + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + length * 0.45);
    o1.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(bus);
    o1.start(t);
    o2.start(t);
    o1.stop(t + length + 0.05);
    o2.stop(t + length * 0.5 + 0.05);
  }
  function pluckBass(bus, t, freq, vol) {
    const o = ac.createOscillator();
    const g = ac.createGain();
    if (!ac || !bus) return;
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + 0.55);
  }
  function jangguK(bus, t, vol) {
    pitchDrop(bus, t, 118, 68, 0.13, vol, "sine");
    noiseOn(bus, t, 0.05, vol * 0.35, "lowpass", 420, 200, 0.7);
  }
  function jangguD(bus, t, vol) {
    pitchDrop(bus, t, 245, 150, 0.09, vol * 0.8, "triangle");
    noiseOn(bus, t, 0.045, vol * 0.55, "bandpass", 1100, 800, 0.8);
  }
  function buk(bus, t, vol) {
    pitchDrop(bus, t, 82, 48, 0.28, vol, "sine");
    noiseOn(bus, t, 0.09, vol * 0.3, "lowpass", 220, 120, 0.6);
  }
  function gong(bus, t, vol) {
    if (!ac || !bus) return;
    for (const [mul, amp, dur] of [[1, 1, 1.8], [1.51, 0.45, 1.3], [2.13, 0.3, 1.0]]) {
      toneOn(bus, t, 174 * mul, dur, vol * amp, "sine");
    }
    noiseOn(bus, t, 0.5, vol * 0.22, "bandpass", 1200, 700, 1.2);
  }
  function shaker(bus, t, vol) {
    noiseOn(bus, t, 0.035, vol, "highpass", 4200, 6000, 0.7);
  }
  function ggwaeng(bus, t, vol) {
    if (!ac || !bus) return;
    toneOn(bus, t, 980, 0.07, vol, "triangle");
    toneOn(bus, t, 1460, 0.055, vol * 0.55, "square");
    noiseOn(bus, t, 0.03, vol * 0.35, "bandpass", 2600, 2000, 1.1);
  }

  // -------------------------------------------------------------------------
  // BGM 스케줄러: 8마디 펜타토닉 축제 루프
  // -------------------------------------------------------------------------
  function scheduleBar(bus, bar, when, theme, bpm, stage) {
    const beat = 60 / bpm;
    const step = beat / 4;
    const b = ((bar % 8) + 8) % 8;
    const soft = theme === "menu";
    const energy = soft ? 0 : Math.min(4, Math.max(0, stage));
    const t = when;

    // 장구·북 기본 장단
    jangguK(bus, t, soft ? 0.07 : 0.115);
    buk(bus, t, soft ? 0.08 : 0.13);
    if (soft) {
      jangguD(bus, t + 8 * step, 0.045);
      jangguD(bus, t + 12 * step, 0.035);
    } else {
      for (const s of [4, 8, 12]) jangguD(bus, t + s * step, s === 8 ? 0.075 : 0.055);
      if (energy >= 1) jangguD(bus, t + 10 * step, 0.036);
      jangguD(bus, t + 14 * step, 0.042 + energy * 0.006);
      if (energy >= 2) jangguK(bus, t + 6 * step, 0.045);
      if (energy >= 3) jangguD(bus, t + 2 * step, 0.03);
    }
    // 셰이커
    for (let s = 0; s < 16; s += 2) {
      if (soft && s % 4 !== 0) continue;
      shaker(bus, t + s * step, (s % 4 === 2 ? 0.016 : 0.01) + energy * 0.0018);
    }
    // 꽹과리 포인트
    if (!soft) {
      for (const s of [2, 6, 10, 14]) {
        if (energy === 0 && s !== 6 && s !== 14) continue;
        ggwaeng(bus, t + s * step, 0.02 + energy * 0.004);
      }
    }
    // 징: 4마디마다 첫 박
    if (bar % 4 === 0) gong(bus, t, soft ? 0.045 : 0.06);

    // 베이스
    const root = NOTE_HZ[BASS_ROOTS[b]] || 98;
    pluckBass(bus, t, root, soft ? 0.1 : 0.135);
    pluckBass(bus, t + 8 * step, root * 1.5, soft ? 0.06 : 0.085);

    // 가야금풍 멜로디
    const mel = MELODY[b];
    for (const [startBeat, lenBeats, name] of mel) {
      const f = NOTE_HZ[name];
      if (!f) continue;
      pluckGayageum(bus, t + startBeat * beat, f, lenBeats, beat, soft ? 0.075 : 0.095);
      if (!soft && energy >= 3 && startBeat === 0) pluckGayageum(bus, t + 8 * step, f * 0.5, 0.5, beat, 0.04);
    }
  }

  function pump() {
    if (!ac || !musicOn || !bgmBus) return;
    const horizon = ac.currentTime + 1.05;
    const bpm = musicTheme === "menu" ? MUSIC_BPM_MENU : RUN_BASE_BPM + Math.min(4, musicStage) * 4;
    const barLen = (60 / bpm) * 4;
    let guard = 0;
    if (nextBarTime < ac.currentTime - 0.25) {
      nextBarTime = ac.currentTime + 0.08;
      barIndex = 0;
    }
    while (nextBarTime < horizon && guard++ < 6) {
      try {
        scheduleBar(bgmBus, barIndex, nextBarTime, musicTheme, bpm, musicStage);
      } catch {
        /* 예약 실패가 게임 진행을 막지 않음 */
      }
      barIndex++;
      nextBarTime += barLen;
    }
  }

  function fadeBus(bus, fade = 0.12) {
    if (!ac || !bus) return;
    try {
      bus.gain.cancelScheduledValues(ac.currentTime);
      bus.gain.setTargetAtTime(0.0001, ac.currentTime, fade);
    } catch {
      /* ignore */
    }
    setTimeout(() => {
      try {
        bus.disconnect();
      } catch {
        /* ignore */
      }
    }, 900);
  }

  function newBgmBus(gain) {
    if (bgmBus) fadeBus(bgmBus, 0.1);
    bgmBus = ac.createGain();
    bgmBus.gain.value = gain;
    bgmBus.connect(musicBus);
  }

  function startMenu() {
    if (!ensure()) return;
    musicOn = true;
    musicTheme = "menu";
    musicStage = 0;
    newBgmBus(0.9);
    barIndex = 0;
    nextBarTime = ac.currentTime + 0.16;
    pump();
  }
  function startRun(mode, stageIndex = 0) {
    if (!ensure()) return;
    musicOn = true;
    musicTheme = "run";
    musicStage = mode === "stage" ? stageIndex : mode === "daily" ? 2 : mode === "relay" ? 1 : 0;
    newBgmBus(0.92);
    barIndex = 0;
    nextBarTime = ac.currentTime + 0.14;
    pump();
  }
  function stopMusic() {
    musicOn = false;
    if (bgmBus) {
      fadeBus(bgmBus, 0.1);
      bgmBus = null;
    }
  }
  // -------------------------------------------------------------------------
  // 효과음
  // -------------------------------------------------------------------------
  const sfx = {
    click() {
      if (!ac) return;
      const t = ac.currentTime + 0.002;
      toneOn(sfxBus, t, 660, 0.07, 0.09, "triangle");
      toneOn(sfxBus, t, 990, 0.05, 0.05, "sine");
    },
    start() {
      if (!ac) return;
      const t = ac.currentTime + 0.01;
      jangguK(sfxBus, t, 0.15);
      jangguD(sfxBus, t + 0.11, 0.075);
      jangguD(sfxBus, t + 0.2, 0.075);
      buk(sfxBus, t + 0.3, 0.14);
      pluckGayageum(sfxBus, t + 0.3, NOTE_HZ.G5, 1, 0.25, 0.1);
      pluckGayageum(sfxBus, t + 0.42, NOTE_HZ.C6, 1, 0.25, 0.09);
    },
    pouch(count = 1) {
      if (!ac) return;
      const t = ac.currentTime + 0.005;
      const f = NOTE_HZ[SPARKLE[Math.min(SPARKLE.length - 1, Math.max(0, count - 1) % SPARKLE.length)]];
      pluckGayageum(sfxBus, t, f, 0.4, 0.2, 0.16);
      toneOn(sfxBus, t + 0.09, f * 1.5, 0.22, 0.08, "sine");
      noiseOn(sfxBus, t, 0.06, 0.035, "highpass", 5200, 6400, 0.8);
    },
    fanPickup(overcharge = false) {
      if (!ac) return;
      const t = ac.currentTime + 0.005;
      noiseOn(sfxBus, t, 0.18, 0.07, "bandpass", 700, 1900, 1.4);
      pluckGayageum(sfxBus, t + 0.03, NOTE_HZ.G5, 0.5, 0.2, 0.12);
      if (overcharge) pluckGayageum(sfxBus, t + 0.14, NOTE_HZ.C6, 0.5, 0.2, 0.12);
    },
    fanBoost() {
      if (!ac) return;
      const t = ac.currentTime + 0.003;
      noiseOn(sfxBus, t, 0.34, 0.2, "bandpass", 480, 2100, 1.5);
      noiseOn(sfxBus, t + 0.05, 0.22, 0.11, "highpass", 2500, 4200, 0.9);
      pitchDrop(sfxBus, t, 300, 620, 0.18, 0.07, "triangle");
    },
    gustWarn() {
      if (!ac) return;
      const t = ac.currentTime + 0.005;
      buk(sfxBus, t, 0.12);
      toneOn(sfxBus, t + 0.16, 440, 0.16, 0.07, "triangle");
      toneOn(sfxBus, t + 0.27, 392, 0.22, 0.08, "triangle");
    },
    gustStart(dir = 1) {
      if (!ac) return;
      const t = ac.currentTime + 0.005;
      noiseOn(sfxBus, t, 0.95, 0.18, "bandpass", dir > 0 ? 420 : 760, dir > 0 ? 980 : 320, 1.2);
      pitchDrop(sfxBus, t, 95, 62, 0.35, 0.12, "sine");
    },
    miss() {
      if (!ac) return;
      pitchDrop(sfxBus, ac.currentTime + 0.004, 240, 170, 0.14, 0.055, "triangle");
    },
    fall() {
      if (!ac) return;
      const t = ac.currentTime + 0.004;
      pitchDrop(sfxBus, t, 560, 130, 0.5, 0.12, "triangle");
      pitchDrop(sfxBus, t + 0.3, 150, 60, 0.22, 0.16, "sine");
      noiseOn(sfxBus, t + 0.3, 0.12, 0.1, "lowpass", 320, 180, 0.7);
    },
    respawn() {
      if (!ac) return;
      const t = ac.currentTime + 0.005;
      pluckGayageum(sfxBus, t, NOTE_HZ.G5, 0.4, 0.2, 0.11);
      pluckGayageum(sfxBus, t + 0.11, NOTE_HZ.C6, 0.5, 0.2, 0.1);
    },
    star(i = 0) {
      if (!ac) return;
      const t = ac.currentTime + 0.005;
      const f = [NOTE_HZ.E6, NOTE_HZ.G6, NOTE_HZ.C7][Math.max(0, Math.min(2, i))] || NOTE_HZ.E6;
      pluckGayageum(sfxBus, t, f, 0.6, 0.25, 0.16);
      toneOn(sfxBus, t, f * 2, 0.25, 0.05, "sine");
    },
    clear() {
      if (!ac) return;
      const t = ac.currentTime + 0.01;
      const seq = ["G5", "C6", "D6", "G6"];
      seq.forEach((n, i) => pluckGayageum(sfxBus, t + i * 0.11, NOTE_HZ[n], 0.7, 0.25, 0.15));
      buk(sfxBus, t + 0.43, 0.17);
      jangguD(sfxBus, t + 0.43, 0.08);
      gong(sfxBus, t + 0.44, 0.07);
    },
    fail() {
      if (!ac) return;
      const t = ac.currentTime + 0.01;
      buk(sfxBus, t, 0.16);
      pluckGayageum(sfxBus, t + 0.08, NOTE_HZ.E5, 0.7, 0.3, 0.11);
      pluckGayageum(sfxBus, t + 0.3, NOTE_HZ.E5 * 0.84, 0.9, 0.3, 0.1);
    },
    pause() {
      if (!ac) return;
      toneOn(sfxBus, ac.currentTime + 0.005, 520, 0.09, 0.07, "sine");
      toneOn(sfxBus, ac.currentTime + 0.08, 390, 0.11, 0.06, "sine");
    },
    creak() {
      // 위험 구간에서 줄이 삐걱거리는 소리 (낮은 톱니 + 좁은 대역 소음)
      if (!ac) return;
      const t = ac.currentTime + 0.004;
      pitchDrop(sfxBus, t, 190, 128, 0.22, 0.045, "sawtooth");
      pitchDrop(sfxBus, t + 0.07, 150, 104, 0.2, 0.035, "triangle");
      noiseOn(sfxBus, t, 0.16, 0.03, "bandpass", 520, 380, 3.2);
    },
    heart() {
      // 아슬아슬할 때 두근거림 (쿵-쿵)
      if (!ac) return;
      const t = ac.currentTime + 0.004;
      for (const [dt, f0, f1, v] of [[0, 78, 46, 0.17], [0.15, 66, 40, 0.12]]) {
        pitchDrop(sfxBus, t + dt, f0, f1, 0.13, v, "sine");
        noiseOn(sfxBus, t + dt, 0.07, v * 0.35, "lowpass", 160, 90, 0.7);
      }
    },
    resume() {
      if (!ac) return;
      toneOn(sfxBus, ac.currentTime + 0.005, 392, 0.09, 0.07, "sine");
      toneOn(sfxBus, ac.currentTime + 0.08, 523, 0.12, 0.07, "sine");
    },
  };

  function play(name, ...args) {
    if (!ac) return;
    try {
      const fn = sfx[name];
      if (fn) fn(...args);
    } catch {
      /* 효과음 실패는 무시 */
    }
  }

  function setMuted(next) {
    muted = !!next;
    if (ac && master) {
      try {
        master.gain.setTargetAtTime(muted ? 0 : vols.master, ac.currentTime, 0.03);
      } catch {
        /* ignore */
      }
    }
  }
  function isMuted() {
    return muted;
  }
  function toggleMuted() {
    setMuted(!muted);
    return muted;
  }
  function setVolumes(next = {}) {
    if (next.master !== undefined) vols.master = clamp(next.master, 0, 1);
    if (next.music !== undefined) vols.music = clamp(next.music, 0, 1);
    if (next.sfx !== undefined) vols.sfx = clamp(next.sfx, 0, 1);
    if (!ac) return;
    try {
      master.gain.setTargetAtTime(muted ? 0 : vols.master, ac.currentTime, 0.03);
      musicBus.gain.setTargetAtTime(vols.music, ac.currentTime, 0.03);
      sfxBus.gain.setTargetAtTime(vols.sfx, ac.currentTime, 0.03);
    } catch {
      /* ignore */
    }
  }
  function getVolumes() {
    return { ...vols };
  }
  function suspendAudio() {
    wantRun = false;
    if (ac && ac.state === "running") {
      try {
        const p = ac.suspend();
        if (p && p.then) {
          p.then(() => {
            // 아주 빠르게 일시정지→재개한 경우: suspend가 끝난 뒤 원하는 상태로 되돌림
            if (wantRun) {
              try {
                const q = ac.resume();
                if (q && q.catch) q.catch(() => {});
              } catch {
                /* ignore */
              }
            }
          }).catch(() => {});
        }
      } catch {
        /* ignore */
      }
    }
  }
  function resumeAudio() {
    wantRun = true;
    if (!ac) return;
    try {
      const p = ac.resume();
      if (p && p.catch) p.catch(() => {});
    } catch {
      /* ignore */
    }
  }

  function isSupported() {
    return !!(typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext));
  }

  return {
    ensure,
    isSupported,
    startMenu,
    startRun,
    stopMusic,
    play,
    setMuted,
    isMuted,
    toggleMuted,
    setVolumes,
    getVolumes,
    suspendAudio,
    resumeAudio,
    debugState: () => ({
      supported: isSupported(),
      created: !!ac,
      state: ac ? ac.state : "none",
      muted,
      musicOn,
      theme: musicTheme,
      stage: musicStage,
      masterVol: vols.master,
      musicVol: vols.music,
      sfxVol: vols.sfx,
      ctxTime: ac ? Math.round(ac.currentTime * 100) / 100 : 0,
    }),
  };
}
