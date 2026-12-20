// 저장 스키마·정규화·히스토리·CSV/JSON 백업 (DOM 비의존, Node 테스트 가능)
import { STAGES, STAGE_THEMES, MAX_STARS, totalStarsFromSave, titleForStars } from "./stages.js";
import { clamp, dailyKey, insertTop, yesterdayKey } from "./engine.js";
import { FAN_SKINS, skinById } from "./cosmetics.js";
import { achievementCount } from "./achievements.js";

export const STORE_KEY = "sky-tightrope-save-v1";
export const MUTE_KEY = "sky-tightrope-muted";
export const DEFAULT_BINDS = { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], fan: ["Space"] };
export const RESERVED_BIND_CODES = ["Escape", "KeyP", "KeyM", "KeyR", "Enter", "NumpadEnter", "Tab", "Backspace", "Unidentified", "F5", "F11", "F12"];
const RESERVED_SET = new Set(RESERVED_BIND_CODES);
export const PRACTICE_SPEEDS = [3.6, 4.6, 5.6];
export const SENSITIVITY = { soft: 0.86, normal: 1, crisp: 1.12 };

export function readStore(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch {
    return fallback;
  }
}
export function writeStore(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    /* 저장소를 쓸 수 없어도 게임은 동작 */
  }
}

export function defaultSave() {
  return {
    version: 2,
    settings: {
      volumes: { master: 90, music: 70, sfx: 95 },
      fx: { shake: true, ambient: true, particles: true },
      assist: false,
      sensitivity: "normal",
      haptics: true,
      textSize: "normal",
      contrast: "normal",
      captions: false,
      fanSkin: "coral",
      binds: { left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], fan: ["Space"] },
      practice: { theme: "village", wind: 2, bias: 2, speed: 1, items: 1 },
      tutorialSeen: false,
    },
    stages: {},
    bestEndless: null,
    endlessTop: [],
    bestDaily: null,
    dailyTop: { date: "", entries: [] },
    weeklyBest: null,
    weeklyTop: { week: "", entries: [] },
    relayBest: null,
    coopBest: null,
    coopTop: [],
    customTracks: [],
    history: [],
    stats: {
      pouches: 0,
      closeCalls: 0,
      falls: 0,
      distance: 0,
      fanUses: 0,
      practiceBest: 0,
      dailyStreak: { lastDate: "", count: 0, best: 0 },
      fallBuckets: {},
      flags: { noFanClear: false },
    },
    achievements: {},
    totalRuns: 0,
  };
}

export function cleanNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
export function cleanGhostTrace(raw) {
  if (!Array.isArray(raw)) return null;
  const out = [];
  let lastStep = -1;
  for (const ent of raw.slice(0, 9000)) {
    if (!Array.isArray(ent) || ent.length < 2) continue;
    const step = Math.floor(Number(ent[0]));
    const u = Number(ent[1]);
    if (!Number.isFinite(step) || step < 0 || step < lastStep || !Number.isFinite(u)) continue;
    out.push([step, clamp(Math.round(u * 100) / 100, -1, 1)]);
    lastStep = step;
  }
  return out.length ? out : null;
}
export function cleanScoreEntry(e, withGhost = false) {
  if (!e || typeof e !== "object") return null;
  const out = {
    score: Math.max(0, Math.floor(cleanNum(e.score))),
    distance: Math.max(0, Math.floor(cleanNum(e.distance))),
    pouches: Math.max(0, Math.floor(cleanNum(e.pouches))),
    date: typeof e.date === "string" ? e.date.slice(0, 10) : "",
  };
  if (withGhost) {
    const sn = Number(e.seed);
    out.seed = Number.isFinite(sn) ? sn >>> 0 : null;
    out.ghost = cleanGhostTrace(e.ghost);
    if (out.seed === null) out.ghost = null;
  }
  return out;
}
export function cleanTop(list) {
  if (!Array.isArray(list)) return [];
  let out = [];
  let i = 0;
  for (const e of list.slice(0, 30)) {
    const c = cleanScoreEntry(e, false);
    if (c) {
      out = insertTop(out, c, 5);
      if (i++ >= 30) break;
    }
  }
  return out;
}

