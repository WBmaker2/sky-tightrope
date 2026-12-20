// 줄 위의 광대 — 하늘 줄타기 (Sky Tightrope)
// 한 손(← → / Space 또는 화면 버튼)으로 균형을 잡고 축제의 줄을 끝까지 걷는 물리 밸런스 아케이드.
// Canvas 2D + WebAudio + 순수 시뮬레이션 엔진(engine.js). 외부 이미지·사운드 파일 없음.

import {
  STAGES,
  STAGE_THEMES,
  titleForStars,
  isStageUnlocked,
  totalStarsFromSave,
  MAX_STARS,
  makeChallengeStage,
} from "./stages.js";
import {
  PHYS,
  clamp,
  dailyKey,
  dailySeed,
  dailyModifier,
  weeklyKey,
  weeklySeed,
  createRun,
  advance,
  useFan,
  evaluateStage,
  scoreOf,
  insertTop,
  drainEvents,
  randomSeed,
} from "./engine.js";
import { createAudioEngine } from "./audio.js";
import {
  STORE_KEY,
  MUTE_KEY,
  DEFAULT_BINDS,
  PRACTICE_SPEEDS,
  SENSITIVITY,
  readStore,
  writeStore,
  defaultSave,
  sanitizeSave,
  validBindCode,
  resetRecordsPart,
  addHistory,
  updateDailyStreak,
  updateFallBucket,
  hotFallBucket,
  buildRecordsCsv,
  buildBackup,
  parseSave,
  parseBackup,
  formatWhen,
  fileStamp,
} from "./save.js";
import { FAN_SKINS, skinById, skinUnlocked } from "./cosmetics.js";
import { ACHIEVEMENTS, achievementById, achievementCount, evaluateAchievements } from "./achievements.js";
import { createFxSystem } from "./fx.js";
import { renderShareCard } from "./sharecard.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

const ui = {
  titleScreen: $("title-screen"),
  titleRankTitle: $("title-rank-title"),
  titleStarCount: $("title-star-count"),
  titleBest: $("title-best"),
  titleBestSub: $("title-best-sub"),
  playStagesBtn: $("play-stages-btn"),
  modeEndlessBtn: $("mode-endless-btn"),
  modeDailyBtn: $("mode-daily-btn"),
  dailySub: $("daily-sub"),
  modeRelayBtn: $("mode-relay-btn"),
  recordsBtn: $("records-btn"),
  helpBtn: $("help-btn"),
  settingsBtn: $("settings-btn"),
  updatesBtn: $("updates-btn"),

  stageScreen: $("stage-screen"),
  stageList: $("stage-list"),
  stageDetail: $("stage-detail"),
  stageStartBtn: $("stage-start-btn"),
  stageStartLabel: $("stage-start-label"),
  stageHomeBtn: $("stage-home-btn"),

  pauseScreen: $("pause-screen"),
  pauseDesc: $("pause-desc"),
  resumeBtn: $("resume-btn"),
  restartPauseBtn: $("restart-pause-btn"),
  pauseExitBtn: $("pause-exit-btn"),

  resultsScreen: $("results-screen"),
  resultsPanel: $("results-panel"),
  resultsEyebrow: $("results-eyebrow"),
  resultsTitle: $("results-title"),
  resultsSub: $("results-sub"),
  resultStars: $("result-stars"),
  resultsBadges: $("results-badges"),
  resultsScoreLabel: $("results-score-label"),
  resultsScore: $("results-score"),
  resultsStats: $("results-stats"),
  resultsObjectives: $("results-objectives"),
  resultsExtra: $("results-extra"),
  resultsNote: $("results-note"),
  resultsPrimary: $("results-primary"),
  resultsPrimaryLabel: $("results-primary-label"),
  resultsPrimarySub: $("results-primary-sub"),
  resultsSecondary: $("results-secondary"),
  resultsExtraBtn: $("results-extra-btn"),
  resultsHome: $("results-home"),
  resultsKeyhint: $("results-keyhint"),

  helpScreen: $("help-screen"),
  helpCloseBtn: $("help-close-btn"),
  recordsScreen: $("records-screen"),
  recordsBody: $("records-body"),
  recordsCloseBtn: $("records-close-btn"),
  settingsScreen: $("settings-screen"),
  volMaster: $("vol-master"),
  volMasterVal: $("vol-master-val"),
  volMusic: $("vol-music"),
  volMusicVal: $("vol-music-val"),
  volSfx: $("vol-sfx"),
  volSfxVal: $("vol-sfx-val"),
  settingsMuteBtn: $("settings-mute-btn"),
  resetRecordsBtn: $("reset-records-btn"),
  settingsStatus: $("settings-status"),
  audioSupportNote: $("audio-support-note"),
  settingsCloseBtn: $("settings-close-btn"),
  updatesScreen: $("updates-screen"),
  updatesCloseBtn: $("updates-close-btn"),
  shellMuteBtn: $("shell-mute-btn"),
  shellIconSoundOn: $("shell-icon-sound-on"),
  shellIconSoundOff: $("shell-icon-sound-off"),
  cueCaption: $("cue-caption"),
  toastRegion: $("toast-region"),
  hudMirror: $("hud-mirror"),
  welcomeScreen: $("welcome-screen"),
  welcomeTutorialBtn: $("welcome-tutorial-btn"),
  welcomeSkipBtn: $("welcome-skip-btn"),
  tutorialScreen: $("tutorial-screen"),
  tutorialCard: $("tutorial-card"),
  tutorialStepLabel: $("tutorial-step-label"),
  tutorialDots: $("tutorial-dots"),
  tutorialTitle: $("tutorial-title"),
  tutorialText: $("tutorial-text"),
  tutorialPrimaryBtn: $("tutorial-primary-btn"),
  tutorialSkipBtn: $("tutorial-skip-btn"),
  modeWeeklyBtn: $("mode-weekly-btn"),
  weeklySub: $("weekly-sub"),
  modeCoopBtn: $("mode-coop-btn"),
  modePracticeBtn: $("mode-practice-btn"),
  skinsBtn: $("skins-btn"),
  stageModeBtns: $("stage-mode-btns"),
  stageAssistBtn: $("stage-assist-btn"),
  resultsShareBtn: $("results-share-btn"),
  helpTutorialBtn: $("help-tutorial-btn"),
  recordsStatus: $("records-status"),
  recordsExportCsvBtn: $("records-export-csv-btn"),
  recordsExportJsonBtn: $("records-export-json-btn"),
  recordsImportJson: $("records-import-json"),
  bindLeftBtn: $("bind-left-btn"),
  bindFanBtn: $("bind-fan-btn"),
  bindRightBtn: $("bind-right-btn"),
  bindResetBtn: $("bind-reset-btn"),
  bindStatus: $("bind-status"),
  sensitivityBtns: $("sensitivity-btns"),
  toggleAssist: $("toggle-assist"),
  toggleHaptics: $("toggle-haptics"),
  toggleCaptions: $("toggle-captions"),
  textSizeBtns: $("textsize-btns"),
  contrastBtns: $("contrast-btns"),
  toggleFxShake: $("toggle-fx-shake"),
  toggleFxAmbient: $("toggle-fx-ambient"),
  toggleFxParticles: $("toggle-fx-particles"),
  exportCsvBtn: $("export-csv-btn"),
  exportJsonBtn: $("export-json-btn"),
  importJsonFile: $("import-json-file"),
  recordIoStatus: $("record-io-status"),
  practiceScreen: $("practice-screen"),
  practiceTheme: $("practice-theme"),
  practiceSpeedBtns: $("practice-speed-btns"),
  practiceWindBtns: $("practice-wind-btns"),
  practiceBiasBtns: $("practice-bias-btns"),
  practiceItemsBtns: $("practice-items-btns"),
  trackName: $("track-name"),
  trackSaveBtn: $("track-save-btn"),
  trackList: $("track-list"),
  trackExportBtn: $("track-export-btn"),
  trackImportFile: $("track-import-file"),
  trackStatus: $("track-status"),
  trackCount: $("track-count"),
  practiceStartBtn: $("practice-start-btn"),
  practiceCloseBtn: $("practice-close-btn"),
  skinsScreen: $("skins-screen"),
  skinsList: $("skins-list"),
  skinsStatus: $("skins-status"),
  skinsCloseBtn: $("skins-close-btn"),
  btnLeftKey: $("btn-left-key"),
  btnFanKey: $("btn-fan-key"),
  btnRightKey: $("btn-right-key"),

  playUi: $("play-ui"),
  playMuteBtn: $("play-mute-btn"),
  playPauseBtn: $("play-pause-btn"),
  iconSoundOn: $("icon-sound-on"),
  iconSoundOff: $("icon-sound-off"),
  btnLeft: $("btn-left"),
  btnFan: $("btn-fan"),
  btnFanCount: $("btn-fan-count"),
  btnRight: $("btn-right"),
  live: $("live-region"),
};
const starEls = [...ui.resultStars.querySelectorAll(".star-icon")];

const FONT = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", system-ui, sans-serif';

let prefersReducedMotion = false;
try {
  prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
} catch {
  /* ignore */
}

const mod = (a, n) => ((a % n) + n) % n;
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString("ko-KR");
const rnd = (a, b) => a + Math.random() * (b - a);
const nowSec = () => performance.now() / 1000;

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function hexA(hex, alpha) {
  const s = String(hex || "#000000");
  if (!s.startsWith("#") || (s.length !== 7 && s.length !== 4)) return s;
  let r;
  let g;
  let b;
  if (s.length === 4) {
    r = parseInt(s[1] + s[1], 16);
    g = parseInt(s[2] + s[2], 16);
    b = parseInt(s[3] + s[3], 16);
  } else {
    r = parseInt(s.slice(1, 3), 16);
    g = parseInt(s.slice(3, 5), 16);
    b = parseInt(s.slice(5, 7), 16);
  }
  return `rgba(${r},${g},${b},${alpha})`;
}
function shade(hex, amt) {
  const s = String(hex || "#000000");
  if (!s.startsWith("#") || s.length !== 7) return s;
  const f = (i) => clamp(Math.round(parseInt(s.slice(i, i + 2), 16) + amt), 0, 255);
  return `rgb(${f(1)},${f(3)},${f(5)})`;
}

// ---------------------------------------------------------------------------
// 저장 (save.js 모듈 사용)
// ---------------------------------------------------------------------------
let save = (() => {
  try {
    return parseSave(readStore(STORE_KEY, "null")) || defaultSave();
  } catch {
    return defaultSave();
  }
})();
function saveNow() {
  writeStore(STORE_KEY, JSON.stringify(save));
}
function stageRecord(stageId) {
  return save.stages[stageId] || null;
}
function currentDailyBest(date = dailyKey()) {
  return save.bestDaily && save.bestDaily.date === date ? save.bestDaily : null;
}
function currentDailyTop(date = dailyKey()) {
  return save.dailyTop && save.dailyTop.date === date && Array.isArray(save.dailyTop.entries) ? save.dailyTop.entries : [];
}
function currentWeeklyBest(week = weeklyKey()) {
  return save.weeklyBest && save.weeklyBest.week === week ? save.weeklyBest : null;
}
function currentWeeklyTop(week = weeklyKey()) {
  return save.weeklyTop && save.weeklyTop.week === week && Array.isArray(save.weeklyTop.entries) ? save.weeklyTop.entries : [];
}
function totalStars() {
  return totalStarsFromSave(save);
}
function highestUnlockedStage() {
  let idx = 0;
  for (let i = 0; i < STAGES.length; i++) if (isStageUnlocked(save, i)) idx = i;
  return idx;
}
function currentSkin() {
  return skinById(save.settings.fanSkin);
}
function fxShakeOn() {
  return !!save.settings.fx.shake && !prefersReducedMotion;
}
function fxAmbientOn() {
  return !!save.settings.fx.ambient && !prefersReducedMotion;
}
function fxParticlesOn() {
  return !!save.settings.fx.particles && !prefersReducedMotion;
}
function applyAccessibility() {
  document.body.classList.toggle("text-large", save.settings.textSize === "large");
  document.body.classList.toggle("contrast-high", save.settings.contrast === "high");
}

// ---------------------------------------------------------------------------
// 오디오
// ---------------------------------------------------------------------------
const engine = createAudioEngine();
engine.setMuted(readStore(MUTE_KEY, "0") === "1");
function applyVolumes() {
  const v = save.settings.volumes;
  engine.setVolumes({ master: v.master / 100, music: v.music / 100, sfx: v.sfx / 100 });
}
applyVolumes();
function applyAudioSupportUI() {
  const ok = engine.isSupported();
  if (ui.audioSupportNote) ui.audioSupportNote.hidden = ok;
  for (const el of [ui.volMaster, ui.volMusic, ui.volSfx, ui.settingsMuteBtn, ui.playMuteBtn, ui.shellMuteBtn]) {
    if (!el) continue;
    if (!ok) {
      el.disabled = true;
      el.title = "이 브라우저는 소리를 지원하지 않아요";
    }
  }
  if (!ok) {
    for (const el of [ui.iconSoundOn, ui.iconSoundOff, ui.shellIconSoundOn, ui.shellIconSoundOff]) {
      if (el) el.hidden = true;
    }
  }
  return ok;
}
function canPlayAudio() {
  if (engine.isSupported()) return true;
  if (!audioWarned) {
    audioWarned = true;
    announce("이 브라우저는 소리를 지원하지 않아 소리 없이 진행돼요. 게임은 그대로 즐길 수 있어요.", { force: true });
  }
  return false;
}
function syncMuteUI() {
  const m = engine.isMuted();
  ui.playMuteBtn.setAttribute("aria-pressed", String(m));
  ui.playMuteBtn.setAttribute("aria-label", m ? "소리 켜기" : "소리 끄기");
  ui.iconSoundOn.hidden = m;
  ui.iconSoundOff.hidden = !m;
  if (ui.shellMuteBtn) {
    ui.shellMuteBtn.setAttribute("aria-pressed", String(m));
    ui.shellMuteBtn.setAttribute("aria-label", m ? "소리 켜기" : "소리 끄기");
    ui.shellIconSoundOn.hidden = m;
    ui.shellIconSoundOff.hidden = !m;
  }
  if (ui.settingsMuteBtn) {
    ui.settingsMuteBtn.setAttribute("aria-pressed", String(m));
    ui.settingsMuteBtn.textContent = m ? "소리 켜기" : "소리 끄기";
  }
  const ae = document.activeElement;
  if (ae === ui.playMuteBtn) ui.live.textContent = m ? "소리를 껐어요." : "소리를 켰어요.";
}
function toggleMute() {
  if (!engine.isSupported()) {
    canPlayAudio();
    return;
  }
  engine.ensure();
  engine.toggleMuted();
  writeStore(MUTE_KEY, engine.isMuted() ? "1" : "0");
  syncMuteUI();
  ui.live.textContent = engine.isMuted() ? "소리를 껐어요." : "소리를 켰어요.";
}

// ---------------------------------------------------------------------------
// 상태
// ---------------------------------------------------------------------------
let W = 0;
let H = 0;
let DPR = 1;
let T = 0; // 시각 연출용 누적 시간(초)
let lastTs = performance.now();
let scene = "title"; // title | stages | playing | paused | results
let modal = null; // null | help | records | settings | updates
let modalReturn = null;
let stageIndex = 0;
let run = null;
let results = null;
let relaySession = null; // { seed, leg, p1 }
let guardPushed = false;
let acc = 0;
let endTimer = 0;
let coach = null; // { text, until }
let autoOpts = null;
let resetArmTimer = null;
let bindCapture = null;
let activeBinds = { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], fan: ["Space"] };
let tutorial = null; // { active, step, flag, pouchTarget, gust, ... }
let tutorialReturn = "stages";
let ghost = null; // { run, trace, idx, step, lastU }
let recTrace = [];
let recLast = 0;
let recStep = 0;
let stageMode = "normal"; // normal | challenge
let resultAt = 0;
let shareBusy = false;
let cueTimer = null;
let liveState = { last: 0, pending: null, timer: null };
let recordsArm = { key: null, timer: null };
let lastMirrorAt = 0;
let perf = { avg: 16, slowFrames: 0, low: false };
let renderScale = 1;
let gamepadState = { connected: false, left: false, right: false, prev: {} };
const fx = createFxSystem();

const keys = { left: false, right: false };
const leftPointers = new Set();
const rightPointers = new Set();
const canvasPointers = new Map(); // pointerId -> dir

const layout = {
  W: 0,
  H: 0,
  short: false,
  phone: false,
  hudStrip: { x: 12, y: 12, w: 300, h: 56 },
  meter: { x: 12, y: 76, w: 300, h: 40 },
  hudBottom: 120,
  ctrlH: 92,
  ropeY: 500,
  anchorX: 500,
  pxPerMeter: 13,
  walkerH: 112,
  groundY: 680,
  horizonY: 590,
};

function computeLayout() {
  W = Math.max(320, window.innerWidth);
  H = Math.max(320, window.innerHeight);
  const short = W > H && H < 560;
  const phone = W < 560;
  const topReserve = 104 + 12;
  const stripW = clamp(W - 12 - topReserve - 8, 240, 640);
  const stripH = short ? 48 : phone ? 52 : 58;
  const stripX = 12;
  const stripY = short ? 8 : 12;
  const meterW = clamp(W - 24, 240, 430);
  const meterX = 12;
  const meterY = stripY + stripH + (short ? 5 : 8);
  const meterH = short ? 32 : 40;
  const ctrlH = short ? 64 : phone ? 98 : 94;
  const hudBottom = meterY + meterH;
  const playTop = hudBottom + 8;
  const playBottom = H - ctrlH - 4;
  const ropeY = playTop + Math.max(110, playBottom - playTop) * (short ? 0.64 : 0.69);
  const anchorX = W * (short ? 0.44 : phone ? 0.45 : 0.43);
  const groundY = H - ctrlH - (short ? 8 : 20);
  const horizonY = groundY - (short ? 52 : phone ? 78 : 96);
  layout.W = W;
  layout.H = H;
  layout.short = short;
  layout.phone = phone;
  layout.hudStrip = { x: stripX, y: stripY, w: stripW, h: stripH };
  layout.meter = { x: meterX, y: meterY, w: meterW, h: meterH };
  layout.hudBottom = hudBottom;
  layout.ctrlH = ctrlH;
  layout.ropeY = ropeY;
  layout.anchorX = anchorX;
  layout.pxPerMeter = clamp(W / 68, 8, 16);
  layout.walkerH = 112 * clamp(W / 820, 0.78, 1.08) * (short ? 0.8 : 1);
  layout.groundY = groundY;
  layout.horizonY = horizonY;
}

function resize() {
  DPR = Math.max(0.65, Math.min(window.devicePixelRatio || 1, 2) * renderScale);
  W = Math.max(320, window.innerWidth);
  H = Math.max(320, window.innerHeight);
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  computeLayout();
}

function blurActive() {
  const el = document.activeElement;
  if (el && el.tagName === "BUTTON" && typeof el.blur === "function") el.blur();
}
function focusLater(el, check) {
  setTimeout(() => {
    if (check && !check()) return;
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
  }, 40);
}
function isSecondaryFocused(primary) {
  const el = document.activeElement;
  return !!el && el.tagName === "BUTTON" && el !== primary;
}
function bindKeyLabel(code) {
  const map = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓", Space: "Space", KeyA: "A", KeyD: "D" };
  if (map[code]) return map[code];
  if (code.startsWith("Key")) return code.slice(3);
  if (code.startsWith("Digit")) return code.slice(5);
  if (code.startsWith("Numpad")) return "N" + code.slice(6);
  if (code.startsWith("Arrow")) return { Left: "←", Right: "→", Up: "↑", Down: "↓" }[code.slice(5)] || code.slice(5);
  return code.slice(0, 5);
}
function bindDisplay(action, compact = false) {
  const arr = (activeBinds && activeBinds[action]) || DEFAULT_BINDS[action] || [];
  const labels = arr.map(bindKeyLabel);
  return compact ? labels.join("/") : labels.join(" · ");
}
function loadBinds() {
  activeBinds = save.settings.binds || sanitizeBindsLocal(DEFAULT_BINDS);
}
function sanitizeBindsLocal(b) {
  if (!b || typeof b !== "object") return { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], fan: ["Space"] };
  return b;
}
function eventMatchesBind(e, action) {
  return !!activeBinds[action] && activeBinds[action].includes(e.code);
}
function syncBindHints() {
  document.querySelectorAll("[data-bindhint]").forEach((el) => {
    const act = el.dataset.bindhint;
    if (act && activeBinds[act]) el.textContent = bindDisplay(act, el.classList.contains("kbd"));
  });
  if (ui.btnLeftKey) ui.btnLeftKey.textContent = bindDisplay("left", true);
  if (ui.btnRightKey) ui.btnRightKey.textContent = bindDisplay("right", true);
  if (ui.btnFanKey) ui.btnFanKey.textContent = bindDisplay("fan", true);
  if (ui.bindLeftBtn) ui.bindLeftBtn.querySelector("strong").textContent = bindDisplay("left", true);
  if (ui.bindRightBtn) ui.bindRightBtn.querySelector("strong").textContent = bindDisplay("right", true);
  if (ui.bindFanBtn) ui.bindFanBtn.querySelector("strong").textContent = bindDisplay("fan", true);
}
function formatHint(text) {
  return String(text)
    .replace(/\{LEFT\}/g, bindDisplay("left"))
    .replace(/\{RIGHT\}/g, bindDisplay("right"))
    .replace(/\{FAN\}/g, bindDisplay("fan"));
}
function applyAccessibilityClasses() {
  applyAccessibility();
}
function haptic(pattern) {
  if (!save.settings.haptics) return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(pattern);
  } catch {
    /* ignore */
  }
}
function announce(text, opts = {}) {
  const now = performance.now();
  if (opts.force) {
    if (liveState.timer) clearTimeout(liveState.timer);
    liveState.timer = null;
    liveState.pending = null;
    liveState.last = now;
    ui.live.textContent = text;
    return;
  }
  const wait = 300 - (now - liveState.last);
  if (wait <= 0) {
    if (liveState.timer) clearTimeout(liveState.timer);
    liveState.timer = null;
    liveState.pending = null;
    liveState.last = now;
    ui.live.textContent = text;
    return;
  }
  liveState.pending = text;
  if (!liveState.timer) {
    liveState.timer = setTimeout(() => {
      liveState.timer = null;
      liveState.last = performance.now();
      if (liveState.pending) {
        ui.live.textContent = liveState.pending;
        liveState.pending = null;
      }
    }, wait);
  }
}
function cueCaption(text) {
  if (!save.settings.captions || !ui.cueCaption) return;
  ui.cueCaption.hidden = false;
  ui.cueCaption.textContent = text;
  if (cueTimer) clearTimeout(cueTimer);
  cueTimer = setTimeout(() => {
    ui.cueCaption.hidden = true;
  }, 1500);
}
function showToast(html, ms = 3300) {
  if (!ui.toastRegion) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.innerHTML = html;
  ui.toastRegion.append(el);
  setTimeout(() => {
    el.classList.add("out");
    setTimeout(() => el.remove(), 340);
  }, ms);
  while (ui.toastRegion.children.length > 3) ui.toastRegion.firstElementChild.remove();
}
function toastAchievement(id) {
  const a = achievementById(id);
  if (!a) return;
  showToast(`<b>업적 달성!</b> ${escapeHtml(a.name)}`);
  announce(`업적 달성: ${a.name}`, { force: true });
  haptic([18, 30, 18]);
}
function downloadText(filename, text, mime) {
  try {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// 뒤로가기(history) 가드 · 화면 동기화
// ---------------------------------------------------------------------------
function pushGuard() {
  if (guardPushed) return;
  try {
    history.pushState({ skyTightrope: "guard" }, "");
    guardPushed = true;
  } catch {
    /* ignore */
  }
}
let guardDropPending = false;
let audioWarned = false;
let lastCreakAt = -9;
let lastHeartAt = -9;
let lastBalanceCapAt = -9;
function dropGuard() {
  if (!guardPushed) return;
  guardPushed = false;
  guardDropPending = true;
  try {
    history.back();
  } catch {
    guardDropPending = false;
  }
}
window.addEventListener("popstate", () => {
  if (guardDropPending) {
    guardDropPending = false;
    return;
  }
  if (!guardPushed) return;
  guardPushed = false;
  if (modal) closeModal();
  else if (scene === "playing") pauseGame();
  else if (scene === "paused") pauseExit();
  else if (scene === "results") resultsEscape();
  else if (scene === "stages") goTitle();
  if (scene !== "title" || modal) pushGuard();
  else ui.live.textContent = "처음 화면으로 돌아왔어요.";
});

function syncOverlays() {
  document.body.dataset.scene = scene;
  ui.titleScreen.hidden = !(scene === "title" && !modal);
  ui.stageScreen.hidden = scene !== "stages" || !!modal;
  ui.pauseScreen.hidden = scene !== "paused";
  ui.resultsScreen.hidden = scene !== "results" || !!modal;
  ui.playUi.hidden = scene !== "playing";
  ui.helpScreen.hidden = modal !== "help";
  ui.recordsScreen.hidden = modal !== "records";
  ui.settingsScreen.hidden = modal !== "settings";
  ui.updatesScreen.hidden = modal !== "updates";
  ui.welcomeScreen.hidden = modal !== "welcome";
  ui.practiceScreen.hidden = modal !== "practice";
  ui.skinsScreen.hidden = modal !== "skins";
  ui.tutorialScreen.hidden = !(tutorial && tutorial.active && scene === "playing");
  ui.shellMuteBtn.hidden = !((scene === "title" || scene === "stages") && !modal);
}

function updateTitleProgress() {
  const stars = totalStars();
  const tier = titleForStars(stars);
  ui.titleRankTitle.textContent = tier.name;
  ui.titleRankTitle.title = tier.desc;
  ui.titleStarCount.textContent = `★ ${stars} / ${MAX_STARS}`;
  const cleared = STAGES.filter((st) => stageRecord(st.id) && stageRecord(st.id).cleared).length;
  if (save.bestEndless) {
    ui.titleBest.textContent = `끝없는 줄 ${fmt(save.bestEndless.distance)}m · ${fmt(save.bestEndless.score)}점`;
  } else if (cleared > 0) {
    ui.titleBest.textContent = `무대 ${cleared}/${STAGES.length} 완주`;
  } else {
    ui.titleBest.textContent = "아직 기록이 없어요";
  }
  ui.titleBestSub.textContent = cleared > 0 ? `${tier.desc} · 무대 ${cleared}/${STAGES.length} 완주 · 업적 ${achievementCount(save)}/${ACHIEVEMENTS.length}` : "첫 줄에 올라가 볼까요?";
  const todayKey = dailyKey();
  const todayMod = dailyModifier(dailySeed(todayKey));
  const todayBest = currentDailyBest();
  ui.modeDailyBtn.title = `오늘의 바람: ${todayMod.name} — ${todayMod.desc}`;
  ui.dailySub.textContent = `오늘은 '${todayMod.name}'${todayBest ? ` · 최고 ${fmt(todayBest.score)}점` : ""}`;
  const wk = weeklyKey();
  const wkMod = dailyModifier(weeklySeed(wk));
  const wkBest = currentWeeklyBest();
  ui.modeWeeklyBtn.title = `주간 챌린지 ${wk}: ${wkMod.name} — ${wkMod.desc}`;
  ui.weeklySub.textContent = `${wk} · ${wkMod.name}${wkBest ? ` · 최고 ${fmt(wkBest.score)}점` : ""}`;
}

// ---------------------------------------------------------------------------
// 모달 (도움말 · 기록 · 설정 · 업데이트 · 웰컴 · 연습 · 꾸미기)
// ---------------------------------------------------------------------------
function openWelcome() {
  modal = "welcome";
  syncOverlays();
  focusLater(ui.welcomeTutorialBtn, () => modal === "welcome");
}
function skipWelcome() {
  save.settings.tutorialSeen = true;
  saveNow();
  modal = null;
  syncOverlays();
  focusLater(ui.playStagesBtn, () => scene === "title" && !modal);
}
function openModal(name) {
  if (modal) return;
  const ae = document.activeElement;
  const fallback =
    name === "records" ? ui.recordsBtn : name === "settings" ? ui.settingsBtn : name === "help" ? ui.helpBtn : name === "skins" ? ui.skinsBtn : name === "practice" ? ui.modePracticeBtn : ui.updatesBtn;
  modalReturn = ae && ae.tagName === "BUTTON" ? ae : fallback;
  modal = name;
  if (name === "settings") renderSettings();
  if (name === "records") {
    ui.recordsStatus.textContent = "";
    renderRecords();
  }
  if (name === "skins") renderSkins();
  if (name === "practice") renderPracticeModal();
  if (modalReturn && modalReturn.setAttribute) modalReturn.setAttribute("aria-expanded", "true");
  syncOverlays();
  const openedSec = modalSection();
  if (openedSec) openedSec.scrollTop = 0;
  const focusTarget =
    name === "help" ? ui.helpCloseBtn : name === "records" ? ui.recordsCloseBtn : name === "settings" ? ui.settingsCloseBtn : name === "skins" ? ui.skinsCloseBtn : name === "practice" ? ui.practiceStartBtn : ui.updatesCloseBtn;
  focusLater(focusTarget, () => modal === name);
}
function closeModal() {
  if (!modal) return;
  if (resetArmTimer) {
    clearTimeout(resetArmTimer);
    resetArmTimer = null;
  }
  if (bindCapture) {
    bindCapture = null;
    syncBindHints();
  }
  if (modal === "welcome") {
    save.settings.tutorialSeen = true;
    saveNow();
  }
  const back = modalReturn;
  if (back && back.setAttribute) back.setAttribute("aria-expanded", "false");
  modal = null;
  modalReturn = null;
  syncOverlays();
  if (back && typeof back.focus === "function") focusLater(back, () => !modal);
}

function disarmReset() {
  if (resetArmTimer) {
    clearTimeout(resetArmTimer);
    resetArmTimer = null;
  }
  ui.resetRecordsBtn.dataset.armed = "0";
  ui.resetRecordsBtn.textContent = "전체 기록 초기화";
}
function setSegPressed(container, attr, value) {
  if (!container) return;
  container.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(String(b.dataset[attr]) === String(value))));
}
function renderSettings() {
  const st = save.settings;
  const v = st.volumes;
  ui.volMaster.value = String(v.master);
  ui.volMasterVal.textContent = `${v.master}%`;
  ui.volMusic.value = String(v.music);
  ui.volMusicVal.textContent = `${v.music}%`;
  ui.volSfx.value = String(v.sfx);
  ui.volSfxVal.textContent = `${v.sfx}%`;
  // 키 설정
  syncBindHints();
  [ui.bindLeftBtn, ui.bindRightBtn, ui.bindFanBtn].forEach((btn) => btn.classList.remove("capturing"));
  const capBtn = bindCapture === "left" ? ui.bindLeftBtn : bindCapture === "right" ? ui.bindRightBtn : bindCapture === "fan" ? ui.bindFanBtn : null;
  if (capBtn) {
    capBtn.classList.add("capturing");
    capBtn.querySelector("strong").textContent = "키 입력…";
    ui.bindStatus.textContent = "새로 쓸 키를 누르세요. (Esc로 취소)";
  } else if (ui.bindStatus.textContent.includes("새로 쓸 키")) {
    ui.bindStatus.textContent = "";
  }
  setSegPressed(ui.sensitivityBtns, "sens", st.sensitivity);
  setSegPressed(ui.textSizeBtns, "size", st.textSize);
  setSegPressed(ui.contrastBtns, "contrast", st.contrast);
  ui.toggleAssist.setAttribute("aria-pressed", String(!!st.assist));
  ui.toggleAssist.textContent = st.assist ? "도움 모드 켜짐" : "도움 모드 꺼짐";
  ui.toggleHaptics.setAttribute("aria-pressed", String(!!st.haptics));
  ui.toggleHaptics.textContent = st.haptics ? "진동 피드백 켜짐" : "진동 피드백 꺼짐";
  ui.toggleCaptions.setAttribute("aria-pressed", String(!!st.captions));
  ui.toggleCaptions.textContent = st.captions ? "효과음 캡션 켜짐" : "효과음 캡션";
  const fxSet = (btn, on, label) => {
    btn.setAttribute("aria-pressed", String(!!on));
    btn.textContent = label + (on ? " 켜짐" : " 꺼짐");
  };
  fxSet(ui.toggleFxShake, st.fx.shake, "화면 흔들림");
  fxSet(ui.toggleFxAmbient, st.fx.ambient, "배경 움직임");
  fxSet(ui.toggleFxParticles, st.fx.particles, "파티클·불꽃");
  ui.settingsMuteBtn.setAttribute("aria-pressed", String(engine.isMuted()));
  ui.settingsMuteBtn.textContent = engine.isMuted() ? "소리 켜기" : "소리 끄기";
  disarmReset();
  applyAccessibility();
  ui.settingsStatus.classList.remove("ok");
}
function handleResetAll() {
  if (ui.resetRecordsBtn.dataset.armed !== "1") {
    ui.resetRecordsBtn.dataset.armed = "1";
    ui.resetRecordsBtn.textContent = "정말 모두 지울까요? 다시 누르세요";
    ui.settingsStatus.classList.remove("ok");
    ui.settingsStatus.textContent = "무대 별·칭호·업적·최고 기록·순위표·바람길·설정이 모두 지워져요. 한 번 더 누르면 초기화돼요.";
    if (resetArmTimer) clearTimeout(resetArmTimer);
    resetArmTimer = setTimeout(() => disarmReset(), 4000);
    return;
  }
  disarmReset();
  save = defaultSave();
  saveNow();
  loadBinds();
  applyVolumes();
  applyAccessibility();
  syncMuteUI();
  syncBindHints();
  updateTitleProgress();
  renderSettings();
  renderStages();
  ui.settingsStatus.classList.add("ok");
  ui.settingsStatus.textContent = "모든 기록과 설정을 처음 상태로 되돌렸어요.";
  announce("모든 기록과 설정을 초기화했습니다.", { force: true });
}

