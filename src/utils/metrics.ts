import { AppState, LearningCategory, RoadmapPhase, RoadmapTopic } from '../types';
import { addDays, getStartOfWeek, getTodayStr } from './date';

export function getPhaseStats(phase: RoadmapPhase) {
  const total = phase.topics.length;
  const completed = phase.topics.filter((t) => t.status === 'Completed').length;
  const learning = phase.topics.filter((t) => t.status === 'Learning').length;
  const practising = phase.topics.filter((t) => t.status === 'Practising').length;
  const totalHours = phase.topics.reduce((acc, t) => acc + t.estimatedHours, 0);
  const completedHours = phase.topics
    .filter((t) => t.status === 'Completed')
    .reduce((acc, t) => acc + t.estimatedHours, 0);
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, learning, practising, totalHours, completedHours, pct };
}

export function getOverallRoadmapStats(phases: RoadmapPhase[]) {
  const allTopics = phases.flatMap((p) => p.topics);
  const total = allTopics.length;
  const completed = allTopics.filter((t) => t.status === 'Completed').length;
  const inProgress = allTopics.filter((t) => t.status === 'Learning' || t.status === 'Practising').length;
  const totalHours = allTopics.reduce((acc, t) => acc + t.estimatedHours, 0);
  const completedHours = allTopics
    .filter((t) => t.status === 'Completed')
    .reduce((acc, t) => acc + t.estimatedHours, 0);
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, inProgress, totalHours, completedHours, pct };
}

export function getCurrentPhase(state: AppState): RoadmapPhase | undefined {
  if (state.profile.pinnedPhaseId) {
    const pinned = state.phases.find((p) => p.id === state.profile.pinnedPhaseId);
    if (pinned) return pinned;
  }
  return (
    state.phases.find((p) => p.topics.some((t) => t.status !== 'Completed')) ??
    state.phases[state.phases.length - 1]
  );
}

export function getNextRecommendedTopic(
  phases: RoadmapPhase[],
): { phase: RoadmapPhase; topic: RoadmapTopic } | null {
  const completedIds = new Set(
    phases.flatMap((p) => p.topics).filter((t) => t.status === 'Completed').map((t) => t.id),
  );

  // First prioritize something already in Learning / Practising
  for (const phase of phases) {
    const active = phase.topics.find((t) => t.status === 'Learning' || t.status === 'Practising');
    if (active) return { phase, topic: active };
  }

  // Next pick first incomplete topic whose prerequisites are satisfied
  for (const phase of phases) {
    const ready = phase.topics.find(
      (t) => t.status !== 'Completed' && t.prerequisites.every((pr) => completedIds.has(pr)),
    );
    if (ready) return { phase, topic: ready };
  }

  // Fallback: first incomplete topic anywhere
  for (const phase of phases) {
    const first = phase.topics.find((t) => t.status !== 'Completed');
    if (first) return { phase, topic: first };
  }
  return null;
}

