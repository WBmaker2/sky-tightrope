import test from "node:test";
import assert from "node:assert/strict";
import {
  PHYS,
  clamp,
  mulberry32,
  dailyKey,
  dailySeed,
  dailyModifier,
  DAILY_VARIANTS,
  paramsAt,
  createRun,
  advance,
  useFan,
  evaluateStage,
  insertTop,
  scoreOf,
  drainEvents,
} from "../engine.js";
import { STAGES, titleForStars, isStageUnlocked, totalStarsFromSave, TITLES } from "../stages.js";

/** 간단한 PD 오토파일럿(테스트 검증용). opts.grab=true면 다가오는 복주머니 쪽으로 살짝 기울인다. */
function pilotInput(run, opts = {}) {
  let target = 0;
  if (opts.grab) {
    const next = run.items.find((it) => !it.done && it.type === "pouch" && it.at > run.distance - 0.1 && it.at - run.distance < 3.5);
    if (next) target = next.side * 0.23;
  }
  const s = (run.x - target) * (opts.kp ?? 4.5) + run.v * (opts.kd ?? 1.5) + (opts.wind !== false ? run.windNow * 0.8 : 0);
  return clamp(-s * 1.2, -1, 1);
}

function runToEnd(run, opts = {}) {
  const h = 1 / 120;
  let t = 0;
  const events = [];
  while (run.status !== "ended" && t < (opts.maxT ?? 120)) {
    const u = opts.script ? opts.script(run, t) : pilotInput(run, opts);
    advance(run, h, u);
    for (const ev of drainEvents(run)) events.push(ev);
    t += h;
  }
  return { t, events };
}

