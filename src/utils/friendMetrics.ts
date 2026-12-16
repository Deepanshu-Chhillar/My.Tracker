import {
  FriendLearningCategory,
  FriendRoadmap,
  FriendWorkspaceState,
  RoadmapPhase,
  RoadmapTopic,
} from '../types';
import { addDays, getStartOfWeek, getTodayStr } from './date';
import { getOverallRoadmapStats, getPhaseStats } from './metrics';

export { getPhaseStats, getOverallRoadmapStats };

export function getFriendActiveRoadmap(state: FriendWorkspaceState): FriendRoadmap {
  return (
    state.roadmaps.find((r) => r.id === state.activeRoadmapId) ??
    state.roadmaps[0]
  );
}

export function getFriendAllRoadmapsStats(roadmaps: FriendRoadmap[]) {
  const allPhases = roadmaps.flatMap((r) => r.phases);
  const overall = getOverallRoadmapStats(allPhases);
  return {
    ...overall,
    roadmapCount: roadmaps.length,
    phaseCount: allPhases.length,
    completedRoadmaps: roadmaps.filter((r) => {
      const st = getOverallRoadmapStats(r.phases);
      return st.total > 0 && st.completed === st.total;
    }).length,
  };
}

export function getFriendCurrentPhase(roadmap?: FriendRoadmap): RoadmapPhase | undefined {
  if (!roadmap || roadmap.phases.length === 0) return undefined;
  if (roadmap.pinnedPhaseId) {
    const pinned = roadmap.phases.find((p) => p.id === roadmap.pinnedPhaseId);
    if (pinned) return pinned;
  }
  return (
    roadmap.phases.find((p) => p.topics.some((t) => t.status !== 'Completed')) ??
    roadmap.phases[roadmap.phases.length - 1]
  );
}

export function getFriendNextRecommendedTopic(
  roadmaps: FriendRoadmap[],
  activeRoadmapId?: string,
): { roadmap: FriendRoadmap; phase: RoadmapPhase; topic: RoadmapTopic } | null {
  const ordered = activeRoadmapId
    ? [
        ...roadmaps.filter((r) => r.id === activeRoadmapId),
        ...roadmaps.filter((r) => r.id !== activeRoadmapId),
      ]
    : roadmaps;

  for (const roadmap of ordered) {
    const completedIds = new Set(
      roadmap.phases.flatMap((p) => p.topics).filter((t) => t.status === 'Completed').map((t) => t.id),
    );
    for (const phase of roadmap.phases) {
      const active = phase.topics.find((t) => t.status === 'Learning' || t.status === 'Practising');
      if (active) return { roadmap, phase, topic: active };
    }
    for (const phase of roadmap.phases) {
      const ready = phase.topics.find(
        (t) => t.status !== 'Completed' && t.prerequisites.every((pr) => completedIds.has(pr)),
      );
      if (ready) return { roadmap, phase, topic: ready };
    }
    for (const phase of roadmap.phases) {
      const first = phase.topics.find((t) => t.status !== 'Completed');
      if (first) return { roadmap, phase, topic: first };
    }
  }
  return null;
}

export function getFriendMinutesByDate(state: FriendWorkspaceState): Map<string, number> {
  const map = new Map<string, number>();
  const add = (date: string, mins: number) => {
    if (!date || mins <= 0) return;
    map.set(date, (map.get(date) ?? 0) + mins);
  };

  for (const log of state.studyLogs) {
    add(log.date, log.durationMinutes);
  }
  for (const ev of state.calendarEvents) {
    if (ev.completed && (ev.kind === 'Study Session' || ev.kind === 'Project Session')) {
      add(ev.date, ev.durationMinutes);
    }
  }
  for (const plan of Object.values(state.dailyPlans)) {
    for (const task of plan.tasks) {
      if (task.actualMinutes > 0) {
        add(plan.date, task.actualMinutes);
      } else if (task.completed && task.estimatedMinutes > 0) {
        add(plan.date, task.estimatedMinutes);
      }
    }
  }
  return map;
}

