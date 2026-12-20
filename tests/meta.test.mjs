import test from "node:test";
import assert from "node:assert/strict";
import { FAN_SKINS, skinById, skinUnlocked } from "../cosmetics.js";
import { ACHIEVEMENTS, achievementById, achievementCount, achievementContext, evaluateAchievements } from "../achievements.js";
import { defaultSave } from "../save.js";
import { STAGES } from "../stages.js";

test("부채 스킨: 7종·고유 id·기본 해금과 조건별 해금", () => {
  assert.equal(FAN_SKINS.length, 7);
  assert.equal(new Set(FAN_SKINS.map((s) => s.id)).size, 7);
  for (const s of FAN_SKINS) {
    assert.ok(s.name && s.left && s.right && s.accent && s.unlock && s.unlock.label);
  }
  assert.equal(skinById("nope").id, "coral");
  const save = defaultSave();
  assert.equal(skinUnlocked(skinById("coral"), save), true);
  assert.equal(skinUnlocked(skinById("sunset"), save), false);
  assert.equal(skinUnlocked(skinById("dancheong"), save), false);
  assert.equal(skinUnlocked(skinById("moonlight"), save), false);
  assert.equal(skinUnlocked(skinById("feather"), save), false);
  assert.equal(skinUnlocked(skinById("festival"), save), false);
  assert.equal(skinUnlocked(skinById("sky"), save), false);
  // 별 3개 → 노을
  save.stages["village-gate"] = { cleared: true, bestStars: 3 };
  assert.equal(skinUnlocked(skinById("sunset"), save), true);
  assert.equal(skinUnlocked(skinById("moonlight"), save), false);
  save.stages["market-slope"] = { cleared: true, bestStars: 3 };
  save.stages["zelkova-square"] = { cleared: true, bestStars: 3 };
  save.stages["river-ferry"] = { cleared: true, bestStars: 1 };
  assert.equal(skinUnlocked(skinById("moonlight"), save), true, "별 10개");
  // 업적 3 → 단청, 10 → 하늘
  for (let i = 0; i < 3; i++) save.achievements["a" + i] = 1;
  assert.equal(skinUnlocked(skinById("dancheong"), save), true);
  assert.equal(skinUnlocked(skinById("sky"), save), false);
  for (let i = 3; i < 10; i++) save.achievements["a" + i] = 1;
  assert.equal(skinUnlocked(skinById("sky"), save), true);
  // 끝없는 줄 150m → 깃털
  save.bestEndless = { distance: 150 };
  assert.equal(skinUnlocked(skinById("feather"), save), true);
  save.bestEndless.distance = 149;
  assert.equal(skinUnlocked(skinById("feather"), save), false);
  // 연속 5일 → 축제
  save.stats.dailyStreak = { lastDate: "2026-12-20", count: 5, best: 5 };
  assert.equal(skinUnlocked(skinById("festival"), save), true);
  save.stats.dailyStreak = { lastDate: "2026-12-20", count: 2, best: 5 };
  assert.equal(skinUnlocked(skinById("festival"), save), true);
});

test("업적: 정의 14종·컨텍스트·단계별 해금", () => {
  assert.equal(ACHIEVEMENTS.length, 14);
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, 14);
  assert.equal(achievementById("first_clear").name, "첫 발걸음");
  assert.equal(achievementById("nope"), null);
  const save = defaultSave();
  assert.equal(achievementCount(save), 0);
  assert.deepEqual(evaluateAchievements(save), []);
  // 무대 1 완주
  save.stages["village-gate"] = { cleared: true, bestStars: 3, challenge: { cleared: false } };
  save.stats.pouches = 10;
  let newly = evaluateAchievements(save);
  assert.ok(newly.includes("first_clear"));
  assert.ok(newly.includes("first_three"));
  assert.ok(!newly.includes("all_stages"));
  assert.equal(achievementCount(save), 2);
  assert.deepEqual(evaluateAchievements(save), [], "이미 획득한 업적은 다시 반환하지 않음");
  // 조건 추가
  save.stages["village-gate"].challenge = { cleared: true };
  save.stats.flags.noFanClear = true;
  save.stats.pouches = 50;
  save.stats.closeCalls = 10;
  save.stats.fanUses = 50;
  save.stats.practiceBest = 100;
  save.stats.dailyStreak = { lastDate: "2026-12-20", count: 3, best: 3 };
  save.bestEndless = { distance: 300 };
  save.relayBest = { combined: 1 };
  save.stages["market-slope"] = { cleared: true, bestStars: 3, challenge: { cleared: true } };
  newly = evaluateAchievements(save, 12345);
  for (const id of ["no_fan_clear", "challenge_clear", "pouch_50", "close_10", "endless_100", "endless_300", "daily_3", "relay_done", "practice_100", "fan_50"]) {
    assert.ok(newly.includes(id), `신규 업적 ${id}`);
  }
  const ctx = achievementContext(save);
  assert.equal(ctx.clearedStages, 2);
  assert.equal(ctx.challengeCleared, 2);
  assert.equal(ctx.endlessBest, 300);
  assert.equal(ctx.dailyBestStreak, 3);
  // 전 무대 완주 + 별 21개
  for (let i = 0; i < STAGES.length; i++) save.stages[STAGES[i].id] = { cleared: true, bestStars: 3, challenge: { cleared: true } };
  newly = evaluateAchievements(save);
  assert.ok(newly.includes("all_stages"));
  assert.ok(newly.includes("star_master"));
  assert.equal(achievementCount(save), 14);
});