test("시드 유틸: mulberry32·날짜 키·데일리 시드·변형", () => {
  const a = mulberry32(123);
  const b = mulberry32(123);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
  assert.equal(dailyKey(new Date(2026, 11, 20)), "2026-12-20");
  assert.equal(dailyKey(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(dailySeed("2026-12-20"), dailySeed("2026-12-20"));
  assert.notEqual(dailySeed("2026-12-20"), dailySeed("2026-12-21"));
  for (let s = 0; s < 30; s++) {
    const mod = dailyModifier((s * 2654435761) >>> 0);
    assert.ok(DAILY_VARIANTS.includes(mod));
    assert.ok(mod.gapMul > 0 && mod.strMul > 0 && mod.biasMul > 0);
  }
});

test("무대 데이터: 5개 무대, 별 15개, 칭호 단계, 해금 규칙", () => {
  assert.equal(STAGES.length, 5);
  for (const st of STAGES) {
    assert.ok(st.length >= 100 && st.pouchGoal >= 1 && st.pouchGoal <= st.pouchCount);
    assert.ok(st.gustMin <= st.gustMax && st.fanCount >= 1);
    assert.ok(st.gustStart > 10 && st.gustGap > 8);
  }
  assert.equal(titleForStars(0).name, TITLES[0].name);
  assert.equal(titleForStars(3).min, 3);
  assert.equal(titleForStars(15).name, "하늘을 걷는 자");
  const save = { stages: { "village-gate": { cleared: true, bestStars: 2 } } };
  assert.equal(isStageUnlocked(save, 0), true);
  assert.equal(isStageUnlocked(save, 1), true);
  assert.equal(isStageUnlocked(save, 2), false);
  assert.equal(totalStarsFromSave(save), 2);
  assert.equal(isStageUnlocked({ stages: {} }, 1), false);
});

test("무대 아이템: 개수·범위·겹침 없음·좌우·결정성", () => {
  for (let i = 0; i < STAGES.length; i++) {
    const st = STAGES[i];
    const r1 = createRun({ mode: "stage", stageIndex: i });
    const r2 = createRun({ mode: "stage", stageIndex: i });
    assert.equal(r1.items.length, st.pouchCount + st.fanCount);
    const pouches = r1.items.filter((it) => it.type === "pouch");
    const fans = r1.items.filter((it) => it.type === "fan");
    assert.equal(pouches.length, st.pouchCount);
    assert.equal(fans.length, st.fanCount);
    for (const it of r1.items) {
      assert.ok(it.at >= 8 && it.at <= st.length - 4, `${st.id} item at ${it.at}`);
      assert.ok(it.side === -1 || it.side === 1);
      assert.equal(it.done, false);
    }
    for (let k = 1; k < r1.items.length; k++) {
      assert.ok(r1.items[k].at - r1.items[k - 1].at >= 2, `${st.id}: item gap ${r1.items[k].at - r1.items[k - 1].at}`);
    }
    assert.deepEqual(r1.items.map((x) => [x.type, x.at, x.side]), r2.items.map((x) => [x.type, x.at, x.side]));
    assert.equal(titleForStars(3).name, TITLES[1].name);
  }
});

test("무대 돌풍: 시드 결정성, 세 방향 연속 없음, 세기·길이 유효", () => {
  const r1 = createRun({ mode: "stage", stageIndex: 2 });
  const r2 = createRun({ mode: "stage", stageIndex: 2 });
  assert.deepEqual(
    r1.gusts.map((g) => [g.at, g.dir, g.strength, g.len]),
    r2.gusts.map((g) => [g.at, g.dir, g.strength, g.len])
  );
  for (const g of r1.gusts) {
    assert.ok(g.dir === -1 || g.dir === 1);
    assert.ok(g.strength >= STAGES[2].gustMin - 1e-6 && g.strength <= STAGES[2].gustMax + 1e-6);
    assert.ok(g.len > 3 && g.len < 10);
  }
  for (let k = 2; k < r1.gusts.length; k++) {
    const same = r1.gusts[k].dir === r1.gusts[k - 1].dir && r1.gusts[k - 1].dir === r1.gusts[k - 2].dir;
    assert.equal(same, false, "같은 방향 3연속 돌풍 금지");
  }
});

test("물리: 입력 없이 기울면 추락→하트 감소→부활→3회 추락 시 종료", () => {
  const run = createRun({ mode: "endless", seed: 42 });
  assert.equal(run.hearts, 3);
  // 인위적으로 임계값 밖으로 밀기
  run.x = 1.02;
  run.v = 0.2;
  advance(run, 1 / 120, 0);
  assert.equal(run.status, "falling");
  assert.equal(run.hearts, 2);
  assert.equal(run.falls, 1);
  const d0 = run.distance;
  advance(run, PHYS.FALL_TIME + 0.02, 0);
  assert.equal(run.status, "running");
  assert.ok(run.grace > 0, "부활 후 유예 시간");
  assert.ok(run.distance >= d0, "같은 거리 부근에서 재개");
  // 2번째
  run.x = -1.05;
  run.v = -0.2;
  run.grace = 0;
  advance(run, 1 / 120, 0);
  assert.equal(run.status, "falling");
  assert.equal(run.hearts, 1);
  advance(run, PHYS.FALL_TIME + 0.02, 0);
  assert.equal(run.status, "running");
  // 3번째 → 종료
  run.x = 1.05;
  run.v = 0.2;
  run.grace = 0;
  advance(run, 1 / 120, 0);
  assert.equal(run.hearts, 0);
  advance(run, PHYS.FALL_TIME + 0.02, 0);
  assert.equal(run.status, "ended");
  assert.equal(run.endReason, "fell");
  assert.equal(run.stars, 0);
});

test("물리: 안정 구간(|x|<WARN)은 경고 임계값보다 작고, PD 조종으로 장시간 버틴다", () => {
  assert.ok(PHYS.WARN < PHYS.FALL);
  const run = createRun({ mode: "endless", seed: 7 });
  let maxAbs = 0;
  for (let i = 0; i < 120 * 20 && run.status === "running"; i++) {
    advance(run, 1 / 120, pilotInput(run, { grab: false }));
    maxAbs = Math.max(maxAbs, Math.abs(run.x));
  }
  assert.equal(run.status, "running");
  assert.ok(run.distance > 80, `distance ${run.distance}`);
  assert.ok(maxAbs < 0.9, `maxAbs ${maxAbs}`);
});

test("부채질: 기울기 반대 속도, 충전/쿨다운, 빈 충전 실패", () => {
  const run = createRun({ mode: "stage", stageIndex: 0 });
  run.x = 0.5;
  run.v = 0.9;
  const before = run.v;
  assert.equal(useFan(run), true);
  assert.ok(run.v < 0, "오른쪽 기울기 → 왼쪽으로 강한 속도");
  assert.ok(run.v < before - 2);
  assert.equal(run.fanCharge, PHYS.FAN_MAX - 1);
  assert.equal(run.fanUses, 1);
  // 쿨다운 중 실패
  assert.equal(useFan(run), false);
  assert.equal(run.fanCharge, PHYS.FAN_MAX - 1);
  // 쿨다운 해제 후 왼쪽 기울기 → 오른쪽 속도
  run.fanCooldown = 0;
  run.x = -0.4;
  run.v = -0.6;
  assert.equal(useFan(run), true);
  assert.ok(run.v > 1.0);
  assert.equal(run.fanCharge, PHYS.FAN_MAX - 2);
  // 충전 소진 시 실패
  run.fanCooldown = 0;
  run.x = 0.3;
  run.fanCharge = 0;
  assert.equal(useFan(run), false);
  // 중앙 정지 상태에서는 소모하지 않음
  run.fanCharge = 2;
  run.x = 0;
  run.v = 0;
  assert.equal(useFan(run), false);
  assert.equal(run.fanCharge, 2);
  // 추락 중 실패
  run.status = "falling";
  run.x = 0.5;
  assert.equal(useFan(run), false);
});

test("아이템 획득: 복주머니는 그쪽으로 기울여야 획득, 아니면 놓침", () => {
  // 다가오는 복주머니 하나만 있는 상태를 만들어 검증
  function setupAtPouch() {
    const run = createRun({ mode: "stage", stageIndex: 0 });
    const it = run.items.find((x) => x.type === "pouch");
    run.distance = it.at - 0.05;
    run.grace = 50; // 바람·쏠림 제거해 x를 고정하기 쉽게
    run.x = 0;
    run.v = 0;
    return { run, it };
  }
  {
    const { run, it } = setupAtPouch();
    run.x = it.side * 0.25;
    advance(run, 0.03, 0);
    assert.equal(run.pouchCount, 1);
    assert.equal(run.bonusScore, PHYS.POUCH_SCORE);
    const ev = drainEvents(run).find((e) => e.type === "pouch");
    assert.ok(ev && ev.bonus === PHYS.POUCH_SCORE);
  }
  {
    const { run, it } = setupAtPouch();
    run.x = -it.side * 0.3;
    advance(run, 0.03, 0);
    assert.equal(run.pouchCount, 0);
    assert.equal(it.missed, true);
    const ev = drainEvents(run).find((e) => e.type === "miss");
    assert.ok(ev && ev.kind === "pouch");
  }
});

test("아이템 획득: 부채는 충전 회복, 가득 차면 +100점", () => {
  const run = createRun({ mode: "stage", stageIndex: 0 });
  const fan = run.items.find((x) => x.type === "fan");
  run.distance = fan.at - 0.05;
  run.grace = 50;
  run.x = fan.side * 0.25;
  run.v = 0;
  run.fanCharge = PHYS.FAN_MAX;
  advance(run, 0.03, 0);
  assert.equal(run.fanCharge, PHYS.FAN_MAX);
  assert.equal(run.bonusScore, PHYS.FAN_BONUS);
  assert.ok(drainEvents(run).some((e) => e.type === "fanPickup" && e.bonus === PHYS.FAN_BONUS));

  // 두 번째 부채는 충전이 부족한 상태에서 회복
  const fans = run.items.filter((x) => x.type === "fan" && !x.done);
  if (fans.length) {
    const f2 = fans[0];
    run.distance = f2.at - 0.05;
    run.x = f2.side * 0.25;
    run.v = 0;
    run.fanCharge = 1;
    run.bonusScore = 0;
    advance(run, 0.03, 0);
    assert.equal(run.fanCharge, 2);
    assert.equal(run.bonusScore, 0);
  }
});

test("돌풍 예고·발동: 경고가 먼저 한 번, 발동이 한 번, 유예 중에는 힘이 0", () => {
  const run = createRun({ mode: "endless", seed: 99 });
  // 첫 돌풍 근처로 이동
  const g = run.gusts[0];
  const warnDist = run.speed * PHYS.WARN_LEAD;
  run.distance = g.at - warnDist - 0.4;
  run.x = 0;
  run.v = 0;
  run.grace = 0;
  const events = [];
  let sawWind = 0;
  let warnAt = null;
  let startAt = null;
  for (let i = 0; i < 120 * 4; i++) {
    advance(run, 1 / 120, pilotInput(run, { grab: false }));
    for (const ev of drainEvents(run)) {
      if (ev.type === "gustWarn") {
        events.push(["warn", ev.dir, ev.at]);
        if (warnAt === null) warnAt = run.distance;
      }
      if (ev.type === "gustStart") {
        events.push(["start", ev.dir, ev.at]);
        if (startAt === null) startAt = run.distance;
      }
    }
    if (run.distance > g.at + 0.05 && run.distance < g.at + g.len - 0.05) {
      assert.ok(Math.abs(run.windNow) > 0.001 || run.grace > 0);
      if (run.windNow !== 0) {
        assert.equal(Math.sign(run.windNow), g.dir);
        sawWind++;
      }
    }
    if (run.distance > g.at + g.len + 1) break;
  }
  assert.equal(events.filter((e) => e[0] === "warn").length, 1);
  assert.equal(events.filter((e) => e[0] === "start").length, 1);
  assert.ok(warnAt !== null && startAt !== null && startAt > warnAt);
  assert.ok(sawWind > 10);
  assert.equal(events[0][1], g.dir);
});

test("무대 평가: 별 3조건(완주·복주머니 목표·무실족)", () => {
  const st = STAGES[0];
  const base = { stage: st, cleared: true, endReason: "clear", pouchCount: st.pouchGoal, falls: 0 };
  const r3 = evaluateStage(base);
  assert.equal(r3.stars, 3);
  assert.equal(r3.cleared, true);
  assert.ok(r3.objectives.every((o) => o.met));
  assert.equal(evaluateStage({ ...base, pouchCount: st.pouchGoal - 1 }).stars, 2);
  assert.equal(evaluateStage({ ...base, falls: 1 }).stars, 2);
  assert.equal(evaluateStage({ ...base, pouchCount: 0, falls: 1 }).stars, 1);
  assert.equal(evaluateStage({ ...base, cleared: false, endReason: "fell", pouchCount: st.pouchGoal, falls: 3 }).stars, 0);
  assert.equal(evaluateStage({ ...base, cleared: false, endReason: "fell" }).objectives[0].met, false);
});

test("모든 무대를 PD 오토파일럿으로 완주할 수 있다", () => {
  for (let i = 0; i < STAGES.length; i++) {
    const run = createRun({ mode: "stage", stageIndex: i });
    const { t } = runToEnd(run, { grab: true, maxT: 90 });
    assert.equal(run.endReason, "clear", `stage ${i + 1} reason ${run.endReason}`);
    assert.equal(run.distance, STAGES[i].length);
    assert.ok(run.stars >= 1, `stage ${i + 1} stars ${run.stars}`);
    assert.ok(t < 70, `stage ${i + 1} took ${t}s`);
    // 무대 힌트는 순서대로 한 번씩
    const hints = run.events.filter((e) => e.type === "hint");
    assert.equal(hints.length, 0); // runToEnd에서 drain했으므로 events 비어있음
  }
});

test("무대 코치 힌트: 거리 순서대로 한 번씩 이벤트 발생", () => {
  const run = createRun({ mode: "stage", stageIndex: 0 });
  const hints = [];
  const h = 1 / 120;
  let t = 0;
  while (run.status === "running" && t < 1) {
    advance(run, h, pilotInput(run, { grab: false }));
    for (const ev of drainEvents(run)) if (ev.type === "hint") hints.push(ev.index);
    t += h;
  }
  // 1초 안에는 첫 힌트만 나옴(2.5m)
  assert.deepEqual(hints, [0]);
  const all = [];
  while (run.status === "running" && run.distance < STAGES[0].length - 1 && t < 60) {
    advance(run, h, pilotInput(run, { grab: false }));
    for (const ev of drainEvents(run)) if (ev.type === "hint") all.push(ev.index);
    t += h;
    if (all.length === STAGES[0].hints.length) break;
  }
  assert.deepEqual(hints, [0]);
  assert.deepEqual(all, STAGES[0].hints.map((_, i) => i).slice(1));
});

test("무대가 아닌 모드: 난도 곡선 증가·상한, 시드 결정성", () => {
  const a = createRun({ mode: "endless", seed: 2026 });
  const b = createRun({ mode: "endless", seed: 2026 });
  assert.deepEqual(a.gusts.map((g) => [g.at, g.dir, g.strength]), b.gusts.map((g) => [g.at, g.dir, g.strength]));
  assert.deepEqual(a.items.map((g) => [g.type, g.at, g.side]), b.items.map((g) => [g.type, g.at, g.side]));
  let prev = paramsAt(a, 0);
  for (const d of [50, 150, 300, 500, 800, 1200, 2000]) {
    const p = paramsAt(a, d);
    assert.ok(p.speed >= prev.speed - 1e-9 && p.speed <= 6.7001, `speed@${d}=${p.speed}`);
    assert.ok(p.stability >= prev.stability - 1e-9 && p.stability <= 1.8001);
    assert.ok(p.biasAmp >= prev.biasAmp - 1e-9 && p.biasAmp <= 0.4601);
    assert.ok(p.gustGap <= prev.gustGap + 1e-9 && p.gustGap >= 11.5 - 1e-9);
    assert.ok(p.gustMax <= 1.0401, `gustMax=${p.gustMax}`);
    prev = p;
  }
  // 같은 시드·같은 입력이면 아이템/돌풍/점수가 완전히 같다
  const r1 = createRun({ mode: "endless", seed: 77 });
  const r2 = createRun({ mode: "endless", seed: 77 });
  let t = 0;
  const h = 1 / 120;
  for (let i = 0; i < 120 * 25 && r1.status === "running" && r2.status === "running"; i++) {
    advance(r1, h, pilotInput(r1, { grab: true }));
    advance(r2, h, pilotInput(r2, { grab: true }));
    drainEvents(r1);
    drainEvents(r2);
    t += h;
  }
  assert.equal(r1.distance, r2.distance);
  assert.equal(r1.items.length, r2.items.length);
  assert.deepEqual(r1.items.slice(-5).map((x) => [x.type, x.at, x.side]), r2.items.slice(-5).map((x) => [x.type, x.at, x.side]));
  assert.equal(r1.pouchCount, r2.pouchCount);
  assert.equal(scoreOf(r1), scoreOf(r2));
  assert.ok(r1.distance > 80);
});

test("오늘의 바람: 같은 날짜=같은 시드·바람, 다른 날짜=다른 흐름", () => {
  const a = createRun({ mode: "daily", dateKey: "2026-12-20" });
  const b = createRun({ mode: "daily", dateKey: "2026-12-20" });
  assert.equal(a.seed, dailySeed("2026-12-20"));
  assert.equal(a.seed, b.seed);
  assert.equal(a.dailyMod.key, b.dailyMod.key);
  assert.deepEqual(a.gusts.slice(0, 5).map((g) => [g.at, g.dir, g.strength]), b.gusts.slice(0, 5).map((g) => [g.at, g.dir, g.strength]));
  assert.deepEqual(a.items.slice(0, 6).map((g) => [g.type, g.at, g.side]), b.items.slice(0, 6).map((g) => [g.type, g.at, g.side]));
  const c = createRun({ mode: "daily", dateKey: "2026-12-21" });
  assert.notEqual(a.seed, c.seed);
  const diff = a.gusts[0].at !== c.gusts[0].at || a.gusts[0].dir !== c.gusts[0].dir || a.gusts[0].strength !== c.gusts[0].strength;
  assert.ok(diff);
  // 세 변형 모두 날짜 시드로 등장 가능
  const keys = new Set();
  for (let day = 1; day <= 28; day++) keys.add(dailyModifier(dailySeed(`2026-02-${String(day).padStart(2, "0")}`)).key);
  assert.equal(keys.size, 3);
});

test("이어달리기: 두 선수가 같은 시드로 공정하게 같은 바람·아이템", () => {
  const seed = 555;
  const p1 = createRun({ mode: "relay", seed });
  const p2 = createRun({ mode: "relay", seed });
  assert.deepEqual(p1.gusts.map((g) => [g.at, g.dir, g.strength]), p2.gusts.map((g) => [g.at, g.dir, g.strength]));
  assert.deepEqual(p1.items.map((g) => [g.type, g.at, g.side]), p2.items.map((g) => [g.type, g.at, g.side]));
  assert.equal(p1.x, p2.x);
});

test("점수·기록 정렬: 점수 내림차순, 최대 5개, 거리·복주머니 동점 처리", () => {
  const run = { distance: 123.45, bonusScore: 500, mode: "endless" };
  assert.equal(scoreOf(run), Math.floor(123.45 * 10) + 500);
  let top = [];
  const entries = [
    { score: 1000, distance: 80, pouches: 3 },
    { score: 2500, distance: 150, pouches: 5 },
    { score: 2500, distance: 170, pouches: 2 },
    { score: 1800, distance: 110, pouches: 4 },
    { score: 600, distance: 40, pouches: 1 },
    { score: 900, distance: 60, pouches: 2 },
    { score: 2500, distance: 170, pouches: 7 },
  ];
  for (const e of entries) top = insertTop(top, e, 5);
  assert.equal(top.length, 5);
  assert.deepEqual(top.map((e) => e.score), [2500, 2500, 2500, 1800, 1000]);
  assert.equal(top[0].pouches, 7);
  assert.equal(top[1].distance, 170);
  assert.equal(top[2].distance, 150);
  assert.ok(insertTop(null, { score: 10 }, 5).length === 1);
  assert.ok(insertTop([], { score: 10 }, 5)[0].score === 10);
});