function starsHtml(n) {
  const k = clamp(Math.floor(Number(n) || 0), 0, 3);
  return [0, 1, 2].map((i) => `<svg class="star-icon${i < k ? " filled" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5 6.1 20.6l1.2-6.5L2.5 9.5l6.6-.9 2.9-6Z" /></svg>`).join("");
}
function boardHtml(entries, emptyText) {
  if (!entries || !entries.length) return `<div class="board-empty">${escapeHtml(emptyText)}</div>`;
  return `<div class="board">${entries
    .map((e, i) => {
      const meta = [`${fmt(e.distance)}m`, `복주머니 ${e.pouches}`, e.date ? e.date.slice(5) : ""].filter(Boolean).join(" · ");
      return `<div class="board-row${i === 0 ? " first" : ""}" aria-label="${i + 1}위, ${escapeHtml(meta)}, ${fmt(e.score)}점"><span class="rank">${i + 1}</span><span>${escapeHtml(meta)}</span><span class="board-score">${fmt(e.score)}점</span></div>`;
    })
    .join("")}</div>`;
}
function renderRecords() {
  const stars = totalStars();
  const tier = titleForStars(stars);
  const cleared = STAGES.filter((st) => stageRecord(st.id) && stageRecord(st.id).cleared).length;
  const today = dailyKey();
  const mod = dailyModifier(dailySeed(today));
  const todayBest = currentDailyBest(today);
  const top = currentDailyTop(today);
  const wk = weeklyKey();
  const wkMod = dailyModifier(weeklySeed(wk));
  const wkBest = currentWeeklyBest(wk);
  const wkTop = currentWeeklyTop(wk);
  const parts = [];
  parts.push(
    `<div class="records-summary"><span class="title-chip">${escapeHtml(tier.name)}</span><span class="star-chip">★ ${stars} / ${MAX_STARS}</span><span class="star-chip">무대 ${cleared} / ${STAGES.length}</span><span class="star-chip">업적 ${achievementCount(save)} / ${ACHIEVEMENTS.length}</span></div>`
  );
  parts.push(`<div class="records-stages">${STAGES.map((st, i) => {
    const r = stageRecord(st.id);
    const unlocked = isStageUnlocked(save, i);
    const hot = hotFallBucket(save, st.id);
    let status = r && r.cleared ? `최고 ${fmt(r.bestScore)}점` : unlocked ? "도전 전" : "잠김";
    if (r && r.challenge && r.challenge.cleared) status += ` · 도전 ★${r.challenge.bestStars}`;
    if (hot) status += ` · 취약 ${hot.fromPct}~${hot.toPct}%`;
    const row = `<div class="rec-stage-row"><span>${i + 1}. ${escapeHtml(st.name)}</span><span style="display:inline-flex;align-items:center;gap:6px"><span class="stars" aria-hidden="true">${starsHtml(r && r.cleared ? r.bestStars : 0)}</span><small style="color:var(--ink-dim);font-weight:800">${status}</small></span></div>`;
    const buckets = hot && save.stats.fallBuckets ? save.stats.fallBuckets[st.id] : null;
    if (!buckets) return row;
    const bar = `<div class="heat-bar" role="img" aria-label="${escapeHtml(st.name)} 추락이 많은 구간 ${hot.fromPct}~${hot.toPct}퍼센트" style="margin:-2px 4px 2px">${buckets
      .map((n, k) => `<i class="${n > 0 ? (k === hot.bucket ? "hot" : "warm") : ""}"></i>`)
      .join("")}</div>`;
    return row + bar;
  }).join("")}</div>`);

  // 업적
  parts.push(`<div class="rec-section-title">업적 <small>${achievementCount(save)} / ${ACHIEVEMENTS.length} 달성</small></div>`);
  parts.push(
    `<div class="ach-grid">${ACHIEVEMENTS.map((a) => {
      const on = !!(save.achievements && save.achievements[a.id]);
      return `<div class="ach-item${on ? " unlocked" : ""}"><span class="ach-mark" aria-hidden="true">${on ? "✓" : "·"}</span><span><strong>${escapeHtml(a.name)}</strong><span>${escapeHtml(a.desc)}</span></span></div>`;
    }).join("")}</div>`
  );

  // 기록 요약
  parts.push(`<div class="records-hero">
    <div><span>끝없는 줄 최고</span><strong>${save.bestEndless ? `${fmt(save.bestEndless.distance)}m · ${fmt(save.bestEndless.score)}점` : "아직 기록 없음"}</strong></div>
    <div><span>이어달리기 최고 합산</span><strong>${save.relayBest ? `${fmt(save.relayBest.combined)}점` : "아직 기록 없음"}</strong></div>
    <div><span>한 줄 두 광대 최고</span><strong>${save.coopBest ? `${fmt(save.coopBest.score)}점` : "아직 기록 없음"}</strong></div>
    <div><span>오늘의 바람 연속</span><strong>${save.stats.dailyStreak.count || 0}일${save.stats.dailyStreak.best > (save.stats.dailyStreak.count || 0) ? ` (최고 ${save.stats.dailyStreak.best}일)` : ""}</strong></div>
  </div>`);
  parts.push(`<div class="rec-section-title">끝없는 줄 TOP 5 <small>점수 순</small></div>${boardHtml(save.endlessTop, "끝없는 줄에 도전해 보세요!")}`);
  parts.push(`<div class="rec-section-title">오늘의 바람 · ${today} <small>'${mod.name}'</small></div><p class="daily-note" style="margin-bottom:6px">${escapeHtml(mod.desc)} ${todayBest ? `오늘 최고 <b>${fmt(todayBest.score)}점</b>` : "아직 오늘 도전 기록이 없어요."}</p>${boardHtml(top, "오늘의 바람에 아직 도전하지 않았어요.")}`);
  parts.push(`<div class="rec-section-title">주간 챌린지 · ${wk} <small>'${wkMod.name}'</small></div><p class="daily-note" style="margin-bottom:6px">${escapeHtml(wkMod.desc)} ${wkBest ? `이번 주 최고 <b>${fmt(wkBest.score)}점</b>` : "아직 이번 주 도전 기록이 없어요."}</p>${boardHtml(wkTop, "이번 주 첫 기록을 세워 보세요!")}`);
  if (save.coopBest || save.coopTop.length) {
    parts.push(`<div class="rec-section-title">한 줄 두 광대 TOP 5 <small>협동</small></div>${boardHtml(save.coopTop, "한 줄 두 광대에 도전해 보세요!")}`);
  }
  if (save.relayBest) {
    parts.push(`<div class="rec-section-title">이어달리기 최고 기록 <small>${save.relayBest.date || ""}</small></div>
      <div class="board"><div class="board-row first"><span class="rank">1P</span><span>${fmt(save.relayBest.p1.distance)}m</span><span class="board-score">${fmt(save.relayBest.p1.score)}점</span></div>
      <div class="board-row"><span class="rank">2P</span><span>${fmt(save.relayBest.p2.distance)}m</span><span class="board-score">${fmt(save.relayBest.p2.score)}점</span></div></div>`);
  }
  // 최근 플레이
  parts.push(`<div class="rec-section-title">최근 플레이 <small>최근 ${Math.min(8, save.history.length)} / ${save.history.length}회</small></div>`);
  const hist = save.history.slice(0, 8);
  if (!hist.length) parts.push(`<div class="board-empty">아직 플레이 기록이 없어요.</div>`);
  else {
    parts.push(
      `<div class="board">${hist
        .map((h) => {
          const starTxt = h.mode === "stage" || h.mode === "challenge" ? ` ${"★".repeat(h.stars)}${h.cleared ? "" : " 실패"}` : h.cleared === false && h.score === 0 ? " 실패" : "";
          return `<div class="history-row"><span><b>${escapeHtml(h.label)}</b>${starTxt}${h.assist ? " · 도움" : ""} · ${fmt(h.score)}점</span><span class="h-meta">${h.distance}m · ${formatWhen(h.ts)}</span></div>`;
        })
        .join("")}</div>`
    );
  }
  ui.recordsBody.innerHTML = parts.join("");
}

function renderSkins() {
  const cur = save.settings.fanSkin;
  ui.skinsList.innerHTML = FAN_SKINS.map((sk) => {
    const unlocked = skinUnlocked(sk, save);
    const selected = sk.id === cur;
    return `<button class="skin-card${selected ? " selected" : ""}${unlocked ? "" : " locked"}" type="button" data-skin="${sk.id}" aria-pressed="${selected}" ${unlocked ? "" : "disabled"} aria-label="${escapeHtml(sk.name)}${unlocked ? (selected ? ", 사용 중" : ", 선택 가능") : ", 잠김: " + escapeHtml(sk.unlock.label)}">
      <span class="skin-swatch" aria-hidden="true"><span style="background:${sk.left}">◀</span><span style="background:${sk.right}">▶</span></span>
      <span class="skin-info"><strong>${escapeHtml(sk.name)}</strong><span>${escapeHtml(sk.desc)}</span></span>
      <span class="skin-tag">${unlocked ? (selected ? "사용 중" : "선택") : "🔒 " + escapeHtml(sk.unlock.label)}</span>
    </button>`;
  }).join("");
  ui.skinsStatus.textContent = `보유 부채 ${FAN_SKINS.filter((sk) => skinUnlocked(sk, save)).length} / ${FAN_SKINS.length} · 능력치는 변하지 않아요.`;
}

function practiceCfgFromSave() {
  return { ...defaultSave().settings.practice, ...(save.settings.practice || {}) };
}
function syncPracticeInputs() {
  const cfg = practiceCfgFromSave();
  if (ui.practiceTheme && ui.practiceTheme.options.length === 0) {
    ui.practiceTheme.innerHTML = Object.entries(STAGE_THEMES)
      .map(([k, th]) => `<option value="${k}">${escapeHtml(th.label)}</option>`)
      .join("");
  }
  if (ui.practiceTheme) ui.practiceTheme.value = cfg.theme;
  setSegPressed(ui.practiceSpeedBtns, "speed", cfg.speed);
  setSegPressed(ui.practiceWindBtns, "wind", cfg.wind);
  setSegPressed(ui.practiceBiasBtns, "bias", cfg.bias);
  setSegPressed(ui.practiceItemsBtns, "items", cfg.items);
}
function savePracticeInputs() {
  const pick = (box, attr, fb) => {
    const el = box && box.querySelector(".seg-btn[aria-pressed='true']");
    const n = el ? Number(el.dataset[attr]) : fb;
    return Number.isFinite(n) ? n : fb;
  };
  const prev = practiceCfgFromSave();
  const cfg = {
    theme: ui.practiceTheme && STAGE_THEMES[ui.practiceTheme.value] ? ui.practiceTheme.value : prev.theme,
    speed: clamp(pick(ui.practiceSpeedBtns, "speed", prev.speed), 0, 2),
    wind: clamp(pick(ui.practiceWindBtns, "wind", prev.wind), 0, 3),
    bias: clamp(pick(ui.practiceBiasBtns, "bias", prev.bias), 0, 3),
    items: pick(ui.practiceItemsBtns, "items", prev.items) ? 1 : 0,
  };
  save.settings.practice = cfg;
  saveNow();
  return cfg;
}
function renderTrackList() {
  const list = save.customTracks || [];
  if (ui.trackCount) ui.trackCount.textContent = `${list.length}개`;
  if (!ui.trackList) return;
  if (!list.length) {
    ui.trackList.innerHTML = `<div class="board-empty">저장한 바람길이 없어요. 설정을 고르고 이름을 붙여 저장해 보세요!</div>`;
    return;
  }
  const themeName = (k) => (STAGE_THEMES[k] ? STAGE_THEMES[k].label : k);
  ui.trackList.innerHTML = list
    .map(
      (t) => `<div class="track-row"><span class="track-name">${escapeHtml(t.name)}</span><span>${escapeHtml(themeName(t.theme))} · 돌풍 ${t.wind} · 쏠림 ${t.bias} · ${PRACTICE_SPEEDS[t.speed] || 4.6}m/s</span><button class="mini-btn" type="button" data-track-act="play" data-id="${escapeHtml(t.id)}">공연</button><button class="mini-btn" type="button" data-track-act="del" data-id="${escapeHtml(t.id)}">삭제</button></div>`
    )
    .join("");
}
function renderPracticeModal() {
  syncPracticeInputs();
  renderTrackList();
  ui.trackStatus.textContent = "";
}

// ---------------------------------------------------------------------------
// 타이틀 · 무대 선택
// ---------------------------------------------------------------------------
function goTitle() {
  if (modal) {
    modal = null;
    modalReturn = null;
  }
  relaySession = null;
  run = null;
  results = null;
  tutorial = null;
  ghost = null;
  bindCapture = null;
  resetInputs();
  scene = "title";
  dropGuard();
  engine.resumeAudio();
  engine.stopMusic();
  if (engine.debugState().created) engine.startMenu();
  computeLayout();
  syncOverlays();
  updateTitleProgress();
  blurActive();
  focusLater(ui.playStagesBtn, () => scene === "title" && !modal);
  ui.live.textContent = "타이틀 화면. 축제 공연을 시작하려면 공연 시작 버튼을 누르세요.";
}

function showStages(preferIdx) {
  modal = null;
  modalReturn = null;
  relaySession = null;
  run = null;
  results = null;
  tutorial = null;
  ghost = null;
  stageMode = "normal";
  resetInputs();
  scene = "stages";
  if (Number.isInteger(preferIdx) && isStageUnlocked(save, preferIdx)) stageIndex = clamp(preferIdx, 0, STAGES.length - 1);
  else if (!isStageUnlocked(save, stageIndex)) stageIndex = highestUnlockedStage();
  renderStages();
  computeLayout();
  syncOverlays();
  ui.stageScreen.scrollTop = 0;
  engine.ensure();
  engine.startMenu();
  blurActive();
  pushGuard();
  focusLater(ui.stageStartBtn, () => scene === "stages" && !modal);
  const st = STAGES[stageIndex];
  ui.live.textContent = `축제 공연 무대 선택. ${st.name}이 선택되어 있습니다. 시작 버튼을 누르면 공연이 시작됩니다.`;
}

