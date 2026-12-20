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
} from "./stages.js";
import {
  PHYS,
  clamp,
  dailyKey,
  dailySeed,
  dailyModifier,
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
  toggleFx: $("toggle-fx"),
  settingsMuteBtn: $("settings-mute-btn"),
  resetRecordsBtn: $("reset-records-btn"),
  settingsStatus: $("settings-status"),
  settingsCloseBtn: $("settings-close-btn"),
  updatesScreen: $("updates-screen"),
  updatesCloseBtn: $("updates-close-btn"),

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
const STORE_KEY = "sky-tightrope-save-v1";
const MUTE_KEY = "sky-tightrope-muted";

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
function readStore(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}
function writeStore(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* 저장소를 쓸 수 없어도 게임은 동작 */
  }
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
// 저장
// ---------------------------------------------------------------------------
function defaultSave() {
  return {
    version: 1,
    settings: { volumes: { master: 90, music: 70, sfx: 95 }, reduceFx: false },
    stages: {},
    bestEndless: null,
    endlessTop: [],
    dailyBest: null,
    dailyTop: { date: "", entries: [] },
    relayBest: null,
    totalRuns: 0,
  };
}
function cleanNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
function cleanScoreEntry(e) {
  if (!e || typeof e !== "object") return null;
  const score = Math.max(0, Math.floor(cleanNum(e.score)));
  const distance = Math.max(0, Math.floor(cleanNum(e.distance)));
  const pouches = Math.max(0, Math.floor(cleanNum(e.pouches)));
  const date = typeof e.date === "string" ? e.date.slice(0, 10) : "";
  return { score, distance, pouches, date };
}
function cleanTop(list) {
  if (!Array.isArray(list)) return [];
  let out = [];
  for (const e of list.slice(0, 20)) {
    const c = cleanScoreEntry(e);
    if (c) out = insertTop(out, c, 5);
  }
  return out;
}
function sanitizeSave(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  const s = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
  const v = s.volumes && typeof s.volumes === "object" ? s.volumes : {};
  base.settings.volumes = {
    master: clamp(Math.round(cleanNum(v.master, 90) / 5) * 5, 0, 100),
    music: clamp(Math.round(cleanNum(v.music, 70) / 5) * 5, 0, 100),
    sfx: clamp(Math.round(cleanNum(v.sfx, 95) / 5) * 5, 0, 100),
  };
  base.settings.reduceFx = !!s.reduceFx;
  if (raw.stages && typeof raw.stages === "object") {
    for (const st of STAGES) {
      const r = raw.stages[st.id];
      if (!r || typeof r !== "object") continue;
      base.stages[st.id] = {
        cleared: !!r.cleared,
        bestStars: clamp(Math.floor(cleanNum(r.bestStars)), 0, 3),
        bestScore: Math.max(0, Math.floor(cleanNum(r.bestScore))),
        bestPouches: Math.max(0, Math.floor(cleanNum(r.bestPouches))),
        bestFalls: Math.max(0, Math.floor(cleanNum(r.bestFalls, 99))),
      };
    }
  }
  const be = cleanScoreEntry(raw.bestEndless);
  if (be) base.bestEndless = be;
  base.endlessTop = cleanTop(raw.endlessTop);
  const db = cleanScoreEntry(raw.dailyBest);
  if (db && db.date) base.dailyBest = { date: db.date, score: db.score, distance: db.distance, pouches: db.pouches };
  if (raw.dailyTop && typeof raw.dailyTop === "object" && typeof raw.dailyTop.date === "string") {
    base.dailyTop = { date: raw.dailyTop.date.slice(0, 10), entries: cleanTop(raw.dailyTop.entries) };
  }
  if (raw.relayBest && typeof raw.relayBest === "object") {
    const p1 = cleanScoreEntry(raw.relayBest.p1);
    const p2 = cleanScoreEntry(raw.relayBest.p2);
    if (p1 && p2) {
      base.relayBest = {
        combined: Math.max(0, Math.floor(cleanNum(raw.relayBest.combined))),
        distance: Math.max(0, Math.floor(cleanNum(raw.relayBest.distance))),
        p1: { score: p1.score, distance: p1.distance },
        p2: { score: p2.score, distance: p2.distance },
        date: typeof raw.relayBest.date === "string" ? raw.relayBest.date.slice(0, 10) : "",
      };
    }
  }
  base.totalRuns = Math.max(0, Math.floor(cleanNum(raw.totalRuns)));
  return base;
}
let save = (() => {
  try {
    return sanitizeSave(JSON.parse(readStore(STORE_KEY, "null")));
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
  return save.dailyBest && save.dailyBest.date === date ? save.dailyBest : null;
}
function currentDailyTop(date = dailyKey()) {
  return save.dailyTop && save.dailyTop.date === date && Array.isArray(save.dailyTop.entries) ? save.dailyTop.entries : [];
}
function totalStars() {
  return totalStarsFromSave(save);
}
function highestUnlockedStage() {
  let idx = 0;
  for (let i = 0; i < STAGES.length; i++) if (isStageUnlocked(save, i)) idx = i;
  return idx;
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
function syncMuteUI() {
  const m = engine.isMuted();
  ui.playMuteBtn.setAttribute("aria-pressed", String(m));
  ui.playMuteBtn.setAttribute("aria-label", m ? "소리 켜기" : "소리 끄기");
  ui.iconSoundOn.hidden = m;
  ui.iconSoundOff.hidden = !m;
  if (ui.settingsMuteBtn) {
    ui.settingsMuteBtn.setAttribute("aria-pressed", String(m));
    ui.settingsMuteBtn.textContent = m ? "소리 켜기" : "소리 끄기";
  }
}
function toggleMute() {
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

const keys = { left: false, right: false };
const leftPointers = new Set();
const rightPointers = new Set();
const canvasPointers = new Map(); // pointerId -> dir

let particles = [];
let floaters = [];
let shake = 0;
let fxFanAt = -10;
let fxClearAt = -10;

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
  const stripH = short ? 42 : phone ? 52 : 58;
  const stripX = 12;
  const stripY = short ? 8 : 12;
  const meterW = clamp(W - 24, 240, 430);
  const meterX = 12;
  const meterY = stripY + stripH + (short ? 5 : 8);
  const meterH = short ? 34 : 40;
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
  DPR = Math.min(window.devicePixelRatio || 1, 2);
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
function dropGuard() {
  if (!guardPushed) return;
  guardPushed = false;
  try {
    history.back();
  } catch {
    /* ignore */
  }
}
window.addEventListener("popstate", () => {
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
  ui.titleBestSub.textContent = cleared > 0 ? `${tier.desc} · 무대 ${cleared}/${STAGES.length} 완주` : "첫 줄에 올라가 볼까요?";
  const todayMod = dailyModifier(dailySeed(dailyKey()));
  const todayBest = currentDailyBest();
  ui.modeDailyBtn.title = `오늘의 바람: ${todayMod.name} — ${todayMod.desc}`;
  ui.dailySub.textContent = `오늘은 '${todayMod.name}'${todayBest ? ` · 최고 ${fmt(todayBest.score)}점` : ""}`;
}

// ---------------------------------------------------------------------------
// 모달 (도움말 · 기록 · 설정 · 업데이트)
// ---------------------------------------------------------------------------
function openModal(name) {
  if (modal) return;
  const ae = document.activeElement;
  const fallback = name === "records" ? ui.recordsBtn : name === "settings" ? ui.settingsBtn : name === "help" ? ui.helpBtn : ui.updatesBtn;
  modalReturn = ae && ae.tagName === "BUTTON" ? ae : fallback;
  modal = name;
  if (name === "settings") renderSettings();
  if (name === "records") renderRecords();
  syncOverlays();
  const focusTarget = name === "help" ? ui.helpCloseBtn : name === "records" ? ui.recordsCloseBtn : name === "settings" ? ui.settingsCloseBtn : ui.updatesCloseBtn;
  focusLater(focusTarget, () => modal === name);
}
function closeModal() {
  if (!modal) return;
  if (resetArmTimer) {
    clearTimeout(resetArmTimer);
    resetArmTimer = null;
  }
  const back = modalReturn;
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
function renderSettings() {
  const v = save.settings.volumes;
  ui.volMaster.value = String(v.master);
  ui.volMasterVal.textContent = `${v.master}%`;
  ui.volMusic.value = String(v.music);
  ui.volMusicVal.textContent = `${v.music}%`;
  ui.volSfx.value = String(v.sfx);
  ui.volSfxVal.textContent = `${v.sfx}%`;
  ui.toggleFx.setAttribute("aria-pressed", String(!!save.settings.reduceFx));
  ui.toggleFx.textContent = save.settings.reduceFx ? "연출 줄이기 켜짐" : "연출 줄이기";
  syncMuteUI();
  disarmReset();
  ui.settingsStatus.classList.remove("ok");
  ui.settingsStatus.textContent = "";
}
function handleResetAll() {
  if (ui.resetRecordsBtn.dataset.armed !== "1") {
    ui.resetRecordsBtn.dataset.armed = "1";
    ui.resetRecordsBtn.textContent = "정말 모두 지울까요? 다시 누르세요";
    ui.settingsStatus.classList.remove("ok");
    ui.settingsStatus.textContent = "무대 별·칭호·최고 기록·순위표·설정이 모두 지워져요. 한 번 더 누르면 초기화돼요.";
    if (resetArmTimer) clearTimeout(resetArmTimer);
    resetArmTimer = setTimeout(() => disarmReset(), 4000);
    return;
  }
  disarmReset();
  save = defaultSave();
  saveNow();
  applyVolumes();
  updateTitleProgress();
  renderSettings();
  renderStages();
  ui.settingsStatus.classList.add("ok");
  ui.settingsStatus.textContent = "모든 기록과 설정을 처음 상태로 되돌렸어요.";
  ui.live.textContent = "모든 기록과 설정을 초기화했습니다.";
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
  const parts = [];
  parts.push(
    `<div class="records-summary"><span class="title-chip">${escapeHtml(tier.name)}</span><span class="star-chip">★ ${stars} / ${MAX_STARS}</span><span class="star-chip">무대 ${cleared} / ${STAGES.length}</span></div>`
  );
  parts.push(`<div class="records-stages">${STAGES.map((st, i) => {
    const r = stageRecord(st.id);
    const unlocked = isStageUnlocked(save, i);
    const status = r && r.cleared ? `최고 ${fmt(r.bestScore)}점` : unlocked ? "도전 전" : "잠김";
    return `<div class="rec-stage-row"><span>${i + 1}. ${escapeHtml(st.name)}</span><span style="display:inline-flex;align-items:center;gap:6px"><span class="stars" aria-hidden="true">${starsHtml(r && r.cleared ? r.bestStars : 0)}</span><small style="color:var(--ink-dim);font-weight:800">${status}</small></span></div>`;
  }).join("")}</div>`);
  parts.push(`<div class="records-hero"><div><span>끝없는 줄 최고</span><strong>${save.bestEndless ? `${fmt(save.bestEndless.distance)}m · ${fmt(save.bestEndless.score)}점` : "아직 기록 없음"}</strong></div><div><span>이어달리기 최고 합산</span><strong>${save.relayBest ? `${fmt(save.relayBest.combined)}점` : "아직 기록 없음"}</strong></div></div>`);
  parts.push(`<div class="rec-section-title">끝없는 줄 TOP 5 <small>점수 순</small></div>${boardHtml(save.endlessTop, "끝없는 줄에 도전해 보세요!")}`);
  parts.push(`<div class="rec-section-title">오늘의 바람 · ${today} <small>'${mod.name}'</small></div><p class="daily-note" style="margin-bottom:6px">${escapeHtml(mod.desc)} ${todayBest ? `오늘 최고 <b>${fmt(todayBest.score)}점</b>` : "아직 오늘 도전 기록이 없어요."}</p>${boardHtml(top, "오늘의 바람에 아직 도전하지 않았어요.")}`);
  if (save.relayBest) {
    parts.push(`<div class="rec-section-title">이어달리기 최고 기록 <small>${save.relayBest.date || ""}</small></div>
      <div class="board"><div class="board-row first"><span class="rank">1P</span><span>${fmt(save.relayBest.p1.distance)}m</span><span class="board-score">${fmt(save.relayBest.p1.score)}점</span></div>
      <div class="board-row"><span class="rank">2P</span><span>${fmt(save.relayBest.p2.distance)}m</span><span class="board-score">${fmt(save.relayBest.p2.score)}점</span></div></div>`);
  }
  ui.recordsBody.innerHTML = parts.join("");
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
  resetInputs();
  scene = "stages";
  if (Number.isInteger(preferIdx) && isStageUnlocked(save, preferIdx)) stageIndex = clamp(preferIdx, 0, STAGES.length - 1);
  else if (!isStageUnlocked(save, stageIndex)) stageIndex = highestUnlockedStage();
  renderStages();
  computeLayout();
  syncOverlays();
  engine.ensure();
  engine.startMenu();
  blurActive();
  pushGuard();
  focusLater(ui.stageStartBtn, () => scene === "stages" && !modal);
  const st = STAGES[stageIndex];
  ui.live.textContent = `축제 공연 무대 선택. ${st.name}이 선택되어 있습니다. 시작 버튼을 누르면 공연이 시작됩니다.`;
}

function renderStages() {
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
        ? `${i + 1}번 무대 ${st.name}, ${st.length}미터, 별 ${stars}개${rec && rec.cleared ? `, 최고 ${fmt(rec.bestScore)}점` : ", 아직 클리어 전"}`
        : `${i + 1}번 무대 ${st.name}, 잠김. 이전 무대를 완주하면 열려요`
    );
    const num = unlocked ? String(i + 1) : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>`;
    const starSpans = [0, 1, 2].map((k) => `<span class="${k < stars ? "on" : ""}">★</span>`).join("");
    const status = rec && rec.cleared ? `최고 ${fmt(rec.bestScore)}점` : unlocked ? "도전 전" : "이전 무대 완주 후";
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
  ui.stageDetail.innerHTML = `<b>${escapeHtml(st.name)}</b> — ${escapeHtml(st.desc)}<br>길이 <b>${st.length}m</b> · 돌풍 <b>${st.gustStart}m</b>부터 · 복주머니 목표 <b>${st.pouchGoal}/${st.pouchCount}</b> · 현재 별 <b>${stars}/3</b>`;
  ui.stageStartLabel.textContent = `「${st.name}」 공연 시작`;
  ui.stageStartBtn.setAttribute("aria-label", `「${st.name}」 무대 공연 시작`);
}

function selectStage(idx) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= STAGES.length || !isStageUnlocked(save, idx)) return;
  stageIndex = idx;
  renderStages();
  const st = STAGES[idx];
  ui.live.textContent = `${st.name} 무대가 선택되었습니다. ${st.length}미터, 복주머니 ${st.pouchGoal}개 목표.`;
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
}
function currentInput() {
  let l = keys.left || leftPointers.size > 0;
  let r = keys.right || rightPointers.size > 0;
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
  const fanLabel = `부채질 (Space) — 충전 ${charge}`;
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
    if (autoOpts) ui.btnFan.setAttribute("aria-pressed", "true");
  }
  return ok;
}

// ---------------------------------------------------------------------------
// 런 시작 · 진행 · 종료
// ---------------------------------------------------------------------------
function modeIntro(run) {
  if (run.mode === "stage") return `${run.stage.name} 무대 공연 시작! 왼쪽·오른쪽으로 균형을 잡고 ${run.stage.length}미터 줄을 건너요.`;
  if (run.mode === "endless") return "끝없는 줄 도전 시작! 하트 3개로 최고 거리를 노려요.";
  if (run.mode === "daily") return `오늘의 바람, ${run.dailyMod.name} 도전 시작! 오늘은 모두 같은 바람이 불어요.`;
  return `이어달리기 플레이어 ${(run.playerIdx || 0) + 1} 시작! 같은 바람으로 도전합니다.`;
}

function beginRun(opts = {}) {
  engine.ensure();
  if (modal) {
    modal = null;
    modalReturn = null;
  }
  run = createRun({ mode: opts.mode, stageIndex: opts.stageIndex ?? 0, seed: opts.seed, dateKey: opts.dateKey });
  run.playerIdx = opts.mode === "relay" ? opts.playerIdx || 0 : -1;
  if (opts.mode === "relay" && relaySession) relaySession.leg = run.playerIdx;
  results = null;
  scene = "playing";
  resetInputs();
  particles = [];
  floaters = [];
  shake = 0;
  coach = null;
  endTimer = 0;
  acc = 0;
  lastTs = performance.now();
  fxFanAt = -10;
  fxClearAt = -10;
  computeLayout();
  syncOverlays();
  updatePlayUI(true);
  engine.startRun(run.mode, run.mode === "stage" ? run.stageIndex : 0);
  engine.play("start");
  pushGuard();
  blurActive();
  ui.live.textContent = modeIntro(run);
}

function startStage(idx) {
  const i = clamp(Number.isInteger(idx) ? idx : stageIndex, 0, STAGES.length - 1);
  if (!isStageUnlocked(save, i)) {
    ui.live.textContent = "아직 잠긴 무대예요. 이전 무대를 먼저 완주해 주세요.";
    return;
  }
  stageIndex = i;
  relaySession = null;
  beginRun({ mode: "stage", stageIndex: i });
}
function startEndless() {
  relaySession = null;
  beginRun({ mode: "endless" });
}
function startDaily(opts = {}) {
  relaySession = null;
  beginRun({ mode: "daily", dateKey: opts.dateKey });
}
function startRelay() {
  relaySession = { seed: randomSeed(), leg: 0, p1: null };
  beginRelayLeg(0);
}
function beginRelayLeg(leg) {
  if (!relaySession) {
    startRelay();
    return;
  }
  if (leg === 0) relaySession.p1 = null;
  relaySession.leg = leg;
  beginRun({ mode: "relay", seed: relaySession.seed, playerIdx: leg });
}
function restartCurrent() {
  if (!run) {
    goTitle();
    return;
  }
  const mode = run.mode;
  const idx = run.stageIndex;
  const pid = run.playerIdx;
  const dk = run.dateKey;
  if (mode === "stage") startStage(idx);
  else if (mode === "endless") startEndless();
  else if (mode === "daily") startDaily({ dateKey: dk });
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
  const label =
    run.mode === "stage"
      ? `「${run.stage.name}」 ${Math.floor(run.distance)}/${run.stage.length}m · 하트 ${run.hearts}개`
      : run.mode === "daily"
        ? `오늘의 바람(${run.dailyMod.name}) · ${Math.floor(run.distance)}m · 하트 ${run.hearts}개`
        : run.mode === "relay"
          ? `이어달리기 플레이어 ${(run.playerIdx || 0) + 1} · ${Math.floor(run.distance)}m · 하트 ${run.hearts}개`
          : `끝없는 줄 · ${Math.floor(run.distance)}m · 하트 ${run.hearts}개`;
  ui.pauseDesc.textContent = label;
  ui.pauseExitBtn.textContent = run.mode === "stage" ? "무대 선택" : "타이틀";
  syncOverlays();
  focusLater(ui.resumeBtn, () => scene === "paused");
  ui.live.textContent = `일시정지. ${label}. 계속하기를 누르면 이어서 진행합니다.`;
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
  ui.live.textContent = "공연을 이어서 진행합니다.";
}
function pauseExit() {
  engine.resumeAudio();
  if (!run) {
    goTitle();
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
function handleRunEvents(r) {
  const evs = drainEvents(r);
  if (!evs.length) return;
  for (const ev of evs) {
    switch (ev.type) {
      case "gustWarn": {
        engine.play("gustWarn");
        const dirText = ev.dir > 0 ? "오른쪽" : "왼쪽";
        ui.live.textContent = `돌풍 예고! ${dirText}으로 부는 바람, 반대로 버텨요.`;
        break;
      }
      case "gustStart": {
        engine.play("gustStart", ev.dir);
        if (!calmFx()) shake = Math.max(shake, 0.35);
        break;
      }
      case "fanUse": {
        engine.play("fanBoost");
        fxFanAt = r.time;
        spawnFanBurst();
        break;
      }
      case "pouch": {
        engine.play("pouch", ev.count);
        addFloaterAtItem(ev.at, ev.side, "+250", "#b45309");
        spawnItemBurst("pouch", ev.at, ev.side);
        ui.live.textContent = `복주머니 획득! 지금까지 ${r.pouchCount}개${r.pouchGoal ? ` (목표 ${r.pouchGoal}개)` : ""}.`;
        break;
      }
      case "fanPickup": {
        engine.play("fanPickup", ev.bonus > 0);
        addFloaterAtItem(ev.at, ev.side, ev.bonus > 0 ? "+100" : "부채 +1", ev.bonus > 0 ? "#a36600" : "#0f6b5a");
        spawnItemBurst("fan", ev.at, ev.side);
        ui.live.textContent = ev.bonus > 0 ? "부채가 가득 차서 대신 100점을 얻었어요!" : `부채를 주워 충전했어요. 남은 부채질 ${r.fanCharge}칸.`;
        break;
      }
      case "miss": {
        engine.play("miss");
        addFloaterAtItem(ev.at, ev.side, "놓침", "#7c6a5c");
        break;
      }
      case "fall": {
        engine.play("fall");
        if (!calmFx()) shake = Math.max(shake, 0.8);
        spawnFallBurst(ev.side);
        ui.live.textContent = ev.hearts > 0 ? `넘어졌어요! 남은 하트 ${ev.hearts}개.` : "하트를 모두 잃었어요!";
        break;
      }
      case "respawn": {
        engine.play("respawn");
        ui.live.textContent = "다시 줄 위에 올랐어요. 잠시 바람이 멈춰요.";
        break;
      }
      case "hint": {
        coach = { text: ev.text, until: T + 5.2 };
        ui.live.textContent = ev.text;
        engine.play("click");
        break;
      }
      case "clear": {
        engine.play("clear");
        fxClearAt = r.time;
        spawnConfetti();
        ui.live.textContent = `무대 완주! 별 ${ev.stars}개를 얻었어요.`;
        endTimer = 1.05;
        break;
      }
      case "fail": {
        engine.play("fail");
        ui.live.textContent = "하트를 모두 잃어 도전이 끝났어요.";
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
    advance(run, PHYS.STEP, u);
    handleRunEvents(run);
    acc -= PHYS.STEP;
    steps++;
  }
  if (steps >= 12) acc = 0;
  if (run.status === "ended") acc = 0;
  updateFx(dt);
  updatePlayUI();
}

// ---------------------------------------------------------------------------
// 기록 저장
// ---------------------------------------------------------------------------
function finishStageRecord(r) {
  const idx = r.stageIndex;
  const st = STAGES[idx];
  const prev = stageRecord(st.id);
  const prevUnlockedNext = idx + 1 < STAGES.length && isStageUnlocked(save, idx + 1);
  const ev = evaluateStage(r);
  const score = scoreOf(r);
  const cleared = ev.cleared;
  const newBest = cleared && (!prev || !prev.cleared || ev.stars > prev.bestStars || score > prev.bestScore);
  if (cleared) {
    save.stages[st.id] = {
      cleared: true,
      bestStars: Math.max(prev && prev.cleared ? prev.bestStars : 0, ev.stars),
      bestScore: Math.max(prev && prev.cleared ? prev.bestScore : 0, score),
      bestPouches: Math.max(prev && prev.cleared ? prev.bestPouches : 0, r.pouchCount),
      bestFalls: prev && prev.cleared ? Math.min(prev.bestFalls ?? 99, r.falls) : r.falls,
    };
  }
  save.totalRuns = (save.totalRuns || 0) + 1;
  saveNow();
  const nextUnlockedNow = idx + 1 < STAGES.length && isStageUnlocked(save, idx + 1);
  const newlyUnlocked = cleared && !prevUnlockedNext && nextUnlockedNow;
  const finalClear = cleared && idx === STAGES.length - 1 && !(prev && prev.cleared);
  const allCleared = STAGES.every((s) => stageRecord(s.id) && stageRecord(s.id).cleared);
  return {
    kind: "stage",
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
    newBest,
    newlyUnlocked,
    nextStage: nextUnlockedNow ? idx + 1 : null,
    finalClear,
    allCleared,
  };
}
function finishEndlessRecord(r) {
  const score = scoreOf(r);
  const distance = Math.floor(r.distance);
  const entry = { score, distance, pouches: r.pouchCount, date: dailyKey() };
  const prev = save.bestEndless;
  const newRecord = !prev || score > prev.score || (score === prev.score && distance > prev.distance);
  if (newRecord) save.bestEndless = { score, distance, pouches: r.pouchCount, date: entry.date };
  save.endlessTop = insertTop(save.endlessTop || [], entry, 5);
  save.totalRuns = (save.totalRuns || 0) + 1;
  saveNow();
  return { kind: "endless", entry, newRecord, best: save.bestEndless, top: save.endlessTop };
}
function finishDailyRecord(r) {
  const today = r.dateKey || dailyKey();
  const score = scoreOf(r);
  const distance = Math.floor(r.distance);
  const mod = r.dailyMod || dailyModifier(dailySeed(today));
  let best = save.dailyBest && save.dailyBest.date === today ? save.dailyBest : null;
  let top = save.dailyTop && save.dailyTop.date === today && Array.isArray(save.dailyTop.entries) ? save.dailyTop.entries : [];
  const newRecord = !best || score > best.score || (score === best.score && distance > best.distance);
  const entry = { score, distance, pouches: r.pouchCount, date: today };
  if (newRecord) best = { date: today, score, distance, pouches: r.pouchCount };
  top = insertTop(top, entry, 5);
  save.dailyBest = best;
  save.dailyTop = { date: today, entries: top };
  save.totalRuns = (save.totalRuns || 0) + 1;
  saveNow();
  return { kind: "daily", date: today, mod, newRecord, best, top, entry };
}
function finishRelayLeg(r) {
  const legData = { score: scoreOf(r), distance: Math.floor(r.distance), pouches: r.pouchCount, fanUses: r.fanUses, falls: r.falls };
  if ((r.playerIdx || 0) === 0) {
    if (!relaySession) relaySession = { seed: r.seed, leg: 0, p1: null };
    relaySession.p1 = legData;
    save.totalRuns = (save.totalRuns || 0) + 1;
    saveNow();
    return { kind: "relay-pass", p1: legData };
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
  saveNow();
  const best = save.relayBest;
  relaySession = null;
  return { kind: "relay-final", p1, p2, combined, totalDistance, winner, newRecord, best };
}

function finalizeRun() {
  if (!run || scene !== "playing") return;
  const r = run;
  let res;
  if (r.mode === "stage") res = finishStageRecord(r);
  else if (r.mode === "endless") res = finishEndlessRecord(r);
  else if (r.mode === "daily") res = finishDailyRecord(r);
  else res = finishRelayLeg(r);
  results = res;
  scene = "results";
  resultAt = performance.now();
  engine.stopMusic();
  updateTitleProgress();
  renderResults(res);
  syncOverlays();
  focusLater(ui.resultsPrimary, () => scene === "results" && !modal);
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
  ui.resultsPrimarySub.hidden = true;
  ui.resultsPanel.classList.remove("wide-result");
  setStarsHidden(true);
  ui.resultsHome.textContent = "처음으로";

  if (res.kind === "stage") {
    const cleared = res.cleared;
    ui.resultsEyebrow.textContent = cleared ? "공연 성공!" : "아직 아쉬워요";
    ui.resultsTitle.textContent = res.stageName;
    ui.resultsSub.textContent = cleared
      ? `${res.stageIndex + 1}번째 무대 · ${res.length}m 완주 · ${res.falls === 0 ? "무실족!" : `${res.falls}번 추락`}`
      : `${res.stageIndex + 1}번째 무대 · 하트를 모두 잃었어요`;
    setStarsHidden(false);
    resetResultStars(cleared ? res.stars : 0, cleared);
    ui.resultStars.setAttribute("aria-label", `별 ${cleared ? res.stars : 0}개`);
    if (res.newBest) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge">새 기록!</span>');
    if (res.finalClear) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge violet">5개 무대 완주!</span>');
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
    const nextIdx = res.nextStage !== null && isStageUnlocked(save, res.nextStage) ? res.nextStage : null;
    if (cleared) {
      if (res.newlyUnlocked && nextIdx !== null) {
        ui.resultsNote.hidden = false;
        ui.resultsNote.textContent = `다음 무대 「${STAGES[nextIdx].name}」가 열렸어요!`;
      } else if (res.finalClear) {
        ui.resultsNote.hidden = false;
        ui.resultsNote.classList.add("final");
        ui.resultsNote.textContent = "보름달 축제까지 모두 완주했어요! 모든 무대에서 별 3개를 모아 최고 칭호에 도전해 보세요.";
      } else if (res.stars < 3) {
        ui.resultsNote.hidden = false;
        if (res.pouches < res.pouchGoal) ui.resultsNote.textContent = `복주머니를 ${res.pouchGoal}개 모으면 두 번째 별을 받아요. (${res.pouches}/${res.pouchGoal})`;
        else ui.resultsNote.textContent = "한 번도 넘어지지 않으면 세 번째 별을 받아요!";
      }
    } else {
      ui.resultsNote.hidden = false;
      ui.resultsNote.textContent = "돌풍 예고 화살표를 보고 반대로 버티거나, 위험할 때 부채질(Space)로 되돌려 보세요.";
    }
    if (cleared && nextIdx !== null) {
      ui.resultsPrimaryLabel.textContent = "다음 무대 도전";
      ui.resultsPrimarySub.hidden = false;
      ui.resultsPrimarySub.textContent = `「${STAGES[nextIdx].name}」`;
      ui.resultsPrimary.setAttribute("aria-label", `다음 무대 도전: ${STAGES[nextIdx].name}`);
      ui.resultsSecondary.hidden = false;
      ui.resultsSecondary.textContent = "다시 도전";
      res.primary = "next";
      res.nextStage = nextIdx;
    } else {
      ui.resultsPrimaryLabel.textContent = cleared ? "한 번 더" : "다시 도전";
      ui.resultsPrimarySub.hidden = true;
      ui.resultsPrimary.setAttribute("aria-label", cleared ? "이 무대를 한 번 더 공연" : "이 무대에 다시 도전");
      res.primary = "replay";
    }
    ui.resultsHome.textContent = "무대 선택";
    ui.resultsHome.setAttribute("aria-label", "무대 선택으로 돌아가기");
    ui.resultsKeyhint.textContent = "Enter로 계속 · R 다시 도전 · Esc 무대 선택";
  } else if (res.kind === "endless") {
    ui.resultsEyebrow.textContent = "도전 종료";
    ui.resultsTitle.textContent = "끝없는 줄";
    ui.resultsSub.textContent = `${res.entry.distance}m · 복주머니 ${res.entry.pouches}개`;
    if (res.newRecord) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge">새 기록!</span>');
    ui.resultsScoreLabel.textContent = "이번 판 점수";
    ui.resultsScore.innerHTML = `${fmt(res.entry.score)}<small>점</small>`;
    ui.resultsStats.className = "stats-grid";
    ui.resultsStats.innerHTML = `
      <div class="stat-cell"><dt>거리</dt><dd>${res.entry.distance}<small>m</small></dd></div>
      <div class="stat-cell"><dt>복주머니</dt><dd>${res.entry.pouches}<small>개</small></dd></div>
      <div class="stat-cell"><dt>내 최고</dt><dd>${fmt(res.best.score)}<small>점</small></dd></div>
      <div class="stat-cell"><dt>최고 거리</dt><dd>${res.best.distance}<small>m</small></dd></div>`;
    ui.resultsExtra.innerHTML = `<div class="rec-section-title" style="margin-top:0">끝없는 줄 TOP 5 <small>점수 순</small></div>${boardHtml(res.top, "아직 기록이 없어요.")}`;
    ui.resultsNote.hidden = false;
    ui.resultsNote.textContent = res.newRecord
      ? "새 최고 기록을 세웠어요! 다음엔 더 멀리 가 볼까요?"
      : `최고 기록까지 ${fmt(Math.max(0, res.best.score - res.entry.score))}점 남았어요.`;
    ui.resultsPrimaryLabel.textContent = "한 번 더";
    ui.resultsPrimarySub.hidden = false;
    ui.resultsPrimarySub.textContent = "같은 마음으로 다시 도전";
    ui.resultsPrimary.setAttribute("aria-label", "끝없는 줄에 한 번 더 도전");
    ui.resultsExtraBtn.hidden = false;
    ui.resultsExtraBtn.textContent = "기록 보기";
    ui.resultsKeyhint.textContent = "Enter 한 번 더 · Esc 처음으로";
    res.primary = "replay";
  } else if (res.kind === "daily") {
    ui.resultsEyebrow.textContent = "오늘의 바람";
    ui.resultsTitle.textContent = res.mod.name;
    ui.resultsSub.textContent = `${res.date} · ${res.mod.desc}`;
    if (res.newRecord) ui.resultsBadges.insertAdjacentHTML("beforeend", '<span class="badge">오늘의 최고 기록!</span>');
    ui.resultsScoreLabel.textContent = "오늘의 점수";
    ui.resultsScore.innerHTML = `${fmt(res.entry.score)}<small>점</small>`;
    ui.resultsStats.className = "stats-grid";
    ui.resultsStats.innerHTML = `
      <div class="stat-cell"><dt>거리</dt><dd>${res.entry.distance}<small>m</small></dd></div>
      <div class="stat-cell"><dt>복주머니</dt><dd>${res.entry.pouches}<small>개</small></dd></div>
      <div class="stat-cell"><dt>오늘 최고</dt><dd>${fmt(res.best.score)}<small>점</small></dd></div>
      <div class="stat-cell"><dt>오늘 최고 거리</dt><dd>${res.best.distance}<small>m</small></dd></div>`;
    ui.resultsExtra.innerHTML = `<div class="rec-section-title" style="margin-top:0">오늘의 바람 TOP 5 <small>${res.date}</small></div>${boardHtml(res.top, "오늘의 첫 기록을 세워 보세요!")}`;
    ui.resultsNote.hidden = false;
    ui.resultsNote.textContent = res.newRecord
      ? "오늘의 최고 기록을 세웠어요! 내일은 또 다른 바람이 불어와요."
      : `오늘 최고 기록까지 ${fmt(Math.max(0, res.best.score - res.entry.score))}점 남았어요.`;
    ui.resultsPrimaryLabel.textContent = "한 번 더";
    ui.resultsPrimarySub.hidden = false;
    ui.resultsPrimarySub.textContent = "같은 바람에 다시 도전";
    ui.resultsPrimary.setAttribute("aria-label", "오늘의 바람에 한 번 더 도전");
    ui.resultsExtraBtn.hidden = false;
    ui.resultsExtraBtn.textContent = "기록 보기";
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
    ui.resultsExtra.innerHTML = `<div class="relay-grid">${card(1, res.p1)}${card(2, res.p2)}</div>`;
    ui.resultsNote.hidden = false;
    ui.resultsNote.textContent = res.newRecord
      ? "최고 합산 기록을 세웠어요! 환상의 호흡이었어요."
      : `최고 합산 기록은 ${fmt(res.best.combined)}점이에요. 다시 도전해 볼까요?`;
    ui.resultsPrimaryLabel.textContent = "다시 이어달리기";
    ui.resultsPrimarySub.hidden = false;
    ui.resultsPrimarySub.textContent = "새로운 바람으로 한 번 더";
    ui.resultsPrimary.setAttribute("aria-label", "이어달리기에 다시 도전");
    ui.resultsExtraBtn.hidden = false;
    ui.resultsExtraBtn.textContent = "기록 보기";
    ui.resultsKeyhint.textContent = "Enter 다시 이어달리기 · Esc 처음으로";
    res.primary = "restart-relay";
  }
}

function performPrimary() {
  if (!results) return;
  const res = results;
  if (res.kind === "stage") {
    if (res.primary === "next" && res.nextStage !== null) startStage(res.nextStage);
    else startStage(res.stageIndex);
  } else if (res.kind === "endless") startEndless();
  else if (res.kind === "daily") startDaily();
  else if (res.kind === "relay-pass") beginRelayLeg(1);
  else if (res.kind === "relay-final") startRelay();
}
function performSecondary() {
  if (!results) return;
  if (results.kind === "stage") startStage(results.stageIndex);
}
function performExtra() {
  if (!results) return;
  if (results.kind === "endless" || results.kind === "daily" || results.kind === "relay-final") openModal("records");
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
let resultAt = 0;

// ---------------------------------------------------------------------------
// 렌더링 — 축제 하늘 · 마을 · 줄 · 광대 · HUD
// ---------------------------------------------------------------------------
const PI2 = Math.PI * 2;
let view = null;
function calmFx() {
  return !!save.settings.reduceFx || prefersReducedMotion;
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
  rrPath(x, y, w, h, r);
  ctx.fillStyle = "rgba(255,247,233,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(90,52,24,0.18)";
  ctx.lineWidth = 1.2;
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

function drawBackdrop(themeKey, scrollDist, time, r, wind) {
  const th = STAGE_THEMES[themeKey] || STAGE_THEMES.village;
  const L = layout;
  const calm = calmFx();
  const dist = scrollDist || 0;
  const scrollPx = dist * L.pxPerMeter;
  const groundY = L.groundY;
  const horizonY = L.horizonY;
  const windAmt = wind || 0;

  // 1) 하늘
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, th.skyTop);
  grad.addColorStop(0.56, th.skyMid);
  grad.addColorStop(1, th.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 2) 해 / 보름달
  const moon = themeKey === "fullmoon";
  const sunR = (moon ? 56 : 42) * clamp(W / 900, 0.62, 1.15) * (L.short ? 0.82 : 1);
  const sunX = W * 0.8;
  const sunY = Math.max(L.hudBottom + sunR * 0.9 + 16, Math.min(H * 0.28, viewRopeBase() - 150));
  const gl = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.7);
  gl.addColorStop(0, th.sunGlow);
  gl.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR * 2.7, 0, PI2);
  ctx.fill();
  ctx.fillStyle = th.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, PI2);
  ctx.fill();
  if (moon) {
    ctx.fillStyle = "rgba(190,165,120,0.34)";
    for (const [dx, dy, rr] of [[-0.28, -0.2, 0.2], [0.24, 0.1, 0.15], [-0.05, 0.34, 0.12], [0.32, -0.34, 0.1]]) {
      ctx.beginPath();
      ctx.arc(sunX + dx * sunR, sunY + dy * sunR, rr * sunR, 0, PI2);
      ctx.fill();
    }
  }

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
  for (let i = 0; i < 5; i++) {
    const x = mod(i * 263 + time * (calm ? 1.2 : 4 + i * 1.4) - scrollPx * 0.02, W + 260) - 130;
    const y = L.hudBottom + 30 + (i % 3) * 36;
    drawCloud(x, y, 0.62 + (i % 3) * 0.2, 0.55 - (i % 2) * 0.13);
  }

  // 5) 연날리기
  if (themeKey === "village" || themeKey === "market" || themeKey === "zelkova") {
    const kx = W * 0.6 + Math.sin(time * 0.5) * 12;
    const ky = L.hudBottom + 104 + Math.sin(time * 0.8) * 8;
    if (ky < viewRopeBase() - 80) drawKite(kx, ky, 0.78, th.accent, 0.1, time, groundY);
    if (themeKey !== "village") {
      const kx2 = W * 0.9 + Math.sin(time * 0.4 + 1) * 10;
      const ky2 = L.hudBottom + 66 + Math.sin(time * 0.7 + 2) * 7;
      drawKite(kx2, ky2, 0.62, th.lantern[2], -0.08, time + 1, groundY);
    }
  }

  // 6) 먼 산 · 중간 산
  hillLayer(horizonY - (L.short ? 20 : 34), L.short ? 11 : 22, 0.0052, 0.6, th.farHill, 0.04, scrollPx);
  hillLayer(horizonY - 4, L.short ? 12 : 24, 0.0075, 2.1, th.midHill, 0.09, scrollPx);

  // 7) 강 테마: 먼 기슭 · 물
  const river = themeKey === "river";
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
      if (themeKey === "market" && k % 2 === 1) drawStall(hx + 132, groundY + 4, (L.short ? 0.62 : 0.82), th, k);
    }
  }

  // 9) 테마별 장식
  if (themeKey === "zelkova") {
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
    const cx = k * crowdSpacing - crowdOff + 34;
    const ci = mod(k * 5 + (k < 0 ? 3 : 0), th.crowd.length);
    drawSpectator(cx, crowdBase + (k % 2 === 0 ? 0 : 3), crowdS * (0.88 + (mod(k * 13, 5) / 5) * 0.24), th.crowd[ci], skin[mod(k, skin.length)], k, time, hype);
  }

  // 12) 청사초롱 가랜드
  const garlandY = clamp(viewRopeBase() - (L.short ? 138 : 162), L.hudBottom + 34, H);
  drawGarland(time, scrollPx, th, garlandY, windAmt);

  // 13) 떠다니는 불티/꽃잎
  if (!calm) {
    ctx.fillStyle = themeKey === "fullmoon" ? "rgba(255,214,130,0.5)" : "rgba(255,244,214,0.5)";
    for (let i = 0; i < 12; i++) {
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
function drawBalanceFan(x, y, dir, color, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir > 0 ? -0.1 : Math.PI + 0.1);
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
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(0, 0, 3.6, 0, PI2);
  ctx.fill();
  ctx.restore();
}

function drawWalker(r, time) {
  const L = layout;
  const s = viewWalkerH() / 112;
  const fx = viewAnchor();
  const wind = clamp(r.windNow || 0, -1.2, 1.2);
  const fy = ropeYAt(fx, r.distance, time, wind) - 1;
  const falling = r.status === "falling";
  const running = r.status === "running";
  const cheering = r.endReason === "clear";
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

  // 줄 위 그림자
  ctx.save();
  ctx.globalAlpha = 0.22 * alpha;
  ctx.fillStyle = "#1d1108";
  ctx.beginPath();
  ctx.ellipse(fx, fy + 3, 24 * s, 4 * s, 0, 0, PI2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(fx, fy + drop * 0.4 - hop);
  ctx.rotate(lean);
  ctx.translate(0, -bounce);
  ctx.scale(s, s);

  const swing = calm ? Math.sin(time * 3) * 3 : Math.sin(time * 5) * 5;
  // 한삼(소매) 자락 · 허리띠 꼬리
  ctx.lineCap = "round";
  ctx.strokeStyle = "#f26b4e";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-9, -53);
  ctx.bezierCurveTo(-22, -52, -30 + wind * 16, -44 + swing * 0.5, -38 + wind * 20, -34 + swing);
  ctx.stroke();
  ctx.strokeStyle = "#2f9d8b";
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-7, -51);
  ctx.bezierCurveTo(-20, -44, -27 + wind * 15, -34 + swing * 0.4, -34 + wind * 18, -24 + swing);
  ctx.stroke();

  // 다리
  ctx.strokeStyle = "#2f3862";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-6, -44);
  ctx.lineTo(-8 + walk * 6, -5);
  ctx.moveTo(6, -44);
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
  // 신발
  ctx.fillStyle = "#231a2b";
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
  fillRR(-15.5, -56, 31, 7.5, 3.6, "#f26b4e");
  ctx.strokeStyle = "#ffd166";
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
  // 소매
  ctx.strokeStyle = "#fff7e7";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(-33, 0);
  ctx.moveTo(11, 0);
  ctx.lineTo(33, 0);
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
  // 양끝 부채
  drawBalanceFan(-78, 0, -1, "#ff8a5c", time);
  drawBalanceFan(78, 0, 1, "#3bb3a1", time);
  // 부채 끝 술
  ctx.lineWidth = 2.4;
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = dir < 0 ? "#ff8a5c" : "#3bb3a1";
    ctx.beginPath();
    ctx.moveTo(dir * 82, 3);
    ctx.quadraticCurveTo(dir * 88 + wind * 8, 16, dir * 80 + wind * 14 + Math.sin(time * 5 + dir) * 2, 27);
    ctx.stroke();
    ctx.fillStyle = "#ffd166";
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
  // 눈 · 입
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
  } else {
    ctx.beginPath();
    ctx.arc(-4.4, -100.8, 1.5, 0, PI2);
    ctx.arc(4.4, -100.8, 1.5, 0, PI2);
    ctx.fill();
    ctx.beginPath();
    if (cheering) ctx.arc(0, -96.6, 3.8, 0, Math.PI);
    else ctx.arc(0, -97.2, 3.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  // 갓
  ctx.fillStyle = "#241a2b";
  ctx.beginPath();
  ctx.ellipse(0, -108.5, 27, 6, 0, 0, PI2);
  ctx.fill();
  fillRR(-9.5, -122.5, 19, 16, 4.5, "#241a2b");
  ctx.fillStyle = "#f26b4e";
  ctx.fillRect(-9.5, -112.5, 19, 3.2);
  // 갓끈 · 상모 리본
  ctx.strokeStyle = "#ffd166";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-9.5, -115);
  ctx.bezierCurveTo(-20, -115, -25 + wind * 14, -106 + swing * 0.5, -33 + wind * 20, -99 + swing);
  ctx.stroke();
  ctx.fillStyle = "#f26b4e";
  ctx.beginPath();
  ctx.arc(-33 + wind * 20, -99 + swing, 2.4, 0, PI2);
  ctx.fill();

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 파티클 · 플로팅 텍스트 · 화면 효과
// ---------------------------------------------------------------------------
function addFloater(x, y, text, color) {
  floaters.push({ x, y, text, color: color || "#7a4300", age: 0, life: 0.95 });
}
function spawnItemBurst(kind, at, side) {
  if (!run) return;
  const L = layout;
  const wx = L.anchorX + (at - run.distance) * L.pxPerMeter + side * 20 * (L.walkerH / 112);
  const ry = ropeYAt(wx, run.distance, T, run.windNow || 0);
  const wy = ry + 46 * (L.walkerH / 112);
  const calm = calmFx();
  const count = calm ? 4 : kind === "pouch" ? 13 : 10;
  const colors = kind === "pouch" ? ["#ffd166", "#ff9a6b", "#fff3c9", "#f26b4e"] : ["#7fe3d0", "#ffd166", "#fff3c9", "#3bb3a1"];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * PI2;
    const sp = rnd(40, 130);
    particles.push({
      x: wx,
      y: wy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 40,
      grav: 150,
      drag: 1.8,
      age: 0,
      life: rnd(0.35, 0.65),
      size: rnd(2.2, 4.4),
      color: colors[i % colors.length],
      shape: i % 3 === 0 ? "star" : "dot",
      rot: Math.random() * PI2,
      vr: rnd(-4, 4),
    });
  }
  addFloater(wx, wy - 26, kind === "pouch" ? "+250" : "+부채", kind === "pouch" ? "#b45309" : "#0f6b5a");
}
function addFloaterAtItem(at, side, text, color) {
  if (!run) {
    addFloater(W / 2, H / 2, text, color);
    return;
  }
  const L = layout;
  const wx = L.anchorX + (at - run.distance) * L.pxPerMeter + side * 20 * (L.walkerH / 112);
  const ry = ropeYAt(wx, run.distance, T, run.windNow || 0);
  addFloater(wx, ry + 4, text, color);
}
function spawnFanBurst() {
  if (!run) return;
  const L = layout;
  const wx = L.anchorX;
  const wy = ropeYAt(wx, run.distance, T, run.windNow || 0) - L.walkerH * 0.5;
  const calm = calmFx();
  const count = calm ? 4 : 16;
  for (let i = 0; i < count; i++) {
    const a = rnd(-1.9, -1.1) + (i % 2 ? 0 : Math.PI);
    const sp = rnd(100, 230);
    particles.push({
      x: wx + rnd(-12, 12),
      y: wy + rnd(-16, 16),
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp * 0.5,
      grav: 0,
      drag: 2.6,
      age: 0,
      life: rnd(0.25, 0.45),
      size: rnd(2.5, 5),
      color: i % 2 ? "#fff3c9" : "#ffd166",
      shape: "dot",
      rot: 0,
      vr: 0,
    });
  }
}
function spawnFallBurst(side) {
  if (!run) return;
  const L = layout;
  const wx = L.anchorX;
  const ry = ropeYAt(wx, run.distance, T, run.windNow || 0);
  const calm = calmFx();
  const count = calm ? 3 : 10;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: wx + rnd(-16, 16),
      y: ry + rnd(-6, 8),
      vx: rnd(-90, 90) + side * 20,
      vy: rnd(-80, -10),
      grav: 360,
      drag: 1.2,
      age: 0,
      life: rnd(0.4, 0.7),
      size: rnd(2, 4.5),
      color: i % 2 ? "#e8d2ad" : "#c7a97c",
      shape: "dot",
      rot: 0,
      vr: 0,
    });
  }
}
function spawnConfetti() {
  const calm = calmFx();
  const n = calm ? 14 : 64;
  const colors = ["#ffd166", "#ff8a5c", "#3bb3a1", "#f26b4e", "#fff3c9", "#8a7be0", "#ffb3cf"];
  for (let i = 0; i < n; i++) {
    particles.push({
      x: rnd(0, W),
      y: rnd(-H * 0.4, -6),
      vx: rnd(-40, 40),
      vy: rnd(60, 170),
      grav: 110,
      drag: 0.5,
      age: 0,
      life: rnd(1.4, 2.5),
      size: rnd(3.5, 7),
      color: colors[i % colors.length],
      shape: "confetti",
      rot: Math.random() * PI2,
      vr: rnd(-7, 7),
    });
  }
}
function updateFx(dt) {
  if (shake > 0) shake = Math.max(0, shake - dt * 2.6);
  for (const p of particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.grav || 0) * dt;
    const f = Math.max(0, 1 - (p.drag || 1.2) * dt);
    p.vx *= f;
    p.vy *= f;
    p.rot += (p.vr || 0) * dt;
  }
  particles = particles.filter((p) => p.age < p.life);
  for (const f of floaters) {
    f.age += dt;
    f.y -= dt * 28;
  }
  floaters = floaters.filter((f) => f.age < f.life);
  if (coach && T > coach.until) coach = null;
}
function drawFx() {
  for (const p of particles) {
    const a = clamp(1 - p.age / p.life, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot || 0);
    if (p.shape === "confetti") {
      fillRR(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9, 1.2, p.color);
    } else if (p.shape === "star") {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * PI2;
        const rr = i % 2 === 0 ? p.size * 1.9 : p.size * 0.7;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, PI2);
      ctx.fill();
    }
    ctx.restore();
  }
  for (const f of floaters) {
    const a = clamp(1 - f.age / f.life, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `900 16px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(255,248,236,0.92)";
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  // 부채질 파동 링
  if (run && fxFanAt > -5) {
    const since = run.time - fxFanAt;
    if (since >= 0 && since < 0.34) {
      const q = since / 0.34;
      const L = layout;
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

// ---------------------------------------------------------------------------
// HUD · 코치 배너
// ---------------------------------------------------------------------------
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
  const maxW = Math.min(W - 28, 560);
  const lines = wrapLines(coach.text, maxW - 26, `800 ${L.short ? 11.5 : 12.5}px ${FONT}`);
  const lh = L.short ? 16 : 18;
  const bh = lines.length * lh + 13;
  const bw = Math.min(maxW, Math.max(...lines.map((ln) => { ctx.font = `800 ${L.short ? 11.5 : 12.5}px ${FONT}`; return ctx.measureText(ln).width; })) + 30);
  const bx = (W - bw) / 2;
  const by = L.meter.y + L.meter.h + 9;
  ctx.save();
  rrPath(bx, by, bw, bh, 12);
  ctx.fillStyle = "rgba(38,24,46,0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,219,130,0.5)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = "#ffd978";
  ctx.beginPath();
  ctx.arc(bx + 13, by + 11 + lh / 2 - 2, 3.4, 0, PI2);
  ctx.fill();
  ctx.font = `800 ${L.short ? 11.5 : 12.5}px ${FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff5dd";
  lines.forEach((ln, i) => ctx.fillText(ln, bx + 22, by + 11 + i * lh + lh / 2 - 2));
  ctx.restore();
}

function drawHud(r) {
  const L = layout;
  const short = L.short;
  const phone = L.phone;
  const strip = L.hudStrip;
  const score = scoreOf(r);
  const dist = Math.floor(r.distance);

  // ---- 상단 정보 패널 ----
  drawGlass(strip.x, strip.y, strip.w, strip.h, 16);
  let eyebrow = "";
  let name = "";
  if (r.mode === "stage") {
    eyebrow = `축제 공연 ${r.stageIndex + 1}/${STAGES.length}`;
    name = r.stage.name;
  } else if (r.mode === "endless") {
    eyebrow = "끝없는 줄";
    name = "하늘 끝까지";
  } else if (r.mode === "daily") {
    eyebrow = `오늘의 바람 · ${r.dateKey}`;
    name = r.dailyMod.name;
  } else {
    eyebrow = `이어달리기 · 플레이어 ${(r.playerIdx || 0) + 1}`;
    name = "같은 바람";
  }
  const leftW = strip.w * 0.57;
  const pad = 11;
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  // eyebrow pill
  ctx.font = `800 ${short ? 9 : 9.8}px ${FONT}`;
  const ew = ctx.measureText(eyebrow).width + 14;
  const pillH = short ? 15 : 17;
  fillRR(strip.x + pad, strip.y + (short ? 6 : 8), ew, pillH, 8.5, "#ffe5b0");
  ctx.fillStyle = "#7a4300";
  ctx.fillText(eyebrow, strip.x + pad + 7, strip.y + (short ? 6 : 8) + pillH / 2 + 0.5);
  // name
  ctx.font = `900 ${short ? 13.5 : phone ? 15 : 17.5}px ${FONT}`;
  ctx.fillStyle = "#3b2416";
  const nameY = strip.y + (short ? 28 : strip.h * 0.65);
  ctx.fillText(name, strip.x + pad, nameY);
  // hearts (line 2, left column right side)
  const hs = short ? 6.4 : 7.6;
  for (let i = 0; i < r.maxHearts; i++) {
    const cx = strip.x + leftW - 8 - (r.maxHearts - 1 - i) * (hs * 2.15);
    heartPath(cx, nameY - 1, hs);
    ctx.fillStyle = i < r.hearts ? "#f26b4e" : "rgba(90,52,24,0.16)";
    ctx.fill();
    if (i < r.hearts) {
      ctx.strokeStyle = "rgba(160,45,25,0.5)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }
  // score (right column)
  const rightX = strip.x + strip.w - pad;
  ctx.textAlign = "right";
  const scoreY = strip.y + (short ? 18 : strip.h * 0.4);
  ctx.font = `900 ${short ? 19 : phone ? 20 : 23}px ${FONT}`;
  ctx.fillStyle = "#3b2416";
  const scoreText = fmt(score);
  ctx.fillText(scoreText, rightX - 12, scoreY);
  ctx.font = `800 ${short ? 9.5 : 10.5}px ${FONT}`;
  ctx.fillStyle = "#745744";
  ctx.fillText("점", rightX, scoreY + 1);
  // sub line
  ctx.font = `700 ${short ? 9.2 : 10.4}px ${FONT}`;
  ctx.fillStyle = "#745744";
  const subline = r.mode === "stage" ? `${dist}/${r.stage.length}m · ◆ ${r.pouchCount}` : `${dist}m · ◆ ${r.pouchCount}`;
  ctx.fillText(subline, rightX, strip.y + (short ? 33 : strip.h * 0.72));
  // progress bar (stage)
  if (r.mode === "stage") {
    const bx = strip.x + pad;
    const bw = strip.w - pad * 2;
    const by = strip.y + strip.h - (short ? 5 : 7);
    const bh = short ? 3 : 4;
    fillRR(bx, by, bw, bh, bh / 2, "rgba(90,52,24,0.14)");
    const pr = clamp(r.distance / r.stage.length, 0, 1);
    if (pr > 0.005) {
      const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      pg.addColorStop(0, "#f26b4e");
      pg.addColorStop(1, "#ffc94d");
      fillRR(bx, by, Math.max(bh, bw * pr), bh, bh / 2, pg);
    }
  }
  ctx.restore();

  // ---- 균형 미터 ----
  const m = L.meter;
  drawGlass(m.x, m.y, m.w, m.h, 14);
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `800 ${short ? 9.5 : 10.5}px ${FONT}`;
  ctx.fillStyle = "#9b8572";
  ctx.fillText("균형", m.x + 11, m.y + (short ? 11 : 13));
  let stateText;
  let stateCol;
  let pulse = 1;
  if (r.status === "falling") {
    stateText = r.hearts > 0 ? "다시 줄 위로!" : "하트 소진";
    stateCol = "#c7442f";
  } else if (r.status === "ended") {
    stateText = r.endReason === "clear" ? "완주!" : "도전 종료";
    stateCol = r.endReason === "clear" ? "#17705f" : "#c7442f";
  } else if (r.grace > 0) {
    stateText = r.time < 1.0 ? "출발!" : "무풍 · 숨 고르기";
    stateCol = "#17705f";
  } else if (r.warn && !r.active) {
    stateText = r.warn.dir > 0 ? "돌풍 예고  →" : "←  돌풍 예고";
    stateCol = "#a85f00";
    pulse = 0.65 + 0.35 * Math.sin(T * 10);
  } else if (r.active) {
    stateText = r.active.dir > 0 ? "돌풍!  →" : "←  돌풍!";
    stateCol = "#c7442f";
    pulse = 0.7 + 0.3 * Math.sin(T * 14);
  } else if (Math.abs(r.x) > PHYS.WARN) {
    stateText = r.x > 0 ? "오른쪽으로 쏠림!  ←" : "←  왼쪽으로 쏠림!";
    stateCol = "#c7442f";
    pulse = 0.7 + 0.3 * Math.sin(T * 12);
  } else {
    stateText = "안정";
    stateCol = "#17705f";
  }
  ctx.textAlign = "right";
  ctx.font = `900 ${short ? 10.2 : 11.2}px ${FONT}`;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = stateCol;
  ctx.fillText(stateText, m.x + m.w - 11, m.y + (short ? 11 : 13));
  ctx.globalAlpha = 1;
  // 트랙
  const tx = m.x + 10;
  const tw = m.w - 20;
  const ty = m.y + (short ? 19 : 22);
  const th = short ? 9.5 : 11.5;
  const tg = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  tg.addColorStop(0, "#e85a45");
  tg.addColorStop(0.2, "#ffb347");
  tg.addColorStop(0.5, "#58c7a9");
  tg.addColorStop(0.8, "#ffb347");
  tg.addColorStop(1, "#e85a45");
  ctx.globalAlpha = 0.88;
  fillRR(tx, ty, tw, th, th / 2, tg);
  ctx.globalAlpha = 1;
  fillRR(tx + tw / 2 - tw * 0.14, ty, tw * 0.28, th, th / 2, "rgba(255,255,255,0.25)");
  // 기준 눈금
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.4;
  for (const f of [0.5 - PHYS.WARN / 2, 0.5, 0.5 + PHYS.WARN / 2]) {
    ctx.beginPath();
    ctx.moveTo(tx + tw * f, ty - 1.5);
    ctx.lineTo(tx + tw * f, ty + th + 1.5);
    ctx.stroke();
  }
  // 마커
  const xClamped = clamp(r.x / PHYS.FALL, -1, 1);
  const mx = tx + ((xClamped + 1) / 2) * tw;
  const my = ty + th / 2;
  const danger = Math.abs(r.x) > PHYS.WARN;
  const mr = short ? 7 : 8.4;
  ctx.fillStyle = "#fffaf0";
  ctx.strokeStyle = "#3b2416";
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.arc(mx, my, mr, 0, PI2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = danger ? "#c7442f" : "#2f9d8b";
  ctx.beginPath();
  ctx.arc(mx, my, mr * 0.45, 0, PI2);
  ctx.fill();
  // 미터 위 작은 삼각 포인터
  ctx.fillStyle = danger ? "#c7442f" : "#3b2416";
  ctx.beginPath();
  ctx.moveTo(mx, ty - 3.5);
  ctx.lineTo(mx - 4.2, ty - 8.5);
  ctx.lineTo(mx + 4.2, ty - 8.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // ---- 코치 배너 ----
  drawCoachBanner(r);

  // ---- 출발! / 완주! 텍스트 ----
  if (r.status === "running" && r.grace > 0 && r.time < 0.85) {
    const a = clamp(1 - r.time / 0.85, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.min(1, a * 1.6);
    ctx.font = `900 ${Math.round(clamp(W * 0.045, 26, 46))}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(59,36,22,0.6)";
    ctx.strokeText("출발!", W / 2, L.ropeY - viewHudOffset());
    ctx.fillStyle = "#fff0c9";
    ctx.fillText("출발!", W / 2, L.ropeY - viewHudOffset());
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
    const ty2 = L.ropeY - viewHudOffset();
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
  if (r.mode === "stage" && r.stage) return r.stage.theme;
  if (r.mode === "daily") return r.dailyMod && r.dailyMod.key === "fierce" ? "river" : r.dailyMod && r.dailyMod.key === "fickle" ? "market" : "village";
  if (r.mode === "relay") return "market";
  return "river";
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
    const calm = calmFx();
    ctx.save();
    if (!calm && shake > 0.01) ctx.translate((Math.random() * 2 - 1) * shake * 7, (Math.random() * 2 - 1) * shake * 5);
    drawBackdrop(themeKey, run.distance, T, run, run.windNow || 0);
    drawPolesAndRope(run, themeKey, T, run.windNow || 0, { showFinish: !!run.stage });
    drawItems(run, T, run.windNow || 0);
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
  const dt = Math.min(Math.max((nowMs - lastTs) / 1000, 0), 0.05);
  lastTs = nowMs;
  T += dt;
  if (scene === "playing") updatePlaying(dt);
  else if (scene === "results") updateFx(dt);
  render();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// 키보드
// ---------------------------------------------------------------------------
window.addEventListener("keydown", (e) => {
  const c = e.code;
  if (modal) {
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
      if (!e.repeat) startStage(stageIndex);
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
    if ((c === "Escape" || c === "KeyP") && !e.repeat) {
      e.preventDefault();
      pauseGame();
      return;
    }
    if (c === "Space") {
      e.preventDefault();
      if (!e.repeat) doFan();
      return;
    }
    if (c === "ArrowLeft" || c === "KeyA") {
      e.preventDefault();
      keys.left = true;
      updatePlayUI();
      return;
    }
    if (c === "ArrowRight" || c === "KeyD") {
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
      if (performance.now() - resultAt > 260 && results) {
        if (results.kind === "stage") startStage(results.stageIndex);
        else if (results.kind === "endless") startEndless();
        else if (results.kind === "daily") startDaily();
        else if (results.kind === "relay-final") startRelay();
      }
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
  if (c === "ArrowLeft" || c === "KeyA") {
    keys.left = false;
    updatePlayUI();
  } else if (c === "ArrowRight" || c === "KeyD") {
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

// 타이틀
ui.playStagesBtn.addEventListener("click", () => {
  engine.ensure();
  engine.play("click");
  showStages();
});
ui.modeEndlessBtn.addEventListener("click", () => {
  engine.ensure();
  engine.play("click");
  startEndless();
});
ui.modeDailyBtn.addEventListener("click", () => {
  engine.ensure();
  engine.play("click");
  startDaily();
});
ui.modeRelayBtn.addEventListener("click", () => {
  engine.ensure();
  engine.play("click");
  startRelay();
});
ui.recordsBtn.addEventListener("click", () => {
  engine.ensure();
  if (scene === "title" && !engine.debugState().musicOn) engine.startMenu();
  engine.play("click");
  openModal("records");
});
ui.helpBtn.addEventListener("click", () => {
  engine.ensure();
  if (scene === "title" && !engine.debugState().musicOn) engine.startMenu();
  engine.play("click");
  openModal("help");
});
ui.settingsBtn.addEventListener("click", () => {
  engine.ensure();
  if (scene === "title" && !engine.debugState().musicOn) engine.startMenu();
  engine.play("click");
  openModal("settings");
});
ui.updatesBtn.addEventListener("click", () => {
  engine.ensure();
  if (scene === "title" && !engine.debugState().musicOn) engine.startMenu();
  engine.play("click");
  openModal("updates");
});

// 무대 선택
ui.stageList.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-idx]");
  if (!btn || btn.disabled) return;
  engine.play("click");
  selectStage(Number(btn.dataset.idx));
  focusLater(ui.stageStartBtn, () => scene === "stages" && !modal);
});
ui.stageStartBtn.addEventListener("click", () => {
  engine.play("click");
  startStage(stageIndex);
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
ui.resultsHome.addEventListener("click", () => resultsHome());

// 모달 공통
ui.helpCloseBtn.addEventListener("click", () => closeModal());
ui.recordsCloseBtn.addEventListener("click", () => closeModal());
ui.updatesCloseBtn.addEventListener("click", () => closeModal());
ui.settingsCloseBtn.addEventListener("click", () => closeModal());
for (const [el, name] of [
  [ui.helpScreen, "help"],
  [ui.recordsScreen, "records"],
  [ui.updatesScreen, "updates"],
  [ui.settingsScreen, "settings"],
]) {
  el.addEventListener("pointerdown", (e) => {
    if (e.target === el && modal === name) closeModal();
  });
}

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
ui.toggleFx.addEventListener("click", () => {
  save.settings.reduceFx = !save.settings.reduceFx;
  saveNow();
  renderSettings();
  ui.live.textContent = save.settings.reduceFx ? "연출 줄이기를 켰어요. 화면 흔들림과 파티클, 가랜드 흔들림을 줄입니다." : "연출 줄이기를 껐어요.";
});
ui.settingsMuteBtn.addEventListener("click", () => toggleMute());
ui.resetRecordsBtn.addEventListener("click", () => handleResetAll());
ui.resetRecordsBtn.addEventListener("blur", () => {
  if (ui.resetRecordsBtn.dataset.armed === "1") disarmReset();
});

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
          distance: Math.round(r.distance * 10) / 10,
          time: Math.round(r.time * 10) / 10,
          x: Math.round(r.x * 1000) / 1000,
          v: Math.round(r.v * 1000) / 1000,
          leanPct: Math.round(r.x * 100),
          hearts: r.hearts,
          maxHearts: r.maxHearts,
          falls: r.falls,
          grace: Math.round(r.grace * 100) / 100,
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
        }
      : null,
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
      totalRuns: save.totalRuns,
      settings: JSON.parse(JSON.stringify(save.settings)),
    },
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
    startStage(idx = 0) {
      const i = clamp(idx | 0, 0, STAGES.length - 1);
      if (!isStageUnlocked(save, i)) return false;
      startStage(i);
      return true;
    },
    startEndless(opts = {}) {
      relaySession = null;
      beginRun({ mode: "endless", seed: opts.seed });
    },
    startDaily(opts = {}) {
      relaySession = null;
      beginRun({ mode: "daily", dateKey: opts.dateKey, seed: opts.seed });
    },
    startRelay(seed) {
      relaySession = { seed: seed === undefined ? 555 : Number(seed) >>> 0, leg: 0, p1: null };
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
      run.hearts = s >= 3 ? run.maxHearts : 2;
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
      applyVolumes();
      updateTitleProgress();
      renderStages();
      if (modal === "settings") renderSettings();
      if (modal === "records") renderRecords();
      syncMuteUI();
    },
    setSave(mut) {
      if (typeof mut === "function") mut(save);
      save = sanitizeSave(save);
      saveNow();
      updateTitleProgress();
      renderStages();
      if (modal === "settings") renderSettings();
      if (modal === "records") renderRecords();
    },
    openModal(name) {
      openModal(name);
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
    setReduceFx(v) {
      save.settings.reduceFx = !!v;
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
    dailyKey,
    dailyVariant: (seed) => dailyModifier(seed),
  };
}

// ---------------------------------------------------------------------------
// 시작
// ---------------------------------------------------------------------------
syncMuteUI();
updateTitleProgress();
resize();
syncOverlays();
updatePlayUI(true);
T = 0;
lastTs = performance.now();
requestAnimationFrame(frame);
focusLater(ui.playStagesBtn, () => scene === "title" && !modal);
