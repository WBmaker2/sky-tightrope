// 꾸미기 — 부채 스킨(능력치 영향 없음)과 해금 조건
import { totalStarsFromSave } from "./stages.js";

export const FAN_SKINS = [
  { id: "coral", name: "산호와 쪽빛", desc: "기본 부채. 산호빛과 쪽빛의 조화", left: "#ff8a5c", right: "#3bb3a1", accent: "#ffd166", sash: "#f26b4e", hatBand: "#f26b4e", pattern: "plain", unlock: { type: "default", value: 0, label: "기본" } },
  { id: "sunset", name: "노을 부채", desc: "노을 진 하늘을 닮은 주황·금빛 부채", left: "#ff6b4a", right: "#ffb347", accent: "#fff0b8", sash: "#ff8a5c", hatBand: "#ff8a5c", pattern: "stripes", unlock: { type: "stars", value: 3, label: "별 3개" } },
  { id: "dancheong", name: "단청 부채", desc: "단청 무늬를 닮은 청록·쪽빛 부채", left: "#2f9d8b", right: "#3d6fc9", accent: "#ffd166", sash: "#2f9d8b", hatBand: "#2f9d8b", pattern: "dancheong", unlock: { type: "achievements", value: 3, label: "업적 3개" } },
  { id: "moonlight", name: "달빛 부채", desc: "은은한 달빛과 보랏빛이 번지는 부채", left: "#8fb8ff", right: "#c2a6ff", accent: "#fff3c9", sash: "#6b7be0", hatBand: "#8fb8ff", pattern: "moon", unlock: { type: "stars", value: 10, label: "별 10개" } },
  { id: "feather", name: "깃털 부채", desc: "부드러운 깃털빛 부채. 긴 바람을 견딘 자의 것", left: "#f7e7c4", right: "#ffb3cf", accent: "#c96a3a", sash: "#d98b5f", hatBand: "#d98b5f", pattern: "feather", unlock: { type: "endless", value: 150, label: "끝없는 줄 150m" } },
  { id: "festival", name: "축제 부채", desc: "닷새 바람을 이어 간 축제의 분홍·금빛 부채", left: "#ff5f8f", right: "#ffd166", accent: "#fff8e1", sash: "#e04a7a", hatBand: "#e04a7a", pattern: "ribbon", unlock: { type: "streak", value: 5, label: "오늘의 바람 5일 연속" } },
  { id: "sky", name: "하늘 부채", desc: "열 가지 업적을 이룬 광대의 하늘빛 부채", left: "#6fd4ff", right: "#b7f0ff", accent: "#fff6d0", sash: "#7fd0ff", hatBand: "#5aa8e0", pattern: "stars", unlock: { type: "achievements", value: 10, label: "업적 10개" } },
];

export function skinById(id) {
  return FAN_SKINS.find((s) => s.id === id) || FAN_SKINS[0];
}

export function skinUnlocked(skin, save) {
  const u = skin.unlock || { type: "default", value: 0 };
  if (u.type === "default") return true;
  if (u.type === "stars") return totalStarsFromSave(save) >= u.value;
  if (u.type === "achievements") return Object.keys((save && save.achievements) || {}).length >= u.value;
  if (u.type === "endless") return !!save && !!save.bestEndless && (save.bestEndless.distance || 0) >= u.value;
  if (u.type === "streak") {
    const ds = save && save.stats && save.stats.dailyStreak;
    return !!ds && Math.max(ds.count || 0, ds.best || 0) >= u.value;
  }
  return false;
}