function renderStages() {
  const recSel = stageRecord(STAGES[stageIndex].id);
  if (!(recSel && recSel.cleared)) stageMode = "normal";
  ui.stageList.innerHTML = "";
  for (let i = 0; i < STAGES.length; i++) {
    const st = STAGES[i];
    const rec = stageRecord(st.id);
    const unlocked = isStageUnlocked(save, i);
    const stars = rec && rec.cleared ? rec.bestStars : 0;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "stage-card" + (i === stageIndex ? " selected" : "") + (unlocked ? "" : " locked");
    btn.dataset.idx = String(i);
    btn.disabled = !unlocked;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", String(i === stageIndex));
    btn.setAttribute(
      "aria-label",
      unlocked
        ? `${i + 1}번 무대 ${st.name}, ${st.length}미터, 별 ${stars}개${rec && rec.cleared ? `, 최고 ${fmt(rec.bestScore)}점${rec.challenge && rec.challenge.cleared ? `, 도전 별 ${rec.challenge.bestStars}개` : ""}` : ", 아직 클리어 전"}`
        : `${i + 1}번 무대 ${st.name}, 잠김. 이전 무대를 완주하면 열려요`
    );
    const num = unlocked ? String(i + 1) : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>`;
    const starSpans = [0, 1, 2].map((k) => `<span class="${k < stars ? "on" : ""}">★</span>`).join("");
    let status = rec && rec.cleared ? `최고 ${fmt(rec.bestScore)}점` : unlocked ? "도전 전" : "이전 무대 완주 후";
    if (rec && rec.challenge && rec.challenge.cleared) status += ` · 도전★${rec.challenge.bestStars}`;
    btn.innerHTML = `
      <span class="stage-num">${num}</span>
      <span class="stage-info"><strong>${escapeHtml(st.name)}</strong><span>${escapeHtml(st.subtitle)} · ${st.length}m · 복주머니 ${st.pouchGoal}개</span></span>
      <span class="stage-side"><span class="stage-stars" aria-hidden="true">${starSpans}</span><span class="stage-status${rec && rec.cleared ? " cleared" : ""}">${status}</span></span>`;
    ui.stageList.append(btn);
  }
  updateStageDetail();
}

function updateStageDetail() {
  const st = STAGES[stageIndex];
  const rec = stageRecord(st.id);
  const stars = rec && rec.cleared ? rec.bestStars : 0;
  const canChallenge = !!(rec && rec.cleared);
  if (!canChallenge) stageMode = "normal";
  const challenge = canChallenge && stageMode === "challenge";
  const chStage = challenge ? makeChallengeStage(st) : null;
  const chRec = rec && rec.challenge;
  ui.stageModeBtns.querySelectorAll(".seg-btn").forEach((b) => {
    const mode = b.dataset.mode;
    b.setAttribute("aria-pressed", String(mode === stageMode));
    if (mode === "challenge") b.disabled = !canChallenge;
    b.textContent = mode === "challenge" ? (canChallenge ? "광대의 도전" : "광대의 도전 🔒") : "일반 공연";
  });
  ui.stageAssistBtn.setAttribute("aria-pressed", String(!!save.settings.assist));
  ui.stageAssistBtn.textContent = save.settings.assist ? "도움 모드 켜짐" : "도움 모드 꺼짐";
  const hot = hotFallBucket(save, st.id);
  const heatTxt = hot ? ` · 자주 넘어지는 곳 <b>${hot.fromPct}~${hot.toPct}%</b> (${hot.count}회)` : "";
  if (challenge) {
    ui.stageDetail.innerHTML = `<b>${escapeHtml(st.name)} · 광대의 도전</b> — 강풍의 날! 속도·쏠림·돌풍이 강해지고 복주머니 목표가 ${chStage.pouchGoal}개로 오릅니다.<br>길이 <b>${st.length}m</b> · 돌풍 간격 <b>${Math.round(chStage.gustGap)}m</b> · 도전 별 <b>${chRec && chRec.cleared ? chRec.bestStars : 0}/3</b> · 도전 최고 <b>${chRec ? fmt(chRec.bestScore) + "점" : "기록 없음"}</b>${heatTxt}`;
    ui.stageStartLabel.textContent = `「${st.name}」 도전 시작`;
    ui.stageStartBtn.setAttribute("aria-label", `「${st.name}」 광대의 도전 시작`);
  } else {
    ui.stageDetail.innerHTML = `<b>${escapeHtml(st.name)}</b> — ${escapeHtml(st.desc)}<br>길이 <b>${st.length}m</b> · 돌풍 <b>${st.gustStart}m</b>부터 · 복주머니 목표 <b>${st.pouchGoal}/${st.pouchCount}</b> · 현재 별 <b>${stars}/3</b>${chRec && chRec.cleared ? ` · 도전 별 <b>${chRec.bestStars}/3</b>` : ""}${save.settings.assist ? " · 도움 모드(하트·부채 +1, 완화)" : ""}${heatTxt}`;
    ui.stageStartLabel.textContent = `「${st.name}」 공연 시작`;
    ui.stageStartBtn.setAttribute("aria-label", `「${st.name}」 무대 공연 시작`);
  }
}

function selectStage(idx) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= STAGES.length || !isStageUnlocked(save, idx)) return;
  stageIndex = idx;
  stageMode = "normal";
  renderStages();
  const st = STAGES[idx];
  announce(`${st.name} 무대가 선택되었습니다. ${st.length}미터, 복주머니 ${st.pouchGoal}개 목표.`);
}
function moveStageSelection(dir) {
  const order = STAGES.map((_, i) => i).filter((i) => isStageUnlocked(save, i));
  const pos = order.indexOf(stageIndex);
  if (pos < 0) return;
  selectStage(order[mod(pos + dir, order.length)]);
  focusLater(ui.stageStartBtn, () => scene === "stages" && !modal);
}

// ---------------------------------------------------------------------------
// 입력 상태
// ---------------------------------------------------------------------------
function resetInputs() {
  keys.left = false;
  keys.right = false;
  leftPointers.clear();
  rightPointers.clear();
  canvasPointers.clear();
  if (gamepadState) {
    // prev(버튼 에지 추적)는 유지해 일시정지 직후 같은 버튼으로 바로 재개되지 않게 한다
    gamepadState.left = false;
    gamepadState.right = false;
  }
}
function currentInput() {
  let l = keys.left || leftPointers.size > 0 || gamepadState.left;
  let r = keys.right || rightPointers.size > 0 || gamepadState.right;
  for (const d of canvasPointers.values()) {
    if (d < 0) l = true;
    else if (d > 0) r = true;
  }
  return (r ? 1 : 0) - (l ? 1 : 0);
}
function updatePlayUI(force = false) {
  if (!run) return;
  const dir = autoOpts ? 0 : currentInput();
  const leftOn = dir < 0;
  const rightOn = dir > 0;
  ui.btnLeft.classList.toggle("pressed", leftOn);
  ui.btnLeft.setAttribute("aria-pressed", String(leftOn));
  ui.btnRight.classList.toggle("pressed", rightOn);
  ui.btnRight.setAttribute("aria-pressed", String(rightOn));
  const charge = run.fanCharge;
  const fanText = `✦ ${charge}`;
  if (force || ui.btnFanCount.textContent !== fanText) ui.btnFanCount.textContent = fanText;
  const fanLabel = `부채질 (${bindDisplay("fan", true)}) — 충전 ${charge}`;
  if (force || ui.btnFan.getAttribute("aria-label") !== fanLabel) ui.btnFan.setAttribute("aria-label", fanLabel);
  ui.btnFan.dataset.empty = charge <= 0 || run.status !== "running" ? "1" : "0";
}

function autoInput(run) {
  const o = autoOpts || {};
  let target = 0;
  if (o.grab !== false) {
    const next = run.items.find((it) => !it.done && it.type === "pouch" && it.at > run.distance - 0.1 && it.at - run.distance < 3.5);
    if (next) target = next.side * 0.23;
  }
  if (o.fan !== false && Math.abs(run.x) > (o.fanAt ?? 0.78) && run.fanCharge > 0 && run.fanCooldown <= 0) {
    if (useFan(run)) {
      /* 이벤트는 다음 handleRunEvents에서 처리 */
    }
  }
  const s = (run.x - target) * (o.kp ?? 4.5) + run.v * (o.kd ?? 1.5) + (o.wind !== false ? run.windNow * 0.8 : 0);
  return clamp(-s * (o.gain ?? 1.2), -1, 1);
}

function doFan() {
  if (scene !== "playing" || !run) return false;
  const ok = useFan(run);
  if (ok) {
    ui.btnFan.classList.add("pressed");
    setTimeout(() => ui.btnFan.classList.remove("pressed"), 110);
  }
  return ok;
}

// ---------------------------------------------------------------------------
// 고스트 레이스 (로컬)
// ---------------------------------------------------------------------------
function setupGhost(r) {
  ghost = null;
  if (!r) return;
  let src = null;
  if (r.mode === "stage" && !r.challenge && r.stageIndex >= 0) {
    const rec = stageRecord(r.stage.id);
    if (rec && rec.ghost && rec.ghost.length) src = { mode: "stage", stageIndex: r.stageIndex, trace: rec.ghost };
  } else if (r.mode === "endless" && save.bestEndless && save.bestEndless.ghost && Number.isFinite(save.bestEndless.seed)) {
    src = { mode: "endless", seed: save.bestEndless.seed, trace: save.bestEndless.ghost };
  } else if (r.mode === "daily" && r.dateKey) {
    const b = currentDailyBest(r.dateKey);
    if (b && b.ghost && Number.isFinite(b.seed)) src = { mode: "daily", dateKey: r.dateKey, seed: b.seed, trace: b.ghost };
  }
  if (!src) return;
  const gr = createRun({ mode: src.mode, stageIndex: src.stageIndex ?? 0, seed: src.seed, dateKey: src.dateKey });
  ghost = { run: gr, trace: src.trace, idx: 0, step: 0, lastU: 0 };
}
function stepGhost() {
  if (!ghost || ghost.run.status === "ended") return;
  let u = ghost.lastU || 0;
  while (ghost.idx < ghost.trace.length && ghost.trace[ghost.idx][0] <= ghost.step) {
    u = ghost.trace[ghost.idx][1];
    ghost.lastU = u;
    ghost.idx++;
  }
  advance(ghost.run, PHYS.STEP, u);
  drainEvents(ghost.run);
  ghost.step++;
}
function recordTraceInput(u) {
  const uq = Math.round(clamp(u, -1, 1) * 100) / 100;
  if (uq !== recLast) {
    recTrace.push([recStep, uq]);
    recLast = uq;
  }
  recStep++;
}
function canRecordGhost(r) {
  return !!r && !r.assistUsed && save.settings.sensitivity === "normal" && !r.challenge && !r.tutorial && !r.practiceConfig && (r.mode === "stage" || r.mode === "endless" || r.mode === "daily") && recTrace.length < 6000;
}

// ---------------------------------------------------------------------------
// 연습 줄 · 체험 튜토리얼
// ---------------------------------------------------------------------------
function buildPracticeStage(cfg) {
  const wind = cfg.wind;
  const bias = cfg.bias;
  const gustStart = [1e9, 26, 24, 22][wind];
  const gustGap = [99, 26, 19, 14][wind];
  const gustMin = [0, 0.42, 0.58, 0.8][wind];
  const gustMax = [0, 0.55, 0.78, 1.05][wind];
  const gustLen = [5, 5.6, 6.2, 7.0][wind];
  return {
    id: "practice",
    name: "연습 줄",
    subtitle: "자유 연습",
    desc: "",
    length: Infinity,
    speed: PRACTICE_SPEEDS[cfg.speed] || 4.6,
    stability: 1.45,
    control: 3.05,
    damping: 0.77,
    biasAmp: [0, 0.14, 0.28, 0.42][bias],
    biasFreq: 0.085,
    biasPhase: 0,
    gustStart,
    gustGap,
    gustMin,
    gustMax,
    gustLen,
    pouchCount: 0,
    pouchGoal: 0,
    fanCount: 0,
    seed: 4242,
    theme: STAGE_THEMES[cfg.theme] ? cfg.theme : "village",
    hints: [],
  };
}
function buildTutorialStage() {
  return {
    id: "tutorial",
    name: "체험 줄",
    subtitle: "",
    desc: "",
    length: Infinity,
    speed: 3.25,
    stability: 0.95,
    control: 3.3,
    damping: 0.9,
    biasAmp: 0,
    biasFreq: 0.05,
    biasPhase: 0,
    gustStart: 1e9,
    gustGap: 999,
    gustMin: 0,
    gustMax: 0,
    gustLen: 5,
    pouchCount: 0,
    pouchGoal: 0,
    fanCount: 0,
    seed: 777,
    theme: "village",
    hints: [],
  };
}
function startPracticeWithConfig(cfg) {
  const copy = { ...cfg };
  save.settings.practice = copy;
  saveNow();
  relaySession = null;
  tutorial = null;
  beginRun({
    mode: "practice",
    customStage: buildPracticeStage(copy),
    noFail: true,
    noItems: copy.items === 0,
    hearts: 1,
    fanMax: 4,
    startFanCharge: 4,
    practiceConfig: copy,
  });
}
function startPractice() {
  const cfg = savePracticeInputs();
  if (modal) {
    modal = null;
    modalReturn = null;
  }
  startPracticeWithConfig(cfg);
  announce("연습 줄 시작! 실패 없이 원하는 만큼 연습해요.", { force: true });
}
function finishPracticeExit() {
  if (!run) {
    goTitle();
    return;
  }
  const dist = Math.floor(run.distance);
  if (!run.tutorial && dist > (save.stats.practiceBest || 0)) save.stats.practiceBest = dist;
  const newly = run.tutorial ? [] : evaluateAchievements(save);
  saveNow();
  updateTitleProgress();
  const ret = run.tutorial ? (tutorial && tutorial.returnTo) || "stages" : "title";
  if (run.tutorial) save.settings.tutorialSeen = true;
  tutorial = null;
  goTitle();
  if (ret === "stages") showStages();
  newly.forEach((id) => toastAchievement(id));
  announce("연습을 마치고 돌아왔어요.", { force: true });
}
function tutorialStageStep() {
  return tutorial ? tutorial.step : 0;
}
function renderTutorialCard() {
  if (!tutorial || !ui.tutorialScreen) return;
  const t = tutorial;
  const dots = [0, 1, 2, 3].map((i) => `<i class="${i < t.step ? "done" : i === t.step && !t.done ? "on" : ""}"></i>`).join("");
  ui.tutorialDots.innerHTML = dots;
  ui.tutorialCard.classList.toggle("final", !!t.done);
  const L = bindDisplay("left", true);
  const R = bindDisplay("right", true);
  const F = bindDisplay("fan", true);
  if (t.done) {
    ui.tutorialStepLabel.textContent = "체험 완료!";
    ui.tutorialTitle.textContent = "준비 완료!";
    ui.tutorialText.textContent = "이제 일곱 마당의 축제가 기다려요. 별 21개와 다섯 칭호, 그리고 나만의 바람길까지 도전해 보세요!";
    ui.tutorialPrimaryBtn.hidden = false;
    ui.tutorialPrimaryBtn.textContent = tutorialReturn === "stages" ? "축제 공연 시작" : "타이틀로";
    ui.tutorialSkipBtn.hidden = true;
    return;
  }
  ui.tutorialStepLabel.textContent = `체험 ${t.step + 1} / 4`;
  ui.tutorialPrimaryBtn.hidden = true;
  ui.tutorialSkipBtn.hidden = false;
  ui.tutorialSkipBtn.textContent = "건너뛰기";
  if (t.step === 0) {
    ui.tutorialTitle.textContent = "균형 잡기";
    ui.tutorialText.textContent = `${L} · ${R} 키(또는 화면 버튼)로 몸을 기울여 보세요. 0.22 넘게 기울였다가 가운데로 되돌리면 성공!`;
  } else if (t.step === 1) {
    ui.tutorialTitle.textContent = "부채질";
    ui.tutorialText.textContent = `기울면 위험해요! ${F} 키나 부채질 버튼을 눌러 한 번에 되돌려 보세요.`;
  } else if (t.step === 2) {
    ui.tutorialTitle.textContent = "복주머니 줍기";
    ui.tutorialText.textContent = "앞에 복주머니가 걸려 있어요. 오른쪽으로 살짝 기울이며 지나가면 주워져요!";
  } else if (t.step === 3) {
    ui.tutorialTitle.textContent = "돌풍 버티기";
    ui.tutorialText.textContent = "돌풍이 옵니다! 오른쪽으로 미는 바람이니 왼쪽으로 버텨 6m를 넘겨 보세요.";
  }
}
function setTutorialStep(step) {
  if (!tutorial) return;
  tutorial.step = step;
  tutorial.flag = false;
  if (run) {
    run.x = 0;
    run.v = 0;
    run.grace = 0.8;
    run.fanCooldown = 0;
  }
  if (step === 1) {
    run.fanCharge = run.fanMax || 4;
    run.x = 0.34;
    run.v = 0.55;
    run.fanUses = 0;
    engine.play("gustWarn");
  } else if (step === 2) {
    tutorial.pouchTarget = run.pouchCount;
    tutorial.nextPouchDelay = 0;
    tutorial.pendingItemId = spawnTutorialPouch();
    engine.play("click");
  } else if (step === 3) {
    tutorial.fallsAtStart = run.falls;
    spawnTutorialGust();
    engine.play("gustWarn");
  }
  renderTutorialCard();
  syncOverlays();
  announce(`${ui.tutorialTitle.textContent}. ${ui.tutorialText.textContent}`, { force: true });
  engine.play("star", step);
}
function spawnTutorialPouch() {
  if (!run) return null;
  const id = 90000 + Math.floor(Math.random() * 100000);
  const side = 1;
  run.items.push({ id, type: "pouch", at: run.distance + 8.5, side, done: false, taken: false, missed: false });
  run.items.sort((a, b) => a.at - b.at);
  tutorial.pendingItemId = id;
  tutorial.nextPouchDelay = 0.55;
  return id;
}
function spawnTutorialGust() {
  if (!run) return;
  const g = { id: 99000 + Math.floor(Math.random() * 9000), at: run.distance + 9, len: 6, dir: 1, strength: 0.55, warned: false, started: false, skipped: false };
  run.gusts.push(g);
  tutorial.gust = g;
  tutorial.fallsAtStart = run.falls;
}
function completeTutorial() {
  if (!tutorial || tutorial.done) return;
  tutorial.done = true;
  tutorial.step = 4;
  if (run) {
    run.x = 0;
    run.v = 0;
    run.grace = 999;
  }
  engine.play("clear");
  fx.confetti(W, H, ["#ffd166", "#ff8a5c", "#3bb3a1", "#f26b4e", "#fff3c9"], fxParticlesOn() ? 36 : 8);
  haptic([25, 30, 25]);
  renderTutorialCard();
  announce("체험 완료! 이제 축제 공연을 시작할 수 있어요.", { force: true });
}
function updateTutorial() {
  if (!tutorial || !run || tutorial.done) return;
  const t = tutorial;
  if (t.step === 0) {
    if (Math.abs(run.x) >= 0.22) t.flag = true;
    if (t.flag && Math.abs(run.x) < 0.12) setTutorialStep(1);
  } else if (t.step === 1) {
    if (run.fanUses >= 1) {
      setTutorialStep(2);
    } else if (run.status === "running") {
      if (run.grace > 0.55) {
        // 부활 직후에는 다시 기울어진 상태로 돌려 부채질을 시도할 수 있게 함
        run.x = 0.34;
        run.v = 0.55;
      } else if (Math.abs(run.x) > 0.8) {
        run.x = 0.34;
        run.v = 0.5;
      }
    }
  } else if (t.step === 2) {
    if (run.pouchCount > t.pouchTarget) {
      setTutorialStep(3);
    } else {
      const cur = run.items.find((it) => it.id === t.pendingItemId);
      if (!cur || cur.done) {
        // 놓쳤거나 지나갔으면 잠시 뒤 앞에 새 복주머니를 놓아 줌
        t.nextPouchDelay = (t.nextPouchDelay || 0) - PHYS.STEP;
        if (t.nextPouchDelay <= 0) {
          t.nextPouchDelay = 0;
          spawnTutorialPouch();
        }
      }
      if (run.status === "running" && run.x > 0.9) {
        run.x = 0.3;
        run.v = 0.4;
      }
    }
  } else if (t.step === 3) {
    if (run.falls > t.fallsAtStart) {
      // 떨어졌으면 새 돌풍으로 재시도
      const g = run.gusts[run.gusts.length - 1];
      if (g) g.skipped = true;
      t.graceAfterFall = 0.5;
      t.needNewGust = true;
    }
    if (t.needNewGust && run.status === "running" && run.grace < 0.4) {
      t.needNewGust = false;
      spawnTutorialGust();
    }
    const g = t.gust;
    if (g && run.falls === t.fallsAtStart && run.distance > g.at + g.len + 1) {
      completeTutorial();
    }
  }
}
function startTutorial(origin = "welcome") {
  if (modal) {
    modal = null;
    modalReturn = null;
  }
  relaySession = null;
  tutorialReturn = origin === "stages" ? "stages" : origin === "welcome" ? "stages" : "title";
  tutorial = { active: true, step: 0, flag: false, done: false, pouchTarget: 0, gust: null, fallsAtStart: 0, pendingItemId: null, needNewGust: false, returnTo: tutorialReturn };
  beginRun({
    mode: "practice",
    customStage: buildTutorialStage(),
    noFail: true,
    noItems: true,
    hearts: 1,
    fanMax: 4,
    startFanCharge: 4,
    tutorial: true,
  });
  tutorial.returnTo = tutorialReturn;
  renderTutorialCard();
  syncOverlays();
  announce("체험 튜토리얼을 시작합니다. 1단계, 몸을 기울였다가 가운데로 되돌려 보세요.", { force: true });
}
function finishTutorial(goStages) {
  const ret = tutorial ? tutorial.returnTo || "stages" : "stages";
  tutorial = null;
  save.settings.tutorialSeen = true;
  saveNow();
  resetInputs();
  goTitle();
  if (goStages && ret === "stages") showStages();
}

// ---------------------------------------------------------------------------
// 런 시작 · 진행 · 종료
// ---------------------------------------------------------------------------
function modeIntro(run) {
  if (run.tutorial) return "체험 튜토리얼 시작! 안내에 따라 네 가지 동작을 익혀 봐요.";
  if (run.mode === "stage") return `${run.stage.name}${run.challenge ? " 도전" : ""} 공연 시작! ${run.stage.length}미터 줄을 건너요.${run.assistUsed ? " 도움 모드가 적용됩니다." : ""}`;
  if (run.mode === "endless") return "끝없는 줄 도전 시작! 하트 3개로 최고 거리를 노려요.";
  if (run.mode === "daily") return `오늘의 바람, ${run.dailyMod.name} 도전 시작! 오늘은 모두 같은 바람이 불어요.`;
  if (run.mode === "weekly") return `주간 챌린지 ${run.weekKey}, ${run.dailyMod.name} 도전 시작! 이번 주 모두 같은 바람이에요.`;
  if (run.mode === "coop") return "한 줄 두 광대 시작! 플레이어 1은 균형, 플레이어 2는 부채질을 맡아요.";
  if (run.mode === "practice") return "연습 줄 시작! 실패 없이 원하는 만큼 연습해요.";
  return `이어달리기 플레이어 ${(run.playerIdx || 0) + 1} 시작! 같은 바람으로 도전합니다.`;
}

function beginRun(opts = {}) {
  engine.ensure();
  if (modal) {
    modal = null;
    modalReturn = null;
  }
  const mode = opts.mode;
  const assist = mode === "stage" && !opts.challenge && !!save.settings.assist;
  const mods = { controlMul: SENSITIVITY[save.settings.sensitivity] || 1 };
  if (assist) {
    mods.stabilityMul = 0.88;
    mods.gustMul = 0.85;
    mods.biasMul = 0.8;
  }
  const baseHearts = Number.isFinite(Number(opts.hearts)) ? Number(opts.hearts) : PHYS.HEARTS;
  const baseFan = Number.isFinite(Number(opts.fanMax)) ? Number(opts.fanMax) : PHYS.FAN_MAX;
  const fanBase = Number.isFinite(Number(opts.startFanCharge)) ? Number(opts.startFanCharge) : baseFan;
  const fanMax = baseFan + (assist ? 1 : 0);
  const hearts = baseHearts + (assist ? 1 : 0);
  run = createRun({
    mode,
    stageIndex: opts.stageIndex ?? 0,
    customStage: opts.customStage,
    seed: opts.seed,
    dateKey: opts.dateKey,
    weekKey: opts.weekKey,
    noFail: !!opts.noFail,
    noItems: !!opts.noItems,
    hearts,
    fanMax,
    startFanCharge: Math.min(fanMax, fanBase + (assist ? 1 : 0)),
    mods,
    challenge: !!opts.challenge,
    challengeName: opts.challengeName || null,
  });
  run.assistUsed = assist;
  run.practiceConfig = opts.practiceConfig || null;
  run.tutorial = !!opts.tutorial;
  run.playerIdx = mode === "relay" ? opts.playerIdx || 0 : -1;
  if (mode === "relay" && relaySession) relaySession.leg = run.playerIdx;
  if (!opts.tutorial) tutorial = null;
  results = null;
  scene = "playing";
  resetInputs();
  fx.reset();
  coach = null;
  endTimer = 0;
  acc = 0;
  lastTs = performance.now();
  shareBusy = false;
  recTrace = [];
  recLast = 0;
  recStep = 0;
  setupGhost(run);
  computeLayout();
  syncOverlays();
  updatePlayUI(true);
  engine.startRun(run.mode, run.mode === "stage" ? run.stageIndex : 0);
  engine.play("start");
  pushGuard();
  blurActive();
  if (opts.announce !== false) announce(modeIntro(run), { force: true });
}

function startStage(idx, opts = {}) {
  const i = clamp(Number.isInteger(idx) ? idx : stageIndex, 0, STAGES.length - 1);
  const st = STAGES[i];
  const rec = stageRecord(st.id);
  if (!isStageUnlocked(save, i)) {
    announce("아직 잠긴 무대예요. 이전 무대를 먼저 완주해 주세요.");
    return;
  }
  const challenge = !!opts.challenge && !!(rec && rec.cleared);
  stageIndex = i;
  stageMode = challenge ? "challenge" : "normal";
  relaySession = null;
  tutorial = null;
  beginRun({
    mode: "stage",
    stageIndex: i,
    customStage: challenge ? makeChallengeStage(st) : null,
    challenge,
    challengeName: challenge ? "강풍의 도전" : null,
  });
}
function startEndless() {
  relaySession = null;
  tutorial = null;
  beginRun({ mode: "endless" });
}
function startDaily(opts = {}) {
  relaySession = null;
  tutorial = null;
  beginRun({ mode: "daily", dateKey: opts.dateKey });
}
function startWeekly(opts = {}) {
  relaySession = null;
  tutorial = null;
  beginRun({ mode: "weekly", weekKey: opts.weekKey });
}
function startCoop() {
  relaySession = null;
  tutorial = null;
  beginRun({ mode: "coop" });
}
function startRelay() {
  relaySession = { seed: randomSeed(), leg: 0, p1: null };
  tutorial = null;
  beginRelayLeg(0);
}
function beginRelayLeg(leg) {
  if (!relaySession) {
    startRelay();
    return;
  }
  if (leg === 0) relaySession.p1 = null;
  relaySession.leg = leg;
  tutorial = null;
  beginRun({ mode: "relay", seed: relaySession.seed, playerIdx: leg });
}
function restartCurrent() {
  if (!run) {
    goTitle();
    return;
  }
  if (tutorial) {
    const origin = tutorial.returnTo === "stages" ? "welcome" : "help";
    startTutorial(origin);
    return;
  }
  const mode = run.mode;
  const idx = run.stageIndex;
  const pid = run.playerIdx;
  const dk = run.dateKey;
  const pcfg = run.practiceConfig;
  if (mode === "stage") startStage(idx, { challenge: run.challenge });
  else if (mode === "endless") startEndless();
  else if (mode === "daily") startDaily({ dateKey: dk });
  else if (mode === "weekly") startWeekly({ weekKey: run.weekKey });
  else if (mode === "coop") startCoop();
  else if (mode === "practice") startPracticeWithConfig(pcfg || practiceCfgFromSave());
  else if (mode === "relay") {
    if (!relaySession) startRelay();
    else beginRelayLeg(pid || 0);
  }
}

function pauseGame() {
  if (scene !== "playing" || !run || run.status === "ended") return;
  engine.suspendAudio();
  resetInputs();
  scene = "paused";
  let label;
  if (run.tutorial) label = `체험 튜토리얼 · ${tutorialStageStep() + 1}/4 단계`;
  else if (run.mode === "stage") label = `「${run.stage.name}」${run.challenge ? " 도전" : ""} · ${Math.floor(run.distance)}/${run.stage.length}m · 하트 ${run.hearts}개`;
  else if (run.mode === "practice") label = `연습 줄 · ${Math.floor(run.distance)}m · ${STAGE_THEMES[themeKeyForRun(run)]?.label || ""}`;
  else if (run.mode === "daily") label = `오늘의 바람(${run.dailyMod.name}) · ${Math.floor(run.distance)}m · 하트 ${run.hearts}개`;
  else if (run.mode === "weekly") label = `주간 챌린지(${run.weekKey} · ${run.dailyMod.name}) · ${Math.floor(run.distance)}m · 하트 ${run.hearts}개`;
  else if (run.mode === "coop") label = `한 줄 두 광대 · ${Math.floor(run.distance)}m · 하트 ${run.hearts}개`;
  else if (run.mode === "relay") label = `이어달리기 플레이어 ${(run.playerIdx || 0) + 1} · ${Math.floor(run.distance)}m · 하트 ${run.hearts}개`;
  else label = `끝없는 줄 · ${Math.floor(run.distance)}m · 하트 ${run.hearts}개`;
  ui.pauseDesc.textContent = label;
  ui.pauseExitBtn.textContent = run.tutorial ? "체험 그만두기" : run.mode === "stage" ? "무대 선택" : run.mode === "practice" ? "연습 마치기" : "타이틀";
  syncOverlays();
  focusLater(ui.resumeBtn, () => scene === "paused");
  announce(`일시정지. ${label}. 계속하기를 누르면 이어서 진행합니다.`, { force: true });
}
function resumeGame() {
  if (scene !== "paused") return;
  engine.resumeAudio();
  scene = "playing";
  engine.play("resume");
  syncOverlays();
  lastTs = performance.now();
  acc = 0;
  blurActive();
  announce("이어서 진행합니다.", { force: true });
}
function pauseExit() {
  engine.resumeAudio();
  if (!run) {
    goTitle();
    return;
  }
  if (tutorial) {
    finishTutorial(false);
    return;
  }
  if (run.mode === "practice") {
    finishPracticeExit();
    return;
  }
  const mode = run.mode;
  const idx = run.stageIndex;
  engine.stopMusic();
  relaySession = null;
  if (mode === "stage") showStages(idx);
  else goTitle();
}

// ---------------------------------------------------------------------------
// 이벤트 → 사운드 · 파티클 · 코치
// ---------------------------------------------------------------------------
const FALL_REASON_LABEL = { gust: "돌풍에 밀림", over: "과하게 기울임", bias: "줄 쏠림", balance: "균형을 놓침" };

function handleRunEvents(r) {
  const evs = drainEvents(r);
  if (!evs.length) return;
  for (const ev of evs) {
    switch (ev.type) {
      case "gustWarn": {
        engine.play("gustWarn");
        cueCaption("♪ 돌풍 예고");
        haptic(10);
        const dirText = ev.dir > 0 ? "오른쪽" : "왼쪽";
        announce(`돌풍 예고! ${dirText}으로 부는 바람, 반대로 버텨요.`);
        break;
      }
      case "gustStart": {
        engine.play("gustStart", ev.dir);
        cueCaption("♪ 돌풍!");
        haptic([12, 18, 12]);
        if (fxShakeOn()) fx.addShake(0.35);
        break;
      }
      case "fanUse": {
        engine.play("fanBoost");
        cueCaption("♪ 부채질");
        fx.state.fanAt = r.time;
        spawnFanBurst();
        break;
      }
      case "pouch": {
        engine.play("pouch", ev.count);
        cueCaption("♪ 복주머니");
        haptic(14);
        addFloaterAtItem(ev.at, ev.side, "+250", "#b45309");
        spawnItemBurst("pouch", ev.at, ev.side);
        announce(`복주머니 획득! 지금까지 ${r.pouchCount}개${r.pouchGoal ? ` (목표 ${r.pouchGoal}개)` : ""}.`);
        break;
      }
      case "fanPickup": {
        engine.play("fanPickup", ev.bonus > 0);
        cueCaption(ev.bonus > 0 ? "♪ 부채 +100" : "♪ 부채 충전");
        haptic(12);
        addFloaterAtItem(ev.at, ev.side, ev.bonus > 0 ? "+100" : "부채 +1", ev.bonus > 0 ? "#a36600" : "#0f6b5a");
        spawnItemBurst("fan", ev.at, ev.side);
        announce(ev.bonus > 0 ? "부채가 가득 차서 대신 100점을 얻었어요!" : `부채를 주워 충전했어요. 남은 부채질 ${r.fanCharge}칸.`);
        break;
      }
      case "miss": {
        engine.play("miss");
        cueCaption("♪ 놓침");
        addFloaterAtItem(ev.at, ev.side, "놓침", "#7c6a5c");
        break;
      }
      case "fall": {
        engine.play("fall");
        cueCaption("♪ 추락");
        haptic([50, 30, 55]);
        if (fxShakeOn()) fx.addShake(0.8);
        spawnFallBurst(ev.side);
        const reasonTxt = FALL_REASON_LABEL[ev.reason] || FALL_REASON_LABEL.balance;
        r.lastFallReason = reasonTxt;
        if (r.noFail) announce(`넘어졌어요. ${reasonTxt}. 다시 일어나요!`);
        else if (ev.hearts > 0) announce(`넘어졌어요! ${reasonTxt}. 남은 하트 ${ev.hearts}개.`);
        else announce(`하트를 모두 잃었어요. ${reasonTxt}.`, { force: true });
        break;
      }
      case "respawn": {
        engine.play("respawn");
        cueCaption("♪ 다시 줄 위로");
        if (r.mode === "practice") {
          const reasonTxt = r.lastFallReason || "균형 상실";
          coach = { text: `넘어진 이유: ${reasonTxt} — 잠시 무풍이에요. 다시 해 봐요!`, until: T + 4.2 };
          announce(`다시 줄 위에 올랐어요. ${reasonTxt}.`);
        } else announce("다시 줄 위에 올랐어요. 잠시 바람이 멈춰요.");
        break;
      }
      case "hint": {
        const text = formatHint(ev.text);
        coach = { text, until: T + 5.4 };
        announce(text, { force: true });
        engine.play("click");
        break;
      }
      case "clear": {
        engine.play("clear");
        cueCaption("♪ 완주!");
        haptic([25, 20, 30]);
        fx.state.clearAt = r.time;
        spawnConfetti();
        announce(`무대 완주! 별 ${ev.stars}개를 얻었어요.`, { force: true });
        endTimer = 1.05;
        break;
      }
      case "fail": {
        engine.play("fail");
        cueCaption("♪ 도전 종료");
        haptic([35, 40, 35]);
        announce("하트를 모두 잃어 도전이 끝났어요.", { force: true });
        endTimer = 0.95;
        break;
      }
      default:
        break;
    }
  }
}

function updatePlaying(dt) {
  if (scene !== "playing" || !run) return;
  if (run.status === "ended") {
    if (endTimer > 0) {
      endTimer -= dt;
      updateFx(dt);
      if (endTimer <= 0) finalizeRun();
    }
    return;
  }
  acc += dt;
  let steps = 0;
  while (acc >= PHYS.STEP && steps < 12 && scene === "playing" && run.status !== "ended") {
    const u = autoOpts ? autoInput(run) : currentInput();
    recordTraceInput(u);
    advance(run, PHYS.STEP, u);
    handleRunEvents(run);
    stepGhost();
    if (tutorial) updateTutorial();
    acc -= PHYS.STEP;
    steps++;
    if (scene !== "playing") break;
  }
  if (steps >= 12) acc = 0;
  if (run.status === "ended") acc = 0;
  updateFx(dt);
  updateBalanceAudio(run);
  updatePlayUI();
  updateHudMirror(dt);
  if (tutorial && tutorial.active && tutorial.done) renderTutorialCard();
}
function updateBalanceAudio(r) {
  if (!r || r.status !== "running" || r.grace > 0) return;
  const ax = Math.abs(r.x);
  if (ax > 0.78) {
    if (T - lastHeartAt > 0.62) {
      lastHeartAt = T;
      engine.play("heart");
      if (T - lastBalanceCapAt > 1.8) {
        lastBalanceCapAt = T;
        cueCaption("♪ 두근두근");
      }
    }
  } else if (ax > 0.56) {
    if (T - lastCreakAt > 0.8) {
      lastCreakAt = T;
      engine.play("creak");
      if (T - lastBalanceCapAt > 1.8) {
        lastBalanceCapAt = T;
        cueCaption("♪ 줄이 삐걱");
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 기록 저장 · 업적
// ---------------------------------------------------------------------------
function recordStatsFor(r) {
  const st = save.stats;
  st.pouches = (st.pouches || 0) + (r.pouchCount || 0);
  st.closeCalls = (st.closeCalls || 0) + (r.closeCalls || 0);
  st.falls = (st.falls || 0) + (r.falls || 0);
  st.distance = (st.distance || 0) + Math.floor(r.distance || 0);
  st.fanUses = (st.fanUses || 0) + (r.fanUses || 0);
}
function collectAchievements() {
  const ids = evaluateAchievements(save);
  return ids.map((id) => achievementById(id)).filter(Boolean);
}

function finishStageRecord(r) {
  const idx = r.stageIndex;
  const st = STAGES[idx];
  const prev = stageRecord(st.id);
  const challenge = !!r.challenge;
  const prevUnlockedNext = idx + 1 < STAGES.length && isStageUnlocked(save, idx + 1);
  const ev = evaluateStage(r);
  const score = scoreOf(r);
  const cleared = ev.cleared;
  const prevRec = challenge ? prev && prev.challenge : prev;
  const newBest = cleared && (!prevRec || !prevRec.cleared || ev.stars > prevRec.bestStars || score > prevRec.bestScore);
  if (cleared) {
    if (!save.stages[st.id]) {
      save.stages[st.id] = { cleared: false, bestStars: 0, bestScore: 0, bestPouches: 0, bestFalls: 99, assistUsed: false, ghost: null };
    }
    const slot = save.stages[st.id];
    const nextRec = {
      cleared: true,
      bestStars: Math.max(prevRec && prevRec.cleared ? prevRec.bestStars : 0, ev.stars),
      bestScore: Math.max(prevRec && prevRec.cleared ? prevRec.bestScore : 0, score),
      bestPouches: Math.max(prevRec && prevRec.cleared ? prevRec.bestPouches : 0, r.pouchCount),
      bestFalls: prevRec && prevRec.cleared ? Math.min(prevRec.bestFalls ?? 99, r.falls) : r.falls,
    };
    if (challenge) {
      slot.challenge = { ...nextRec, assistUsed: false };
    } else {
      slot.cleared = true;
      slot.bestStars = nextRec.bestStars;
      slot.bestScore = nextRec.bestScore;
      slot.bestPouches = nextRec.bestPouches;
      slot.bestFalls = nextRec.bestFalls;
      slot.assistUsed = !!slot.assistUsed || !!r.assistUsed;
      if (newBest && r.trace) slot.ghost = r.trace.slice();
    }
  }
  save.totalRuns = (save.totalRuns || 0) + 1;
  recordStatsFor(r);
  if (!challenge && Array.isArray(r.fallLog)) {
    for (const f of r.fallLog) updateFallBucket(save, st.id, f.distance, st.length);
  }
  if (cleared && !challenge && r.fanUses === 0) save.stats.flags.noFanClear = true;
  addHistory(save, {
    mode: challenge ? "challenge" : "stage",
    label: st.name + (challenge ? " 도전" : ""),
    score,
    distance: Math.floor(r.distance),
    stars: cleared ? ev.stars : 0,
    cleared,
    assist: !!r.assistUsed,
  });
  const achievements = collectAchievements();
  saveNow();
  const nextUnlockedNow = idx + 1 < STAGES.length && isStageUnlocked(save, idx + 1);
  const newlyUnlocked = !challenge && cleared && !prevUnlockedNext && nextUnlockedNow;
  const finalClear = !challenge && cleared && idx === STAGES.length - 1 && !(prev && prev.cleared);
  const allCleared = STAGES.every((s) => stageRecord(s.id) && stageRecord(s.id).cleared);
  return {
    kind: "stage",
    challenge,
    challengeName: r.challengeName || null,
    cleared,
    stars: ev.stars,
    objectives: ev.objectives,
    stageIndex: idx,
    stageId: st.id,
    stageName: st.name,
    length: st.length,
    score,
    distance: Math.floor(r.distance),
    pouches: r.pouchCount,
    pouchTotal: r.pouchTotal,
    pouchGoal: st.pouchGoal,
    falls: r.falls,
    fanUses: r.fanUses,
    fanPickups: r.fanPickups,
    assistUsed: !!r.assistUsed,
    closeCalls: r.closeCalls || 0,
    fallLog: (r.fallLog || []).slice(),
    newBest,
    newlyUnlocked,
    nextStage: !challenge && nextUnlockedNow ? idx + 1 : null,
    finalClear,
    allCleared,
    achievements,
  };
}
function finishEndlessRecord(r) {
  const score = scoreOf(r);
  const distance = Math.floor(r.distance);
  const entry = { score, distance, pouches: r.pouchCount, date: dailyKey() };
  const prev = save.bestEndless;
  const newRecord = !prev || score > prev.score || (score === prev.score && distance > prev.distance);
  if (newRecord) {
    save.bestEndless = { score, distance, pouches: r.pouchCount, date: entry.date };
    if (r.trace) {
      save.bestEndless.seed = r.seed;
      save.bestEndless.ghost = r.trace.slice();
    }
  }
  save.endlessTop = insertTop(save.endlessTop || [], entry, 5);
  save.totalRuns = (save.totalRuns || 0) + 1;
  recordStatsFor(r);
  addHistory(save, { mode: "endless", label: "끝없는 줄", score, distance, stars: 0, cleared: false, assist: false });
  const achievements = collectAchievements();
  saveNow();
  return {
    kind: "endless",
    entry,
    newRecord,
    best: save.bestEndless,
    top: save.endlessTop,
    score,
    distance,
    pouches: r.pouchCount,
    fanUses: r.fanUses,
    falls: r.falls,
    closeCalls: r.closeCalls || 0,
    fallLog: (r.fallLog || []).slice(),
    achievements,
  };
}
function finishDailyRecord(r) {
  const today = r.dateKey || dailyKey();
  const score = scoreOf(r);
  const distance = Math.floor(r.distance);
  const mod = r.dailyMod || dailyModifier(dailySeed(today));
  updateDailyStreak(save.stats.dailyStreak, today);
  let best = save.bestDaily && save.bestDaily.date === today ? save.bestDaily : null;
  let top = save.dailyTop && save.dailyTop.date === today && Array.isArray(save.dailyTop.entries) ? save.dailyTop.entries : [];
  const newRecord = !best || score > best.score || (score === best.score && distance > best.distance);
  const entry = { score, distance, pouches: r.pouchCount, date: today };
  if (newRecord) {
    best = { date: today, score, distance, pouches: r.pouchCount };
    if (r.trace) {
      best.seed = r.seed;
      best.ghost = r.trace.slice();
    }
  }
  top = insertTop(top, entry, 5);
  save.bestDaily = best;
  save.dailyTop = { date: today, entries: top };
  save.totalRuns = (save.totalRuns || 0) + 1;
  recordStatsFor(r);
  addHistory(save, { mode: "daily", label: `오늘의 바람 · ${mod.name}`, score, distance, stars: 0, cleared: false, assist: false });
  const achievements = collectAchievements();
  saveNow();
  return {
    kind: "daily",
    date: today,
    mod,
    newRecord,
    best,
    top,
    entry,
    score,
    distance,
    pouches: r.pouchCount,
    fanUses: r.fanUses,
    falls: r.falls,
    closeCalls: r.closeCalls || 0,
    streak: save.stats.dailyStreak.count || 1,
    bestStreak: save.stats.dailyStreak.best || 1,
    fallLog: (r.fallLog || []).slice(),
    achievements,
  };
}
function finishWeeklyRecord(r) {
  const wk = r.weekKey || weeklyKey();
  const score = scoreOf(r);
  const distance = Math.floor(r.distance);
  const mod = r.dailyMod || dailyModifier(weeklySeed(wk));
  let best = currentWeeklyBest(wk);
  let top = currentWeeklyTop(wk);
  const newRecord = !best || score > best.score || (score === best.score && distance > best.distance);
  const entry = { score, distance, pouches: r.pouchCount, date: wk };
  if (newRecord) best = { week: wk, score, distance, pouches: r.pouchCount };
  top = insertTop(top, entry, 5);
  save.weeklyBest = best;
  save.weeklyTop = { week: wk, entries: top };
  save.totalRuns = (save.totalRuns || 0) + 1;
  recordStatsFor(r);
  addHistory(save, { mode: "weekly", label: `주간 챌린지 · ${wk}`, score, distance, stars: 0, cleared: false, assist: false });
  const achievements = collectAchievements();
  saveNow();
  return {
    kind: "weekly",
    week: wk,
    date: wk,
    mod,
    newRecord,
    best,
    top,
    entry,
    score,
    distance,
    pouches: r.pouchCount,
    fanUses: r.fanUses,
    falls: r.falls,
    closeCalls: r.closeCalls || 0,
    fallLog: (r.fallLog || []).slice(),
    achievements,
  };
}
function finishCoopRecord(r) {
  const score = scoreOf(r);
  const distance = Math.floor(r.distance);
  const entry = { score, distance, pouches: r.pouchCount, date: dailyKey() };
  const prev = save.coopBest;
  const newRecord = !prev || score > prev.score || (score === prev.score && distance > prev.distance);
  if (newRecord) save.coopBest = entry;
  save.coopTop = insertTop(save.coopTop || [], entry, 5);
  save.totalRuns = (save.totalRuns || 0) + 1;
  recordStatsFor(r);
  addHistory(save, { mode: "coop", label: "한 줄 두 광대", score, distance, stars: 0, cleared: false, assist: false });
  const achievements = collectAchievements();
  saveNow();
  return {
    kind: "coop",
    entry,
    newRecord,
    best: save.coopBest,
    top: save.coopTop,
    score,
    distance,
    pouches: r.pouchCount,
    fanUses: r.fanUses,
    falls: r.falls,
    closeCalls: r.closeCalls || 0,
    fallLog: (r.fallLog || []).slice(),
    achievements,
  };
}
function finishRelayLeg(r) {
  const legData = { score: scoreOf(r), distance: Math.floor(r.distance), pouches: r.pouchCount, fanUses: r.fanUses, falls: r.falls };
  recordStatsFor(r);
  if ((r.playerIdx || 0) === 0) {
    if (!relaySession) relaySession = { seed: r.seed, leg: 0, p1: null };
    relaySession.p1 = legData;
    save.totalRuns = (save.totalRuns || 0) + 1;
    addHistory(save, { mode: "relay", label: "이어달리기 1P", score: legData.score, distance: legData.distance, stars: 0, cleared: false, assist: false });
    const achievements = collectAchievements();
    saveNow();
    return { kind: "relay-pass", p1: legData, achievements, fallLog: (r.fallLog || []).slice(), closeCalls: r.closeCalls || 0 };
  }
  const p1 = relaySession && relaySession.p1 ? relaySession.p1 : { score: 0, distance: 0, pouches: 0, fanUses: 0, falls: 0 };
  const p2 = legData;
  const combined = p1.score + p2.score;
  const totalDistance = p1.distance + p2.distance;
  const winner = p1.score === p2.score ? 0 : p1.score > p2.score ? 1 : 2;
  const prev = save.relayBest;
  const newRecord = !prev || combined > prev.combined;
  if (newRecord) {
    save.relayBest = {
      combined,
      distance: totalDistance,
      p1: { score: p1.score, distance: p1.distance },
      p2: { score: p2.score, distance: p2.distance },
      date: dailyKey(),
    };
  }
  save.totalRuns = (save.totalRuns || 0) + 1;
  addHistory(save, { mode: "relay", label: "이어달리기 2P", score: legData.score, distance: legData.distance, stars: 0, cleared: false, assist: false });
  const achievements = collectAchievements();
  saveNow();
  const best = save.relayBest;
  relaySession = null;
  return { kind: "relay-final", p1, p2, combined, totalDistance, winner, newRecord, best, achievements, fallLog: (r.fallLog || []).slice(), closeCalls: r.closeCalls || 0 };
}

function finalizeRun() {
  if (!run || scene !== "playing") return;
  const r = run;
  r.trace = canRecordGhost(r) ? recTrace.slice() : null;
  let res;
  if (r.mode === "stage") res = finishStageRecord(r);
  else if (r.mode === "endless") res = finishEndlessRecord(r);
  else if (r.mode === "daily") res = finishDailyRecord(r);
  else if (r.mode === "weekly") res = finishWeeklyRecord(r);
  else if (r.mode === "coop") res = finishCoopRecord(r);
  else res = finishRelayLeg(r);
  if (!res.achievements) res.achievements = [];
  results = res;
  scene = "results";
  resultAt = performance.now();
  engine.stopMusic();
  updateTitleProgress();
  renderResults(res);
  syncOverlays();
  focusLater(ui.resultsPrimary, () => scene === "results" && !modal);
  if (res.achievements.length) {
    setTimeout(() => res.achievements.forEach((ach) => toastAchievement(ach.id)), 650);
  }
}

function resetResultStars(n, animate) {
  starEls.forEach((el) => {
    el.classList.remove("filled");
    el.style.animationDelay = "";
  });
  if (animate) {
    setTimeout(() => {
      starEls.forEach((el, i) => {
        if (i < n) {
          el.style.animationDelay = `${0.08 + i * 0.22}s`;
          el.classList.add("filled");
        }
      });
    }, 70);
  } else {
    starEls.forEach((el, i) => {
      if (i < n) el.classList.add("filled");
    });
  }
}
function setStarsHidden(hidden) {
  ui.resultStars.hidden = hidden;
}

function fallSummaryHtml(res) {
  const log = res.fallLog || [];
  const cc = res.closeCalls || 0;
  let html = "";
  if (res.kind === "stage" && res.cleared && log.length === 0) {
    html += `<p class="daily-note" style="margin:0 0 8px">한 번도 넘어지지 않았어요!${cc > 0 ? ` · 아슬아슬한 순간 ${cc}번 버팀` : ""}</p>`;
    return html;
  }
  const parts = [];
  if (log.length) parts.push(`추락 원인: ${log.slice(-3).map((f) => `${Math.round(f.distance)}m ${FALL_REASON_LABEL[f.reason] || "균형 상실"}`).join(" · ")}`);
  if (cc > 0) parts.push(`아슬아슬한 순간 ${cc}번`);
  if (parts.length) html += `<p class="daily-note" style="margin:0 0 8px">${escapeHtml(parts.join(" · "))}</p>`;
  return html;
}
function achievementsHtml(res) {
  if (!res.achievements || !res.achievements.length) return "";
  return `<div class="rec-section-title" style="margin-top:8px">새 업적 <small>${res.achievements.length}개</small></div><div class="board">${res.achievements
    .map((a) => `<div class="history-row"><span><b>${escapeHtml(a.name)}</b> · ${escapeHtml(a.desc)}</span></div>`)
    .join("")}</div>`;
}
function renderResults(res) {
  // 공통 초기화
  ui.resultsEyebrow.textContent = "";
  ui.resultsTitle.textContent = "";
  ui.resultsSub.textContent = "";
  ui.resultsBadges.innerHTML = "";
  ui.resultsStats.innerHTML = "";
  ui.resultsStats.className = "stats-grid";
  ui.resultsObjectives.hidden = true;
  ui.resultsObjectives.innerHTML = "";
  ui.resultsExtra.innerHTML = "";
  ui.resultsNote.hidden = true;
  ui.resultsNote.textContent = "";
  ui.resultsNote.classList.remove("final");
  ui.resultsSecondary.hidden = true;
  ui.resultsExtraBtn.hidden = true;
  ui.resultsShareBtn.hidden = true;
  ui.resultsPrimarySub.hidden = true;
  ui.resultsPanel.classList.remove("wide-result");
  setStarsHidden(true);
  ui.resultsHome.textContent = "처음으로";

  if (res.kind === "stage") {
    const cleared = res.cleared;
    const ch = !!res.challenge;
    ui.resultsEyebrow.textContent = ch ? (cleared ? "광대의 도전 성공!" : "도전 실패") : cleared ? "공연 성공!" : "아직 아쉬워요";
    ui.resultsTitle.textContent = res.stageName;
    ui.resultsSub.textContent = cleared
      ? `${res.stageIndex + 1}번째 무대 · ${ch ? "광대의 도전 · " : ""}${res.length}m 완주 · ${res.falls === 0 ? "무실족!" : `${res.falls}번 추락`}`
      : `${res.stageIndex + 1}번째 무대${ch ? " · 광대의 도전" : ""} · 하트를 모두 잃었어요`;
    setStarsHidden(false);
    resetResultStars(cleared ? res.stars : 0, cleared);
    ui.resultStars.setAttribute("aria-label", `별 ${cleared ? res.stars : 0}개`);
    if (res.newBest) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge">새 기록!</span>');
    if (ch && cleared) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge violet">도전 클리어!</span>');
    if (res.assistUsed) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge mint">도움 모드</span>');
    if (res.finalClear) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge violet">모든 무대 완주!</span>');
    else if (res.allCleared) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge violet">모든 무대 클리어</span>');
    ui.resultsScoreLabel.textContent = "이번 판 점수";
    ui.resultsScore.innerHTML = `${fmt(res.score)}<small>점</small>`;
    ui.resultsStats.className = "stats-grid";
    ui.resultsStats.innerHTML = `
      <div class="stat-cell"><dt>거리</dt><dd>${res.distance}<small>/${res.length}m</small></dd></div>
      <div class="stat-cell"><dt>복주머니</dt><dd>${res.pouches}<small>/${res.pouchTotal}개</small></dd></div>
      <div class="stat-cell"><dt>부채질</dt><dd>${res.fanUses}<small>회</small></dd></div>
      <div class="stat-cell"><dt>추락</dt><dd>${res.falls}<small>회</small></dd></div>`;
    ui.resultsObjectives.hidden = false;
    ui.resultsObjectives.innerHTML = res.objectives
      .map((o) => `<li class="${o.met ? "met" : ""}"><span class="mark" aria-hidden="true">${o.met ? "✓" : "–"}</span><span>${escapeHtml(o.label)}</span></li>`)
      .join("");
    const nextIdx = !ch && res.nextStage !== null && isStageUnlocked(save, res.nextStage) ? res.nextStage : null;
    if (cleared) {
      const notes = [];
      if (res.finalClear) notes.push("설맞이 눈밭 줄까지 모두 완주했어요! 일곱 무대에서 별 3개씩 모아 최고 칭호에 도전해 보세요.");
      else if (res.newlyUnlocked && nextIdx !== null) notes.push(`다음 무대 「${STAGES[nextIdx].name}」가 열렸어요!`);
      if (res.stars < 3) {
        const prefix = ch ? "도전 별 3개까지: " : "다음 별까지: ";
        if (res.pouches < res.pouchGoal) notes.push(`${prefix}복주머니 ${res.pouchGoal - res.pouches}개 더! (${res.pouches}/${res.pouchGoal})`);
        else notes.push(`${prefix}한 번도 넘어지지 않기!`);
      } else if (ch) {
        notes.push("도전 무대 별 3개를 모두 모았어요. 다른 무대 도전에도 도전해 보세요!");
      }
      if (notes.length) {
        ui.resultsNote.hidden = false;
        if (res.finalClear) ui.resultsNote.classList.add("final");
        ui.resultsNote.innerHTML = notes.map((t) => `<span style="display:block">${escapeHtml(t)}</span>`).join("");
      }
    } else {
      ui.resultsNote.hidden = false;
      ui.resultsNote.textContent = "돌풍 예고 화살표를 보고 반대로 버티거나, 위험할 때 부채질로 되돌려 보세요.";
    }
    ui.resultsExtra.innerHTML = fallSummaryHtml(res) + achievementsHtml(res);
    if (cleared && nextIdx !== null && !ch) {
      ui.resultsPrimaryLabel.textContent = "다음 무대 도전";
      ui.resultsPrimarySub.hidden = false;
      ui.resultsPrimarySub.textContent = `「${STAGES[nextIdx].name}」`;
      ui.resultsPrimary.setAttribute("aria-label", `다음 무대 도전: ${STAGES[nextIdx].name}`);
      ui.resultsSecondary.hidden = false;
      ui.resultsSecondary.textContent = "다시 도전";
      res.primary = "next";
      res.nextStage = nextIdx;
    } else {
      ui.resultsPrimaryLabel.textContent = ch ? (cleared ? "한 번 더" : "다시 도전") : cleared ? "한 번 더" : "다시 도전";
      ui.resultsPrimarySub.hidden = true;
      ui.resultsPrimary.setAttribute("aria-label", ch ? "도전 무대에 다시 도전" : cleared ? "이 무대를 한 번 더 공연" : "이 무대에 다시 도전");
      res.primary = "replay";
      res.nextStage = null;
    }
    ui.resultsHome.textContent = "무대 선택";
    ui.resultsHome.setAttribute("aria-label", "무대 선택으로 돌아가기");
    ui.resultsShareBtn.hidden = false;
    ui.resultsKeyhint.textContent = ch ? "Enter로 도전 다시 · R 다시 도전 · Esc 무대 선택" : "Enter로 계속 · R 다시 도전 · Esc 무대 선택";
  } else if (res.kind === "endless" || res.kind === "coop") {
    const isCoop = res.kind === "coop";
    ui.resultsEyebrow.textContent = isCoop ? "한 줄 두 광대" : "도전 종료";
    ui.resultsTitle.textContent = isCoop ? "협동 공연 종료" : "끝없는 줄";
    ui.resultsSub.textContent = `${res.entry.distance}m · 복주머니 ${res.entry.pouches}개`;
    if (res.newRecord) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge">새 기록!</span>');
    if (isCoop) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge mint">1P 균형 · 2P 부채질</span>');
    ui.resultsScoreLabel.textContent = "이번 판 점수";
    ui.resultsScore.innerHTML = `${fmt(res.entry.score)}<small>점</small>`;
    ui.resultsStats.className = "stats-grid";
    ui.resultsStats.innerHTML = `
      <div class="stat-cell"><dt>거리</dt><dd>${res.entry.distance}<small>m</small></dd></div>
      <div class="stat-cell"><dt>복주머니</dt><dd>${res.entry.pouches}<small>개</small></dd></div>
      <div class="stat-cell"><dt>내 최고</dt><dd>${fmt(res.best.score)}<small>점</small></dd></div>
      <div class="stat-cell"><dt>최고 거리</dt><dd>${res.best.distance}<small>m</small></dd></div>`;
    ui.resultsExtra.innerHTML = `<div class="rec-section-title" style="margin-top:0">${isCoop ? "한 줄 두 광대 TOP 5" : "끝없는 줄 TOP 5"} <small>점수 순</small></div>${boardHtml(res.top, "아직 기록이 없어요.")}${fallSummaryHtml(res)}${achievementsHtml(res)}`;
    ui.resultsNote.hidden = false;
    ui.resultsNote.textContent = res.newRecord ? "새 최고 기록을 세웠어요! 다음엔 더 멀리 가 볼까요?" : `최고 기록까지 ${fmt(Math.max(0, res.best.score - res.entry.score))}점 남았어요.`;
    ui.resultsPrimaryLabel.textContent = "한 번 더";
    ui.resultsPrimarySub.hidden = false;
    ui.resultsPrimarySub.textContent = isCoop ? "두 광대의 호흡으로 다시 도전" : "같은 마음으로 다시 도전";
    ui.resultsPrimary.setAttribute("aria-label", isCoop ? "한 줄 두 광대에 한 번 더 도전" : "끝없는 줄에 한 번 더 도전");
    ui.resultsExtraBtn.hidden = false;
    ui.resultsExtraBtn.textContent = "기록 보기";
    ui.resultsShareBtn.hidden = false;
    ui.resultsKeyhint.textContent = "Enter 한 번 더 · Esc 처음으로";
    res.primary = "replay";
  } else if (res.kind === "daily" || res.kind === "weekly") {
    const isWk = res.kind === "weekly";
    ui.resultsEyebrow.textContent = isWk ? "주간 챌린지" : "오늘의 바람";
    ui.resultsTitle.textContent = res.mod.name;
    ui.resultsSub.textContent = `${res.date} · ${res.mod.desc}`;
    if (res.newRecord) ui.resultsBadges.insertAdjacentHTML("beforeend", `<span class="badge">${isWk ? "이번 주 최고 기록!" : "오늘의 최고 기록!"}</span>`);
    if (isWk) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge mint">주간 도전</span>');
    if (!isWk && res.streak > 1) ui.resultsBadges.insertAdjacentHTML("beforeend", `<span class="badge mint">${res.streak}일 연속 참여!</span>`);
    ui.resultsScoreLabel.textContent = isWk ? "이번 주 점수" : "오늘의 점수";
    ui.resultsScore.innerHTML = `${fmt(res.entry.score)}<small>점</small>`;
    ui.resultsStats.className = "stats-grid";
    ui.resultsStats.innerHTML = `
      <div class="stat-cell"><dt>거리</dt><dd>${res.entry.distance}<small>m</small></dd></div>
      <div class="stat-cell"><dt>복주머니</dt><dd>${res.entry.pouches}<small>개</small></dd></div>
      <div class="stat-cell"><dt>${isWk ? "이번 주 최고" : "오늘 최고"}</dt><dd>${fmt(res.best.score)}<small>점</small></dd></div>
      <div class="stat-cell"><dt>최고 거리</dt><dd>${res.best.distance}<small>m</small></dd></div>`;
    ui.resultsExtra.innerHTML = `<div class="rec-section-title" style="margin-top:0">${isWk ? "주간 챌린지" : "오늘의 바람"} TOP 5 <small>${res.date}</small></div>${boardHtml(res.top, isWk ? "이번 주 첫 기록을 세워 보세요!" : "오늘의 첫 기록을 세워 보세요!")}${fallSummaryHtml(res)}${achievementsHtml(res)}`;
    ui.resultsNote.hidden = false;
    ui.resultsNote.textContent = res.newRecord
      ? isWk ? "이번 주 최고 기록을 세웠어요! 다음 주엔 또 다른 바람이 불어와요." : "오늘의 최고 기록을 세웠어요! 내일은 또 다른 바람이 불어와요."
      : `${isWk ? "이번 주" : "오늘"} 최고 기록까지 ${fmt(Math.max(0, res.best.score - res.entry.score))}점 남았어요.`;
    ui.resultsPrimaryLabel.textContent = "한 번 더";
    ui.resultsPrimarySub.hidden = false;
    ui.resultsPrimarySub.textContent = "같은 바람에 다시 도전";
    ui.resultsPrimary.setAttribute("aria-label", `${isWk ? "주간 챌린지" : "오늘의 바람"}에 한 번 더 도전`);
    ui.resultsExtraBtn.hidden = false;
    ui.resultsExtraBtn.textContent = "기록 보기";
    ui.resultsShareBtn.hidden = false;
    ui.resultsKeyhint.textContent = "Enter 한 번 더 · Esc 처음으로";
    res.primary = "replay";
  } else if (res.kind === "relay-pass") {
    ui.resultsEyebrow.textContent = "이어달리기";
    ui.resultsTitle.textContent = "플레이어 2에게";
    ui.resultsSub.textContent = "같은 바람이 기다리고 있어요. 기기를 건네주세요!";
    ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge mint">플레이어 1 완료</span>');
    ui.resultsScoreLabel.textContent = "플레이어 1 점수";
    ui.resultsScore.innerHTML = `${fmt(res.p1.score)}<small>점</small>`;
    ui.resultsStats.className = "stats-grid";
    ui.resultsStats.innerHTML = `
      <div class="stat-cell"><dt>플레이어 1 거리</dt><dd>${res.p1.distance}<small>m</small></dd></div>
      <div class="stat-cell"><dt>복주머니</dt><dd>${res.p1.pouches}<small>개</small></dd></div>
      <div class="stat-cell"><dt>부채질</dt><dd>${res.p1.fanUses}<small>회</small></dd></div>
      <div class="stat-cell"><dt>추락</dt><dd>${res.p1.falls}<small>회</small></dd></div>`;
    ui.resultsExtra.innerHTML = fallSummaryHtml(res) + achievementsHtml(res);
    ui.resultsNote.hidden = false;
    ui.resultsNote.textContent = "플레이어 2도 같은 바람·같은 아이템으로 도전합니다. 두 사람의 점수를 합산해 승부를 가려요!";
    ui.resultsPrimaryLabel.textContent = "플레이어 2 시작";
    ui.resultsPrimarySub.hidden = false;
    ui.resultsPrimarySub.textContent = "같은 바람 · 하트 3개";
    ui.resultsPrimary.setAttribute("aria-label", "플레이어 2 이어달리기 시작");
    ui.resultsHome.textContent = "그만두기";
    ui.resultsKeyhint.textContent = "Enter 플레이어 2 시작 · Esc 그만두기";
    res.primary = "start-p2";
  } else if (res.kind === "relay-final") {
    ui.resultsEyebrow.textContent = "이어달리기 결과";
    ui.resultsTitle.textContent = res.winner === 0 ? "무승부!" : `플레이어 ${res.winner} 승리!`;
    ui.resultsSub.textContent = `합산 ${fmt(res.combined)}점 · 두 사람의 거리 ${fmt(res.totalDistance)}m`;
    ui.resultsPanel.classList.add("wide-result");
    if (res.newRecord) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge">최고 합산 기록!</span>');
    ui.resultsScoreLabel.textContent = "합산 점수";
    ui.resultsScore.innerHTML = `${fmt(res.combined)}<small>점</small>`;
    const card = (n, d) =>
      `<div class="relay-card${res.winner === n ? " winner" : ""}"><div class="who"><span>플레이어 ${n}</span><em>${res.winner === n ? "승리!" : res.winner === 0 ? "무승부" : ""}</em></div><strong>${fmt(d.score)}<small style="font-size:12px;font-weight:800;color:var(--ink-soft)">점</small></strong><span>${d.distance}m · 복주머니 ${d.pouches}개 · 부채질 ${d.fanUses}회</span></div>`;
    ui.resultsExtra.innerHTML = `<div class="relay-grid">${card(1, res.p1)}${card(2, res.p2)}</div>${achievementsHtml(res)}`;
    ui.resultsNote.hidden = false;
    ui.resultsNote.textContent = res.newRecord ? "최고 합산 기록을 세웠어요! 환상의 호흡이었어요." : `최고 합산 기록은 ${fmt(res.best.combined)}점이에요. 다시 도전해 볼까요?`;
    ui.resultsPrimaryLabel.textContent = "다시 이어달리기";
    ui.resultsPrimarySub.hidden = false;
    ui.resultsPrimarySub.textContent = "새로운 바람으로 한 번 더";
    ui.resultsPrimary.setAttribute("aria-label", "이어달리기에 다시 도전");
    ui.resultsExtraBtn.hidden = false;
    ui.resultsExtraBtn.textContent = "기록 보기";
    ui.resultsShareBtn.hidden = false;
    ui.resultsKeyhint.textContent = "Enter 다시 이어달리기 · Esc 처음으로";
    res.primary = "restart-relay";
  }
}

function performPrimary() {
  if (!results) return;
  const res = results;
  if (res.kind === "stage") {
    if (res.primary === "next" && res.nextStage !== null && !res.challenge) startStage(res.nextStage);
    else startStage(res.stageIndex, { challenge: !!res.challenge });
  } else if (res.kind === "endless") startEndless();
  else if (res.kind === "daily") startDaily();
  else if (res.kind === "weekly") startWeekly({ weekKey: res.week });
  else if (res.kind === "coop") startCoop();
  else if (res.kind === "relay-pass") beginRelayLeg(1);
  else if (res.kind === "relay-final") startRelay();
}
function performSecondary() {
  if (!results) return;
  if (results.kind === "stage") startStage(results.stageIndex, { challenge: false });
}
function performExtra() {
  if (!results) return;
  if (["endless", "daily", "weekly", "coop", "relay-final"].includes(results.kind)) openModal("records");
}
function resultsHome() {
  if (results && results.kind === "stage") showStages(results.stageIndex);
  else goTitle();
}
function resultsEscape() {
  if (!results) {
    goTitle();
    return;
  }
  if (results.kind === "stage") showStages(results.stageIndex);
  else goTitle();
}

const PI2 = Math.PI * 2;
let view = null;
function calmFx() {
  return !fxAmbientOn();
}
function viewAnchor() {
  return view ? view.anchorX : layout.anchorX;
}
function viewRopeBase() {
  return view ? view.ropeY : layout.ropeY;
}
function viewWalkerH() {
  return view ? view.walkerH : layout.walkerH;
}
function ropeYAt(x, dist, time, wind) {
  const base = viewRopeBase();
  const ax = viewAnchor();
  const calm = calmFx();
  const wave = calm ? 0 : 1.7 * Math.sin(time * 0.9 + x * 0.02);
  const wv = wind && !calm ? Math.sin(time * 5 + x * 0.025) * 1.4 : 0;
  return base + Math.sin((x - ax) * 0.011 + dist * 0.12) * 3 + wave + (wind || 0) * wv;
}
function rrPath(x, y, w, h, r) {
  const q = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + q, y);
  ctx.lineTo(x + w - q, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + q);
  ctx.lineTo(x + w, y + h - q);
  ctx.quadraticCurveTo(x + w, y + h, x + w - q, y + h);
  ctx.lineTo(x + q, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - q);
  ctx.lineTo(x, y + q);
  ctx.quadraticCurveTo(x, y, x + q, y);
  ctx.closePath();
}
function fillRR(x, y, w, h, r, color) {
  rrPath(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}
function heartPath(cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.42);
  ctx.bezierCurveTo(cx - s * 1.0, cy - s * 0.16, cx - s * 0.62, cy - s * 0.92, cx, cy - s * 0.34);
  ctx.bezierCurveTo(cx + s * 0.62, cy - s * 0.92, cx + s * 1.0, cy - s * 0.16, cx, cy + s * 0.42);
  ctx.closePath();
}
function drawGlass(x, y, w, h, r) {
  const hc = save.settings.contrast === "high";
  rrPath(x, y, w, h, r);
  ctx.fillStyle = hc ? "rgba(255,253,247,0.98)" : "rgba(255,247,233,0.92)";
  ctx.fill();
  ctx.strokeStyle = hc ? "rgba(59,36,22,0.95)" : "rgba(90,52,24,0.22)";
  ctx.lineWidth = hc ? 2 : 1.2;
  ctx.stroke();
}

function drawCloud(x, y, s, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#fff8ea";
  ctx.beginPath();
  ctx.ellipse(x, y, 36 * s, 15 * s, 0, 0, PI2);
  ctx.ellipse(x - 28 * s, y + 4 * s, 22 * s, 11 * s, 0, 0, PI2);
  ctx.ellipse(x + 26 * s, y + 3 * s, 24 * s, 11 * s, 0, 0, PI2);
  ctx.ellipse(x + 6 * s, y - 9 * s, 22 * s, 13 * s, 0, 0, PI2);
  ctx.ellipse(x - 10 * s, y - 4 * s, 18 * s, 10 * s, 0, 0, PI2);
  ctx.fill();
  ctx.restore();
}

function drawKite(x, y, s, color, rot, time, stringToY) {
  ctx.save();
  ctx.strokeStyle = "rgba(70,45,30,0.28)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, y + 24 * s);
  ctx.quadraticCurveTo(x - 35 * s, y + (stringToY - y) * 0.5, x - 20 * s, stringToY);
  ctx.stroke();
  ctx.translate(x, y);
  ctx.rotate(rot + Math.sin(time * 1.1 + x * 0.01) * 0.06);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(16, 0);
  ctx.lineTo(0, 28);
  ctx.lineTo(-16, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,248,234,0.38)";
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(16, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(70,45,30,0.5)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(0, 28);
  ctx.moveTo(-16, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,246,225,0.75)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.quadraticCurveTo(10 + Math.sin(time * 3) * 4, 42, 3 + Math.sin(time * 3 + 1) * 5, 56);
  ctx.quadraticCurveTo(-6 + Math.sin(time * 3 + 2) * 4, 68, 2, 80);
  ctx.stroke();
  ctx.restore();
}

function drawPine(x, baseY, s, color) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillStyle = "#6f4a33";
  ctx.fillRect(-3.5, -22, 7, 24);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    const y = -20 - i * 20;
    const w = 28 - i * 6;
    ctx.beginPath();
    ctx.moveTo(0, y - 26);
    ctx.quadraticCurveTo(w * 0.35, y - 8, w, y);
    ctx.quadraticCurveTo(w * 0.4, y + 1, 0, y - 2);
    ctx.quadraticCurveTo(-w * 0.4, y + 1, -w, y);
    ctx.quadraticCurveTo(-w * 0.35, y - 8, 0, y - 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHanok(x, baseY, s, th, variant) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillStyle = "rgba(40,24,14,0.16)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 54, 7, 0, 0, PI2);
  ctx.fill();
  // plaster wall
  ctx.fillStyle = variant % 2 === 0 ? "#f6e8cf" : "#f1dfc4";
  ctx.fillRect(-34, -46, 68, 46);
  // wooden pillars / frame
  ctx.fillStyle = th.wood;
  ctx.fillRect(-36, -48, 5, 48);
  ctx.fillRect(31, -48, 5, 48);
  ctx.fillRect(-2.5, -46, 4, 46);
  // door and window glow
  ctx.fillStyle = variant % 3 === 0 ? "#ffd487" : "#ffe5aa";
  fillRR(-25, -38, 19, 24, 2, ctx.fillStyle);
  fillRR(8, -38, 18, 15, 2, ctx.fillStyle);
  ctx.strokeStyle = "rgba(110,70,35,0.7)";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-25, -38, 19, 24);
  ctx.beginPath();
  ctx.moveTo(-15.5, -38);
  ctx.lineTo(-15.5, -14);
  ctx.moveTo(-25, -26);
  ctx.lineTo(-6, -26);
  ctx.moveTo(8, -30.5);
  ctx.lineTo(26, -30.5);
  ctx.moveTo(17, -38);
  ctx.lineTo(17, -23);
  ctx.stroke();
  // step
  ctx.fillStyle = "rgba(80,48,28,0.42)";
  ctx.fillRect(-37, -2, 74, 4);
  // curved tile roof
  ctx.fillStyle = th.roof;
  ctx.beginPath();
  ctx.moveTo(-30, -68);
  ctx.lineTo(30, -68);
  ctx.quadraticCurveTo(48, -59, 61, -46);
  ctx.quadraticCurveTo(42, -49, 34, -46);
  ctx.lineTo(-34, -46);
  ctx.quadraticCurveTo(-42, -49, -61, -46);
  ctx.quadraticCurveTo(-48, -59, -30, -68);
  ctx.closePath();
  ctx.fill();
  // roof highlight and eave shadow
  ctx.strokeStyle = hexA("#ffffff", 0.16);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-28, -65.5);
  ctx.lineTo(28, -65.5);
  ctx.stroke();
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(-33, -48.5, 66, 2.5);
  ctx.restore();
}

function drawStall(x, baseY, s, th, idx) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  // poles
  ctx.fillStyle = th.wood;
  ctx.fillRect(-40, -60, 4, 60);
  ctx.fillRect(36, -60, 4, 60);
  // striped awning
  const cols = [th.accent, "#fff3dc", th.lantern[1], "#fff3dc", th.lantern[2], "#fff3dc"];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = cols[mod(i + idx, cols.length)];
    ctx.beginPath();
    ctx.moveTo(-48 + i * 16, -68);
    ctx.lineTo(-48 + (i + 1) * 16, -68);
    ctx.lineTo(-48 + (i + 1) * 16 + 4, -46);
    ctx.lineTo(-48 + i * 16 + 4, -46);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "rgba(70,40,20,0.18)";
  ctx.fillRect(-44, -47, 92, 4);
  // table / counter
  ctx.fillStyle = "#f3e3c8";
  ctx.fillRect(-38, -34, 76, 34);
  ctx.fillStyle = th.wood;
  ctx.fillRect(-42, -38, 84, 7);
  // goods
  const goods = [th.lantern[0], th.lantern[1], th.lantern[2], th.lantern[0], th.lantern[1]];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = goods[mod(i + idx, goods.length)];
    ctx.beginPath();
    ctx.arc(-28 + i * 14, -42, 5.5, Math.PI, PI2);
    ctx.fill();
  }
  // hanging small lanterns
  for (const dx of [-44, 44]) {
    ctx.fillStyle = th.lantern[1];
    fillRR(dx - 4, -44, 8, 12, 3.5, ctx.fillStyle);
  }
  ctx.restore();
}

function drawZelkova(x, baseY, s, th) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  // trunk
  ctx.fillStyle = "#5d4533";
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.quadraticCurveTo(-13, -120, -22, -235);
  ctx.lineTo(16, -240);
  ctx.quadraticCurveTo(12, -120, 20, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(40,25,15,0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-5, -20);
  ctx.quadraticCurveTo(-2, -110, -8, -210);
  ctx.stroke();
  // branches
  ctx.strokeStyle = "#5d4533";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-2, -195);
  ctx.quadraticCurveTo(-50, -230, -86, -252);
  ctx.moveTo(4, -205);
  ctx.quadraticCurveTo(54, -225, 92, -246);
  ctx.stroke();
  // canopy blobs
  const greens = [shade(th.nearHill, -26), shade(th.nearHill, -8), shade(th.nearHill, 18), shade(th.midHill, 12)];
  const blobs = [
    [-74, -258, 62], [8, -302, 76], [86, -260, 64], [-28, -330, 54], [46, -344, 48], [-112, -300, 42], [122, -306, 44], [0, -248, 66],
  ];
  blobs.forEach(([bx, by, r], i) => {
    ctx.fillStyle = greens[i % greens.length];
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, PI2);
    ctx.fill();
  });
  // leaf light dabs
  ctx.fillStyle = "rgba(255,246,200,0.16)";
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(-80 + i * 23, -330 + (i % 3) * 20, 13, 0, PI2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBoat(x, y, s, th, idx, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 1.3 + idx) * 1.8);
  ctx.scale(s, s);
  // sail
  ctx.fillStyle = "rgba(255,246,226,0.9)";
  ctx.beginPath();
  ctx.moveTo(-4, -48);
  ctx.quadraticCurveTo(24, -26, 16, 2);
  ctx.lineTo(-4, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,52,24,0.4)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -52);
  ctx.lineTo(-4, 4);
  ctx.stroke();
  // hull
  ctx.fillStyle = idx % 2 === 0 ? "#7b5037" : "#6a4632";
  ctx.beginPath();
  ctx.moveTo(-36, 0);
  ctx.quadraticCurveTo(-22, 14, 26, 12);
  ctx.quadraticCurveTo(40, 8, 46, -2);
  ctx.lineTo(22, 3);
  ctx.lineTo(-24, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hexA("#ffffff", 0.22);
  ctx.beginPath();
  ctx.ellipse(0, 16, 32, 4, 0, 0, PI2);
  ctx.fill();
  ctx.restore();
}

function drawSpectator(x, baseY, s, color, skin, idx, time, hype) {
  const calm = calmFx();
  const bob = Math.sin(time * 2.4 + idx * 1.3) * 2.2 * s * (calm ? 0.3 : 1) + (hype > 0.2 && !calm ? Math.abs(Math.sin(time * 7 + idx)) * 6 * s * hype : 0);
  ctx.save();
  ctx.translate(x, baseY + bob);
  ctx.scale(s, s);
  // body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.quadraticCurveTo(-17, -32, -9, -45);
  ctx.lineTo(9, -45);
  ctx.quadraticCurveTo(17, -32, 13, 0);
  ctx.closePath();
  ctx.fill();
  // sash
  ctx.fillStyle = "rgba(255,246,232,0.78)";
  ctx.fillRect(-12, -27, 24, 4);
  // arms
  const raise = idx % 3 === 1 || (hype > 0.2 && idx % 2 === 0);
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  if (raise) {
    const sw = Math.sin(time * 6 + idx) * 3;
    ctx.moveTo(-10, -38);
    ctx.lineTo(-19 + sw, -56);
    ctx.moveTo(10, -38);
    ctx.lineTo(19 - sw, -56);
  } else {
    ctx.moveTo(-12, -38);
    ctx.lineTo(-16, -24);
    ctx.moveTo(12, -38);
    ctx.lineTo(16, -24);
  }
  ctx.stroke();
  // hands
  ctx.fillStyle = skin;
  if (raise) {
    ctx.beginPath();
    ctx.arc(-20, -58, 3.5, 0, PI2);
    ctx.arc(20, -58, 3.5, 0, PI2);
    ctx.fill();
  }
  // head
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, -55, 10, 0, PI2);
  ctx.fill();
  // hair / hat
  ctx.fillStyle = "#2a1d2b";
  ctx.beginPath();
  ctx.arc(0, -58, 10.4, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fill();
  if (idx % 4 === 0) {
    ctx.beginPath();
    ctx.ellipse(0, -64, 17, 3.6, 0, 0, PI2);
    ctx.fill();
  } else if (idx % 4 === 2) {
    ctx.fillStyle = "#e05d4a";
    ctx.fillRect(-8, -68, 16, 5);
  }
  // little fan for some
  if (idx % 3 === 2) {
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(16, -26);
    ctx.arc(16, -26, 9, -1.25, 0.25);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawLantern(x, y, color, time, k, wind, s = 1) {
  const calm = calmFx();
  const sway = Math.sin(time * 1.7 + k * 1.1) * (calm ? 0.02 : 0.085) + (wind || 0) * (calm ? 0.02 : 0.17);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  // cord
  ctx.strokeStyle = "rgba(80,50,30,0.55)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 7 * s);
  ctx.stroke();
  // soft glow
  ctx.fillStyle = hexA(color, 0.18);
  ctx.beginPath();
  ctx.arc(0, 20 * s, 23 * s, 0, PI2);
  ctx.fill();
  // caps
  fillRR(-5.5 * s, 6 * s, 11 * s, 4 * s, 1.5, "#6b4a2f");
  fillRR(-4.5 * s, 30 * s, 9 * s, 3.5 * s, 1.5, "#6b4a2f");
  // body
  ctx.fillStyle = color;
  rrPath(-8 * s, 9 * s, 16 * s, 22 * s, 7 * s);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.36)";
  rrPath(-5 * s, 12 * s, 5 * s, 13 * s, 2.5 * s);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,45,20,0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 10 * s);
  ctx.lineTo(0, 30 * s);
  ctx.stroke();
  // tassel
  ctx.strokeStyle = "#9b6a2a";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 33.5 * s);
  ctx.lineTo(0, 41 * s);
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(0, 42 * s, 2.6 * s, 0, PI2);
  ctx.fill();
  ctx.restore();
}

function drawGarland(time, scrollPx, th, yBase, wind) {
  const off = scrollPx * 0.45;
  const sag = layout.short ? 9 : 17;
  const yAt = (x) => yBase + Math.sin((x + off) * 0.0065) * sag + Math.sin((x + off) * 0.014 + 1.2) * sag * 0.35;
  ctx.strokeStyle = "rgba(70,44,28,0.5)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let x = -20; x <= W + 20; x += 18) {
    const y = yAt(x);
    if (x === -20) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  const spacing = layout.short ? 70 : W < 560 ? 76 : 96;
  const m = mod(off, spacing);
  const k0 = -Math.floor((m + 60) / spacing) - 1;
  for (let k = k0; k * spacing - m < W + 80; k++) {
    const x = k * spacing - m;
    const y = yAt(x);
    drawLantern(x, y, th.lantern[mod(k, th.lantern.length)], time, k, wind, layout.short ? 0.82 : 1);
  }
}

function hillLayer(baseY, amp, freq, phase, color, factor, scrollPx) {
  ctx.beginPath();
  ctx.moveTo(-30, H);
  for (let x = -30; x <= W + 30; x += 20) {
    const wx = x + scrollPx * factor;
    const y = baseY + Math.sin(wx * freq + phase) * amp + Math.sin(wx * freq * 2.3 + phase * 1.7) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W + 30, H);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

const skyCache = new Map();
function sunPlacement() {
  const moon = false;
  const sunR = 42 * clamp(W / 900, 0.62, 1.15) * (layout.short ? 0.82 : 1);
  const sunX = W * 0.8;
  const sunY = Math.max(layout.hudBottom + sunR * 0.9 + 16, Math.min(H * 0.28, layout.ropeY - 150));
  return { moon, sunR, sunX, sunY };
}
function getSkyLayer(themeKey) {
  const key = `${themeKey}|${W}|${H}|${DPR}`;
  if (skyCache.has(key)) return skyCache.get(key);
  const th = STAGE_THEMES[themeKey] || STAGE_THEMES.village;
  const L = layout;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(W * DPR));
  c.height = Math.max(1, Math.round(H * DPR));
  const cc = c.getContext("2d");
  cc.setTransform(DPR, 0, 0, DPR, 0, 0);
  const grad = cc.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, th.skyTop);
  grad.addColorStop(0.56, th.skyMid);
  grad.addColorStop(1, th.skyLow);
  cc.fillStyle = grad;
  cc.fillRect(0, 0, W, H);
  const moon = themeKey === "fullmoon";
  const sunR = (moon ? 56 : 42) * clamp(W / 900, 0.62, 1.15) * (L.short ? 0.82 : 1);
  const sunX = W * 0.8;
  const sunY = Math.max(L.hudBottom + sunR * 0.9 + 16, Math.min(H * 0.28, L.ropeY - 150));
  const gl = cc.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.7);
  gl.addColorStop(0, th.sunGlow);
  gl.addColorStop(1, "rgba(255,255,255,0)");
  cc.fillStyle = gl;
  cc.beginPath();
  cc.arc(sunX, sunY, sunR * 2.7, 0, PI2);
  cc.fill();
  cc.fillStyle = th.sun;
  cc.beginPath();
  cc.arc(sunX, sunY, sunR, 0, PI2);
  cc.fill();
  if (moon) {
    cc.fillStyle = "rgba(190,165,120,0.34)";
    for (const [dx, dy, rr] of [[-0.28, -0.2, 0.2], [0.24, 0.1, 0.15], [-0.05, 0.34, 0.12], [0.32, -0.34, 0.1]]) {
      cc.beginPath();
      cc.arc(sunX + dx * sunR, sunY + dy * sunR, rr * sunR, 0, PI2);
      cc.fill();
    }
  }
  skyCache.set(key, c);
  if (skyCache.size > 10) skyCache.delete(skyCache.keys().next().value);
  return c;
}

function drawBackdrop(themeKey, scrollDist, time, r, wind) {
  const th = STAGE_THEMES[themeKey] || STAGE_THEMES.village;
  const style = th.style || themeKey;
  const L = layout;
  const calm = calmFx();
  const dist = scrollDist || 0;
  const scrollPx = dist * L.pxPerMeter;
  const groundY = L.groundY;
  const horizonY = L.horizonY;
  const windAmt = wind || 0;

  // 1) 하늘 · 해·달 (테마별 오프스크린 캐시)
  ctx.drawImage(getSkyLayer(themeKey), 0, 0, W, H);
  const sp = sunPlacement();
  const moon = themeKey === "fullmoon";
  const sunX = moon ? W * 0.8 : sp.sunX;
  const sunY = moon ? Math.max(L.hudBottom + 56 * 0.9 + 16, Math.min(H * 0.28, L.ropeY - 150)) : sp.sunY;

  // 3) 별 · 불꽃 (보름달 축제)
  if (themeKey === "fullmoon") {
    for (let i = 0; i < 36; i++) {
      const x = mod(i * 197 + 37, W);
      const y = L.hudBottom + 8 + mod(i * 113 + 17, Math.max(30, horizonY - L.hudBottom - 40));
      const a = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(time * 1.6 + i));
      ctx.fillStyle = `rgba(255,243,201,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.3 + (i % 3) * 0.4, 0, PI2);
      ctx.fill();
    }
    for (let k = 0; k < 3; k++) {
      const ph = mod(time * (calm ? 0.08 : 0.2) + k * 0.37, 1);
      if (ph > 0.68) continue;
      const cx = W * (0.24 + 0.17 * k) + (k === 2 ? W * 0.22 : 0);
      const cy = sunY + (k % 2 === 0 ? 34 : -24);
      const rad = 18 + ph * 68;
      const a = (1 - ph / 0.68) * 0.75;
      const col = th.lantern[k % th.lantern.length];
      ctx.strokeStyle = hexA(col, a);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, PI2);
      ctx.stroke();
      ctx.fillStyle = hexA(col, a);
      for (let j = 0; j < 9; j++) {
        const ang = (j / 9) * PI2 + k;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad, 2.3, 0, PI2);
        ctx.fill();
      }
    }
  }

  // 4) 구름
  const cloudN = perf.low ? 3 : 5;
  for (let i = 0; i < cloudN; i++) {
    const x = mod(i * 263 + (calm ? 0 : time * (4 + i * 1.4)) - (calm ? 0 : scrollPx * 0.02), W + 260) - 130;
    const y = L.hudBottom + 30 + (i % 3) * 36;
    drawCloud(x, y, 0.62 + (i % 3) * 0.2, 0.55 - (i % 2) * 0.13);
  }

  // 5) 연날리기
  if (style === "village" || style === "market" || style === "zelkova" || style === "dano" || style === "snow") {
    const kt = calm ? 0 : time;
    const kx = W * 0.6 + Math.sin(kt * 0.5) * 12;
    const ky = L.hudBottom + 104 + Math.sin(kt * 0.8) * 8;
    if (ky < viewRopeBase() - 80) drawKite(kx, ky, 0.78, th.accent, 0.1, kt, groundY);
    if (style !== "village" && style !== "snow" && !perf.low) {
      const kx2 = W * 0.9 + Math.sin(kt * 0.4 + 1) * 10;
      const ky2 = L.hudBottom + 66 + Math.sin(kt * 0.7 + 2) * 7;
      drawKite(kx2, ky2, 0.62, th.lantern[2], -0.08, kt + 1, groundY);
    }
  }

  // 6) 먼 산 · 중간 산
  hillLayer(horizonY - (L.short ? 20 : 34), L.short ? 11 : 22, 0.0052, 0.6, th.farHill, 0.04, scrollPx);
  hillLayer(horizonY - 4, L.short ? 12 : 24, 0.0075, 2.1, th.midHill, 0.09, scrollPx);

  // 7) 강 테마: 먼 기슭 · 물
  const river = style === "river";
  if (river) {
    ctx.fillStyle = th.nearHill;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    for (let x = 0; x <= W + 20; x += 24) {
      ctx.lineTo(x, horizonY + 8 + Math.sin((x + scrollPx * 0.06) * 0.01) * 4);
    }
    ctx.lineTo(W, groundY + 10);
    ctx.lineTo(0, groundY + 10);
    ctx.closePath();
    ctx.fill();
  } else {
    hillLayer(horizonY + 15, L.short ? 9 : 17, 0.009, 1.3, shade(th.nearHill, -4), 0.16, scrollPx);
    ctx.fillStyle = shade(th.nearHill, -8);
    ctx.fillRect(0, horizonY + 24, W, H - horizonY - 24);
  }

  // 8) 마을 한옥 · 소나무
  const houseSpacing = L.short ? 215 : 285;
  const houseOff = scrollPx * (river ? 0.14 : 0.26);
  const houseBaseY = river ? horizonY + 20 : groundY + (L.short ? 3 : 8);
  const houseS = river ? 0.5 : (L.short ? 0.7 : L.phone ? 0.78 : 0.92);
  const startIdx = Math.floor(houseOff / houseSpacing) - 1;
  for (let k = startIdx; k * houseSpacing - houseOff < W + 200; k++) {
    const hx = k * houseSpacing - houseOff + 70;
    const h = Math.abs((k * 7919) % 100) / 100;
    const s = houseS * (0.82 + h * 0.28);
    if (river && k % 2 === 0) drawHanok(hx, houseBaseY, s, th, k);
    else if (!river) {
      drawHanok(hx, houseBaseY, s, th, k);
      if (k % 3 === 0) drawPine(hx + (h > 0.5 ? -74 : 78), houseBaseY, (L.short ? 0.6 : 0.78) * (0.85 + h * 0.2), shade(th.nearHill, -24));
      if (style === "market" && k % 2 === 1 && !perf.low) drawStall(hx + 132, groundY + 4, (L.short ? 0.62 : 0.82), th, k);
    }
  }

  // 9) 테마별 장식
  if (style === "zelkova" || style === "dano") {
    const treeSpacing = 570;
    const treeOff = scrollPx * 0.2;
    const tStart = Math.floor(treeOff / treeSpacing) - 1;
    for (let k = tStart; k * treeSpacing - treeOff < W + 420; k++) {
      const tx = k * treeSpacing - treeOff + 250;
      drawZelkova(tx, groundY - 4, (L.short ? 0.62 : L.phone ? 0.7 : 0.86), th);
    }
  }
  if (river) {
    const wTop = horizonY + 24;
    const wBot = groundY - 4;
    const wg = ctx.createLinearGradient(0, wTop, 0, wBot);
    wg.addColorStop(0, "#b7dfe0");
    wg.addColorStop(0.5, th.ground);
    wg.addColorStop(1, "#4d7ca4");
    ctx.fillStyle = wg;
    ctx.fillRect(0, wTop, W, Math.max(10, wBot - wTop));
    // 물결 반짝임
    ctx.strokeStyle = "rgba(255,255,255,0.24)";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 13; i++) {
      const y = wTop + 12 + i * ((wBot - wTop - 16) / 13);
      const x = mod(i * 137 - scrollPx * (0.08 + (i % 3) * 0.03) + time * 5, W + 140) - 70;
      ctx.beginPath();
      ctx.moveTo(x - 32, y);
      ctx.quadraticCurveTo(x, y - 3 + (i % 2) * 2, x + 32, y);
      ctx.stroke();
    }
    // 돛단배
    for (let b = 0; b < 2; b++) {
      const bx = mod(W * 0.22 + b * W * 0.5 - scrollPx * 0.11 + time * 3, W + 260) - 130;
      const by = wTop + 44 + b * (L.short ? 14 : 26);
      if (by < wBot - 8) drawBoat(bx, by, L.short ? 0.58 : 0.78, th, b, time);
    }
  }

  // 10) 앞쪽 땅 / 강둑
  const gg = ctx.createLinearGradient(0, groundY - 6, 0, H);
  gg.addColorStop(0, shade(th.ground, 10));
  gg.addColorStop(1, shade(th.ground, -32));
  ctx.fillStyle = gg;
  ctx.fillRect(0, groundY - 4, W, H - groundY + 4);
  ctx.fillStyle = "rgba(50,30,15,0.12)";
  ctx.fillRect(0, groundY - 4, W, 4);

  // 11) 구경꾼
  const crowdS = clamp(W / 1000, 0.72, 1.06) * (L.short ? 0.78 : 1);
  const crowdSpacing = 68 * crowdS;
  const crowdOff = scrollPx * 0.36;
  const crowdBase = groundY + (L.short ? 10 : 20);
  const cStart = Math.floor(crowdOff / crowdSpacing) - 1;
  const skin = ["#f4c9a2", "#efbe92", "#f8d3b0", "#e7b489"];
  const hype = r && r.endReason === "clear" ? 1 : 0;
  for (let k = cStart; k * crowdSpacing - crowdOff < W + 80; k++) {
    if (perf.low && mod(k, 2) !== 0) continue;
    const cx = k * crowdSpacing - crowdOff + 34;
    const ci = mod(k * 5 + (k < 0 ? 3 : 0), th.crowd.length);
    drawSpectator(cx, crowdBase + (k % 2 === 0 ? 0 : 3), crowdS * (0.88 + (mod(k * 13, 5) / 5) * 0.24), th.crowd[ci], skin[mod(k, skin.length)], k, time, hype);
  }

  // 12) 청사초롱 가랜드
  const garlandY = clamp(viewRopeBase() - (L.short ? 138 : 162), L.hudBottom + 34, H);
  drawGarland(time, scrollPx, th, garlandY, windAmt);

  // 13) 떠다니는 불티/꽃잎/눈송이
  if (!calm) {
    if (style === "snow") {
      const num = perf.low ? 28 : 56;
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < num; i++) {
        const px = mod(i * 151 + time * (14 + (i % 5) * 4) - scrollPx * 0.18, W + 50) - 25;
        const py = mod(i * 97 + time * (22 + (i % 4) * 7), H + 20) - 10;
        const a = 0.5 + 0.35 * Math.sin(time * 2 + i);
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(px, py, 1.4 + (i % 3) * 0.9, 0, PI2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (style === "dano") {
      const num = perf.low ? 12 : 24;
      for (let i = 0; i < num; i++) {
        const px = mod(i * 193 + time * (10 + (i % 4) * 4) - scrollPx * 0.22, W + 50) - 25;
        const py = mod(i * 89 + time * (12 + (i % 3) * 5), H + 20) - 10;
        const a = 0.45 + 0.35 * Math.sin(time * 1.7 + i);
        ctx.fillStyle = hexA(th.petal || "#ffb3d9", a);
        ctx.beginPath();
        ctx.ellipse(px, py, 3.2 + (i % 2), 1.8, time + i, 0, PI2);
        ctx.fill();
      }
    } else {
      const num = perf.low ? 6 : 12;
      for (let i = 0; i < num; i++) {
        const px = mod(i * 173 + time * (8 + (i % 4) * 3) - scrollPx * 0.2, W + 40) - 20;
        const py = L.hudBottom + 60 + mod(i * 97 + time * (4 + (i % 3) * 2), Math.max(60, H - L.hudBottom - L.ctrlH - 110));
        const a = 0.18 + 0.28 * (0.5 + 0.5 * Math.sin(time * 1.8 + i * 1.7));
        ctx.fillStyle = themeKey === "fullmoon" ? `rgba(255,214,130,${a.toFixed(3)})` : `rgba(255,244,214,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.6 + (i % 3) * 0.7, 0, PI2);
        ctx.fill();
      }
    }
  }
}

function drawPole(x, groundY, ry, th, k, time, wind, opts = {}) {
  const s = (layout.short ? 0.8 : 1) * (opts.finish ? 1.12 : 1);
  const topY = ry - (layout.short ? 58 : 76) * s - (opts.finish ? 12 : 0);
  const calm = calmFx();
  ctx.save();
  // 장대
  ctx.strokeStyle = "#7a5238";
  ctx.lineWidth = (opts.finish ? 9 : 7) * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.lineTo(x, topY);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,236,200,0.35)";
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(x - 1.6 * s, groundY - 4);
  ctx.lineTo(x - 1.6 * s, topY + 4);
  ctx.stroke();
  // 오색 감기
  const colors = [th.accent, th.lantern[1], th.lantern[2], "#fff3dc"];
  let band = 0;
  for (let y = groundY - 16; y > ry + 8; y -= 21 * s) {
    ctx.strokeStyle = colors[mod(band + k, colors.length)];
    ctx.lineWidth = 6.5 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 7 * s);
    ctx.stroke();
    band++;
  }
  // 꼭대기 장식
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(x, topY - 4 * s, 5.2 * s, 0, PI2);
  ctx.fill();
  ctx.fillStyle = "#c9482f";
  ctx.beginPath();
  ctx.arc(x, topY - 4 * s, 2.2 * s, 0, PI2);
  ctx.fill();
  // 깃발
  const baseCol = opts.finish ? "#ffd166" : th.lantern[mod(k + 1, th.lantern.length)];
  const wave = Math.sin(time * 4 + k * 1.4) * (calm ? 1.2 : 4.5) + (wind || 0) * (calm ? 1.5 : 8);
  const fw = opts.finish ? 64 * s : 32 * s;
  const fh = opts.finish ? 36 * s : 21 * s;
  const fx0 = x + 3 * s;
  const fy0 = topY - (opts.finish ? 14 : 4) * s;
  ctx.fillStyle = baseCol;
  ctx.beginPath();
  ctx.moveTo(fx0, fy0);
  ctx.quadraticCurveTo(fx0 + fw * 0.45, fy0 + 2 * s + wave * 0.4, fx0 + fw, fy0 + 4 * s + wave);
  ctx.lineTo(fx0 + fw * 0.86, fy0 + fh * 0.55 + wave * 0.6);
  ctx.lineTo(fx0 + fw, fy0 + fh + wave * 0.8);
  ctx.quadraticCurveTo(fx0 + fw * 0.45, fy0 + fh - 1 * s + wave * 0.3, fx0, fy0 + fh);
  ctx.closePath();
  ctx.fill();
  if (opts.finish) {
    ctx.strokeStyle = "rgba(120,65,0,0.4)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#5c3300";
    ctx.font = `900 ${Math.round(16 * s)}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("결승", fx0 + fw * 0.44, fy0 + fh * 0.52 + wave * 0.2);
  } else {
    ctx.fillStyle = "rgba(255,246,226,0.55)";
    ctx.beginPath();
    ctx.arc(fx0 + fw * 0.42, fy0 + fh * 0.48, 4.2 * s, 0, PI2);
    ctx.fill();
  }
  // 장대 아래 리본
  if (!calm) {
    ctx.strokeStyle = hexA(th.lantern[1], 0.8);
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    ctx.moveTo(x + 2 * s, ry + 28 * s);
    ctx.quadraticCurveTo(x + 15 * s + wave * 0.7, ry + 40 * s, x + 9 * s + wave, ry + 54 * s);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPolesAndRope(r, themeKey, time, wind, opts = {}) {
  const th = STAGE_THEMES[themeKey] || STAGE_THEMES.village;
  const L = layout;
  const dist = r.distance;
  const ax = viewAnchor();
  const pxm = L.pxPerMeter;
  const groundY = L.groundY;
  const spacing = 56;
  const halfWorld = (W / 2 + 130) / pxm;
  const k0 = Math.max(0, Math.floor((dist - halfWorld) / spacing));
  const k1 = Math.ceil((dist + halfWorld) / spacing);
  // 장대
  for (let k = k0; k <= k1; k++) {
    const pd = k * spacing;
    if (r.stage && pd > r.stage.length - 4) continue;
    const wx = ax + (pd - dist) * pxm;
    if (wx < -70 || wx > W + 70) continue;
    const ry = ropeYAt(wx, dist, time, wind);
    drawPole(wx, groundY, ry, th, k, time, wind, {});
  }
  if (r.stage && opts.showFinish !== false) {
    const fx = ax + (r.stage.length - dist) * pxm;
    if (fx > -110 && fx < W + 170) {
      const ry = ropeYAt(fx, dist, time, wind);
      drawPole(fx, groundY, ry, th, 9, time, wind, { finish: true });
    }
  }
  // 줄
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(35,20,10,0.32)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let x = -20; x <= W + 20; x += 14) {
    const y = ropeYAt(x, dist, time, wind) + 2.5;
    if (x === -20) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = "#eed7a8";
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  for (let x = -20; x <= W + 20; x += 14) {
    const y = ropeYAt(x, dist, time, wind);
    if (x === -20) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,250,235,0.85)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = -20; x <= W + 20; x += 14) {
    const y = ropeYAt(x, dist, time, wind) - 1;
    if (x === -20) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // 밧줄 꼬임 표시
  ctx.strokeStyle = "rgba(120,85,45,0.35)";
  ctx.lineWidth = 1.3;
  const wrapOff = mod(dist * pxm, 26);
  for (let x = -wrapOff; x < W + 26; x += 26) {
    const y = ropeYAt(x, dist, time, wind);
    ctx.beginPath();
    ctx.moveTo(x - 2.4, y - 2);
    ctx.lineTo(x + 2.4, y + 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawItems(r, time, wind) {
  if (!r || !Array.isArray(r.items)) return;
  const L = layout;
  const ax = viewAnchor();
  const pxm = L.pxPerMeter;
  const s = viewWalkerH() / 112;
  for (const it of r.items) {
    if (it.done) continue;
    const wx = ax + (it.at - r.distance) * pxm;
    if (wx < -70 || wx > W + 90) continue;
    const ry = ropeYAt(wx, r.distance, time, wind);
    const hx = wx + it.side * 20 * s;
    const hy = ry + (it.type === "pouch" ? 47 : 41) * s;
    const near = it.at - r.distance;
    const pulse = 0.5 + 0.5 * Math.sin(time * 6 + it.id * 1.7);
    // 줄에 매단 끈
    ctx.strokeStyle = "rgba(80,50,30,0.6)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(wx + it.side * 6 * s, ry + 2);
    ctx.quadraticCurveTo(hx, ry + 18 * s, hx, hy - (it.type === "pouch" ? 13 : 10) * s);
    ctx.stroke();
    // 은은한 빛
    const col = it.type === "pouch" ? "#ffd166" : "#7fe3d0";
    ctx.fillStyle = hexA(col, 0.16 + (near < 12 ? pulse * 0.14 : 0.05));
    ctx.beginPath();
    ctx.arc(hx, hy, (25 + pulse * 5) * s, 0, PI2);
    ctx.fill();
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(s, s);
    if (it.type === "pouch") {
      // 복주머니
      ctx.fillStyle = "#e0573f";
      ctx.beginPath();
      ctx.moveTo(-7, -11);
      ctx.lineTo(7, -11);
      ctx.quadraticCurveTo(14, -2, 12, 8);
      ctx.quadraticCurveTo(8, 16, 0, 16);
      ctx.quadraticCurveTo(-8, 16, -12, 8);
      ctx.quadraticCurveTo(-14, -2, -7, -11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,220,170,0.38)";
      ctx.beginPath();
      ctx.ellipse(-4, 2, 3, 6, -0.2, 0, PI2);
      ctx.fill();
      fillRR(-8.5, -13, 17, 5.5, 2.2, "#ffd166");
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -13);
      ctx.quadraticCurveTo(-10, -20, -3, -19);
      ctx.moveTo(5, -13);
      ctx.quadraticCurveTo(10, -20, 3, -19);
      ctx.stroke();
      // 무늬 ◆
      ctx.fillStyle = "#ffe7a8";
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(5, 4);
      ctx.lineTo(0, 10);
      ctx.lineTo(-5, 4);
      ctx.closePath();
      ctx.fill();
      // 리본 꼬리
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, 13);
      ctx.quadraticCurveTo(-15, 20, -12, 24);
      ctx.moveTo(9, 13);
      ctx.quadraticCurveTo(15, 20, 12, 24);
      ctx.stroke();
    } else {
      // 부채
      ctx.save();
      ctx.rotate(-0.12 + Math.sin(time * 2.6 + it.id) * 0.06);
      ctx.fillStyle = "#ffcf5c";
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.arc(0, 10, 19, -Math.PI * 0.9, -Math.PI * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#8f5500";
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.strokeStyle = "rgba(143,85,0,0.55)";
      ctx.lineWidth = 1.2;
      for (const a of [-0.73, -0.58, -0.43, -0.43, -0.28, -0.13]) {
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.lineTo(Math.cos(a) * 18, 10 + Math.sin(a) * 18);
        ctx.stroke();
      }
      ctx.fillStyle = "#3bb3a1";
      ctx.beginPath();
      ctx.arc(0, 10, 4.5, 0, PI2);
      ctx.fill();
      fillRR(-3, 10, 6, 11, 2.5, "#7a4a24");
      ctx.restore();
    }
    ctx.restore();
    // 방향 표시 화살표
    if (near < 13 && near > -1.5) {
      ctx.save();
      ctx.globalAlpha = 0.65 + pulse * 0.35;
      ctx.fillStyle = "#fff6e0";
      ctx.strokeStyle = "rgba(80,45,20,0.4)";
      ctx.lineWidth = 1.5;
      const axx = wx + it.side * 46 * s;
      const ayy = hy - 2 * s;
      ctx.beginPath();
      if (it.side > 0) {
        ctx.moveTo(axx - 5 * s, ayy - 7 * s);
        ctx.lineTo(axx + 4 * s, ayy);
        ctx.lineTo(axx - 5 * s, ayy + 7 * s);
      } else {
        ctx.moveTo(axx + 5 * s, ayy - 7 * s);
        ctx.lineTo(axx - 4 * s, ayy);
        ctx.lineTo(axx + 5 * s, ayy + 7 * s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}
function drawBalanceFan(x, y, dir, color, time, pattern = "plain", accent = "#ffd166") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((dir > 0 ? -0.1 : Math.PI + 0.1) + Math.sin(time * 2.2 + dir) * 0.025);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 21, -0.72, 0.72);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(90,45,16,0.42)";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,247,232,0.62)";
  ctx.lineWidth = 1.2;
  for (const a of [-0.5, -0.25, 0, 0.25, 0.5]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
    ctx.stroke();
  }
  // 부채 무늬(스킨)
  ctx.save();
  ctx.globalAlpha = 0.82;
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 1.5;
  if (pattern === "stripes") {
    for (const rr of [10, 14.5, 18]) {
      ctx.beginPath();
      ctx.arc(0, 0, rr, -0.58, 0.58);
      ctx.stroke();
    }
  } else if (pattern === "dancheong") {
    for (const [rr, cc] of [[7, accent], [11.5, "#fff3dc"], [16, accent]]) {
      ctx.fillStyle = cc;
      ctx.beginPath();
      ctx.arc(Math.cos(0) * rr, Math.sin(0) * rr, 2.1, 0, PI2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 15, -0.5, 0.5);
    ctx.stroke();
  } else if (pattern === "moon") {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(13, 0, 4.2, 0, PI2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(14.7, -1, 3.4, 0, PI2);
    ctx.fill();
  } else if (pattern === "feather") {
    for (const a of [-0.36, 0, 0.36]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      ctx.quadraticCurveTo(Math.cos(a) * 13, Math.sin(a) * 13 - 3, Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.stroke();
    }
  } else if (pattern === "ribbon") {
    for (const a of [-0.32, 0.32]) {
      ctx.beginPath();
      ctx.moveTo(7, Math.sin(a) * 7);
      ctx.quadraticCurveTo(12, Math.sin(a) * 18, 18, Math.sin(a) * 16);
      ctx.stroke();
    }
    ctx.fillStyle = "#fff8e1";
    ctx.beginPath();
    ctx.arc(6, 0, 2.2, 0, PI2);
    ctx.fill();
  } else if (pattern === "stars") {
    for (const [rr, a] of [[10, 0], [15, -0.35], [15, 0.35]]) {
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      ctx.beginPath();
      ctx.arc(px, py, 1.9, 0, PI2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(0, 0, 3.6, 0, PI2);
  ctx.fill();
  ctx.strokeStyle = "rgba(90,45,16,0.45)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();
}

function drawWalker(r, time, opts = {}) {
  const s = viewWalkerH() / 112;
  const wx = opts.screenX !== undefined ? opts.screenX : viewAnchor();
  const baseAlpha = opts.alpha !== undefined ? opts.alpha : 1;
  const wind = clamp((opts.wind !== undefined ? opts.wind : r.windNow) || 0, -1.2, 1.2);
  const ropeDist = opts.ropeDist !== undefined ? opts.ropeDist : r.distance;
  const fy = ropeYAt(wx, ropeDist, time, wind) - 1;
  const falling = r.status === "falling";
  const running = r.status === "running";
  const cheering = r.endReason === "clear";
  const skin = currentSkin();
  let lean = clamp(r.x, -1.15, 1.15) * 0.43;
  let drop = 0;
  let alpha = 1;
  if (falling) {
    const p = clamp(r.fallTimer / PHYS.FALL_TIME, 0, 1);
    lean = r.fallSide * (0.45 + p * 1.15);
    drop = p * p * 170 * s;
    alpha = 1 - Math.max(0, p - 0.72) * 0.9;
  }
  const bounce = running ? Math.abs(Math.sin(r.distance * 2.1)) * 3 * s : 0;
  const walk = running ? Math.sin(r.distance * 2.25) : 0;
  const hop = cheering ? Math.abs(Math.sin(time * 6.5)) * 9 * s : 0;
  const calm = calmFx();
  const danger = running && Math.abs(r.x) > PHYS.WARN;
  const blink = running && !opts.ghost && Math.sin(time * 1.6 + 1.3) > 0.985;

  // 줄 위 그림자
  ctx.save();
  ctx.globalAlpha = 0.22 * alpha * baseAlpha;
  ctx.fillStyle = "#1d1108";
  ctx.beginPath();
  ctx.ellipse(wx, fy + 3, 24 * s, 4 * s, 0, 0, PI2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = alpha * baseAlpha;
  ctx.translate(wx, fy + drop * 0.4 - hop);
  ctx.rotate(lean);
  ctx.translate(0, -bounce);
  ctx.scale(s, s);

  const swing = calm ? Math.sin(time * 3) * 3 : Math.sin(time * 5) * 5;
  // 한삼(소매) 자락 · 허리띠 꼬리
  ctx.lineCap = "round";
  ctx.strokeStyle = skin.sash;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-9, -53);
  ctx.bezierCurveTo(-22, -52, -30 + wind * 16, -44 + swing * 0.5, -38 + wind * 20, -34 + swing);
  ctx.stroke();
  ctx.strokeStyle = skin.right;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-7, -51);
  ctx.bezierCurveTo(-20, -44, -27 + wind * 15, -34 + swing * 0.4, -34 + wind * 18, -24 + swing);
  ctx.stroke();

  // 다리 — 무릎 관절이 함께 굽는 두 마디
  const kneeL = walk * 5;
  ctx.strokeStyle = "#2f3862";
  ctx.lineWidth = 11;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-6, -44);
  ctx.lineTo(-7 + kneeL * 0.55, -25);
  ctx.lineTo(-8 + walk * 6, -5);
  ctx.moveTo(6, -44);
  ctx.lineTo(7 - kneeL * 0.55, -25);
  ctx.lineTo(8 - walk * 6, -5);
  ctx.stroke();
  // 바지(넓은 자락)
  ctx.fillStyle = "#3d4a80";
  ctx.beginPath();
  ctx.moveTo(-14, -48);
  ctx.lineTo(14, -48);
  ctx.lineTo(16, -15);
  ctx.quadraticCurveTo(4, -8, 2, -20);
  ctx.lineTo(0, -29);
  ctx.lineTo(-2, -20);
  ctx.quadraticCurveTo(-4, -8, -16, -15);
  ctx.closePath();
  ctx.fill();
  // 무릎 하이라이트
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.arc(-7 + kneeL * 0.55, -25, 3.8, 0, PI2);
  ctx.arc(7 - kneeL * 0.55, -25, 3.8, 0, PI2);
  ctx.fill();
  // 신발
  fillRR(-17 + walk * 6, -7, 17, 7.5, 3.6, "#231a2b");
  fillRR(1 - walk * 6, -7, 17, 7.5, 3.6, "#231a2b");

  // 저고리
  ctx.fillStyle = "#fff7e7";
  ctx.beginPath();
  ctx.moveTo(-13, -86);
  ctx.quadraticCurveTo(-17, -68, -15, -46);
  ctx.lineTo(15, -46);
  ctx.quadraticCurveTo(17, -68, 13, -86);
  ctx.quadraticCurveTo(0, -93, -13, -86);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(90,60,40,0.2)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // 고름(옷고름)
  ctx.strokeStyle = "#3f66b8";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-7, -86);
  ctx.lineTo(0, -72);
  ctx.lineTo(7, -86);
  ctx.stroke();
  // 허리띠
  fillRR(-15.5, -56, 31, 7.5, 3.6, skin.sash);
  ctx.strokeStyle = skin.accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-14, -52);
  ctx.lineTo(14, -52);
  ctx.stroke();

  // 양팔 소매 + 부채·균형 장대
  const armY = falling ? -88 : -80;
  const poleRot = falling ? r.fallSide * 0.3 : Math.sin(time * 2.4 + r.distance * 0.3) * 0.045 + clamp(r.v || 0, -1, 1) * 0.035;
  ctx.save();
  ctx.translate(0, armY);
  // 소매(팔꿈치가 살짝 굽음)
  ctx.strokeStyle = "#fff7e7";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(-22, -3, -33, 0);
  ctx.moveTo(11, 0);
  ctx.quadraticCurveTo(22, 3, 33, 0);
  ctx.stroke();
  ctx.rotate(poleRot);
  // 장대
  ctx.strokeStyle = "#8a5a36";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-78, 0);
  ctx.lineTo(78, 0);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,226,170,0.65)";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-74, -1.4);
  ctx.lineTo(74, -1.4);
  ctx.stroke();
  // 손
  ctx.fillStyle = "#f5c9a2";
  for (const hx2 of [-34, 34]) {
    ctx.beginPath();
    ctx.arc(hx2, 0, 5.2, 0, PI2);
    ctx.fill();
  }
  // 양끝 부채 (스킨 색·무늬)
  drawBalanceFan(-78, 0, -1, skin.left, time, skin.pattern, skin.accent);
  drawBalanceFan(78, 0, 1, skin.right, time, skin.pattern, skin.accent);
  // 부채 끝 술
  ctx.lineWidth = 2.4;
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = dir < 0 ? skin.left : skin.right;
    ctx.beginPath();
    ctx.moveTo(dir * 82, 3);
    ctx.quadraticCurveTo(dir * 88 + wind * 8, 16, dir * 80 + wind * 14 + Math.sin(time * 5 + dir) * 2, 27);
    ctx.stroke();
    ctx.fillStyle = skin.accent;
    ctx.beginPath();
    ctx.arc(dir * 80 + wind * 14, 29, 2.6, 0, PI2);
    ctx.fill();
  }
  ctx.restore();

  // 목 · 얼굴
  ctx.fillStyle = "#f5c9a2";
  ctx.fillRect(-4.5, -92, 9, 8);
  ctx.beginPath();
  ctx.arc(0, -101, 11.2, 0, PI2);
  ctx.fill();
  // 머리카락
  ctx.fillStyle = "#2a1c2c";
  ctx.beginPath();
  ctx.arc(0, -103, 11.7, Math.PI * 0.98, Math.PI * 2.02);
  ctx.fill();
  // 볼
  ctx.fillStyle = "rgba(240,120,100,0.38)";
  ctx.beginPath();
  ctx.arc(-6.4, -97.4, 2.6, 0, PI2);
  ctx.arc(6.4, -97.4, 2.6, 0, PI2);
  ctx.fill();
  // 눈 · 입 (위험·깜빡임·완주 표정)
  ctx.strokeStyle = "#2a1c2c";
  ctx.fillStyle = "#2a1c2c";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  if (falling) {
    ctx.beginPath();
    ctx.moveTo(-6.4, -102.4);
    ctx.lineTo(-2.6, -98.6);
    ctx.moveTo(-2.6, -102.4);
    ctx.lineTo(-6.4, -98.6);
    ctx.moveTo(2.6, -102.4);
    ctx.lineTo(6.4, -98.6);
    ctx.moveTo(6.4, -102.4);
    ctx.lineTo(2.6, -98.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -95, 2.4, 0, PI2);
    ctx.fill();
  } else if (blink) {
    ctx.beginPath();
    ctx.moveTo(-6, -100.8);
    ctx.lineTo(-2.8, -100.8);
    ctx.moveTo(2.8, -100.8);
    ctx.lineTo(6, -100.8);
    ctx.stroke();
    if (danger) {
      ctx.beginPath();
      ctx.moveTo(-2.6, -95.4);
      ctx.quadraticCurveTo(0, -96.8, 2.6, -95.4);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, -97.2, 3.2, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  } else {
    const eyeR = danger ? 1.9 : 1.5;
    ctx.beginPath();
    ctx.arc(-4.4, -100.8, eyeR, 0, PI2);
    ctx.arc(4.4, -100.8, eyeR, 0, PI2);
    ctx.fill();
    if (danger) {
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-8.2, -104.6);
      ctx.lineTo(-2.6, -103.2);
      ctx.moveTo(8.2, -104.6);
      ctx.lineTo(2.6, -103.2);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (cheering) ctx.arc(0, -96.6, 3.9, 0, Math.PI);
    else if (danger) {
      ctx.moveTo(-2.8, -95.4);
      ctx.quadraticCurveTo(0, -97, 2.8, -95.4);
    } else ctx.arc(0, -97.2, 3.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  // 갓
  ctx.fillStyle = "#241a2b";
  ctx.beginPath();
  ctx.ellipse(0, -108.5, 27, 6, 0, 0, PI2);
  ctx.fill();
  fillRR(-9.5, -122.5, 19, 16, 4.5, "#241a2b");
  ctx.fillStyle = skin.hatBand;
  ctx.fillRect(-9.5, -112.5, 19, 3.2);
  // 갓끈 · 상모 리본
  ctx.strokeStyle = skin.accent;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-9.5, -115);
  ctx.bezierCurveTo(-20, -115, -25 + wind * 14, -106 + swing * 0.5, -33 + wind * 20, -99 + swing);
  ctx.stroke();
  ctx.fillStyle = skin.sash;
  ctx.beginPath();
  ctx.arc(-33 + wind * 20, -99 + swing, 2.4, 0, PI2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 파티클 · 플로팅 텍스트 · 화면 효과
// ---------------------------------------------------------------------------
function addFloaterScreen(x, y, text, color) {
  fx.addFloater(x, y, text, color || "#7a4300");
}
function itemScreenPos(at, side, type) {
  const L = layout;
  const s = viewWalkerH() / 112;
  const wx = viewAnchor() + (at - (run ? run.distance : 0)) * L.pxPerMeter + side * 20 * s;
  const ry = ropeYAt(wx, run ? run.distance : 0, T, run ? run.windNow || 0 : 0);
  return { x: wx, y: ry + (type === "fan" ? 41 : 47) * s, ropeY: ry, s };
}
function spawnItemBurst(kind, at, side) {
  if (!run) return;
  const p = itemScreenPos(at, side, kind);
  const colors = kind === "pouch" ? ["#ffd166", "#ff9a6b", "#fff3c9", "#f26b4e"] : ["#7fe3d0", "#ffd166", "#fff3c9", "#3bb3a1"];
  const count = perf.low ? 4 : kind === "pouch" ? 13 : 10;
  if (fxParticlesOn() && count > 0) fx.sparkle(p.x, p.y, colors, count);
  fx.addFloater(p.x, p.y - 26, kind === "pouch" ? "+250" : "+부채", kind === "pouch" ? "#b45309" : "#0f6b5a");
}
function addFloaterAtItem(at, side, text, color) {
  if (!run) {
    fx.addFloater(W / 2, H / 2, text, color);
    return;
  }
  const p = itemScreenPos(at, side, "pouch");
  fx.addFloater(p.x, p.ropeY + 4, text, color);
}
function spawnFanBurst() {
  if (!run) return;
  if (!fxParticlesOn()) return;
  const wx = viewAnchor();
  const wy = ropeYAt(wx, run.distance, T, run.windNow || 0) - viewWalkerH() * 0.5;
  fx.fanBurst(wx, wy, perf.low ? 6 : 14);
}
function spawnFallBurst(side) {
  if (!run) return;
  if (!fxParticlesOn()) return;
  const wx = viewAnchor();
  const ry = ropeYAt(wx, run.distance, T, run.windNow || 0);
  fx.dust(wx, ry, side, perf.low ? 4 : 10);
}
function spawnConfetti() {
  if (!fxParticlesOn()) return;
  const colors = ["#ffd166", "#ff8a5c", "#3bb3a1", "#f26b4e", "#fff3c9", "#8a7be0", "#ffb3cf"];
  fx.confetti(W, H, colors, perf.low ? 24 : 64);
}
function updateFx(dt) {
  fx.update(dt, calmFx());
  if (coach && T > coach.until) coach = null;
}
function drawFx() {
  fx.draw(ctx, FONT);
  // 부채질 파동 링
  if (run && fx.state.fanAt > -5) {
    const since = run.time - fx.state.fanAt;
    if (since >= 0 && since < 0.34) {
      const q = since / 0.34;
      const fx2 = viewAnchor();
      const fy2 = ropeYAt(fx2, run.distance, T, run.windNow || 0);
      ctx.save();
      ctx.globalAlpha = (1 - q) * 0.8;
      ctx.strokeStyle = "#fff3c9";
      ctx.lineWidth = 4 * (1 - q) + 1.2;
      ctx.beginPath();
      ctx.ellipse(fx2, fy2 - viewWalkerH() * 0.45, viewWalkerH() * (0.5 + q * 0.65), viewWalkerH() * (0.3 + q * 0.5), 0, 0, PI2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function wrapLines(text, maxW, font) {
  ctx.font = font;
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (ctx.measureText(next).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawCoachBanner(r) {
  if (!coach || T > coach.until) return;
  const L = layout;
  const maxW = Math.min(W - 28, 580);
  const fs = 12.5;
  const lines = wrapLines(coach.text, maxW - 26, `800 ${fs}px ${FONT}`);
  const lh = 18;
  const bh = lines.length * lh + 13;
  const bw = Math.min(maxW, Math.max(...lines.map((ln) => { ctx.font = `800 ${fs}px ${FONT}`; return ctx.measureText(ln).width; })) + 32);
  const bx = (W - bw) / 2;
  const by = L.meter.y + L.meter.h + 9;
  ctx.save();
  rrPath(bx, by, bw, bh, 12);
  ctx.fillStyle = save.settings.contrast === "high" ? "rgba(20,14,28,0.95)" : "rgba(38,24,46,0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,219,130,0.55)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = "#ffd978";
  ctx.beginPath();
  ctx.arc(bx + 14, by + 11 + lh / 2 - 2, 3.6, 0, PI2);
  ctx.fill();
  ctx.font = `800 ${fs}px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff5dd";
  lines.forEach((ln, i) => ctx.fillText(ln, bx + 24, by + 11 + i * lh + lh / 2 - 2));
  ctx.restore();
}

function drawHud(r) {
  const L = layout;
  const short = L.short;
  const phone = L.phone;
  const hc = save.settings.contrast === "high";
  const strip = L.hudStrip;
  const score = scoreOf(r);
  const dist = Math.floor(r.distance);
  const ink = hc ? "#2b1a10" : "#3b2416";
  const softInk = hc ? "#3b2416" : "#5a4130";

  // ---- 상단 정보 패널 ----
  drawGlass(strip.x, strip.y, strip.w, strip.h, 16);
  let eyebrow = "";
  let name = "";
  if (r.tutorial) {
    eyebrow = "체험 튜토리얼";
    name = "균형 연습";
  } else if (r.mode === "stage") {
    eyebrow = `축제 ${r.stageIndex + 1}/${STAGES.length}${r.challenge ? " 도전" : ""}${r.assistUsed ? " · 도움" : ""}`;
    name = r.stage.name;
  } else if (r.mode === "endless") {
    eyebrow = "끝없는 줄";
    name = "하늘 끝까지";
  } else if (r.mode === "daily") {
    eyebrow = `오늘의 바람 · ${r.dateKey}`;
    name = r.dailyMod.name;
  } else if (r.mode === "weekly") {
    eyebrow = `주간 챌린지 · ${r.weekKey}`;
    name = r.dailyMod.name;
  } else if (r.mode === "coop") {
    eyebrow = "한 줄 두 광대";
    name = "1P 균형 · 2P 부채";
  } else if (r.mode === "practice") {
    eyebrow = "연습 줄";
    name = "자유 연습";
  } else {
    eyebrow = `이어달리기 · 플레이어 ${(r.playerIdx || 0) + 1}`;
    name = "같은 바람";
  }
  const compact = short || phone;
  const pad = compact ? 9 : 12;
  const leftW = strip.w * 0.57;
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  // eyebrow pill (최소 12px)
  const pillH = short ? 18 : 19;
  const pillY = strip.y + (short ? 5 : 7);
  ctx.font = `900 ${short ? 12 : 12}px ${FONT}`;
  let pillText = eyebrow;
  let ew = ctx.measureText(pillText).width + 16;
  const maxPill = leftW - 4;
  if (ew > maxPill) {
    while (pillText.length > 1 && ew > maxPill) {
      pillText = pillText.slice(0, -1);
      ew = ctx.measureText(pillText).width + 16;
    }
    ew = Math.min(maxPill, ew);
  }
  fillRR(strip.x + pad, pillY, ew, pillH, 9.5, hc ? "#ffe08a" : "#ffe5b0");
  ctx.fillStyle = "#7a4300";
  ctx.fillText(pillText, strip.x + pad + 8, pillY + pillH / 2 + 0.5);
  // name
  const nameFont = short ? 15 : phone ? 14.5 : 18;
  ctx.font = `900 ${nameFont}px ${FONT}`;
  ctx.fillStyle = ink;
  const nameY = strip.y + (short ? strip.h * 0.7 : phone ? strip.h * 0.68 : strip.h * 0.65);
  ctx.fillText(name, strip.x + pad, nameY);
  // hearts / practice badge (line 2 left column right side)
  const isPractice = r.mode === "practice" || r.tutorial;
  if (isPractice) {
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "#17705f";
    ctx.fillText(r.tutorial ? "체험" : "무한 연습", strip.x + leftW - 4, nameY);
    ctx.textAlign = "left";
  } else {
    const hs = short ? 6.0 : phone ? 6.0 : 7.8;
    const gap = hs * 2.05;
    for (let i = 0; i < r.maxHearts; i++) {
      const cx = strip.x + leftW - 4 - (r.maxHearts - 1 - i) * gap;
      heartPath(cx, nameY - 0.5, hs);
      ctx.fillStyle = i < r.hearts ? "#f26b4e" : "rgba(90,52,24,0.2)";
      ctx.fill();
      if (i < r.hearts) {
        ctx.strokeStyle = "rgba(150,40,22,0.6)";
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
  }
  // score (right column)
  const rightX = strip.x + strip.w - pad;
  ctx.textAlign = "right";
  const scoreY = strip.y + (short ? 19 : phone ? 20.5 : strip.h * 0.39);
  ctx.font = `900 ${short ? 20 : phone ? 20 : 23}px ${FONT}`;
  ctx.fillStyle = ink;
  const scoreText = fmt(score);
  ctx.fillText(scoreText, rightX - 12, scoreY);
  ctx.font = `800 12px ${FONT}`;
  ctx.fillStyle = softInk;
  ctx.fillText("점", rightX, scoreY + 1);
  // sub line (최소 12px)
  ctx.font = `800 12px ${FONT}`;
  ctx.fillStyle = softInk;
  const subline = r.mode === "stage" ? `${dist}/${r.stage.length}m · ◆ ${r.pouchCount}` : `${dist}m · ◆ ${r.pouchCount}`;
  ctx.fillText(subline, rightX, strip.y + (short ? 35 : phone ? 38 : strip.h * 0.72));
  // progress bar (stage)
  if (r.mode === "stage") {
    const bx = strip.x + pad;
    const bw = strip.w - pad * 2;
    const by = strip.y + strip.h - (short ? 5 : 7);
    const bh = short ? 3 : 4;
    fillRR(bx, by, bw, bh, bh / 2, hc ? "rgba(59,36,22,0.3)" : "rgba(90,52,24,0.15)");
    const pr = clamp(r.distance / r.stage.length, 0, 1);
    if (pr > 0.005) {
      const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      pg.addColorStop(0, "#f26b4e");
      pg.addColorStop(1, "#ffc94d");
      fillRR(bx, by, Math.max(bh, bw * pr), bh, bh / 2, pg);
    }
  }
  ctx.restore();

  // ---- 균형 미터 (최소 12px) ----
  const m = L.meter;
  drawGlass(m.x, m.y, m.w, m.h, 14);
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const labelY = m.y + (short ? 10.5 : 13);
  ctx.font = `800 12px ${FONT}`;
  ctx.fillStyle = softInk;
  ctx.fillText("균형", m.x + 11, labelY);
  let stateText;
  let stateCol;
  let pulse = 1;
  if (r.status === "falling") {
    stateText = r.noFail ? "다시 줄 위로!" : r.hearts > 0 ? "다시 줄 위로!" : "하트 소진";
    stateCol = "#c7442f";
  } else if (r.status === "ended") {
    stateText = r.endReason === "clear" ? "완주!" : "도전 종료";
    stateCol = r.endReason === "clear" ? "#17705f" : "#c7442f";
  } else if (r.grace > 0) {
    stateText = r.time < 1.0 ? "출발!" : "무풍 · 숨 고르기";
    stateCol = "#17705f";
  } else if (r.warn && !r.active) {
    stateText = r.warn.dir > 0 ? "돌풍 예고 →" : "← 돌풍 예고";
    stateCol = "#a85f00";
    pulse = 0.65 + 0.35 * Math.sin(T * 10);
  } else if (r.active) {
    stateText = r.active.dir > 0 ? "돌풍! →" : "← 돌풍!";
    stateCol = "#c7442f";
    pulse = 0.7 + 0.3 * Math.sin(T * 14);
  } else if (Math.abs(r.x) > PHYS.WARN) {
    stateText = r.x > 0 ? "오른쪽 쏠림! ←" : "위험! → 왼쪽";
    stateCol = "#c7442f";
    pulse = 0.7 + 0.3 * Math.sin(T * 12);
  } else {
    stateText = "안정";
    stateCol = "#17705f";
  }
  ctx.textAlign = "right";
  ctx.font = `900 12px ${FONT}`;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = hc && stateCol === "#17705f" ? "#0c5a4b" : stateCol;
  ctx.fillText(stateText, m.x + m.w - 11, labelY);
  ctx.globalAlpha = 1;
  // 트랙
  const tx = m.x + 10;
  const tw = m.w - 20;
  const ty = m.y + (short ? 18 : 22);
  const th = short ? 9 : 11;
  const tg = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  tg.addColorStop(0, "#e85a45");
  tg.addColorStop(0.2, "#ffb347");
  tg.addColorStop(0.5, "#58c7a9");
  tg.addColorStop(0.8, "#ffb347");
  tg.addColorStop(1, "#e85a45");
  ctx.globalAlpha = hc ? 1 : 0.9;
  fillRR(tx, ty, tw, th, th / 2, tg);
  ctx.globalAlpha = 1;
  fillRR(tx + tw / 2 - tw * 0.14, ty, tw * 0.28, th, th / 2, "rgba(255,255,255,0.26)");
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 1.4;
  for (const f of [0.5 - PHYS.WARN / 2, 0.5, 0.5 + PHYS.WARN / 2]) {
    ctx.beginPath();
    ctx.moveTo(tx + tw * f, ty - 1.5);
    ctx.lineTo(tx + tw * f, ty + th + 1.5);
    ctx.stroke();
  }
  const xClamped = clamp(r.x / PHYS.FALL, -1, 1);
  const mx = tx + ((xClamped + 1) / 2) * tw;
  const my = ty + th / 2;
  const danger = Math.abs(r.x) > PHYS.WARN;
  const mr = short ? 7 : 8.4;
  ctx.fillStyle = "#fffaf0";
  ctx.strokeStyle = hc ? "#1e130c" : "#3b2416";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, PI2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = danger ? "#c7442f" : "#17705f";
  ctx.beginPath();
  ctx.arc(mx, my, mr * 0.45, 0, PI2);
  ctx.fill();
  ctx.fillStyle = danger ? "#c7442f" : hc ? "#1e130c" : "#3b2416";
  ctx.beginPath();
  ctx.moveTo(mx, ty - 3.5);
  ctx.lineTo(mx - 4.2, ty - 8.5);
  ctx.lineTo(mx + 4.2, ty - 8.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  drawCoachBanner(r);

  if (r.status === "running" && r.grace > 0 && r.time < 0.85 && !r.tutorial) {
    const a = clamp(1 - r.time / 0.85, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, a * 1.6);
    ctx.font = `900 ${Math.round(clamp(W * 0.045, 26, 46))}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(59,36,22,0.6)";
    ctx.strokeText("출발!", W / 2, layout.ropeY - layout.walkerH * 1.25);
    ctx.fillStyle = "#fff0c9";
    ctx.fillText("출발!", W / 2, layout.ropeY - layout.walkerH * 1.25);
    ctx.restore();
  }
  if (r.status === "ended" && r.endReason === "clear") {
    ctx.save();
    ctx.globalAlpha = 0.95;
    ctx.font = `900 ${Math.round(clamp(W * 0.05, 28, 52))}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "rgba(59,36,22,0.55)";
    const ty2 = layout.ropeY - layout.walkerH * 1.25;
    ctx.strokeText("완주!", W / 2, ty2);
    ctx.fillStyle = "#ffe08a";
    ctx.fillText("완주!", W / 2, ty2);
    ctx.restore();
  }
}
function viewHudOffset() {
  return layout.walkerH * 0.92;
}

function drawRunFx() {
  drawFx();
}

// ---------------------------------------------------------------------------
// 어트랙트(타이틀·무대 선택 배경)
// ---------------------------------------------------------------------------
function drawAttract(themeKey, time) {
  const L = layout;
  const desktop = W >= 900 && !L.short;
  const ax = desktop ? W * 0.68 : L.phone || L.short ? W * 0.56 : W * 0.58;
  const ry = desktop ? Math.max(L.hudBottom + 190, H * 0.55) : L.phone ? Math.min(H * 0.32, 300) : Math.min(H * 0.52, 320);
  view = { anchorX: ax, ropeY: ry, walkerH: L.walkerH * (desktop ? 0.98 : L.phone ? 0.86 : 0.9) };
  const fakeDist = time * 4.4;
  const wind = Math.sin(time * 0.85) * 0.55;
  drawBackdrop(themeKey, fakeDist, time, null, wind);
  const fakeRun = {
    distance: fakeDist,
    x: Math.sin(time * 1.35) * 0.3 + Math.sin(time * 0.6) * 0.08,
    v: Math.cos(time * 1.35) * 0.35,
    windNow: wind,
    status: "running",
    grace: 0,
    stage: null,
    mode: "stage",
    items: [],
    endReason: null,
    time,
    fallTimer: 0,
    fallSide: 1,
  };
  drawPolesAndRope(fakeRun, themeKey, time, wind, { showFinish: false });
  drawWalker(fakeRun, time);
  view = null;
}

function themeKeyForRun(r) {
  if (!r) return "village";
  if ((r.mode === "stage" || r.mode === "practice") && r.stage) return r.stage.theme;
  const modKey = r.dailyMod ? r.dailyMod.key : "gentle";
  if (r.mode === "daily") return modKey === "fierce" ? "river" : modKey === "fickle" ? "market" : "village";
  if (r.mode === "weekly") return modKey === "fierce" ? "dano" : modKey === "fickle" ? "zelkova" : "market";
  if (r.mode === "relay" || r.mode === "coop") return "market";
  return "river";
}

function drawGhost() {
  if (!ghost || !ghost.run || !run) return;
  if (scene !== "playing" && scene !== "paused") return;
  const g = ghost.run;
  const gx = viewAnchor() + (g.distance - run.distance) * layout.pxPerMeter;
  const delta = g.distance - run.distance;
  const wind = run.windNow || 0;
  if (gx > -70 && gx < W + 70) {
    drawWalker(g, T, { screenX: gx, ropeDist: run.distance, wind, alpha: 0.36 });
    const ly = ropeYAt(gx, run.distance, T, wind) - viewWalkerH() * 1.32;
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(28,18,44,0.7)";
    ctx.fillStyle = "#e7f5ff";
    ctx.strokeText("고스트", gx, ly);
    ctx.fillText("고스트", gx, ly);
    ctx.restore();
  } else {
    const label = `고스트 ${delta >= 0 ? "+" : ""}${Math.round(delta)}m`;
    ctx.save();
    ctx.font = `800 12px ${FONT}`;
    ctx.textBaseline = "middle";
    const tw = ctx.measureText(label).width + 20;
    const bx = gx < 0 ? 8 : W - tw - 8;
    const nearX = gx < 0 ? 0 : W;
    const by = clamp(ropeYAt(nearX, run.distance, T, wind) - viewWalkerH() * 0.15, layout.hudBottom + 56, H - layout.ctrlH - 56);
    fillRR(bx, by - 12, tw, 24, 12, "rgba(20,16,42,0.72)");
    ctx.fillStyle = "#e7f5ff";
    ctx.textAlign = "center";
    ctx.fillText(label, bx + tw / 2, by + 0.5);
    ctx.restore();
  }
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const themeKey =
    scene === "title"
      ? "village"
      : scene === "stages"
        ? STAGES[stageIndex].theme
        : run && (scene === "playing" || scene === "paused" || scene === "results")
          ? themeKeyForRun(run)
          : "village";
  if (run && (scene === "playing" || scene === "paused" || scene === "results")) {
    ctx.save();
    const sh = fx.state.shake;
    if (fxShakeOn() && sh > 0.01) ctx.translate((Math.random() * 2 - 1) * sh * 7, (Math.random() * 2 - 1) * sh * 5);
    drawBackdrop(themeKey, run.distance, T, run, run.windNow || 0);
    drawPolesAndRope(run, themeKey, T, run.windNow || 0, { showFinish: !!run.stage && !run.tutorial });
    drawItems(run, T, run.windNow || 0);
    if (!run.tutorial) drawGhost();
    drawWalker(run, T);
    drawFx();
    ctx.restore();
    if (scene === "playing") drawHud(run);
  } else {
    drawAttract(themeKey, T);
  }
}

// ---------------------------------------------------------------------------
// 메인 루프
// ---------------------------------------------------------------------------
function frame(nowMs) {
  const rawDt = Math.max(0, (nowMs - lastTs) / 1000);
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  lastTs = nowMs;
  T += dt;
  pollGamepad();
  // 적응형 품질: 평균 프레임이 오래 느리면 해상도·연출을 자동으로 낮춤
  if (!document.hidden) {
    perf.avg = perf.avg * 0.94 + Math.min(rawDt * 1000, 120) * 0.06;
    if (T > 4 && perf.avg > 30 && renderScale > 0.72 && scene === "playing") {
      perf.slowFrames++;
      if (perf.slowFrames > 100) {
        renderScale = Math.max(0.72, renderScale * 0.85);
        perf.low = true;
        perf.slowFrames = 0;
        perf.avg = 18;
        resize();
      }
    } else if (perf.slowFrames > 0) perf.slowFrames = 0;
  }
  if (scene === "playing") updatePlaying(dt);
  else if (scene === "results") updateFx(dt);
  render();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// 키보드
// ---------------------------------------------------------------------------
function modalSection() {
  const map = { help: ui.helpScreen, records: ui.recordsScreen, settings: ui.settingsScreen, updates: ui.updatesScreen, welcome: ui.welcomeScreen, practice: ui.practiceScreen, skins: ui.skinsScreen };
  return map[modal] || null;
}
function trapModalFocus(e) {
  const section = modalSection();
  if (!section) return;
  const list = [...section.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
    (el) => el.offsetParent !== null && !el.hidden
  );
  if (!list.length) {
    e.preventDefault();
    return;
  }
  const first = list[0];
  const last = list[list.length - 1];
  const ae = document.activeElement;
  if (!section.contains(ae)) {
    e.preventDefault();
    first.focus();
  } else if (e.shiftKey && (ae === first || ae === section)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && ae === last) {
    e.preventDefault();
    first.focus();
  }
}
function retryFromResults() {
  if (!results) return;
  const res = results;
  if (res.kind === "stage") startStage(res.stageIndex, { challenge: !!res.challenge });
  else if (res.kind === "endless") startEndless();
  else if (res.kind === "daily") startDaily();
  else if (res.kind === "weekly") startWeekly({ weekKey: res.week });
  else if (res.kind === "coop") startCoop();
  else if (res.kind === "relay-pass") beginRelayLeg(1);
  else if (res.kind === "relay-final") startRelay();
}
function pollGamepad() {
  let pads = [];
  try {
    pads = navigator.getGamepads ? navigator.getGamepads() || [] : [];
  } catch {
    pads = [];
  }
  let pad = null;
  for (let i = 0; i < pads.length; i++) {
    if (pads[i] && pads[i].connected) {
      pad = pads[i];
      break;
    }
  }
  if (!pad) {
    gamepadState.connected = false;
    gamepadState.left = false;
    gamepadState.right = false;
    gamepadState.prev = {};
    return;
  }
  if (!gamepadState.connected) {
    gamepadState.connected = true;
    announce("게임패드가 연결되었어요.", { force: true });
  }
  const ax = Number(pad.axes && pad.axes[0]) || 0;
  const btn = (i) => !!(pad.buttons && pad.buttons[i] && pad.buttons[i].pressed);
  gamepadState.left = ax < -0.35 || btn(14);
  gamepadState.right = ax > 0.35 || btn(15);
  const fan = btn(0) || btn(2) || btn(5) || btn(7);
  const start = btn(9);
  const edge = (name, on) => {
    const was = !!gamepadState.prev[name];
    gamepadState.prev[name] = on;
    return on && !was;
  };
  if (scene === "playing" && run) {
    if (edge("fan", fan)) doFan();
    if (edge("start", start)) pauseGame();
  } else if (scene === "paused") {
    if (edge("start", start) || edge("fan", fan)) resumeGame();
  } else {
    gamepadState.prev.fan = fan;
    gamepadState.prev.start = start;
    if (!modal && scene === "title" && edge("a", btn(0))) showStages();
    else if (!modal && scene === "stages" && edge("a", btn(0))) startStage(stageIndex, { challenge: stageMode === "challenge" });
    else gamepadState.prev.a = btn(0);
  }
}
function updateHudMirror(dt) {
  void dt;
  if (T - lastMirrorAt < 0.5) return;
  lastMirrorAt = T;
  if (!run || !ui.hudMirror) return;
  const r = run;
  const parts = [];
  if (r.tutorial) parts.push("체험 튜토리얼");
  else if (r.mode === "stage") parts.push(`${r.stage.name}${r.challenge ? " 도전" : ""}${r.assistUsed ? " 도움 모드" : ""}`);
  else if (r.mode === "endless") parts.push("끝없는 줄");
  else if (r.mode === "daily") parts.push(`오늘의 바람 ${r.dateKey} ${r.dailyMod ? r.dailyMod.name : ""}`);
  else if (r.mode === "weekly") parts.push(`주간 챌린지 ${r.weekKey} ${r.dailyMod ? r.dailyMod.name : ""}`);
  else if (r.mode === "coop") parts.push("한 줄 두 광대");
  else if (r.mode === "practice") parts.push("연습 줄");
  else parts.push("이어달리기");
  parts.push(`거리 ${Math.floor(r.distance)}미터`);
  parts.push(`점수 ${fmt(scoreOf(r))}점`);
  if (r.mode !== "practice" && !r.tutorial) parts.push(`하트 ${r.hearts}개`);
  parts.push(`부채질 충전 ${r.fanCharge}칸`);
  parts.push(`기울기 ${Math.round(r.x * 100)}%`);
  if (r.active) parts.push(`돌풍 ${r.active.dir > 0 ? "오른쪽" : "왼쪽"}`);
  else if (r.warn) parts.push(`돌풍 예고 ${r.warn.dir > 0 ? "오른쪽" : "왼쪽"}`);
  else if (r.status === "running") parts.push("균형 안정");
  ui.hudMirror.textContent = parts.join(", ");
}

window.addEventListener("keydown", (e) => {
  const c = e.code;
  if (modal) {
    // 설정: 키 다시 지정
    if (modal === "settings" && bindCapture) {
      e.preventDefault();
      if (e.repeat) return;
      if (c === "Escape") {
        bindCapture = null;
        renderSettings();
        ui.bindStatus.textContent = "키 변경을 취소했어요.";
        return;
      }
      if (!validBindCode(c)) {
        ui.bindStatus.textContent = "이 키는 쓸 수 없어요. 문자·숫자·화살표·Space 키를 눌러 주세요.";
        return;
      }
      const other = Object.keys(activeBinds).find((act) => act !== bindCapture && activeBinds[act].includes(c));
      if (other) {
        ui.bindStatus.textContent = `이미 ${other === "left" ? "왼쪽" : other === "right" ? "오른쪽" : "부채질"}에 쓰는 키예요.`;
        return;
      }
      const action = bindCapture;
      save.settings.binds = { ...activeBinds, [action]: [c] };
      saveNow();
      loadBinds();
      bindCapture = null;
      syncBindHints();
      renderSettings();
      const nm = action === "left" ? "왼쪽" : action === "right" ? "오른쪽" : "부채질";
      ui.bindStatus.textContent = `${nm} 키를 ${bindKeyLabel(c)}(으)로 바꿨어요.`;
      announce(`${nm} 키가 ${bindKeyLabel(c)}(으)로 바뀌었어요.`, { force: true });
      return;
    }
    if (c === "Tab") {
      trapModalFocus(e);
      return;
    }
    if (c === "Escape" && !e.repeat) {
      e.preventDefault();
      closeModal();
    }
    return;
  }
  const confirm = c === "Enter" || c === "NumpadEnter" || c === "Space";

  if (scene === "title") {
    if (confirm) {
      if (isSecondaryFocused(ui.playStagesBtn)) return;
      e.preventDefault();
      if (!e.repeat) showStages();
    }
    return;
  }
  if (scene === "stages") {
    if (c === "ArrowUp" || c === "ArrowDown") {
      e.preventDefault();
      if (!e.repeat) moveStageSelection(c === "ArrowUp" ? -1 : 1);
      return;
    }
    if (confirm) {
      if (isSecondaryFocused(ui.stageStartBtn)) return;
      e.preventDefault();
      if (!e.repeat) startStage(stageIndex, { challenge: stageMode === "challenge" });
      return;
    }
    if (c === "Escape" && !e.repeat) {
      e.preventDefault();
      goTitle();
    }
    return;
  }
  if (scene === "playing") {
    if (!run) return;
    if (tutorial && c === "Escape" && !e.repeat) {
      e.preventDefault();
      finishTutorial(true);
      return;
    }
    if ((c === "Escape" || c === "KeyP") && !e.repeat) {
      e.preventDefault();
      pauseGame();
      return;
    }
    if (eventMatchesBind(e, "fan")) {
      e.preventDefault();
      if (!e.repeat) doFan();
      return;
    }
    if (run.mode === "coop" && c === "KeyF" && !eventMatchesBind(e, "fan")) {
      e.preventDefault();
      if (!e.repeat) doFan();
      return;
    }
    if (eventMatchesBind(e, "left")) {
      e.preventDefault();
      keys.left = true;
      updatePlayUI();
      return;
    }
    if (eventMatchesBind(e, "right")) {
      e.preventDefault();
      keys.right = true;
      updatePlayUI();
      return;
    }
    if (c === "KeyM" && !e.repeat) {
      toggleMute();
      return;
    }
    return;
  }
  if (scene === "paused") {
    if ((c === "Escape" || c === "KeyP") && !e.repeat) {
      e.preventDefault();
      resumeGame();
      return;
    }
    if (confirm) {
      const ae = document.activeElement;
      if (ae && ae.tagName === "BUTTON") return;
      e.preventDefault();
      if (!e.repeat) resumeGame();
    }
    return;
  }
  if (scene === "results") {
    if (confirm) {
      if (isSecondaryFocused(ui.resultsPrimary)) return;
      e.preventDefault();
      if (!e.repeat && performance.now() - resultAt > 260) performPrimary();
      return;
    }
    if (c === "KeyR" && !e.repeat) {
      e.preventDefault();
      if (performance.now() - resultAt > 260) retryFromResults();
      return;
    }
    if (c === "Escape" && !e.repeat) {
      e.preventDefault();
      resultsEscape();
    }
    return;
  }
});

window.addEventListener("keyup", (e) => {
  const c = e.code;
  if (activeBinds.left && activeBinds.left.includes(c)) {
    keys.left = false;
    updatePlayUI();
  } else if (activeBinds.right && activeBinds.right.includes(c)) {
    keys.right = false;
    updatePlayUI();
  }
});
window.addEventListener("blur", () => {
  keys.left = false;
  keys.right = false;
  leftPointers.clear();
  rightPointers.clear();
  canvasPointers.clear();
  updatePlayUI();
  if (scene === "playing" && run && !document.hidden) pauseGame();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && scene === "playing") pauseGame();
});

// ---------------------------------------------------------------------------
// 포인터 · 버튼
// ---------------------------------------------------------------------------
function bindHold(el, set) {
  const down = (e) => {
    if (scene !== "playing" || !run) return;
    e.preventDefault();
    set.add(e.pointerId);
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    updatePlayUI();
  };
  const up = (e) => {
    if (!set.has(e.pointerId)) return;
    set.delete(e.pointerId);
    updatePlayUI();
  };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  el.addEventListener("lostpointercapture", up);
  // 키보드(Enter/Space)로 버튼을 누른 경우 짧게 기울이기
  el.addEventListener("click", (e) => {
    if (e.detail === 0 && scene === "playing" && run) {
      set.add("kbd");
      updatePlayUI();
      setTimeout(() => {
        set.delete("kbd");
        updatePlayUI();
      }, 160);
    }
  });
}
bindHold(ui.btnLeft, leftPointers);
bindHold(ui.btnRight, rightPointers);

canvas.addEventListener("pointerdown", (e) => {
  if (scene !== "playing" || !run || modal) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  const dir = e.clientX < W / 2 ? -1 : 1;
  canvasPointers.set(e.pointerId, dir);
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    /* ignore */
  }
  e.preventDefault();
  updatePlayUI();
});
function endCanvasPointer(e) {
  if (canvasPointers.has(e.pointerId)) {
    canvasPointers.delete(e.pointerId);
    updatePlayUI();
  }
}
canvas.addEventListener("pointerup", endCanvasPointer);
canvas.addEventListener("pointercancel", endCanvasPointer);
canvas.addEventListener("lostpointercapture", endCanvasPointer);
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// ---------------------------------------------------------------------------
// 결과 카드 저장·공유
// ---------------------------------------------------------------------------
async function exportShareCard() {
  if (!results || shareBusy) return;
  shareBusy = true;
  try {
    const res = results;
    const themeKey = run ? themeKeyForRun(run) : "village";
    const skinId = save.settings.fanSkin;
    const dateText = dailyKey();
    let data;
    if (res.kind === "stage") {
      const cleared = res.cleared;
      const ch = !!res.challenge;
      const badges = [];
      if (res.newBest) badges.push("새 기록!");
      if (res.assistUsed) badges.push("도움 모드");
      if (ch && cleared) badges.push("도전 클리어!");
      const sub = cleared
        ? `${res.stageIndex + 1}번째 무대 · ${ch ? "광대의 도전 · " : ""}${res.length}m 완주`
        : `${res.stageIndex + 1}번째 무대 · 하트 소진`;
      const fallNote = res.cleared && (res.falls === 0) ? "한 번도 넘어지지 않았어요!" : res.falls > 0 ? `추락 ${res.falls}회 · 아슬아슬 ${res.closeCalls}번` : "";
      data = {
        eyebrow: ch ? (cleared ? "광대의 도전 성공!" : "도전 실패") : cleared ? "공연 성공!" : "다시 도전!",
        title: res.stageName + (ch ? " · 도전" : ""),
        subtitle: sub,
        scoreLabel: "이번 판 점수",
        scoreText: `${fmt(res.score)}점`,
        stars: cleared ? res.stars : 0,
        stats: [
          { label: "거리", value: `${res.distance}/${res.length}m` },
          { label: "복주머니", value: `${res.pouches}/${res.pouchTotal}개` },
          { label: "부채질", value: `${res.fanUses}회` },
          { label: "추락", value: `${res.falls}회` },
        ],
        badges,
        note: fallNote,
        themeKey,
        skinId,
        dateText,
      };
    } else if (res.kind === "endless" || res.kind === "coop") {
      const isCoop = res.kind === "coop";
      data = {
        eyebrow: isCoop ? "한 줄 두 광대" : "끝없는 줄",
        title: isCoop ? "협동 공연" : "하늘 끝까지",
        subtitle: `${res.entry.distance}m · 복주머니 ${res.entry.pouches}개`,
        scoreLabel: "이번 판 점수",
        scoreText: `${fmt(res.entry.score)}점`,
        stars: null,
        stats: [
          { label: "거리", value: `${res.entry.distance}m` },
          { label: "복주머니", value: `${res.entry.pouches}개` },
          { label: "최고 점수", value: `${fmt(res.best.score)}점` },
          { label: "아슬아슬", value: `${res.closeCalls}번` },
        ],
        badges: res.newRecord ? ["새 기록!"] : [],
        note: isCoop ? "1P 균형 · 2P 부채질" : "",
        themeKey,
        skinId,
        dateText,
      };
    } else if (res.kind === "daily" || res.kind === "weekly") {
      const isWk = res.kind === "weekly";
      data = {
        eyebrow: isWk ? "주간 챌린지" : "오늘의 바람",
        title: res.mod.name,
        subtitle: `${res.date} · 같은 바람에 도전`,
        scoreLabel: isWk ? "이번 주 점수" : "오늘의 점수",
        scoreText: `${fmt(res.entry.score)}점`,
        stars: null,
        stats: [
          { label: "거리", value: `${res.entry.distance}m` },
          { label: "복주머니", value: `${res.entry.pouches}개` },
          { label: "최고 점수", value: `${fmt(res.best.score)}점` },
          { label: "아슬아슬", value: `${res.closeCalls}번` },
        ],
        badges: res.newRecord ? [isWk ? "이번 주 최고!" : "오늘의 최고!"] : [],
        note: res.mod.desc,
        themeKey,
        skinId,
        dateText,
      };
    } else {
      data = {
        eyebrow: "이어달리기 결과",
        title: res.winner === 0 ? "무승부!" : `플레이어 ${res.winner} 승리!`,
        subtitle: `두 사람의 거리 ${fmt(res.totalDistance)}m`,
        scoreLabel: "합산 점수",
        scoreText: `${fmt(res.combined)}점`,
        stars: null,
        stats: [
          { label: "플레이어 1", value: `${fmt(res.p1.score)}점` },
          { label: "플레이어 2", value: `${fmt(res.p2.score)}점` },
          { label: "1P 거리", value: `${res.p1.distance}m` },
          { label: "2P 거리", value: `${res.p2.distance}m` },
        ],
        badges: res.newRecord ? ["최고 합산 기록!"] : [],
        note: "한 줄 두 광대의 호흡!",
        themeKey,
        skinId,
        dateText,
      };
    }
    const canvasEl = renderShareCard(data);
    const blob = await new Promise((resolve) => canvasEl.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("no blob");
    const fname = `sky-tightrope-result-${fileStamp()}-${String(new Date().getHours()).padStart(2, "0")}${String(new Date().getMinutes()).padStart(2, "0")}.png`;
    const file = new File([blob], fname, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "줄 위의 광대 — 결과", text: `${data.title} · ${data.scoreText}` });
        shareBusy = false;
        return;
      } catch (err) {
        if (err && err.name === "AbortError") {
          shareBusy = false;
          return;
        }
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1600);
    showToast(`<b>결과 카드 저장!</b> ${escapeHtml(fname)}`);
    announce("결과 카드를 이미지로 저장했어요.", { force: true });
  } catch {
    announce("결과 카드를 만들지 못했어요.", { force: true });
  } finally {
    shareBusy = false;
  }
}

// ---------------------------------------------------------------------------
// 타이틀
// ---------------------------------------------------------------------------
function titleMenuClick(fn) {
  engine.ensure();
  if (scene === "title" && !engine.debugState().musicOn) engine.startMenu();
  engine.play("click");
  fn();
}
ui.playStagesBtn.addEventListener("click", () => titleMenuClick(() => showStages()));
ui.modeEndlessBtn.addEventListener("click", () => titleMenuClick(() => startEndless()));
ui.modeDailyBtn.addEventListener("click", () => titleMenuClick(() => startDaily()));
ui.modeWeeklyBtn.addEventListener("click", () => titleMenuClick(() => startWeekly()));
ui.modeCoopBtn.addEventListener("click", () => titleMenuClick(() => startCoop()));
ui.modePracticeBtn.addEventListener("click", () => titleMenuClick(() => openModal("practice")));
ui.modeRelayBtn.addEventListener("click", () => titleMenuClick(() => startRelay()));
ui.recordsBtn.addEventListener("click", () => titleMenuClick(() => openModal("records")));
ui.skinsBtn.addEventListener("click", () => titleMenuClick(() => openModal("skins")));
ui.helpBtn.addEventListener("click", () => titleMenuClick(() => openModal("help")));
ui.settingsBtn.addEventListener("click", () => titleMenuClick(() => openModal("settings")));
ui.updatesBtn.addEventListener("click", () => titleMenuClick(() => openModal("updates")));
ui.shellMuteBtn.addEventListener("click", () => {
  engine.ensure();
  toggleMute();
});

// 웰컴 · 튜토리얼
ui.welcomeTutorialBtn.addEventListener("click", () => {
  engine.ensure();
  engine.play("click");
  startTutorial("welcome");
});
ui.welcomeSkipBtn.addEventListener("click", () => {
  engine.ensure();
  engine.play("click");
  skipWelcome();
});
ui.tutorialPrimaryBtn.addEventListener("click", () => {
  engine.play("click");
  finishTutorial(true);
});
ui.tutorialSkipBtn.addEventListener("click", () => {
  engine.play("click");
  finishTutorial(true);
});
ui.helpTutorialBtn.addEventListener("click", () => {
  engine.ensure();
  engine.play("click");
  startTutorial("help");
});

// 무대 선택
ui.stageList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-idx]");
  if (!btn || btn.disabled) return;
  engine.play("click");
  selectStage(Number(btn.dataset.idx));
  focusLater(ui.stageStartBtn, () => scene === "stages" && !modal);
});
ui.stageModeBtns.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-mode]");
  if (!btn || btn.disabled) return;
  stageMode = btn.dataset.mode === "challenge" ? "challenge" : "normal";
  engine.play("click");
  updateStageDetail();
  announce(stageMode === "challenge" ? "광대의 도전 모드를 선택했어요. 바람과 쏠림이 강해집니다." : "일반 공연 모드를 선택했어요.");
});
ui.stageAssistBtn.addEventListener("click", () => {
  save.settings.assist = !save.settings.assist;
  saveNow();
  updateStageDetail();
  engine.play("click");
  announce(save.settings.assist ? "도움 모드를 켰어요. 축제 공연에서 하트·부채 +1, 안정성·돌풍·쏠림이 완화돼요." : "도움 모드를 껐어요.", { force: true });
});
ui.stageStartBtn.addEventListener("click", () => {
  engine.play("click");
  startStage(stageIndex, { challenge: stageMode === "challenge" });
});
ui.stageHomeBtn.addEventListener("click", () => {
  engine.play("click");
  goTitle();
});

// 플레이 중 버튼
ui.playPauseBtn.addEventListener("click", () => pauseGame());
ui.playMuteBtn.addEventListener("click", () => toggleMute());
ui.btnFan.addEventListener("click", () => doFan());

// 일시정지
ui.resumeBtn.addEventListener("click", () => resumeGame());
ui.restartPauseBtn.addEventListener("click", () => {
  engine.play("click");
  restartCurrent();
});
ui.pauseExitBtn.addEventListener("click", () => {
  engine.play("click");
  pauseExit();
});

// 결과
ui.resultsPrimary.addEventListener("click", () => {
  if (performance.now() - resultAt > 140) performPrimary();
});
ui.resultsSecondary.addEventListener("click", () => performSecondary());
ui.resultsExtraBtn.addEventListener("click", () => performExtra());
ui.resultsShareBtn.addEventListener("click", () => exportShareCard());
ui.resultsHome.addEventListener("click", () => resultsHome());

// 모달 공통
ui.helpCloseBtn.addEventListener("click", () => closeModal());
ui.recordsCloseBtn.addEventListener("click", () => closeModal());
ui.updatesCloseBtn.addEventListener("click", () => closeModal());
ui.settingsCloseBtn.addEventListener("click", () => closeModal());
ui.skinsCloseBtn.addEventListener("click", () => closeModal());
ui.practiceCloseBtn.addEventListener("click", () => closeModal());
for (const [el, name] of [
  [ui.helpScreen, "help"],
  [ui.recordsScreen, "records"],
  [ui.updatesScreen, "updates"],
  [ui.settingsScreen, "settings"],
  [ui.skinsScreen, "skins"],
  [ui.practiceScreen, "practice"],
]) {
  el.addEventListener("pointerdown", (e) => {
    if (e.target === el && modal === name) closeModal();
  });
}

// 꾸미기
ui.skinsList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-skin]");
  if (!btn || btn.disabled) return;
  const sk = skinById(btn.dataset.skin);
  if (!skinUnlocked(sk, save)) return;
  save.settings.fanSkin = sk.id;
  saveNow();
  renderSkins();
  engine.play("click");
  ui.skinsStatus.textContent = `「${sk.name}」 부채를 선택했어요. 갓끈과 허리띠 색도 함께 바뀌어요.`;
  announce(`부채 스킨 ${sk.name}을 선택했어요.`, { force: true });
});

// 연습 줄 · 나만의 바람길
function bindPracticeSeg(container) {
  if (!container) return;
  container.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    container.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    savePracticeInputs();
    engine.play("click");
  });
}
bindPracticeSeg(ui.practiceSpeedBtns);
bindPracticeSeg(ui.practiceWindBtns);
bindPracticeSeg(ui.practiceBiasBtns);
bindPracticeSeg(ui.practiceItemsBtns);
if (ui.practiceTheme) {
  ui.practiceTheme.addEventListener("change", () => {
    savePracticeInputs();
    engine.play("click");
  });
}
function newTrackId() {
  return "track-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
}
ui.trackSaveBtn.addEventListener("click", () => {
  const cfg = savePracticeInputs();
  const list = save.customTracks || [];
  if (list.length >= 12) {
    ui.trackStatus.textContent = "바람길은 최대 12개까지 저장할 수 있어요. 하나를 지우고 다시 저장해 주세요.";
    return;
  }
  const nm = (ui.trackName.value || "").trim().slice(0, 18) || `바람길 ${list.length + 1}`;
  const track = { id: newTrackId(), name: nm, ...cfg, createdAt: Date.now() };
  save.customTracks = [track, ...list].slice(0, 12);
  saveNow();
  ui.trackName.value = "";
  renderTrackList();
  ui.trackStatus.textContent = `「${nm}」 바람길을 저장했어요. 목록에서 공연하거나 JSON으로 공유할 수 있어요.`;
  announce(`나만의 바람길 ${nm}을 저장했어요.`, { force: true });
});
ui.trackList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-track-act]");
  if (!btn) return;
  const t = (save.customTracks || []).find((x) => x.id === btn.dataset.id);
  if (!t) return;
  if (btn.dataset.trackAct === "del") {
    save.customTracks = (save.customTracks || []).filter((x) => x.id !== t.id);
    saveNow();
    renderTrackList();
    ui.trackStatus.textContent = `「${t.name}」 바람길을 삭제했어요.`;
    return;
  }
  if (btn.dataset.trackAct === "play") {
    engine.play("click");
    modal = null;
    modalReturn = null;
    startPracticeWithConfig({ theme: t.theme, wind: t.wind, bias: t.bias, speed: t.speed, items: t.items });
    tutorial = null;
    announce(`나만의 바람길 「${t.name}」 연습을 시작합니다.`, { force: true });
  }
});
function importTracksFromText(text) {
  try {
    const data = JSON.parse(text);
    const list = Array.isArray(data) ? data : data && Array.isArray(data.tracks) ? data.tracks : null;
    if (!list) return { ok: false, added: 0 };
    let added = 0;
    const used = new Set((save.customTracks || []).map((t) => t.id));
    for (const raw of list.slice(0, 30)) {
      if (!raw || typeof raw !== "object" || !STAGE_THEMES[raw.theme]) continue;
      const w = clamp(Math.floor(Number(raw.wind) || 0), 0, 3);
      const b = clamp(Math.floor(Number(raw.bias) || 0), 0, 3);
      const sp = clamp(Math.floor(Number(raw.speed) || 0), 0, 2);
      const name = String(raw.name || "").trim().slice(0, 18) || "불러온 바람길";
      let id = String(raw.id || newTrackId()).slice(0, 40);
      if (used.has(id)) id = newTrackId();
      used.add(id);
      save.customTracks = [{ id, name, theme: raw.theme, wind: w, bias: b, speed: sp, items: raw.items ? 1 : 0, createdAt: Number(raw.createdAt) || Date.now() }, ...(save.customTracks || [])].slice(0, 12);
      added++;
      if ((save.customTracks || []).length >= 12 || added >= 12) break;
    }
    if (added > 0) saveNow();
    return { ok: added > 0, added };
  } catch {
    return { ok: false, added: 0 };
  }
}
ui.trackExportBtn.addEventListener("click", () => {
  const tracks = save.customTracks || [];
  if (!tracks.length) {
    ui.trackStatus.textContent = "내보낼 바람길이 없어요. 먼저 저장해 주세요.";
    return;
  }
  const payload = JSON.stringify({ app: "sky-tightrope", type: "custom-tracks", version: 1, exportedAt: new Date().toISOString(), tracks }, null, 2);
  const ok = downloadText(`sky-tightrope-tracks-${fileStamp()}.json`, payload, "application/json");
  ui.trackStatus.textContent = ok ? `바람길 ${tracks.length}개를 JSON 파일로 내보냈어요.` : "파일을 만들지 못했어요.";
});
ui.trackImportFile.addEventListener("change", async () => {
  const f = ui.trackImportFile.files && ui.trackImportFile.files[0];
  if (!f) return;
  try {
    const text = await f.text();
    const res = importTracksFromText(text);
    if (res.ok) {
      renderTrackList();
      ui.trackStatus.textContent = `바람길 ${res.added}개를 불러왔어요.`;
      announce(`나만의 바람길 ${res.added}개를 불러왔습니다.`, { force: true });
    } else {
      ui.trackStatus.textContent = "불러오지 못했어요. 내보낸 바람길 JSON 파일인지 확인해 주세요.";
    }
  } catch {
    ui.trackStatus.textContent = "파일을 읽지 못했어요.";
  } finally {
    ui.trackImportFile.value = "";
  }
});
ui.practiceStartBtn.addEventListener("click", () => {
  engine.play("click");
  startPractice();
});

// 기록 모달 도구 (모드별 초기화 · CSV · JSON)
function disarmRecordsReset() {
  if (recordsArm.timer) clearTimeout(recordsArm.timer);
  recordsArm.timer = null;
  if (recordsArm.key) {
    const btn = ui.recordsScreen.querySelector(`[data-reset="${recordsArm.key}"]`);
    if (btn) {
      btn.dataset.armed = "0";
      btn.textContent = btn.dataset.orig || btn.textContent;
    }
  }
  recordsArm.key = null;
}
ui.recordsScreen.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-reset]");
  if (!btn) return;
  const key = btn.dataset.reset;
  const label = btn.dataset.orig || btn.textContent;
  if (!btn.dataset.orig) btn.dataset.orig = label;
  if (recordsArm.key !== key) {
    disarmRecordsReset();
    recordsArm.key = key;
    btn.dataset.armed = "1";
    btn.textContent = "한 번 더!";
    ui.recordsStatus.textContent = `「${label}」 기록을 지우려면 버튼을 한 번 더 누르세요.`;
    recordsArm.timer = setTimeout(() => disarmRecordsReset(), 3600);
    return;
  }
  disarmRecordsReset();
  resetRecordsPart(save, key);
  if (key === "stages" || key === "history") save.stats.fallBuckets = key === "stages" ? {} : save.stats.fallBuckets;
  saveNow();
  updateTitleProgress();
  renderRecords();
  ui.recordsStatus.textContent = `「${label}」 기록을 초기화했어요. (칭호·별도 함께 갱신)`;
  announce(`${label} 기록을 초기화했어요.`, { force: true });
});
function applyRestoredSave(restored) {
  save = restored;
  saveNow();
  loadBinds();
  applyVolumes();
  applyAccessibility();
  syncMuteUI();
  syncBindHints();
  updateTitleProgress();
  renderStages();
  if (modal === "settings") renderSettings();
  if (modal === "records") renderRecords();
  if (modal === "practice") { syncPracticeInputs(); renderTrackList(); }
  if (modal === "skins") renderSkins();
}
ui.recordsExportCsvBtn.addEventListener("click", () => {
  const ok = downloadText(`sky-tightrope-records-${fileStamp()}.csv`, "\uFEFF" + buildRecordsCsv(save), "text/csv;charset=utf-8");
  ui.recordsStatus.textContent = ok ? "기록 CSV 파일을 내보냈어요. (다운로드 폴더 확인)" : "파일을 만들지 못했어요.";
});
ui.recordsExportJsonBtn.addEventListener("click", () => {
  const ok = downloadText(`sky-tightrope-backup-${fileStamp()}.json`, buildBackup(save), "application/json");
  ui.recordsStatus.textContent = ok ? "백업 JSON 파일을 내보냈어요. 새 기기에서 'JSON 복원'으로 불러올 수 있어요." : "파일을 만들지 못했어요.";
});
async function handleBackupFile(input, statusEl) {
  const f = input.files && input.files[0];
  if (!f) return;
  try {
    const text = await f.text();
    const restored = parseBackup(text);
    if (restored) {
      applyRestoredSave(restored);
      if (statusEl) statusEl.textContent = "백업을 복원했어요. 기록·설정·업적·바람길이 되살아났습니다.";
      announce("백업을 복원했습니다.", { force: true });
    } else if (statusEl) statusEl.textContent = "복원하지 못했어요. 달빛 풍물단이 아닌 줄 위의 광대 백업 JSON인지 확인해 주세요.";
  } catch {
    if (statusEl) statusEl.textContent = "파일을 읽지 못했어요.";
  } finally {
    input.value = "";
  }
}
ui.recordsImportJson.addEventListener("change", () => handleBackupFile(ui.recordsImportJson, ui.recordsStatus));

// 설정
function bindVolumeSlider(input, valEl, key) {
  input.addEventListener("input", () => {
    const v = clamp(Math.round(Number(input.value) / 5) * 5, 0, 100);
    save.settings.volumes[key] = v;
    if (valEl) valEl.textContent = `${v}%`;
    applyVolumes();
    saveNow();
  });
}
bindVolumeSlider(ui.volMaster, ui.volMasterVal, "master");
bindVolumeSlider(ui.volMusic, ui.volMusicVal, "music");
bindVolumeSlider(ui.volSfx, ui.volSfxVal, "sfx");
function beginBindCapture(action) {
  bindCapture = action;
  renderSettings();
  engine.play("click");
  ui.bindStatus.textContent = `${action === "left" ? "왼쪽" : action === "right" ? "오른쪽" : "부채질"}에 쓸 새 키를 누르세요. (Esc로 취소)`;
}
ui.bindLeftBtn.addEventListener("click", () => beginBindCapture("left"));
ui.bindRightBtn.addEventListener("click", () => beginBindCapture("right"));
ui.bindFanBtn.addEventListener("click", () => beginBindCapture("fan"));
ui.bindResetBtn.addEventListener("click", () => {
  save.settings.binds = { left: DEFAULT_BINDS.left.slice(), right: DEFAULT_BINDS.right.slice(), fan: DEFAULT_BINDS.fan.slice() };
  saveNow();
  loadBinds();
  bindCapture = null;
  syncBindHints();
  renderSettings();
  ui.bindStatus.textContent = "기본 키(←/A, →/D, Space)로 되돌렸어요.";
  announce("기본 키로 되돌렸어요.", { force: true });
});
ui.sensitivityBtns.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-sens]");
  if (!btn) return;
  save.settings.sensitivity = btn.dataset.sens;
  saveNow();
  renderSettings();
  engine.play("click");
  announce(`조작 감도를 ${btn.textContent}로 설정했어요.`, { force: true });
});
ui.toggleAssist.addEventListener("click", () => {
  save.settings.assist = !save.settings.assist;
  saveNow();
  renderSettings();
  updateStageDetail();
  engine.play("click");
  announce(save.settings.assist ? "도움 모드를 켰어요. 축제 공연에서만 적용돼요." : "도움 모드를 껐어요.", { force: true });
});
ui.toggleHaptics.addEventListener("click", () => {
  save.settings.haptics = !save.settings.haptics;
  saveNow();
  renderSettings();
  if (save.settings.haptics) haptic(20);
  announce(save.settings.haptics ? "진동 피드백을 켰어요." : "진동 피드백을 껐어요.", { force: true });
});
ui.toggleCaptions.addEventListener("click", () => {
  save.settings.captions = !save.settings.captions;
  saveNow();
  renderSettings();
  announce(save.settings.captions ? "효과음 캡션을 켰어요. 소리와 함께 짧은 글씨가 표시돼요." : "효과음 캡션을 껐어요.", { force: true });
});
ui.textSizeBtns.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-size]");
  if (!btn) return;
  save.settings.textSize = btn.dataset.size === "large" ? "large" : "normal";
  saveNow();
  renderSettings();
  announce(save.settings.textSize === "large" ? "글자를 크게 표시해요." : "글자를 보통 크기로 표시해요.", { force: true });
});
ui.contrastBtns.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-contrast]");
  if (!btn) return;
  save.settings.contrast = btn.dataset.contrast === "high" ? "high" : "normal";
  saveNow();
  renderSettings();
  announce(save.settings.contrast === "high" ? "고대비 테마를 켰어요." : "기본 대비로 되돌렸어요.", { force: true });
});
function bindFxToggle(btn, key, label) {
  btn.addEventListener("click", () => {
    save.settings.fx[key] = !save.settings.fx[key];
    saveNow();
    renderSettings();
    engine.play("click");
    announce(`${label}을 ${save.settings.fx[key] ? "켰어요" : "껐어요"}.`, { force: true });
  });
}
bindFxToggle(ui.toggleFxShake, "shake", "화면 흔들림");
bindFxToggle(ui.toggleFxAmbient, "ambient", "배경 움직임");
bindFxToggle(ui.toggleFxParticles, "particles", "파티클·불꽃");
ui.settingsMuteBtn.addEventListener("click", () => {
  toggleMute();
  renderSettings();
});
ui.resetRecordsBtn.addEventListener("click", () => handleResetAll());
ui.resetRecordsBtn.addEventListener("blur", () => {
  if (ui.resetRecordsBtn.dataset.armed === "1") disarmReset();
});
ui.exportCsvBtn.addEventListener("click", () => {
  const ok = downloadText(`sky-tightrope-records-${fileStamp()}.csv`, "\uFEFF" + buildRecordsCsv(save), "text/csv;charset=utf-8");
  ui.recordIoStatus.textContent = ok ? "기록 CSV 파일을 내보냈어요. (다운로드 폴더 확인)" : "파일을 만들지 못했어요.";
});
ui.exportJsonBtn.addEventListener("click", () => {
  const ok = downloadText(`sky-tightrope-backup-${fileStamp()}.json`, buildBackup(save), "application/json");
  ui.recordIoStatus.textContent = ok ? "백업 JSON 파일을 내보냈어요. 새 기기에서 'JSON 복원'으로 불러올 수 있어요." : "파일을 만들지 못했어요.";
});
ui.importJsonFile.addEventListener("change", () => handleBackupFile(ui.importJsonFile, ui.recordIoStatus));

// 창 크기·회전 대응
window.addEventListener("resize", resize);
if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);

// ---------------------------------------------------------------------------
// PWA
// ---------------------------------------------------------------------------
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.protocol === "http:")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// ---------------------------------------------------------------------------
// 테스트 · 디버그 훅
// ---------------------------------------------------------------------------
window.__OHMYGAME_PLAYTEST__ = () => {
  const r = run;
  const stars = totalStars();
  return {
    scene,
    modal,
    stageIndex,
    mode: r ? r.mode : null,
    run: r
      ? {
          status: r.status,
          endReason: r.endReason,
          mode: r.mode,
          challenge: !!r.challenge,
          assistUsed: !!r.assistUsed,
          tutorial: !!r.tutorial,
          distance: Math.round(r.distance * 10) / 10,
          time: Math.round(r.time * 10) / 10,
          x: Math.round(r.x * 1000) / 1000,
          v: Math.round(r.v * 1000) / 1000,
          leanPct: Math.round(r.x * 100),
          hearts: r.hearts,
          maxHearts: r.maxHearts,
          falls: r.falls,
          grace: Math.round(r.grace * 100) / 100,
          fanMax: r.fanMax,
          fanCharge: r.fanCharge,
          fanCooldown: Math.round(r.fanCooldown * 100) / 100,
          fanUses: r.fanUses,
          fanPickups: r.fanPickups,
          pouches: r.pouchCount,
          pouchGoal: r.pouchGoal,
          pouchTotal: r.pouchTotal,
          score: scoreOf(r),
          stars: r.stars,
          cleared: !!r.cleared,
          warn: r.warn ? { dir: r.warn.dir, remainDist: Math.round(r.warn.remainDist * 10) / 10 } : null,
          active: r.active ? { dir: r.active.dir, strength: r.active.strength } : null,
          windNow: Math.round((r.windNow || 0) * 1000) / 1000,
          itemsUpcoming: r.items
            .filter((it) => !it.done)
            .slice(0, 4)
            .map((it) => ({ type: it.type, at: Math.round(it.at * 10) / 10, side: it.side, in: Math.round((it.at - r.distance) * 10) / 10 })),
          playerIdx: r.playerIdx ?? -1,
          dailyMod: r.dailyMod ? r.dailyMod.key : null,
          seed: r.seed,
          weekKey: r.weekKey || null,
          closeCalls: r.closeCalls || 0,
          lastFallReason: r.lastFallReason || null,
          fallLog: (r.fallLog || []).map((f) => ({ distance: f.distance, reason: f.reason })),
        }
      : null,
    tutorialStep: tutorial ? tutorial.step : null,
    tutorialDone: tutorial ? !!tutorial.done : false,
    ghost: ghost && ghost.run ? { distance: Math.round(ghost.run.distance * 10) / 10, step: ghost.step, traceLen: ghost.trace.length } : null,
    stageMode,
    results: results
      ? {
          kind: results.kind,
          primary: results.primary || null,
          cleared: results.cleared ?? null,
          stars: results.stars ?? 0,
          score: results.entry ? results.entry.score : results.score ?? null,
          stageIndex: results.stageIndex ?? null,
          nextStage: results.nextStage ?? null,
          newRecord: results.newRecord ?? results.newBest ?? null,
          winner: results.winner ?? null,
          combined: results.combined ?? null,
          challenge: !!results.challenge,
          assistUsed: !!results.assistUsed,
          achievements: (results.achievements || []).map((a) => a.id),
          week: results.week || null,
          closeCalls: results.closeCalls || 0,
          fallLog: (results.fallLog || []).map((f) => ({ distance: Math.round(f.distance), reason: f.reason })),
        }
      : null,
    save: {
      totalStars: stars,
      title: titleForStars(stars).name,
      clearedStages: STAGES.filter((st) => stageRecord(st.id) && stageRecord(st.id).cleared).length,
      stages: JSON.parse(JSON.stringify(save.stages)),
      bestEndless: save.bestEndless,
      endlessTop: save.endlessTop,
      bestDaily: currentDailyBest(),
      dailyTop: currentDailyTop(),
      relayBest: save.relayBest,
      weeklyBest: currentWeeklyBest(),
      weeklyTop: currentWeeklyTop(),
      coopBest: save.coopBest,
      coopTop: save.coopTop,
      achievements: Object.keys(save.achievements || {}),
      achievementCount: achievementCount(save),
      history: save.history.slice(0, 5),
      historyCount: save.history.length,
      stats: JSON.parse(JSON.stringify(save.stats)),
      customTracks: JSON.parse(JSON.stringify(save.customTracks || [])),
      totalRuns: save.totalRuns,
      settings: JSON.parse(JSON.stringify(save.settings)),
    },
    bindLabels: { left: bindDisplay("left"), right: bindDisplay("right"), fan: bindDisplay("fan") },
    perf: { avg: Math.round(perf.avg * 10) / 10, low: perf.low, renderScale },
    audio: engine.debugState(),
    guardPushed,
    coach: coach ? coach.text : null,
    auto: !!autoOpts,
    size: { w: W, h: H, innerW: innerWidth, innerH: innerHeight },
    layout: {
      ropeY: Math.round(layout.ropeY),
      anchorX: Math.round(layout.anchorX),
      hudBottom: layout.hudBottom,
      groundY: layout.groundY,
      strip: layout.hudStrip,
      meter: layout.meter,
    },
  };
};

if (new URLSearchParams(location.search).has("debug")) {
  window.__SKYTROPE_DEBUG__ = {
    startStage(idx = 0, opts = {}) {
      const i = clamp(idx | 0, 0, STAGES.length - 1);
      if (!isStageUnlocked(save, i)) return false;
      startStage(i, { challenge: !!opts.challenge });
      return true;
    },
    startEndless(opts = {}) {
      relaySession = null;
      tutorial = null;
      beginRun({ mode: "endless", seed: opts.seed });
    },
    startDaily(opts = {}) {
      relaySession = null;
      tutorial = null;
      beginRun({ mode: "daily", dateKey: opts.dateKey, seed: opts.seed });
    },
    startWeekly(opts = {}) {
      relaySession = null;
      tutorial = null;
      beginRun({ mode: "weekly", weekKey: opts.weekKey });
    },
    startCoop(opts = {}) {
      relaySession = null;
      tutorial = null;
      beginRun({ mode: "coop", seed: opts.seed });
    },
    startPractice(cfg) {
      const merged = { ...practiceCfgFromSave(), ...(cfg || {}) };
      if (modal) {
        modal = null;
        modalReturn = null;
      }
      startPracticeWithConfig(merged);
    },
    startTutorial(origin = "welcome") {
      startTutorial(origin);
    },
    setTutorialStep(n) {
      if (tutorial) setTutorialStep(clamp(n | 0, 0, 3));
    },
    completeTutorial() {
      if (tutorial) completeTutorial();
    },
    finishTutorial(goStages = true) {
      finishTutorial(!!goStages);
    },
    setStageMode(mode) {
      stageMode = mode === "challenge" ? "challenge" : "normal";
      if (scene === "stages") renderStages();
    },
    startRelay(seed) {
      relaySession = { seed: seed === undefined ? 555 : Number(seed) >>> 0, leg: 0, p1: null };
      tutorial = null;
      beginRelayLeg(0);
    },
    beginRelayLeg,
    setAuto(opts) {
      autoOpts = opts || { grab: true };
      return () => {
        autoOpts = null;
      };
    },
    stopAuto() {
      autoOpts = null;
    },
    fan() {
      return doFan();
    },
    setX(x, v = 0) {
      if (!run) return;
      run.x = Number(x);
      run.v = Number(v);
      run.grace = 0;
    },
    fallNow() {
      if (!run) return;
      run.grace = 0;
      run.x = 1.06;
      run.v = 1.2;
    },
    teleport(dist) {
      if (!run) return;
      run.distance = Math.max(0, Number(dist) || 0);
    },
    winStage(stars = 3) {
      if (!run || !run.stage) return false;
      const s = clamp(stars | 0, 1, 3);
      run.pouchCount = s >= 2 ? run.stage.pouchGoal : 0;
      run.bonusScore = run.pouchCount * PHYS.POUCH_SCORE;
      run.falls = s >= 3 ? 0 : 1;
      run.hearts = s >= 3 ? run.maxHearts : Math.min(2, run.maxHearts);
      run.x = 0;
      run.v = 0;
      run.grace = 1;
      run.distance = Math.max(run.distance, run.stage.length - 0.25);
      return true;
    },
    finishRun() {
      if (!run || scene !== "playing") return;
      if (run.status !== "ended") {
        run.status = "ended";
        run.endReason = "fell";
        run.hearts = 0;
        run.stars = 0;
        run.events.push({ type: "fail", distance: run.distance });
        handleRunEvents(run);
      }
      endTimer = Math.min(endTimer || 0.01, 0.02);
    },
    skipEndTimer() {
      if (scene === "playing" && run && run.status === "ended") endTimer = Math.min(endTimer, 0.01);
    },
    state() {
      return window.__OHMYGAME_PLAYTEST__();
    },
    items() {
      return run ? run.items.map((it) => ({ ...it })) : [];
    },
    gusts() {
      return run ? run.gusts.map((g) => ({ ...g })) : [];
    },
    save() {
      return JSON.parse(JSON.stringify(save));
    },
    resetSave() {
      save = defaultSave();
      saveNow();
      loadBinds();
      applyVolumes();
      applyAccessibility();
      syncMuteUI();
      syncBindHints();
      updateTitleProgress();
      renderStages();
      if (modal === "settings") renderSettings();
      if (modal === "records") renderRecords();
      if (modal === "skins") renderSkins();
      if (modal === "practice") renderPracticeModal();
    },
    setSave(mut) {
      if (typeof mut === "function") mut(save);
      save = sanitizeSave(save);
      saveNow();
      loadBinds();
      applyVolumes();
      applyAccessibility();
      syncMuteUI();
      syncBindHints();
      updateTitleProgress();
      renderStages();
      if (modal === "settings") renderSettings();
      if (modal === "records") renderRecords();
      if (modal === "skins") renderSkins();
      if (modal === "practice") renderPracticeModal();
    },
    openModal(name) {
      if (name === "welcome") openWelcome();
      else openModal(name);
    },
    closeModal() {
      closeModal();
    },
    goTitle() {
      goTitle();
    },
    showStages(idx) {
      showStages(idx);
    },
    setMuted(m) {
      engine.setMuted(!!m);
      syncMuteUI();
    },
    setAssist(v) {
      save.settings.assist = !!v;
      saveNow();
      updateStageDetail();
    },
    setSensitivity(s) {
      if (SENSITIVITY[s]) {
        save.settings.sensitivity = s;
        saveNow();
      }
    },
    setSkin(id) {
      if (skinById(id).id === id) {
        save.settings.fanSkin = id;
        saveNow();
      }
    },
    setFx(key, v) {
      if (key in save.settings.fx) {
        save.settings.fx[key] = !!v;
        saveNow();
      }
    },
    setBind(action, code) {
      if (!["left", "right", "fan"].includes(action) || !validBindCode(code)) return false;
      const other = Object.keys(activeBinds).find((a) => a !== action && activeBinds[a].includes(code));
      if (other) return false;
      save.settings.binds = { ...activeBinds, [action]: [code] };
      saveNow();
      loadBinds();
      syncBindHints();
      return true;
    },
    resetBinds() {
      save.settings.binds = { left: DEFAULT_BINDS.left.slice(), right: DEFAULT_BINDS.right.slice(), fan: DEFAULT_BINDS.fan.slice() };
      saveNow();
      loadBinds();
      syncBindHints();
    },
    setTextSize(sz) {
      save.settings.textSize = sz === "large" ? "large" : "normal";
      saveNow();
      applyAccessibility();
    },
    setContrast(c) {
      save.settings.contrast = c === "high" ? "high" : "normal";
      saveNow();
      applyAccessibility();
    },
    setPracticeCfg(cfg) {
      save.settings.practice = { ...practiceCfgFromSave(), ...(cfg || {}) };
      save.settings.practice = sanitizeSave(save).settings.practice;
      saveNow();
      if (modal === "practice") renderPracticeModal();
    },
    setReduceFx(v) {
      const on = !v;
      save.settings.fx = { shake: on, ambient: on, particles: on };
      saveNow();
    },
    setVolume(k, v) {
      if (!(k in save.settings.volumes)) return;
      save.settings.volumes[k] = clamp(Number(v) || 0, 0, 100);
      applyVolumes();
      saveNow();
    },
    previewDaily(dateKey) {
      const k = dateKey || dailyKey();
      const seed = dailySeed(k);
      return { key: k, seed, mod: dailyModifier(seed) };
    },
    previewWeekly(date) {
      const k = weeklyKey(date instanceof Date ? date : date ? new Date(date) : new Date());
      const seed = weeklySeed(k);
      return { key: k, seed, mod: dailyModifier(seed) };
    },
    exportBackup() {
      return buildBackup(save);
    },
    importBackup(text) {
      const restored = parseBackup(text);
      if (!restored) return false;
      applyRestoredSave(restored);
      return true;
    },
    buildCsv() {
      return buildRecordsCsv(save);
    },
    dailyKey,
    weeklyKey,
    dailyVariant: (seed) => dailyModifier(seed),
  };
}

// ---------------------------------------------------------------------------
// 시작
// ---------------------------------------------------------------------------
loadBinds();
applyAccessibility();
syncBindHints();
applyAudioSupportUI();
syncMuteUI();
if (!engine.isSupported()) setTimeout(() => canPlayAudio(), 900);
updateTitleProgress();
resize();
syncOverlays();
updatePlayUI(true);
T = 0;
lastTs = performance.now();
requestAnimationFrame(frame);
if (!save.settings.tutorialSeen) openWelcome();
else focusLater(ui.playStagesBtn, () => scene === "title" && !modal);
