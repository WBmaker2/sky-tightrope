// 업적 — 로컬 저장 상태로 판정 (서버 불필요)
import { STAGES, totalStarsFromSave } from "./stages.js";

export const ACHIEVEMENTS = [
  { id: "first_clear", name: "첫 발걸음", desc: "무대 하나를 완주했어요", test: (c) => c.clearedStages >= 1 },
  { id: "first_three", name: "별 셋", desc: "한 무대에서 별 3개를 받았어요", test: (c) => c.anyThreeStar },
  { id: "no_fan_clear", name: "소리 없는 부채", desc: "부채질 없이 무대를 완주했어요", test: (c) => c.noFanClear },
  { id: "all_stages", name: "일곱 마당", desc: "모든 무대를 완주했어요", test: (c) => c.clearedStages >= STAGES.length },
  { id: "star_master", name: "스물한 별", desc: "모든 무대에서 별 3개씩 모았어요", test: (c) => c.stars >= STAGES.length * 3 },
  { id: "challenge_clear", name: "광대의 도전", desc: "광대의 도전 무대를 클리어했어요", test: (c) => c.challengeCleared >= 1 },
  { id: "pouch_50", name: "복주머니 수집가", desc: "복주머니를 모두 50개 주웠어요", test: (c) => c.pouches >= 50 },
  { id: "close_10", name: "아슬아슬", desc: "아슬아슬한 순간을 10번 버텨 냈어요", test: (c) => c.closeCalls >= 10 },
  { id: "endless_100", name: "백 미터", desc: "끝없는 줄에서 100m를 걸었어요", test: (c) => c.endlessBest >= 100 },
  { id: "endless_300", name: "삼백 미터", desc: "끝없는 줄에서 300m를 걸었어요", test: (c) => c.endlessBest >= 300 },
  { id: "daily_3", name: "사흘 바람", desc: "오늘의 바람에 3일 연속 참여했어요", test: (c) => c.dailyBestStreak >= 3 },
  { id: "relay_done", name: "환상의 호흡", desc: "이어달리기를 끝까지 마쳤어요", test: (c) => c.relayDone },
  { id: "practice_100", name: "연습의 힘", desc: "연습 줄에서 100m를 걸었어요", test: (c) => c.practiceBest >= 100 },
  { id: "fan_50", name: "부채 달인", desc: "부채질을 모두 50번 사용했어요", test: (c) => c.fanUses >= 50 },
];

export function achievementById(id) {
  return ACHIEVEMENTS.find((a) => a.id === id) || null;
}
export function achievementCount(save) {
  const ach = (save && save.achievements) || {};
  let n = 0;
  for (const a of ACHIEVEMENTS) if (ach[a.id]) n++;
  return n;
}

export function achievementContext(save) {
  const st = (save && save.stages) || {};
  const stats = (save && save.stats) || {};
  let clearedStages = 0;
  let anyThreeStar = false;
  let challengeCleared = 0;
  for (const s of STAGES) {
    const r = st[s.id];
    if (r && r.cleared) {
      clearedStages++;
      if ((r.bestStars || 0) >= 3) anyThreeStar = true;
    }
    if (r && r.challenge && r.challenge.cleared) challengeCleared++;
  }
  return {
    clearedStages,
    anyThreeStar,
    challengeCleared,
    stars: totalStarsFromSave(save),
    noFanClear: !!(stats.flags && stats.flags.noFanClear),
    pouches: stats.pouches || 0,
    closeCalls: stats.closeCalls || 0,
    endlessBest: (save && save.bestEndless && save.bestEndless.distance) || 0,
    dailyBestStreak: (stats.dailyStreak && Math.max(stats.dailyStreak.count || 0, stats.dailyStreak.best || 0)) || 0,
    relayDone: !!(save && save.relayBest),
    practiceBest: stats.practiceBest || 0,
    fanUses: stats.fanUses || 0,
  };
}

/** 새로 획득한 업적 id 배열을 반환하며 save.achievements를 갱신한다. */
export function evaluateAchievements(save, now = Date.now()) {
  if (!save.achievements || typeof save.achievements !== "object") save.achievements = {};
  const ctx = achievementContext(save);
  const newly = [];
  for (const a of ACHIEVEMENTS) {
    if (save.achievements[a.id]) continue;
    let ok = false;
    try {
      ok = !!a.test(ctx);
    } catch {
      ok = false;
    }
    if (ok) {
      save.achievements[a.id] = now;
      newly.push(a.id);
    }
  }
  return newly;
}