const REJECT_BIND_RE = /^(Shift|Control|Alt|Meta|OS|CapsLock|ContextMenu|PrintScreen|ScrollLock|Pause|Insert|Delete|Home|End|PageUp|PageDown|Audio|Media|Browser|Launch|F[0-9]|Unidentified)/;
export function validBindCode(code) {
  return (
    typeof code === "string" &&
    /^[A-Za-z0-9]+$/.test(code) &&
    code.length <= 20 &&
    !RESERVED_SET.has(code) &&
    !REJECT_BIND_RE.test(code)
  );
}
export function sanitizeBinds(raw) {
  const out = { left: [], right: [], fan: [] };
  const used = new Set();
  for (const act of ["left", "right", "fan"]) {
    const arr = raw && Array.isArray(raw[act]) ? raw[act] : DEFAULT_BINDS[act];
    for (const code of arr) {
      if (out[act].length >= 2) break;
      if (validBindCode(code) && !used.has(code)) {
        out[act].push(code);
        used.add(code);
      }
    }
  }
  for (const act of ["left", "right", "fan"]) {
    if (out[act].length > 0) continue;
    for (const code of DEFAULT_BINDS[act]) {
      if (!used.has(code)) {
        out[act].push(code);
        used.add(code);
        break;
      }
    }
    if (out[act].length === 0) {
      for (const ch of "AZQXCVBNMLKJHGFDSAWERTYUIOP1243567890") {
        const code = "Key" + ch;
        if (!used.has(code)) {
          out[act].push(code);
          used.add(code);
          break;
        }
      }
    }
  }
  return out;
}

function sanitizePractice(p) {
  const src = p && typeof p === "object" ? p : {};
  return {
    theme: STAGE_THEMES[src.theme] ? src.theme : "village",
    wind: clamp(Math.floor(cleanNum(src.wind, 2)), 0, 3),
    bias: clamp(Math.floor(cleanNum(src.bias, 2)), 0, 3),
    speed: clamp(Math.floor(cleanNum(src.speed, 1)), 0, 2),
    items: cleanNum(src.items, 1) ? 1 : 0,
  };
}

function sanitizeStageRec(r) {
  if (!r || typeof r !== "object") return null;
  const out = {
    cleared: !!r.cleared,
    bestStars: clamp(Math.floor(cleanNum(r.bestStars)), 0, 3),
    bestScore: Math.max(0, Math.floor(cleanNum(r.bestScore))),
    bestPouches: Math.max(0, Math.floor(cleanNum(r.bestPouches))),
    bestFalls: Math.max(0, Math.floor(cleanNum(r.bestFalls, 99))),
    assistUsed: !!r.assistUsed,
    ghost: cleanGhostTrace(r.ghost),
  };
  if (r.challenge && typeof r.challenge === "object") {
    const c = r.challenge;
    out.challenge = {
      cleared: !!c.cleared,
      bestStars: clamp(Math.floor(cleanNum(c.bestStars)), 0, 3),
      bestScore: Math.max(0, Math.floor(cleanNum(c.bestScore))),
      bestPouches: Math.max(0, Math.floor(cleanNum(c.bestPouches))),
      bestFalls: Math.max(0, Math.floor(cleanNum(c.bestFalls, 99))),
      assistUsed: false,
    };
  }
  return out;
}

function sanitizeTrack(t, idx) {
  if (!t || typeof t !== "object") return null;
  if (!STAGE_THEMES[t.theme]) return null;
  const name = String(t.name || "").trim().slice(0, 18) || `바람길 ${idx + 1}`;
  return {
    id: String(t.id || `track-${Date.now().toString(36)}-${idx}`).slice(0, 40),
    name,
    theme: t.theme,
    wind: clamp(Math.floor(cleanNum(t.wind, 2)), 0, 3),
    bias: clamp(Math.floor(cleanNum(t.bias, 2)), 0, 3),
    speed: clamp(Math.floor(cleanNum(t.speed, 1)), 0, 2),
    items: cleanNum(t.items, 1) ? 1 : 0,
    createdAt: Math.max(0, Math.floor(cleanNum(t.createdAt, Date.now()))),
  };
}

function sanitizeHistoryEntry(e) {
  if (!e || typeof e !== "object") return null;
  return {
    mode: String(e.mode || "run").slice(0, 16),
    label: String(e.label || "").slice(0, 40),
    score: Math.max(0, Math.floor(cleanNum(e.score))),
    distance: Math.max(0, Math.floor(cleanNum(e.distance))),
    stars: clamp(Math.floor(cleanNum(e.stars)), 0, 3),
    cleared: !!e.cleared,
    assist: !!e.assist,
    ts: Math.max(0, Math.floor(cleanNum(e.ts, 0))),
  };
}

