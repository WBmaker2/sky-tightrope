import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultSave,
  sanitizeSave,
  sanitizeBinds,
  cleanGhostTrace,
  addHistory,
  updateDailyStreak,
  updateFallBucket,
  hotFallBucket,
  resetRecordsPart,
  buildRecordsCsv,
  buildBackup,
  parseBackup,
  validBindCode,
  formatWhen,
  fileStamp,
  DEFAULT_BINDS,
} from "../save.js";
import { STAGES } from "../stages.js";

test("저장 기본값: v2 설정·통계·기록 구조", () => {
  const s = defaultSave();
  assert.equal(s.version, 2);
  assert.deepEqual(s.settings.fx, { shake: true, ambient: true, particles: true });
  assert.equal(s.settings.assist, false);
  assert.equal(s.settings.sensitivity, "normal");
  assert.equal(s.settings.haptics, true);
  assert.equal(s.settings.fanSkin, "coral");
  assert.deepEqual(s.settings.binds, DEFAULT_BINDS);
  assert.equal(s.settings.practice.wind, 2);
  assert.equal(s.stats.dailyStreak.count, 0);
  assert.equal(s.stats.flags.noFanClear, false);
  assert.deepEqual(s.customTracks, []);
  assert.deepEqual(s.history, []);
  assert.deepEqual(s.achievements, {});
  assert.equal(s.weeklyTop.week, "");
  assert.equal(s.coopBest, null);
});

test("정규화: 구버전 reduceFx 이관·볼륨·민감도·바인드·연출", () => {
  const legacy = {
    version: 1,
    settings: { volumes: { master: 51, music: 99, sfx: -9 }, reduceFx: true, tutorialSeen: true },
    songs: { "moon-yard": { rank: "S", accuracy: 95.5, score: 1000, stars: 2, cleared: true, maxCombo: 10, plays: 3 } },
  };
  const s = sanitizeSave(legacy);
  assert.deepEqual(s.settings.fx, { shake: false, ambient: false, particles: false });
  assert.equal(s.settings.volumes.master, 50);
  assert.equal(s.settings.volumes.music, 100);
  assert.equal(s.settings.volumes.sfx, 0);
  assert.equal(s.settings.tutorialSeen, true);
  const modern = sanitizeSave({ settings: { fx: { shake: false, ambient: true, particles: false }, sensitivity: "crisp", assist: true, haptics: false, textSize: "large", contrast: "high", captions: true, fanSkin: "moonlight" } });
  assert.deepEqual(modern.settings.fx, { shake: false, ambient: true, particles: false });
  assert.equal(modern.settings.sensitivity, "crisp");
  assert.equal(modern.settings.assist, true);
  assert.equal(modern.settings.haptics, false);
  assert.equal(modern.settings.textSize, "large");
  assert.equal(modern.settings.contrast, "high");
  assert.equal(modern.settings.captions, true);
  assert.equal(modern.settings.fanSkin, "moonlight");
  assert.equal(sanitizeSave({ settings: { sensitivity: "warp", fanSkin: "nope" } }).settings.sensitivity, "normal");
  assert.equal(sanitizeSave({ settings: { fanSkin: "nope" } }).settings.fanSkin, "coral");
});

test("키 바인드: 예약 키·중복·형식 차단과 기본값 복구", () => {
  assert.equal(validBindCode("KeyZ"), true);
  assert.equal(validBindCode("ArrowLeft"), true);
  assert.equal(validBindCode("Space"), true);
  assert.equal(validBindCode("Escape"), false);
  assert.equal(validBindCode("KeyP"), false);
  assert.equal(validBindCode("Enter"), false);
  assert.equal(validBindCode("ShiftLeft"), false);
  assert.equal(validBindCode("F5"), false);
  assert.equal(validBindCode("ControlLeft"), false);
  assert.equal(validBindCode(""), false);
  const b = sanitizeBinds({ left: ["KeyZ", "KeyZ"], right: ["KeyZ", "ArrowRight"], fan: ["Escape"] });
  assert.equal(b.left.length, 1);
  assert.equal(b.left[0], "KeyZ");
  assert.ok(!b.right.includes("KeyZ"), "중복 키 제거");
  assert.ok(b.right.length >= 1);
  assert.equal(b.fan.length, 1);
  assert.notEqual(b.fan[0], "Escape");
  // 모든 액션이 비어도 서로 다른 기본 키로 복구
  const b2 = sanitizeBinds({ left: ["Bad Key"], right: [], fan: null });
  assert.ok(b2.left.length === 1 && b2.right.length === 1 && b2.fan.length === 1);
  const all = new Set([...b2.left, ...b2.right, ...b2.fan]);
  assert.equal(all.size, 3);
});

