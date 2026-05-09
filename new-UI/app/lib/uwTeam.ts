"use client";

import type { Application } from "./applicationsStore";

export type UwTeamMember = {
  id: string;
  name: string;
  role: "Senior" | "Associate" | "Analyst";
  expertise: ("term" | "health" | "elite" | "senior" | "critical")[];
  skillScore: number;
};

export const UW_TEAM: UwTeamMember[] = [
  { id: "uw-priya", name: "Priya Nair", role: "Senior", expertise: ["elite", "term", "health"], skillScore: 92 },
  { id: "uw-rahul", name: "Rahul Kumar", role: "Senior", expertise: ["term", "critical", "senior"], skillScore: 89 },
  { id: "uw-anjali", name: "Anjali Desai", role: "Associate", expertise: ["health", "term"], skillScore: 78 },
  { id: "uw-vikas", name: "Vikas Rao", role: "Associate", expertise: ["senior", "health"], skillScore: 72 },
  { id: "uw-manish", name: "Manish Shah", role: "Analyst", expertise: ["term", "health"], skillScore: 65 },
];

// Stable non-crypto hash
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

export function planExpertise(planName: string): UwTeamMember["expertise"][number] {
  const p = (planName ?? "").toLowerCase();
  if (p.includes("elite")) return "elite";
  if (p.includes("critical")) return "critical";
  if (p.includes("senior")) return "senior";
  if (p.includes("health")) return "health";
  return "term";
}

export function assignedUw(a: Application): UwTeamMember {
  // Respect prior UW actions recorded on the case first
  const prior = a.decidedBy && UW_TEAM.find((t) => t.name === a.decidedBy);
  if (prior) return prior;
  const lastStage = [...(a.stageHistory ?? [])].reverse().find((s) => s.stage === "uw_review");
  if (lastStage?.by && lastStage.by !== "Ops" && lastStage.by !== "Medical" && lastStage.by !== "Medical Reviewer") {
    const match = UW_TEAM.find((t) => t.name === lastStage.by);
    if (match) return match;
  }
  // Otherwise deterministic hash
  const idx = hash(a.id) % UW_TEAM.length;
  return UW_TEAM[idx];
}

export function bestSuggestedUw(a: Application, workload: Record<string, number>): UwTeamMember {
  const needed = planExpertise(a.plan?.name ?? "");
  const risk = a.riskScore ?? 0;
  // Senior for high-risk or elite plans
  const candidates = UW_TEAM.filter((t) => {
    if (risk >= 70 && t.role === "Analyst") return false;
    return t.expertise.includes(needed) || t.role === "Senior";
  });
  const pool = candidates.length ? candidates : UW_TEAM;
  return [...pool].sort((a1, b1) => {
    const load = (workload[a1.id] ?? 0) - (workload[b1.id] ?? 0);
    if (load !== 0) return load;
    return b1.skillScore - a1.skillScore;
  })[0];
}

export function uwIdOf(a: Application): string {
  return assignedUw(a).id;
}