export function sanitizeSave(raw) {
  const base = defaultSave();
  if (!raw || typeof raw !== "object") return base;
  const s = raw.settings && typeof raw.settings === "object" ? raw.settings : {};
  const v = s.volumes && typeof s.volumes === "object" ? s.volumes : {};
  base.settings.volumes = {
    master: clamp(Math.round(cleanNum(v.master, 90) / 5) * 5, 0, 100),
    music: clamp(Math.round(cleanNum(v.music, 70) / 5) * 5, 0, 100),
    sfx: clamp(Math.round(cleanNum(v.sfx, 95) / 5) * 5, 0, 100),
  };
  const fxRaw = s.fx && typeof s.fx === "object" ? s.fx : null;
  if (fxRaw) {
    base.settings.fx = { shake: fxRaw.shake !== false, ambient: fxRaw.ambient !== false, particles: fxRaw.particles !== false };
  } else if (s.reduceFx !== undefined) {
    const on = !s.reduceFx;
    base.settings.fx = { shake: on, ambient: on, particles: on };
  }
  base.settings.assist = !!s.assist;
  base.settings.sensitivity = ["soft", "normal", "crisp"].includes(s.sensitivity) ? s.sensitivity : "normal";
  base.settings.haptics = s.haptics !== false;
  base.settings.textSize = s.textSize === "large" ? "large" : "normal";
  base.settings.contrast = s.contrast === "high" ? "high" : "normal";
  base.settings.captions = !!s.captions;
  base.settings.fanSkin = FAN_SKINS.some((x) => x.id === s.fanSkin) ? s.fanSkin : "coral";
  base.settings.binds = sanitizeBinds(s.binds);
  base.settings.practice = sanitizePractice(s.practice);
  base.settings.tutorialSeen = !!s.tutorialSeen;

  if (raw.stages && typeof raw.stages === "object") {
    for (const st of STAGES) {
      const r = sanitizeStageRec(raw.stages[st.id]);
      if (r) base.stages[st.id] = r;
    }
  }
  const be = cleanScoreEntry(raw.bestEndless, true);
  if (be) base.bestEndless = be;
  base.endlessTop = cleanTop(raw.endlessTop);
  const db = cleanScoreEntry(raw.bestDaily, true);
  if (db && db.date) base.bestDaily = db;
  if (raw.dailyTop && typeof raw.dailyTop === "object" && typeof raw.dailyTop.date === "string") {
    base.dailyTop = { date: raw.dailyTop.date.slice(0, 10), entries: cleanTop(raw.dailyTop.entries) };
  }
  if (raw.weeklyBest && typeof raw.weeklyBest === "object" && typeof raw.weeklyBest.week === "string") {
    const w = cleanScoreEntry(raw.weeklyBest, false);
    if (w) base.weeklyBest = { week: raw.weeklyBest.week.slice(0, 12), score: w.score, distance: w.distance, pouches: w.pouches };
  }
  if (raw.weeklyTop && typeof raw.weeklyTop === "object" && typeof raw.weeklyTop.week === "string") {
    base.weeklyTop = { week: raw.weeklyTop.week.slice(0, 12), entries: cleanTop(raw.weeklyTop.entries) };
  }
  if (raw.relayBest && typeof raw.relayBest === "object") {
    const p1 = cleanScoreEntry(raw.relayBest.p1, false);
    const p2 = cleanScoreEntry(raw.relayBest.p2, false);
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
  const cb = cleanScoreEntry(raw.coopBest, false);
  if (cb && cb.date) base.coopBest = cb;
  base.coopTop = cleanTop(raw.coopTop);
  if (Array.isArray(raw.customTracks)) {
    const seen = new Set();
    for (const t of raw.customTracks.slice(0, 30)) {
      const clean = sanitizeTrack(t, base.customTracks.length);
      if (!clean) continue;
      if (seen.has(clean.id)) clean.id = clean.id + "-" + base.customTracks.length;
      seen.add(clean.id);
      base.customTracks.push(clean);
      if (base.customTracks.length >= 12) break;
    }
  }
  if (Array.isArray(raw.history)) {
    for (const e of raw.history.slice(0, 40)) {
      const h = sanitizeHistoryEntry(e);
      if (h) base.history.push(h);
      if (base.history.length >= 30) break;
    }
  }
  if (raw.stats && typeof raw.stats === "object") {
    const st = raw.stats;
    const n = (x) => Math.max(0, Math.floor(cleanNum(x)));
    base.stats.pouches = n(st.pouches);
    base.stats.closeCalls = n(st.closeCalls);
    base.stats.falls = n(st.falls);
    base.stats.distance = n(st.distance);
    base.stats.fanUses = n(st.fanUses);
    base.stats.practiceBest = n(st.practiceBest);
    const ds = st.dailyStreak && typeof st.dailyStreak === "object" ? st.dailyStreak : {};
    base.stats.dailyStreak = {
      lastDate: typeof ds.lastDate === "string" ? ds.lastDate.slice(0, 10) : "",
      count: clamp(Math.floor(cleanNum(ds.count)), 0, 9999),
      best: clamp(Math.floor(cleanNum(ds.best)), 0, 9999),
    };
    base.stats.flags = { noFanClear: !!(st.flags && st.flags.noFanClear) };
    if (st.fallBuckets && typeof st.fallBuckets === "object") {
      for (const stg of STAGES) {
        const arr = st.fallBuckets[stg.id];
        if (Array.isArray(arr)) base.stats.fallBuckets[stg.id] = Array.from({ length: 20 }, (_, i) => clamp(Math.floor(cleanNum(arr[i])), 0, 100000));
      }
    }
  }
  if (raw.achievements && typeof raw.achievements === "object") {
    for (const [k, val] of Object.entries(raw.achievements)) {
      if (/^[a-z0-9_]{2,32}$/.test(k)) base.achievements[k] = Math.max(0, Math.floor(cleanNum(val, Date.now())));
    }
  }
  base.totalRuns = Math.max(0, Math.floor(cleanNum(raw.totalRuns)));
  if (base.totalRuns === 0 && base.history.length > 0) base.totalRuns = base.history.length;
  return base;
}

export function parseSave(text) {
  try {
    return sanitizeSave(JSON.parse(text));
  } catch {
    return null;
  }
}
export function addHistory(save, entry, limit = 30) {
  if (!save.history) save.history = [];
  const h = sanitizeHistoryEntry({ ...entry, ts: entry.ts || Date.now() });
  if (!h) return;
  save.history.unshift(h);
  if (save.history.length > limit) save.history.length = limit;
}
export function updateDailyStreak(streak, todayKey) {
  if (!streak || typeof streak !== "object") return { lastDate: todayKey, count: 1, best: 1 };
  if (streak.lastDate === todayKey) return streak;
  let count = 1;
  if (streak.lastDate && streak.lastDate === yesterdayKey(todayKey)) count = (streak.count || 0) + 1;
  streak.count = count;
  streak.lastDate = todayKey;
  streak.best = Math.max(streak.best || 0, count);
  return streak;
}
export function updateFallBucket(save, stageId, distance, length) {
  if (!stageId || !(length > 0)) return;
  if (!save.stats) save.stats = defaultSave().stats;
  if (!save.stats.fallBuckets) save.stats.fallBuckets = {};
  const arr = save.stats.fallBuckets[stageId] || (save.stats.fallBuckets[stageId] = Array(20).fill(0));
  const bucket = clamp(Math.floor((Math.max(0, distance) / length) * 20), 0, 19);
  arr[bucket] = (arr[bucket] || 0) + 1;
}
export function hotFallBucket(save, stageId) {
  const arr = save && save.stats && save.stats.fallBuckets && save.stats.fallBuckets[stageId];
  if (!Array.isArray(arr)) return null;
  let best = -1;
  let bestN = 0;
  let total = 0;
  arr.forEach((n, i) => {
    total += n;
    if (n > bestN) {
      bestN = n;
      best = i;
    }
  });
  if (best < 0 || bestN <= 0) return null;
  return { bucket: best, count: bestN, total, fromPct: best * 5, toPct: best * 5 + 5 };
}

export function resetRecordsPart(save, key) {
  if (key === "stages") {
    save.stages = {};
    return true;
  }
  if (key === "endless") {
    save.bestEndless = null;
    save.endlessTop = [];
    return true;
  }
  if (key === "daily") {
    save.bestDaily = null;
    save.dailyTop = { date: "", entries: [] };
    return true;
  }
  if (key === "weekly") {
    save.weeklyBest = null;
    save.weeklyTop = { week: "", entries: [] };
    return true;
  }
  if (key === "relay") {
    save.relayBest = null;
    return true;
  }
  if (key === "coop") {
    save.coopBest = null;
    save.coopTop = [];
    return true;
  }
  if (key === "history") {
    save.history = [];
    return true;
  }
  return false;
}

function csvCell(v) {
  const s = String(v === undefined || v === null ? "" : v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function formatWhen(ts) {
  const d = new Date(Number(ts) || 0);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
export function buildRecordsCsv(save) {
  const rows = [];
  rows.push(["구분", "이름", "점수", "거리(m)", "별", "복주머니", "추락", "도움", "날짜"]);
  for (const st of STAGES) {
    const r = save.stages && save.stages[st.id];
    if (r && (r.cleared || r.bestScore > 0)) {
      rows.push(["무대", st.name, r.bestScore, r.cleared ? st.length : 0, r.bestStars, r.bestPouches, r.bestFalls, r.assistUsed ? "도움" : "", ""]);
    }
    if (r && r.challenge && (r.challenge.cleared || r.challenge.bestScore > 0)) {
      rows.push(["도전", st.name + " 도전", r.challenge.bestScore, r.challenge.cleared ? st.length : 0, r.challenge.bestStars, r.challenge.bestPouches, r.challenge.bestFalls, "", ""]);
    }
  }
  if (save.bestEndless) rows.push(["끝없는 줄", "최고", save.bestEndless.score, save.bestEndless.distance, "", save.bestEndless.pouches, "", "", save.bestEndless.date]);
  if (save.bestDaily) rows.push(["오늘의 바람", save.bestDaily.date, save.bestDaily.score, save.bestDaily.distance, "", save.bestDaily.pouches, "", "", save.bestDaily.date]);
  if (save.weeklyBest) rows.push(["주간 챌린지", save.weeklyBest.week, save.weeklyBest.score, save.weeklyBest.distance, "", save.weeklyBest.pouches, "", "", save.weeklyBest.week]);
  if (save.relayBest) {
    rows.push(["이어달리기", "최고 합산", save.relayBest.combined, save.relayBest.distance, "", "", "", "", save.relayBest.date]);
    rows.push(["이어달리기 1P", "플레이어 1", save.relayBest.p1.score, save.relayBest.p1.distance, "", "", "", "", save.relayBest.date]);
    rows.push(["이어달리기 2P", "플레이어 2", save.relayBest.p2.score, save.relayBest.p2.distance, "", "", "", "", save.relayBest.date]);
  }
  if (save.coopBest) rows.push(["한 줄 두 광대", "최고 협동", save.coopBest.score, save.coopBest.distance, "", save.coopBest.pouches, "", "", save.coopBest.date]);
  for (const h of save.history || []) {
    rows.push(["히스토리", h.label, h.score, h.distance, h.cleared ? h.stars : 0, "", "", h.assist ? "도움" : "", formatWhen(h.ts)]);
  }
  rows.push(["칭호", titleForStars(totalStarsFromSave(save)).name, "", "", totalStarsFromSave(save) + "/" + MAX_STARS, "", "", "", ""]);
  rows.push(["업적", achievementCount(save) + "/14", "", "", "", "", "", "", ""]);
  rows.push(["부채", skinById(save.settings && save.settings.fanSkin).name, "", "", "", "", "", "", ""]);
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}
export function buildBackup(save) {
  return JSON.stringify({ app: "sky-tightrope", version: 2, exportedAt: new Date().toISOString(), save }, null, 2);
}
export function parseBackup(text) {
  try {
    const data = JSON.parse(text);
    const raw = data && data.app === "sky-tightrope" && data.save ? data.save : data && data.save ? data.save : data;
    if (!raw || typeof raw !== "object" || (!raw.settings && !raw.stages && !raw.version)) return null;
    return sanitizeSave(raw);
  } catch {
    return null;
  }
}
export function fileStamp(date = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}${p(date.getMonth() + 1)}${p(date.getDate())}`;
}
