// 줄 위의 광대 — 무대·칭호·연출 테마 데이터 (순수 데이터, DOM 없음)

export const STAGES = [
  {
    id: "village-gate",
    name: "마을 입구",
    subtitle: "첫 줄 위에 오르다",
    desc: "잔잔한 오후, 부채와 함께 첫걸음을 떼요. 복주머니 쪽으로 살짝 기울이며 돌풍을 반대로 버텨 보세요.",
    length: 140,
    speed: 4.2,
    stability: 1.25,
    control: 3.25,
    damping: 0.8,
    biasAmp: 0.1,
    biasFreq: 0.055,
    biasPhase: 0.4,
    gustStart: 36,
    gustGap: 28,
    gustMin: 0.48,
    gustMax: 0.62,
    gustLen: 6.0,
    pouchCount: 6,
    pouchGoal: 4,
    fanCount: 2,
    seed: 101,
    theme: "village",
    hints: [
      { at: 2.5, text: "← → (또는 A D)를 눌러 몸을 기울여 균형을 잡아요" },
      { at: 17, text: "복주머니 쪽으로 살짝 기울이며 지나가면 주워요" },
      { at: 31, text: "곧 돌풍! 화살표 반대쪽으로 버텨요" },
      { at: 60, text: "Space · 부채질은 기울기를 한 번에 되돌려요" },
    ],
  },
  {
    id: "market-slope",
    name: "장터 오르막",
    subtitle: "북적이는 장터, 오르내리는 줄",
    desc: "줄이 천천히 한쪽으로 쏠리고 돌풍이 잦아져요. 미리 반대로 기울이며 부채질을 아껴 쓰세요.",
    length: 180,
    speed: 4.5,
    stability: 1.42,
    control: 3.1,
    damping: 0.78,
    biasAmp: 0.3,
    biasFreq: 0.085,
    biasPhase: 0.3,
    gustStart: 30,
    gustGap: 22,
    gustMin: 0.58,
    gustMax: 0.78,
    gustLen: 6.2,
    pouchCount: 8,
    pouchGoal: 5,
    fanCount: 3,
    seed: 202,
    theme: "market",
    hints: [
      { at: 3, text: "줄이 한쪽으로 천천히 쏠려요. 반대쪽으로 미리 기울여요" },
      { at: 84, text: "복주머니는 5개 이상 주워야 두 번째 별!" },
    ],
  },
  {
    id: "zelkova-square",
    name: "느티나무 광장",
    subtitle: "그네처럼 흔들리는 줄",
    desc: "커다란 느티나무 아래, 줄과 바람이 엇갈려 흔들려요. 흐름을 읽고 한발 먼저 기울이세요.",
    length: 210,
    speed: 4.7,
    stability: 1.55,
    control: 3.05,
    damping: 0.76,
    biasAmp: 0.36,
    biasFreq: 0.105,
    biasPhase: 1.2,
    gustStart: 26,
    gustGap: 19,
    gustMin: 0.62,
    gustMax: 0.86,
    gustLen: 6.4,
    pouchCount: 9,
    pouchGoal: 6,
    fanCount: 3,
    seed: 303,
    theme: "zelkova",
    hints: [
      { at: 3, text: "줄의 쏠림이 빠르게 바뀌어요. 기울기 미터를 봐요" },
      { at: 100, text: "부채는 아끼지 말고 위험할 때 바로 쓰세요!" },
    ],
  },
  {
    id: "river-ferry",
    name: "강나루 바람길",
    subtitle: "강바람이 세차게 부는 곳",
    desc: "강에서 올라온 돌풍이 길게 밀려와요. 돌풍이 시작되기 전에 반대쪽으로 몸을 실어 두세요.",
    length: 240,
    speed: 4.9,
    stability: 1.65,
    control: 3.0,
    damping: 0.75,
    biasAmp: 0.4,
    biasFreq: 0.08,
    biasPhase: 2.1,
    gustStart: 28,
    gustGap: 17,
    gustMin: 0.72,
    gustMax: 1.0,
    gustLen: 7.0,
    pouchCount: 10,
    pouchGoal: 6,
    fanCount: 4,
    seed: 404,
    theme: "river",
    hints: [
      { at: 3, text: "강바람이 길게 불어요. 예고 화살표를 보고 미리 버텨요" },
    ],
  },
  {
    id: "fullmoon-festival",
    name: "보름달 축제",
    subtitle: "하늘 끝까지 이어지는 마지막 줄",
    desc: "보름달이 뜬 축제의 밤. 모든 바람과 흔들림을 이겨 내고 마지막 줄을 완주하세요!",
    length: 280,
    speed: 5.2,
    stability: 1.75,
    control: 2.95,
    damping: 0.74,
    biasAmp: 0.44,
    biasFreq: 0.115,
    biasPhase: 0.8,
    gustStart: 26,
    gustGap: 16,
    gustMin: 0.78,
    gustMax: 1.08,
    gustLen: 7.2,
    pouchCount: 11,
    pouchGoal: 7,
    fanCount: 4,
    seed: 505,
    theme: "fullmoon",
    hints: [
      { at: 3, text: "마지막 무대! 돌풍과 쏠림이 가장 거세요. 부채질을 아껴 써요" },
      { at: 140, text: "절반을 넘었어요. 호흡을 고르고 끝까지!" },
    ],
  },
];

