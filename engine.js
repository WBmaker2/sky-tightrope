// 줄 위의 광대 — 순수 시뮬레이션 엔진 (DOM/Audio 없음, Node 테스트 가능)
// 1축 도립진자 위의 균형 잡기 + 결정적(시드 기반) 돌풍·아이템 생성.

import { STAGES } from "./stages.js";

export const PHYS = Object.freeze({
  STEP: 1 / 120,
  FALL: 1.0,
  WARN: 0.72,
  GRAB: 0.16,
  HEARTS: 3,
  FAN_MAX: 3,
  FAN_COOLDOWN: 0.38,
  FAN_IMPULSE: 3.6,
  GRACE: 1.8,
  FALL_TIME: 0.85,
  WARN_LEAD: 1.15, // 초 단위 예고 (거리 = speed * WARN_LEAD)
  POUCH_SCORE: 250,
  FAN_BONUS: 100,
});

const MODES = ["stage", "endless", "daily", "relay"];

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomSeed() {
  return ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

/** 오늘 날짜 키 (YYYY-MM-DD, 기기 로컬 시간 기준) */
export function dailyKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function dailySeed(dateKey) {
  return hashString("sky-tightrope-daily:" + dateKey);
}

export const DAILY_VARIANTS = Object.freeze([
  { key: "gentle", name: "잔바람", desc: "돌풍이 드물고 부드러워요. 안정적으로 멀리 가 보세요.", gapMul: 1.16, strMul: 0.9, biasMul: 0.85 },
  { key: "fierce", name: "사나운 바람", desc: "돌풍이 강하고 잦아요. 부채질을 아껴 쓰세요.", gapMul: 0.86, strMul: 1.15, biasMul: 1.12 },
  { key: "fickle", name: "변덕스러운 바람", desc: "쏠림이 크고 바람이 자주 바뀌어요. 흐름을 읽어요.", gapMul: 0.94, strMul: 1.02, biasMul: 1.35 },
]);

export function dailyModifier(seed) {
  return DAILY_VARIANTS[(seed >>> 0) % DAILY_VARIANTS.length];
}

/**
 * 주어진 거리에서의 진행 파라미터. 모든 모드가 결정적이다.
 * (무대는 고정, 끝없는 줄/데일리/이어달리기는 거리에 따라 난도가 오른다)
 */
export function paramsAt(run, dist) {
  if (run.mode === "stage" && run.stage) {
    const st = run.stage;
    return {
      speed: st.speed,
      stability: st.stability,
      control: st.control,
      damping: st.damping,
      biasAmp: st.biasAmp,
      biasFreq: st.biasFreq,
      gustGap: st.gustGap,
      gustMin: st.gustMin,
      gustMax: st.gustMax,
      gustLen: st.gustLen,
    };
  }
  const d = Math.max(0, dist);
  if (run.mode === "daily") {
    const mod = run.dailyMod || DAILY_VARIANTS[0];
    return {
      speed: 4.5 + Math.min(2.1, d / 230),
      stability: 1.42 + Math.min(0.38, d / 1000),
      control: 3.05,
      damping: 0.77,
      biasAmp: (0.18 + Math.min(0.28, d / 1200)) * mod.biasMul,
      biasFreq: 0.085 + Math.min(0.03, d / 4500),
      gustGap: Math.max(11.5, 21 - d / 34) * mod.gapMul,
      gustMin: (0.58 + Math.min(0.26, d / 1400)) * mod.strMul,
      gustMax: (0.74 + Math.min(0.34, d / 1100)) * mod.strMul,
      gustLen: 6.4 + Math.min(1.2, d / 550),
    };
  }
  if (run.mode === "relay") {
    return {
      speed: 4.4 + Math.min(2.0, d / 240),
      stability: 1.4 + Math.min(0.36, d / 1000),
      control: 3.05,
      damping: 0.77,
      biasAmp: 0.16 + Math.min(0.26, d / 1200),
      biasFreq: 0.08 + Math.min(0.03, d / 4500),
      gustGap: Math.max(12.5, 23 - d / 36),
      gustMin: 0.55 + Math.min(0.26, d / 1500),
      gustMax: 0.7 + Math.min(0.34, d / 1100),
      gustLen: 6.2 + Math.min(1.2, d / 550),
    };
  }
  // endless (기본)
  return {
    speed: 4.3 + Math.min(2.4, d / 210),
    stability: 1.35 + Math.min(0.45, d / 900),
    control: 3.05,
    damping: 0.77,
    biasAmp: 0.14 + Math.min(0.32, d / 1000),
    biasFreq: 0.07 + Math.min(0.035, d / 4000),
    gustGap: Math.max(11.5, 26 - d / 32),
    gustMin: 0.52 + Math.min(0.26, d / 1500),
    gustMax: 0.68 + Math.min(0.36, d / 1100),
    gustLen: 6.0 + Math.min(1.4, d / 500),
  };
}

export function scoreOf(run) {
  if (!run) return 0;
  return Math.floor(Math.max(0, run.distance) * 10) + (run.bonusScore || 0);
}

function nudgeItem(run, at, minGap = 3.6) {
  let a = at;
  let tries = 0;
  while (run.items.some((it) => !it.done && Math.abs(it.at - a) < minGap) && tries++ < 8) a += 4.4;
  return a;
}

function generateStageItems(run, stage) {
  const rng = run.itemRng;
  const L = stage.length;
  const firstSide = rng() < 0.5 ? -1 : 1;
  const span = Math.max(1, L - 36);
  const pouches = [];
  for (let i = 0; i < stage.pouchCount; i++) {
    const base = 22 + (stage.pouchCount === 1 ? span / 2 : (i * span) / (stage.pouchCount - 1));
    const at = clamp(base + (rng() * 2 - 1) * 2.2, 14, L - 9);
    const side = i % 2 === 0 ? firstSide : -firstSide;
    pouches.push({
      id: run.itemSeq++,
      type: "pouch",
      at: Math.round(at * 100) / 100,
      side,
      done: false,
      taken: false,
      missed: false,
    });
  }
  run.items = pouches;
  const fans = [];
  for (let i = 0; i < stage.fanCount; i++) {
    const base = L * ((i + 1) / (stage.fanCount + 1));
    let at = clamp(base + (rng() * 2 - 1) * 3, 14, L - 8);
    const side = rng() < 0.5 ? -1 : 1;
    at = clamp(nudgeItem(run, at, 3.6), 12, L - 6);
    const fan = { id: run.itemSeq++, type: "fan", at: Math.round(at * 100) / 100, side, done: false, taken: false, missed: false };
    fans.push(fan);
    run.items.push(fan);
  }
  // 덜 중요한 참고용으로 정렬 유지
  run.items.sort((a, b) => a.at - b.at);
  // fans/pouches 지역 변수는 GC
  void fans;
}

function ensureItems(run) {
  let guard = 0;
  while (run.nextPouchDist < run.distance + 85 && guard++ < 40) {
    const side = run.pouchSeq % 2 === 0 ? run.firstPouchSide : -run.firstPouchSide;
    let at = Math.round(run.nextPouchDist * 100) / 100;
    at = Math.round(nudgeItem(run, at, 3.6) * 100) / 100;
    run.items.push({ id: run.itemSeq++, type: "pouch", at, side, done: false, taken: false, missed: false });
    run.pouchSeq++;
    const gapBase = Math.max(15, 23 - Math.min(6, at / 130));
    run.nextPouchDist = at + gapBase + (run.itemRng() * 2 - 1) * 2.2;
  }
  let guard2 = 0;
  while (run.nextFanDist < run.distance + 85 && guard2++ < 40) {
    let at = Math.round(run.nextFanDist * 100) / 100;
    const side = run.itemRng() < 0.5 ? -1 : 1;
    at = Math.round(nudgeItem(run, at, 3.6) * 100) / 100;
    run.items.push({ id: run.itemSeq++, type: "fan", at, side, done: false, taken: false, missed: false });
    run.fanSeq++;
    const gapBase = Math.max(34, 58 - Math.min(20, at / 25));
    run.nextFanDist = at + gapBase + (run.itemRng() * 2 - 1) * 3;
  }
  if (run.items.length > 70) run.items = run.items.filter((it) => it.at > run.distance - 30);
  if (run.items.length) run.items.sort((a, b) => a.at - b.at);
}

function ensureGusts(run) {
  let guard = 0;
  while (run.nextGustDist < run.distance + 95 && guard++ < 30) {
    const at = run.nextGustDist;
    const p = paramsAt(run, at);
    const rng = run.gustRng;
    let dir = rng() < 0.5 ? -1 : 1;
    if (dir === run.lastGustDir && run.sameDirCount >= 1) dir = -dir;
    if (dir === run.lastGustDir) run.sameDirCount++;
    else {
      run.lastGustDir = dir;
      run.sameDirCount = 1;
    }
    const strength = p.gustMin + rng() * Math.max(0, p.gustMax - p.gustMin);
    const len = Math.max(3, p.gustLen + (rng() * 2 - 1) * 0.35);
    const gapMul = 0.88 + rng() * 0.24;
    run.gusts.push({
      id: run.gustSeq++,
      at: Math.round(at * 100) / 100,
      len: Math.round(len * 100) / 100,
      dir,
      strength: Math.round(strength * 1000) / 1000,
      warned: false,
      started: false,
      skipped: false,
    });
    run.nextGustDist = at + Math.max(8, p.gustGap * gapMul);
  }
}

function collectItem(run, it) {
  it.taken = true;
  if (it.type === "pouch") {
    run.pouchCount++;
    run.bonusScore += PHYS.POUCH_SCORE;
    run.events.push({ type: "pouch", at: it.at, side: it.side, count: run.pouchCount, bonus: PHYS.POUCH_SCORE });
  } else {
    run.fanPickups++;
    if (run.fanCharge < PHYS.FAN_MAX) {
      run.fanCharge++;
      run.events.push({ type: "fanPickup", at: it.at, side: it.side, charge: run.fanCharge, bonus: 0 });
    } else {
      run.bonusScore += PHYS.FAN_BONUS;
      run.events.push({ type: "fanPickup", at: it.at, side: it.side, charge: run.fanCharge, bonus: PHYS.FAN_BONUS });
    }
  }
}

function beginFall(run) {
  run.hearts = Math.max(0, run.hearts - 1);
  run.falls++;
  run.status = "falling";
  run.fallTimer = 0;
  run.fallSide = run.x >= 0 ? 1 : -1;
  run.v = 0;
  run.input = 0;
  run.warn = null;
  run.active = null;
  run.events.push({ type: "fall", side: run.fallSide, hearts: run.hearts, distance: run.distance });
}

function resolveFall(run) {
  run.fallTimer = 0;
  if (run.hearts > 0) {
    run.status = "running";
    run.x = 0;
    run.v = 0;
    run.grace = PHYS.GRACE;
    run.fanCooldown = 0;
    run.warn = null;
    run.active = null;
    for (const g of run.gusts) {
      if (run.distance >= g.at && run.distance < g.at + g.len) g.skipped = true;
    }
    run.events.push({ type: "respawn", distance: run.distance, hearts: run.hearts });
  } else {
    run.status = "ended";
    run.endReason = "fell";
    run.stars = 0;
    run.events.push({ type: "fail", distance: run.distance });
  }
}

function stepOnce(run, h) {
  run.time += h;
  if (run.fanCooldown > 0) run.fanCooldown = Math.max(0, run.fanCooldown - h);
  const p = paramsAt(run, run.distance);
  run.speed = p.speed;
  run.stability = p.stability;

  ensureGusts(run);
  if (run.mode !== "stage") ensureItems(run);

  // 돌풍 예고/발동 상태
  const warnDist = p.speed * PHYS.WARN_LEAD;
  let active = null;
  let warn = null;
  for (const g of run.gusts) {
    if (!g.skipped && run.distance >= g.at && run.distance < g.at + g.len) active = g;
    if (run.distance >= g.at - warnDist && run.distance < g.at) warn = g;
  }
  run.warn = warn ? { dir: warn.dir, at: warn.at, remainDist: warn.at - run.distance, strength: warn.strength } : null;
  run.active = active ? { dir: active.dir, strength: active.strength, remainDist: active.at + active.len - run.distance } : null;
  if (warn && !warn.warned) {
    warn.warned = true;
    run.events.push({ type: "gustWarn", dir: warn.dir, at: warn.at, strength: warn.strength });
  }
  if (active && !active.started) {
    active.started = true;
    run.events.push({ type: "gustStart", dir: active.dir, strength: active.strength, at: active.at });
  }

  const graceOn = run.grace > 0;
  if (graceOn) run.grace = Math.max(0, run.grace - h);
  const wind = active && !graceOn ? active.dir * active.strength : 0;
  const bias = graceOn ? 0 : p.biasAmp * Math.sin(run.distance * p.biasFreq + run.biasPhase);
  const u = clamp(run.input || 0, -1, 1);
  const accel = p.stability * run.x + p.control * u + wind + bias - p.damping * run.v;
  run.v += accel * h;
  run.x += run.v * h;
  run.windNow = wind;
  run.biasNow = bias;

  const prev = run.distance;
  run.distance += p.speed * h;

  // 아이템을 지나가는 순간: 그쪽으로 기울여야 획득
  for (const it of run.items) {
    if (it.done) continue;
    if (prev < it.at && run.distance >= it.at) {
      it.done = true;
      if (run.x * it.side >= PHYS.GRAB) collectItem(run, it);
      else {
        it.missed = true;
        run.events.push({ type: "miss", kind: it.type, side: it.side, at: it.at });
      }
    }
  }

  // 무대 코치 힌트
  if (run.stage && Array.isArray(run.stage.hints)) {
    const hints = run.stage.hints;
    while (run.hintIndex < hints.length && run.distance >= hints[run.hintIndex].at) {
      run.events.push({ type: "hint", text: hints[run.hintIndex].text, index: run.hintIndex });
      run.hintIndex++;
    }
  }

  // 결승선 통과가 추락보다 우선
  if (run.stage && run.distance >= run.stage.length) {
    run.distance = run.stage.length;
    run.status = "ended";
    run.endReason = "clear";
    run.cleared = true;
    run.x = clamp(run.x, -0.9, 0.9);
    run.v = 0;
    run.warn = null;
    run.active = null;
    const ev = evaluateStage(run);
    run.stars = ev.stars;
    run.objectives = ev.objectives;
    run.events.push({ type: "clear", stars: ev.stars });
    return;
  }

  if (Math.abs(run.x) >= PHYS.FALL) beginFall(run);
}

/**
 * 런을 진행한다. dt(초)와 input(-1|0|+1 또는 아날로그 -1..1).
 * 내부에서 1/120초 스텝으로 쪼개 계산하므로 dt가 커도 결정적이다.
 */
export function advance(run, dt, input) {
  if (!run || run.status === "ended" || !(dt > 0)) return run;
  run.input = clamp(Number(input) || 0, -1, 1);
  const steps = Math.max(1, Math.round(dt / PHYS.STEP));
  const h = dt / steps;
  for (let i = 0; i < steps && run.status !== "ended"; i++) {
    if (run.status === "falling") {
      run.time += h;
      run.fallTimer += h;
      if (run.fallTimer >= PHYS.FALL_TIME) resolveFall(run);
    } else {
      stepOnce(run, h);
    }
  }
  return run;
}

/** 부채질: 충전 1칸을 써서 기울기의 반대로 즉시 탄력(속도)을 준다. */
export function useFan(run) {
  if (!run || run.status !== "running") return false;
  if (run.fanCooldown > 0 || run.fanCharge <= 0) return false;
  if (Math.abs(run.x) < 0.02 && Math.abs(run.v) < 0.06) return false;
  run.fanCharge -= 1;
  run.fanUses += 1;
  run.fanCooldown = PHYS.FAN_COOLDOWN;
  const x = run.x;
  const v = run.v;
  let target;
  if (Math.abs(x) < 0.03) {
    target = -Math.sign(v || 1) * Math.max(0.35, Math.abs(v) * 0.8);
  } else {
    target = -Math.sign(x) * (0.55 + Math.abs(x) * PHYS.FAN_IMPULSE) - v * 0.12;
  }
  run.v = target;
  run.events.push({ type: "fanUse", dir: Math.sign(x) ? -Math.sign(x) : -Math.sign(v || 1), charge: run.fanCharge, x, v: target });
  return true;
}

/** 무대 별 평가: ①완주 ②복주머니 목표 ③무실족 */
export function evaluateStage(run) {
  if (!run || !run.stage) return { cleared: false, stars: 0, objectives: [] };
  const st = run.stage;
  const cleared = !!run.cleared || run.endReason === "clear";
  const objectives = [
    { key: "clear", met: cleared, label: `${st.length}m 줄 끝까지 건너기` },
    {
      key: "pouch",
      met: cleared && run.pouchCount >= st.pouchGoal,
      label: `복주머니 ${st.pouchGoal}개 줍기 (${run.pouchCount}/${st.pouchGoal})`,
    },
    {
      key: "noFall",
      met: cleared && run.falls === 0,
      label: `한 번도 떨어지지 않기 (${run.falls}번 추락)`,
    },
  ];
  const stars = cleared ? objectives.filter((o) => o.met).length : 0;
  return { cleared, stars, objectives };
}

/** 상위 기록 목록(점수 내림차순 → 거리 → 복주머니, 최대 limit개) */
export function insertTop(list, entry, limit = 5) {
  const base = Array.isArray(list) ? list.filter((e) => e && Number.isFinite(Number(e.score))) : [];
  const arr = base.concat([entry]);
  arr.sort(
    (a, b) =>
      (Number(b.score) || 0) - (Number(a.score) || 0) ||
      (Number(b.distance) || 0) - (Number(a.distance) || 0) ||
      (Number(b.pouches) || 0) - (Number(a.pouches) || 0)
  );
  return arr.slice(0, limit);
}

/**
 * 새 런 생성.
 * opts: { mode, stageIndex, seed, dateKey, x0, v0 }
 *  - stage: 무대 고정 시드
 *  - daily: 날짜 키로 시드·바람 변형 결정
 *  - endless/relay: seed 미지정 시 무작위 (relay 두 선수는 같은 seed를 넘겨 공정하게)
 */
export function createRun(opts = {}) {
  const mode = MODES.includes(opts.mode) ? opts.mode : "stage";
  const stageIndex = clamp(Number.isInteger(opts.stageIndex) ? opts.stageIndex : 0, 0, STAGES.length - 1);
  const stage = mode === "stage" ? STAGES[stageIndex] : null;
  const dateKey = opts.dateKey || dailyKey();
  let seed;
  if (opts.seed !== undefined && opts.seed !== null && Number.isFinite(Number(opts.seed))) seed = Number(opts.seed) >>> 0;
  else if (mode === "stage") seed = Math.imul(stage.seed, 2654435761) >>> 0;
  else if (mode === "daily") seed = dailySeed(dateKey);
  else seed = randomSeed();

  const initRng = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const gustRng = mulberry32((seed ^ 0xa5a5a5a5) >>> 0);
  const itemRng = mulberry32((seed ^ 0x5a5a5a5a) >>> 0);
  const biasPhase = stage ? stage.biasPhase : initRng() * Math.PI * 2;
  const x0 = Number.isFinite(Number(opts.x0)) ? Number(opts.x0) : (initRng() * 2 - 1) * 0.09;
  const v0 = Number.isFinite(Number(opts.v0)) ? Number(opts.v0) : (initRng() * 2 - 1) * 0.12;
  const dailyMod = mode === "daily" ? dailyModifier(seed) : null;

  const run = {
    mode,
    stage,
    stageIndex: stage ? stageIndex : -1,
    seed,
    dateKey: mode === "daily" ? dateKey : null,
    dailyMod,
    biasPhase,
    time: 0,
    distance: 0,
    x: x0,
    v: v0,
    input: 0,
    speed: 0,
    stability: 0,
    biasNow: 0,
    windNow: 0,
    warn: null,
    active: null,
    hearts: PHYS.HEARTS,
    maxHearts: PHYS.HEARTS,
    falls: 0,
    grace: stage ? 1.0 : 1.15,
    status: "running",
    endReason: null,
    fallSide: 0,
    fallTimer: 0,
    fanCharge: PHYS.FAN_MAX,
    fanCooldown: 0,
    fanUses: 0,
    fanPickups: 0,
    pouchCount: 0,
    pouchGoal: stage ? stage.pouchGoal : null,
    pouchTotal: stage ? stage.pouchCount : null,
    bonusScore: 0,
    cleared: false,
    stars: 0,
    objectives: null,
    events: [],
    items: [],
    gusts: [],
    itemSeq: 0,
    gustSeq: 0,
    pouchSeq: 0,
    fanSeq: 0,
    firstPouchSide: itemRng() < 0.5 ? -1 : 1,
    nextPouchDist: 22,
    nextFanDist: 46,
    nextGustDist: stage ? stage.gustStart : 28,
    lastGustDir: 0,
    sameDirCount: 0,
    hintIndex: 0,
    initRng,
    gustRng,
    itemRng,
  };

  if (mode === "stage") generateStageItems(run, stage);
  else ensureItems(run);
  ensureGusts(run);
  const p0 = paramsAt(run, 0);
  run.speed = p0.speed;
  run.stability = p0.stability;
  return run;
}

/** 디버그/테스트용: 이벤트 큐를 비우고 복사본 반환 */
export function drainEvents(run) {
  if (!run.events || run.events.length === 0) return [];
  return run.events.splice(0, run.events.length);
}