test("고스트 트레이스 정규화", () => {
  assert.equal(cleanGhostTrace(null), null);
  assert.equal(cleanGhostTrace([]), null);
  const g = cleanGhostTrace([[0, 1.2345], [2, -1], [2, 0.5], [1, 0.3], [5, 9], ["x", 1], [8]]);
  assert.deepEqual(g, [[0, 1], [2, -1], [2, 0.5], [5, 1]]);
  // 같은 스텝은 허용(마지막 값), 역행 스텝은 무시
  assert.equal(cleanGhostTrace([[3, 1], [2, 1]]).length, 1);
});

test("무대 기록: 도전 기록·고스트·도움 배지 보존", () => {
  const raw = {
    stages: {
      "village-gate": {
        cleared: true,
        bestStars: 3,
        bestScore: 2900,
        bestPouches: 6,
        bestFalls: 0,
        assistUsed: true,
        ghost: [[0, 1], [120, -1]],
        challenge: { cleared: true, bestStars: 2, bestScore: 3300, bestPouches: 5, bestFalls: 1 },
      },
      "bogus": { cleared: true, bestStars: 3 },
    },
  };
  const s = sanitizeSave(raw);
  const rec = s.stages["village-gate"];
  assert.equal(rec.assistUsed, true);
  assert.deepEqual(rec.ghost, [[0, 1], [120, -1]]);
  assert.equal(rec.challenge.cleared, true);
  assert.equal(rec.challenge.bestStars, 2);
  assert.equal(rec.challenge.assistUsed, false);
  assert.equal(s.stages.bogus, undefined);
});

test("주간·협동·오늘의 바람·끝없는 줄 기록과 고스트", () => {
  const ghost = [[0, 0.5], [10, -0.5]];
  const s = sanitizeSave({
    bestEndless: { score: 5000, distance: 220, pouches: 8, date: "2026-12-20", seed: 123, ghost },
    endlessTop: [{ score: 5000, distance: 220, pouches: 8, date: "2026-12-20" }, { score: 9000, distance: 300, pouches: 9, date: "2026-12-19" }],
    bestDaily: { date: "2026-12-20", score: 2000, distance: 100, pouches: 3, seed: 77, ghost },
    dailyTop: { date: "2026-12-20", entries: [{ score: 2000, distance: 100, pouches: 3, date: "2026-12-20" }] },
    weeklyBest: { week: "2026-W51", score: 3100, distance: 130, pouches: 4 },
    weeklyTop: { week: "2026-W51", entries: [{ score: 3100, distance: 130, pouches: 4, date: "2026-W51" }, { score: 1200, distance: 60, pouches: 1, date: "2026-W51" }] },
    coopBest: { score: 4200, distance: 160, pouches: 6, date: "2026-12-20" },
    coopTop: [{ score: 4200, distance: 160, pouches: 6, date: "2026-12-20" }],
  });
  assert.equal(s.bestEndless.seed, 123);
  assert.deepEqual(s.bestEndless.ghost, ghost);
  assert.equal(s.endlessTop.length, 2);
  assert.equal(s.endlessTop[0].score, 9000, "점수 내림차순 정렬");
  assert.equal(s.bestDaily.seed, 77);
  assert.deepEqual(s.bestDaily.ghost, ghost);
  assert.equal(s.weeklyBest.week, "2026-W51");
  assert.equal(s.weeklyTop.entries.length, 2);
  assert.equal(s.coopBest.score, 4200);
  assert.equal(s.coopTop.length, 1);
  // 최고 기록에 seed가 없으면 고스트는 버림
  const s2 = sanitizeSave({ bestEndless: { score: 10, distance: 10, pouches: 0, ghost } });
  assert.equal(s2.bestEndless.ghost, null);
});