export function getFriendWeeklyStudyHours(
  state: FriendWorkspaceState,
  refDate = getTodayStr(),
): number {
  const weekStart = getStartOfWeek(refDate);
  const weekEnd = addDays(weekStart, 6);
  const byDate = getFriendMinutesByDate(state);
  let totalMins = 0;
  for (const [date, mins] of byDate.entries()) {
    if (date >= weekStart && date <= weekEnd) {
      totalMins += mins;
    }
  }
  return Number((totalMins / 60).toFixed(1));
}

export function getFriendActiveDatesSet(state: FriendWorkspaceState): Set<string> {
  const active = new Set<string>();
  const minsByDate = getFriendMinutesByDate(state);
  for (const [d, m] of minsByDate.entries()) {
    if (m > 0) active.add(d);
  }
  for (const roadmap of state.roadmaps) {
    for (const p of roadmap.phases) {
      for (const t of p.topics) {
        if (t.completedAt) active.add(t.completedAt.slice(0, 10));
      }
    }
  }
  for (const proj of state.projects) {
    if (proj.completedAt) active.add(proj.completedAt.slice(0, 10));
  }
  for (const plan of Object.values(state.dailyPlans)) {
    if (plan.tasks.some((t) => t.completed)) active.add(plan.date);
  }
  return active;
}

export function getFriendCurrentStreak(
  state: FriendWorkspaceState,
  today = getTodayStr(),
): number {
  const active = getFriendActiveDatesSet(state);
  if (active.size === 0) return 0;

  let cursor = active.has(today) ? today : addDays(today, -1);
  if (!active.has(cursor)) return 0;

  let streak = 0;
  while (active.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function getFriendProjectStats(state: FriendWorkspaceState) {
  const projects = state.projects;
  const completed = projects.filter((p) => p.status === 'Completed').length;
  const inProgress = projects.filter((p) => p.status === 'In Progress').length;
  const totalDeliverables = projects.reduce((acc, p) => acc + p.deliverables.length, 0);
  const completedDeliverables = projects.reduce(
    (acc, p) => acc + p.deliverables.filter((d) => d.completed).length,
    0,
  );
  return {
    total: projects.length,
    completed,
    inProgress,
    pct: projects.length > 0 ? Math.round((completed / projects.length) * 100) : 0,
    totalDeliverables,
    completedDeliverables,
  };
}

export function getFriendResourceStats(state: FriendWorkspaceState) {
  const total = state.resources.length;
  const completed = state.resources.filter((r) => r.completed).length;
  const bookmarked = state.resources.filter((r) => r.bookmarked).length;
  return { total, completed, bookmarked };
}

export const FRIEND_CATEGORY_COLORS: Record<
  FriendLearningCategory,
  { badge: string; dot: string; border: string; hex: string }
> = {
  Java: {
    badge: 'bg-[#60b0d6]/12 text-[#60b0d6] border-[#60b0d6]/30',
    dot: 'bg-[#60b0d6]',
    border: 'border-l-[#60b0d6]',
    hex: '#60b0d6',
  },
  'Spring Boot': {
    badge: 'bg-emerald-400/12 text-emerald-300 border-emerald-400/30',
    dot: 'bg-emerald-400',
    border: 'border-l-emerald-400',
    hex: '#34d399',
  },
  'AWS & Cloud': {
    badge: 'bg-amber-400/12 text-amber-300 border-amber-400/30',
    dot: 'bg-amber-400',
    border: 'border-l-amber-400',
    hex: '#fbbf24',
  },
  DevOps: {
    badge: 'bg-violet-400/12 text-violet-300 border-violet-400/30',
    dot: 'bg-violet-400',
    border: 'border-l-violet-400',
    hex: '#a78bfa',
  },
  'Linux & Networking': {
    badge: 'bg-cyan-400/12 text-cyan-300 border-cyan-400/30',
    dot: 'bg-cyan-400',
    border: 'border-l-cyan-400',
    hex: '#22d3ee',
  },
  Project: {
    badge: 'bg-[#c8ff4d]/12 text-[#c8ff4d] border-[#c8ff4d]/30',
    dot: 'bg-[#c8ff4d]',
    border: 'border-l-[#c8ff4d]',
    hex: '#c8ff4d',
  },
};