export const TITLES = [
  { min: 0, name: "줄 위의 새내기", ribbon: ["#ffd166", "#ff9a6b"], desc: "첫걸음을 떼는 새내기 광대" },
  { min: 3, name: "마당 광대", ribbon: ["#ffb347", "#ff7a59"], desc: "마당을 누비는 광대" },
  { min: 6, name: "장터 명인", ribbon: ["#ffd166", "#3bb3a1"], desc: "장터가 들썩이는 명인" },
  { min: 10, name: "어름산이", ribbon: ["#8fd6ff", "#ffd166"], desc: "줄 위를 자유롭게 걷는 어름산이" },
  { min: 15, name: "하늘을 걷는 자", ribbon: ["#fff0b8", "#ff9a6b"], desc: "열다섯 별을 모두 모은 전설" },
];

export function titleForStars(stars) {
  let tier = TITLES[0];
  for (const t of TITLES) if (stars >= t.min) tier = t;
  return tier;
}

export function starsForRun(run) {
  if (!run) return 0;
  return run.stars || 0;
}

/** 무대 해금: 1번 무대는 항상, 이후는 이전 무대를 클리어해야 열림 */
export function isStageUnlocked(save, idx) {
  if (idx === 0) return true;
  if (idx < 0 || idx >= STAGES.length) return false;
  const prev = STAGES[idx - 1];
  return !!(save && save.stages && save.stages[prev.id] && save.stages[prev.id].cleared);
}

export function totalStarsFromSave(save) {
  let n = 0;
  for (const st of STAGES) {
    const r = save && save.stages && save.stages[st.id];
    if (r && r.cleared) n += Math.max(0, Math.min(3, r.bestStars || 0));
  }
  return n;
}

export const MAX_STARS = STAGES.length * 3;

export const STAGE_THEMES = {
  village: {
    label: "노을 진 마을 입구",
    skyTop: "#5f8fd9",
    skyMid: "#ffbe8a",
    skyLow: "#ffe2ad",
    sun: "#fff1c4",
    sunGlow: "rgba(255, 224, 152, 0.55)",
    farHill: "#b9a1c9",
    midHill: "#8f97b8",
    nearHill: "#6a8a86",
    roof: "#3f4e6e",
    wood: "#8a5a44",
    ground: "#e5b77c",
    lantern: ["#ff7a59", "#ffd166", "#3bb3a1", "#ff9fc0"],
    accent: "#ff8a5c",
    crowd: ["#e85d4a", "#3b7fc4", "#f2b53a", "#2f9d8b", "#8e6ad6"],
    weather: "clouds",
  },
  market: {
    label: "황금빛 장터",
    skyTop: "#4a8ccf",
    skyMid: "#ffd08a",
    skyLow: "#ffeec2",
    sun: "#fff6d8",
    sunGlow: "rgba(255, 235, 170, 0.6)",
    farHill: "#d7a98c",
    midHill: "#c48874",
    nearHill: "#9b7a68",
    roof: "#5c4a63",
    wood: "#8f5b3a",
    ground: "#deb06a",
    lantern: ["#ff6b4a", "#ffd166", "#4bb9d6", "#ffe08a"],
    accent: "#f26b4e",
    crowd: ["#d95d45", "#2f86c9", "#f0b93d", "#38a88f", "#a76bd8"],
    weather: "kites",
  },
  zelkova: {
    label: "초록 그늘 광장",
    skyTop: "#69b7d8",
    skyMid: "#c9ecd8",
    skyLow: "#fff3c9",
    sun: "#fffbe6",
    sunGlow: "rgba(255, 250, 210, 0.55)",
    farHill: "#8fc7a7",
    midHill: "#5ea983",
    nearHill: "#3f8a6c",
    roof: "#42566e",
    wood: "#7a563f",
    ground: "#c8d68a",
    lantern: ["#ff8a5c", "#ffd166", "#59c7b3", "#ffb3c7"],
    accent: "#35a37d",
    crowd: ["#e0694e", "#377fbf", "#edb63c", "#35a58d", "#8b6bd8"],
    weather: "leaves",
  },
  river: {
    label: "강바람 부는 나루",
    skyTop: "#4867a8",
    skyMid: "#f39a86",
    skyLow: "#ffd7a1",
    sun: "#fff0cf",
    sunGlow: "rgba(255, 200, 150, 0.5)",
    farHill: "#6f7fae",
    midHill: "#5b7899",
    nearHill: "#3f7a83",
    roof: "#374a6c",
    wood: "#7d5642",
    ground: "#9fd0cf",
    lantern: ["#ff7f63", "#ffd166", "#6fc7e8", "#ffb3d1"],
    accent: "#4aa9c9",
    crowd: ["#db614c", "#3478b8", "#eeb440", "#37a593", "#8b6ad4"],
    weather: "wind",
  },
  fullmoon: {
    label: "보름달 축제의 밤",
    skyTop: "#27275c",
    skyMid: "#6e4f8e",
    skyLow: "#f2a26f",
    sun: "#fff3c9",
    sunGlow: "rgba(255, 224, 150, 0.5)",
    farHill: "#4b427a",
    midHill: "#3a396a",
    nearHill: "#2b355a",
    roof: "#20294a",
    wood: "#5c4038",
    ground: "#7c6a8f",
    lantern: ["#ff885c", "#ffd166", "#69d3c1", "#ffa8cf"],
    accent: "#ffd166",
    crowd: ["#e0604d", "#3d7fc7", "#f3bb43", "#3aab95", "#9a76e0"],
    weather: "fireworks",
  },
};