test("커스텀 바람길·히스토리·통계·업적 정규화", () => {
  const tracks = [];
  for (let i = 0; i < 15; i++) tracks.push({ id: "t" + i, name: "길 " + i, theme: i % 2 ? "snow" : "village", wind: i % 4, bias: i % 4, speed: i % 3, items: i % 2, createdAt: 1000 + i });
  tracks.push({ id: "bad", name: "x", theme: "unknown", wind: 2, bias: 2, speed: 1 });
  const hist = [];
  for (let i = 0; i < 40; i++) hist.push({ mode: "stage", label: "테스트", score: i, distance: i, stars: 2, cleared: true, ts: 1000 + i });
  const s = sanitizeSave({
    customTracks: tracks,
    history: hist,
    stats: {
      pouches: 12,
      closeCalls: 5,
      falls: 4,
      distance: 900,
      fanUses: 20,
      practiceBest: 140,
      dailyStreak: { lastDate: "2026-12-20", count: 3, best: 4 },
      fallBuckets: { "village-gate": [0, 1, 2], bogus: [9] },
      flags: { noFanClear: true },
    },
    achievements: { first_clear: 1700000000000, "bad key!": 1, another: "x" },
    totalRuns: 7,
  });
  assert.equal(s.customTracks.length, 12);
  assert.ok(s.customTracks.every((t) => t.theme === "snow" || t.theme === "village"));
  assert.equal(s.history.length, 30);
  assert.equal(s.history[0].score, 0, "원래 순서 유지");
  assert.equal(s.stats.pouches, 12);
  assert.equal(s.stats.dailyStreak.count, 3);
  assert.equal(s.stats.dailyStreak.best, 4);
  assert.equal(s.stats.fallBuckets["village-gate"].length, 20);
  assert.equal(s.stats.fallBuckets["village-gate"][1], 1);
  assert.equal(s.stats.fallBuckets.bogus, undefined);
  assert.equal(s.stats.flags.noFanClear, true);
  assert.ok(s.achievements.first_clear);
  assert.equal(s.achievements["bad key!"], undefined);
  assert.ok(s.achievements.another);
  assert.equal(s.totalRuns, 7);
});

test("히스토리·연속 참여·추락 버킷 헬퍼", () => {
  const s = defaultSave();
  for (let i = 0; i < 35; i++) addHistory(s, { mode: "endless", label: "끝없는 줄", score: i, distance: i, ts: 1000 + i });
  assert.equal(s.history.length, 30);
  assert.equal(s.history[0].score, 34);
  let st = { lastDate: "", count: 0, best: 0 };
  st = updateDailyStreak(st, "2026-12-18");
  assert.equal(st.count, 1);
  st = updateDailyStreak(st, "2026-12-19");
  assert.equal(st.count, 2);
  st = updateDailyStreak(st, "2026-12-19");
  assert.equal(st.count, 2, "같은 날 중복 증가 없음");
  st = updateDailyStreak(st, "2026-12-20");
  assert.equal(st.count, 3);
  assert.equal(st.best, 3);
  st = updateDailyStreak(st, "2026-12-23");
  assert.equal(st.count, 1, "끊기면 1부터");
  assert.equal(st.best, 3);
  for (const d of [10, 12, 33]) updateFallBucket(s, "village-gate", d, 140);
  const hot = hotFallBucket(s, "village-gate");
  assert.equal(hot.count, 2);
  assert.equal(hot.bucket, Math.floor((10 / 140) * 20));
  assert.equal(hot.total, 3);
  assert.equal(hotFallBucket(s, "none"), null);
});