export function getMinutesByDate(state: AppState): Map<string, number> {
  const map = new Map<string, number>();
  const add = (date: string, mins: number) => {
    if (!date || mins <= 0) return;
    map.set(date, (map.get(date) ?? 0) + mins);
  };

  for (const log of state.studyLogs) {
    add(log.date, log.durationMinutes);
  }
  for (const ev of state.calendarEvents) {
    if (ev.completed && (ev.kind === 'Study Session' || ev.kind === 'DSA Practice' || ev.kind === 'SoPY Session')) {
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

export function getWeeklyStudyHours(state: AppState, refDate = getTodayStr()): number {
  const weekStart = getStartOfWeek(refDate);
  const weekEnd = addDays(weekStart, 6);
  const byDate = getMinutesByDate(state);
  let totalMins = 0;
  for (const [date, mins] of byDate.entries()) {
    if (date >= weekStart && date <= weekEnd) {
      totalMins += mins;
    }
  }
  return Number((totalMins / 60).toFixed(1));
}

export function getActiveDatesSet(state: AppState): Set<string> {
  const active = new Set<string>();
  const minsByDate = getMinutesByDate(state);
  for (const [d, m] of minsByDate.entries()) {
    if (m > 0) active.add(d);
  }
  for (const p of state.phases) {
    for (const t of p.topics) {
      if (t.completedAt) active.add(t.completedAt.slice(0, 10));
    }
  }
  for (const prob of state.dsaProblems) {
    if (prob.dateSolved) active.add(prob.dateSolved);
  }
  for (const plan of Object.values(state.dailyPlans)) {
    if (plan.tasks.some((t) => t.completed)) active.add(plan.date);
  }
  return active;
}

export function getCurrentStreak(state: AppState, today = getTodayStr()): number {
  const active = getActiveDatesSet(state);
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

export function getDsaStats(state: AppState) {
  const problems = state.dsaProblems;
  const solved = problems.filter((p) => p.status === 'Solved');
  const today = getTodayStr();
  const revisionDue = problems.filter(
    (p) => p.status === 'Revisit' || (p.revisionDate && p.revisionDate <= today),
  );
  const byDifficulty = {
    Easy: {
      solved: solved.filter((p) => p.difficulty === 'Easy').length,
      total: problems.filter((p) => p.difficulty === 'Easy').length,
    },
    Medium: {
      solved: solved.filter((p) => p.difficulty === 'Medium').length,
      total: problems.filter((p) => p.difficulty === 'Medium').length,
    },
    Hard: {
      solved: solved.filter((p) => p.difficulty === 'Hard').length,
      total: problems.filter((p) => p.difficulty === 'Hard').length,
    },
  };
  return {
    total: problems.length,
    target: state.profile.dsaTargetCount,
    solvedCount: solved.length,
    attemptedCount: problems.filter((p) => p.status === 'Attempted').length,
    revisionCount: revisionDue.length,
    byDifficulty,
  };
}

export function getSopyStats(state: AppState) {
  const milestones = state.sopyMilestones;
  const tasks = state.sopyTasks;
  const completedMilestones = milestones.filter((m) => {
    const mTasks = tasks.filter((t) => t.milestoneId === m.id);
    const checklistDone = m.checklist.length > 0 && m.checklist.every((c) => c.completed);
    const tasksDone = mTasks.length === 0 || mTasks.every((t) => t.column === 'Completed');
    return checklistDone && tasksDone;
  }).length;

  const activeMilestone =
    milestones.find((m) => {
      const mTasks = tasks.filter((t) => t.milestoneId === m.id);
      const checklistDone = m.checklist.length > 0 && m.checklist.every((c) => c.completed);
      const tasksDone = mTasks.length === 0 || mTasks.every((t) => t.column === 'Completed');
      return !(checklistDone && tasksDone);
    }) ?? milestones[0];

  const completedTasks = tasks.filter((t) => t.column === 'Completed').length;
  return {
    totalMilestones: milestones.length,
    completedMilestones,
    activeMilestone,
    totalTasks: tasks.length,
    completedTasks,
    inProgressTasks: tasks.filter((t) => t.column === 'In Progress' || t.column === 'Testing').length,
  };
}

export const CATEGORY_COLORS: Record<
  LearningCategory,
  { badge: string; dot: string; border: string; hex: string }
> = {
  AI: {
    badge: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
    dot: 'bg-sky-400',
    border: 'border-l-sky-400',
    hex: '#38bdf8',
  },
  ML: {
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
    border: 'border-l-amber-400',
    hex: '#fbbf24',
  },
  DSA: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
    border: 'border-l-emerald-400',
    hex: '#34d399',
  },
  Mathematics: {
    badge: 'bg-zinc-500/15 text-zinc-200 border-zinc-400/30',
    dot: 'bg-zinc-300',
    border: 'border-l-zinc-300',
    hex: '#d4d4d8',
  },
  SoPY: {
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    dot: 'bg-rose-400',
    border: 'border-l-rose-400',
    hex: '#fb7185',
  },
};