test("모드별 초기화 헬퍼", () => {
  const s = defaultSave();
  s.stages = { "village-gate": { cleared: true } };
  s.bestEndless = { score: 1, distance: 1 };
  s.endlessTop = [{ score: 1 }];
  s.bestDaily = { date: "2026-12-20" };
  s.weeklyBest = { week: "2026-W51" };
  s.relayBest = { combined: 1 };
  s.coopBest = { score: 1 };
  s.coopTop = [{ score: 1 }];
  s.history = [{ score: 1 }];
  assert.equal(resetRecordsPart(s, "stages"), true);
  assert.deepEqual(s.stages, {});
  assert.equal(resetRecordsPart(s, "endless"), true);
  assert.equal(s.bestEndless, null);
  assert.deepEqual(s.endlessTop, []);
  assert.equal(resetRecordsPart(s, "daily"), true);
  assert.equal(s.bestDaily, null);
  assert.equal(resetRecordsPart(s, "weekly"), true);
  assert.equal(s.weeklyBest, null);
  assert.equal(resetRecordsPart(s, "relay"), true);
  assert.equal(s.relayBest, null);
  assert.equal(resetRecordsPart(s, "coop"), true);
  assert.equal(s.coopBest, null);
  assert.equal(resetRecordsPart(s, "history"), true);
  assert.deepEqual(s.history, []);
  assert.equal(resetRecordsPart(s, "nope"), false);
});

test("CSV·백업 JSON 생성과 복원", () => {
  const s = defaultSave();
  s.stages["village-gate"] = { cleared: true, bestStars: 3, bestScore: 2900, bestPouches: 6, bestFalls: 0, assistUsed: true, challenge: { cleared: true, bestStars: 2, bestScore: 3300, bestPouches: 5, bestFalls: 1 } };
  s.bestEndless = { score: 4321, distance: 180, pouches: 7, date: "2026-12-20" };
  s.bestDaily = { date: "2026-12-20", score: 2700, distance: 120, pouches: 4 };
  s.bestWeekly = null;
  s.weeklyBest = { week: "2026-W51", score: 3100, distance: 130, pouches: 4 };
  s.coopBest = { score: 4200, distance: 160, pouches: 6, date: "2026-12-20" };
  s.relayBest = { combined: 6500, distance: 250, p1: { score: 3200, distance: 120 }, p2: { score: 3300, distance: 130 }, date: "2026-12-20" };
  addHistory(s, { mode: "stage", label: "마을 입구", score: 2900, distance: 140, stars: 3, cleared: true, assist: true, ts: Date.UTC(2026, 11, 20, 12, 0) });
  s.achievements = { first_clear: 1 };
  s.settings.fanSkin = "sunset";
  // 칭호·스킨 조건용 별 기록
  s.stages["village-gate"].bestStars = 3;
  const csv = buildRecordsCsv(s);
  assert.ok(csv.startsWith("구분,이름,점수,거리(m),별,복주머니,추락,도움,날짜"));
  assert.ok(csv.includes("무대,마을 입구,2900,140,3,6,0,도움,"));
  assert.ok(csv.includes("도전,마을 입구 도전,3300,140,2,5,1,,"));
  assert.ok(csv.includes("끝없는 줄,최고,4321,180,,7,,,2026-12-20"));
  assert.ok(csv.includes("주간 챌린지,2026-W51,3100,130,,4,,,2026-W51"));
  assert.ok(csv.includes("한 줄 두 광대,최고 협동,4200,160,,6,,,2026-12-20"));
  assert.ok(csv.includes("이어달리기,최고 합산,6500,250"));
  assert.ok(csv.includes("히스토리,마을 입구,2900,140,3,,,도움,"));
  assert.ok(csv.includes("칭호,"));
  assert.ok(csv.includes("부채,노을 부채"));
  assert.ok(csv.split("\r\n").length > STAGES.length);
  // 백업 왕복
  const backup = buildBackup(s);
  const parsed = JSON.parse(backup);
  assert.equal(parsed.app, "sky-tightrope");
  assert.equal(parsed.version, 2);
  const restored = parseBackup(backup);
  assert.equal(restored.stages["village-gate"].bestScore, 2900);
  assert.equal(restored.bestEndless.score, 4321);
  assert.equal(restored.weeklyBest.week, "2026-W51");
  assert.equal(restored.coopBest.score, 4200);
  assert.equal(restored.settings.fanSkin, "sunset");
  assert.equal(restored.history.length, 1);
  assert.equal(parseBackup("{not json"), null);
  assert.equal(parseBackup(JSON.stringify({ app: "other", save: { songs: {} } })), null);
  assert.equal(parseBackup(JSON.stringify({ save: { settings: {}, stages: {} } })) !== null, true, "save 래퍼 허용");
  assert.ok(/^\d{8}$/.test(fileStamp(new Date(2026, 11, 20))));
  assert.equal(formatWhen(0).length > 0, true);
});
