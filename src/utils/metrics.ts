import {
  AppState,
  LearningCategory,
  RoadmapPhase,
  RoadmapTopic,
  SopyMilestone,
  SopyTask,
} from '../types';
import { addDays, getStartOfWeek, getTodayStr } from './date';

export function isTopicInProgress(t: RoadmapTopic): boolean {
  return t.status === 'In Progress' || t.status === 'Learning' || t.status === 'Practising';
}

export function getPhaseStats(phase: RoadmapPhase) {
  const total = phase.topics.length;
  const completed = phase.topics.filter((t) => t.status === 'Completed').length;
  const skipped = phase.topics.filter((t) => t.status === 'Skipped').length;
  const inProgress = phase.topics.filter(isTopicInProgress).length;
  const learning = phase.topics.filter(
    (t) => t.status === 'Learning' || t.status === 'In Progress',
  ).length;
  const practising = phase.topics.filter((t) => t.status === 'Practising').length;

  const coreTopics = phase.topics.filter((t) => (t.tier ?? 'Core') === 'Core');
  const optionalTopics = phase.topics.filter((t) => (t.tier ?? 'Core') === 'Optional');
  const coreTotal = coreTopics.length;
  const coreCompleted = coreTopics.filter((t) => t.status === 'Completed').length;
  const optionalTotal = optionalTopics.length;
  const optionalCompleted = optionalTopics.filter((t) => t.status === 'Completed').length;

  const totalHours = phase.topics.reduce((acc, t) => acc + t.estimatedHours, 0);
  const completedHours = phase.topics
    .filter((t) => t.status === 'Completed')
    .reduce((acc, t) => acc + t.estimatedHours, 0);
  const skippedHours = phase.topics
    .filter((t) => t.status === 'Skipped')
    .reduce((acc, t) => acc + t.estimatedHours, 0);
  const remainingHours = Math.max(0, totalHours - completedHours - skippedHours);

  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const corePct = coreTotal > 0 ? Math.round((coreCompleted / coreTotal) * 100) : pct;

  return {
    total,
    completed,
    skipped,
    inProgress,
    learning,
    practising,
    coreTotal,
    coreCompleted,
    optionalTotal,
    optionalCompleted,
    totalHours,
    completedHours,
    skippedHours,
    remainingHours,
    pct,
    corePct,
  };
}

export function getOverallRoadmapStats(phases: RoadmapPhase[]) {
  const allTopics = phases.flatMap((p) => p.topics);
  const total = allTopics.length;
  const completed = allTopics.filter((t) => t.status === 'Completed').length;
  const skipped = allTopics.filter((t) => t.status === 'Skipped').length;
  const inProgress = allTopics.filter(isTopicInProgress).length;

  const coreTopics = allTopics.filter((t) => (t.tier ?? 'Core') === 'Core');
  const coreTotal = coreTopics.length;
  const coreCompleted = coreTopics.filter((t) => t.status === 'Completed').length;

  const totalHours = allTopics.reduce((acc, t) => acc + t.estimatedHours, 0);
  const completedHours = allTopics
    .filter((t) => t.status === 'Completed')
    .reduce((acc, t) => acc + t.estimatedHours, 0);
  const skippedHours = allTopics
    .filter((t) => t.status === 'Skipped')
    .reduce((acc, t) => acc + t.estimatedHours, 0);
  const remainingHours = Math.max(0, totalHours - completedHours - skippedHours);

  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const corePct = coreTotal > 0 ? Math.round((coreCompleted / coreTotal) * 100) : pct;

  return {
    total,
    completed,
    skipped,
    inProgress,
    coreTotal,
    coreCompleted,
    totalHours,
    completedHours,
    skippedHours,
    remainingHours,
    pct,
    corePct,
  };
}

export function getCurrentPhase(state: AppState): RoadmapPhase | undefined {
  if (state.profile.pinnedPhaseId) {
    const pinned = state.phases.find((p) => p.id === state.profile.pinnedPhaseId);
    if (pinned) return pinned;
  }
  return (
    state.phases.find(
      (p) =>
        p.id !== 'phase-legacy' &&
        p.topics.some((t) => t.status !== 'Completed' && t.status !== 'Skipped'),
    ) ??
    state.phases.find((p) => p.id !== 'phase-legacy') ??
    state.phases[state.phases.length - 1]
  );
}

export function getNextRecommendedTopic(
  phases: RoadmapPhase[],
  lastActiveTopicId?: string,
): { phase: RoadmapPhase; topic: RoadmapTopic } | null {
  const orderedPhases = phases.filter((p) => p.id !== 'phase-legacy');
  const completedIds = new Set(
    phases
      .flatMap((p) => p.topics)
      .filter((t) => t.status === 'Completed')
      .map((t) => t.id),
  );

  // 1. Resume last active topic if still incomplete & unskipped
  if (lastActiveTopicId) {
    for (const phase of orderedPhases) {
      const match = phase.topics.find(
        (t) => t.id === lastActiveTopicId && t.status !== 'Completed' && t.status !== 'Skipped',
      );
      if (match) return { phase, topic: match };
    }
  }

  // 2. Prioritize something already in progress
  for (const phase of orderedPhases) {
    const active = phase.topics.find(isTopicInProgress);
    if (active) return { phase, topic: active };
  }

  // 3. Pick first ready incomplete Core topic whose prerequisites are satisfied (Completed or Skipped)
  const satisfiedIds = new Set(
    phases
      .flatMap((p) => p.topics)
      .filter((t) => t.status === 'Completed' || t.status === 'Skipped')
      .map((t) => t.id),
  );

  for (const phase of orderedPhases) {
    const readyCore = phase.topics.find(
      (t) =>
        (t.tier ?? 'Core') === 'Core' &&
        t.status !== 'Completed' &&
        t.status !== 'Skipped' &&
        t.prerequisites.every((pr) => satisfiedIds.has(pr) || completedIds.has(pr)),
    );
    if (readyCore) return { phase, topic: readyCore };
  }

  // 4. Fallback: first incomplete & unskipped topic anywhere in canonical phases
  for (const phase of orderedPhases) {
    const first = phase.topics.find((t) => t.status !== 'Completed' && t.status !== 'Skipped');
    if (first) return { phase, topic: first };
  }

  // 5. Fallback including legacy phase if any incomplete item remains
  for (const phase of phases) {
    const first = phase.topics.find((t) => t.status !== 'Completed' && t.status !== 'Skipped');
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
    if (
      ev.completed &&
      (ev.kind === 'Study Session' || ev.kind === 'DSA Practice' || ev.kind === 'SoPY Session')
    ) {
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

export function getDsaStats(state: AppState, today = getTodayStr()) {
  const problems = state.dsaProblems;
  const solved = problems.filter((p) => p.status === 'Solved');
  const weekStart = getStartOfWeek(today);
  const weekEnd = addDays(weekStart, 6);
  const solvedThisWeek = solved.filter(
    (p) => p.dateSolved && p.dateSolved >= weekStart && p.dateSolved <= weekEnd,
  ).length;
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
    weeklyTarget: state.profile.dsaWeeklyTarget ?? 4,
    solvedThisWeek,
    solvedCount: solved.length,
    attemptedCount: problems.filter((p) => p.status === 'Attempted').length,
    revisionCount: revisionDue.length,
    byDifficulty,
  };
}

export function getSopyMilestoneReadiness(state: AppState, milestone: SopyMilestone) {
  const mTasks = state.sopyTasks.filter((t) => t.milestoneId === milestone.id);
  const doneTasks = mTasks.filter((t) => t.column === 'Completed').length;
  const checklistTotal = milestone.checklist.length;
  const checklistDone = milestone.checklist.filter((c) => c.completed).length;

  const taskStatusMap = new Map(state.sopyTasks.map((t) => [t.id, t]));
  const topicMap = new Map<string, RoadmapTopic>();
  for (const p of state.phases) {
    for (const t of p.topics) topicMap.set(t.id, t);
  }

  // Linked learning topics come from task.linkedTopicIds + relatedPhaseId
  const linkedTopicSet = new Set<string>();
  for (const t of mTasks) {
    for (const tid of t.linkedTopicIds ?? []) linkedTopicSet.add(tid);
  }
  const linkedTopics = Array.from(linkedTopicSet)
    .map((id) => topicMap.get(id))
    .filter((t): t is RoadmapTopic => Boolean(t));
  const learningTopicsDone = linkedTopics.filter((t) => t.status === 'Completed').length;

  const unmetPrereqMilestones = milestone.prerequisites.filter((code) => {
    const pre = state.sopyMilestones.find((m) => m.code === code);
    if (!pre) return false;
    const preTasks = state.sopyTasks.filter((t) => t.milestoneId === pre.id);
    const preChecksDone = pre.checklist.length > 0 && pre.checklist.every((c) => c.completed);
    const preTasksDone = preTasks.length === 0 || preTasks.every((t) => t.column === 'Completed');
    return !(preChecksDone && preTasksDone);
  });

  const blockingTaskIds = new Set<string>();
  for (const t of mTasks) {
    if (t.column === 'Completed') continue;
    for (const depId of t.dependencies ?? []) {
      const dep = taskStatusMap.get(depId);
      if (dep && dep.column !== 'Completed') blockingTaskIds.add(depId);
    }
  }

  // Engineering checklist AND all milestone issues must be complete — learning alone never marks milestone complete
  const isCompleted =
    checklistTotal > 0 &&
    checklistDone === checklistTotal &&
    (mTasks.length === 0 || doneTasks === mTasks.length);

  return {
    milestoneId: milestone.id,
    issuesTotal: mTasks.length,
    issuesDone: doneTasks,
    checklistTotal,
    checklistDone,
    learningTopicsTotal: linkedTopics.length,
    learningTopicsDone,
    unmetPrereqMilestones,
    blockingTaskCount: blockingTaskIds.size,
    isCompleted,
  };
}

export function getSopyNextAction(state: AppState): {
  task: SopyTask;
  milestone: SopyMilestone | undefined;
  reason: string;
} | null {
  const candidates = state.sopyTasks.filter((t) => t.column !== 'Completed');
  if (candidates.length === 0) return null;

  const taskMap = new Map(state.sopyTasks.map((t) => [t.id, t]));
  const topicMap = new Map<string, RoadmapTopic>();
  for (const p of state.phases) {
    for (const t of p.topics) topicMap.set(t.id, t);
  }
  const sopyStats = getSopyStats(state);
  const activeMsId = sopyStats.activeMilestone?.id;

  const milestoneOrder = new Map(state.sopyMilestones.map((m, i) => [m.id, i]));
  const colRank: Record<SopyTask['column'], number> = {
    'In Progress': 4,
    Testing: 3,
    'To Do': 2,
    Backlog: 1,
    Completed: 0,
  };
  const prioRank: Record<SopyTask['priority'], number> = {
    Essential: 3,
    Important: 2,
    Advanced: 1,
  };

  const scored = candidates.map((t) => {
    const deps = t.dependencies ?? [];
    const depsClear = deps.every((did) => taskMap.get(did)?.column === 'Completed');
    const linkedTopics = (t.linkedTopicIds ?? [])
      .map((id) => topicMap.get(id))
      .filter((top): top is RoadmapTopic => Boolean(top));
    const readyTopics = linkedTopics.filter(
      (top) => top.status === 'Completed' || top.status === 'In Progress' || top.status === 'Learning',
    ).length;

    const msIdx = milestoneOrder.get(t.milestoneId) ?? 99;
    const score =
      (depsClear ? 1000 : 0) +
      (t.milestoneId === activeMsId ? 300 : 0) +
      colRank[t.column] * 40 +
      prioRank[t.priority] * 15 +
      (linkedTopics.length > 0 && readyTopics > 0 ? 25 : 0) -
      msIdx * 10;

    return { task: t, depsClear, linkedTopics, readyTopics, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  const ms = state.sopyMilestones.find((m) => m.id === best.task.milestoneId);

  const reasons: string[] = [];
  if (ms) reasons.push(`active target ${ms.code}`);
  if (best.depsClear) reasons.push('all issue dependencies clear');
  else reasons.push('waiting on prerequisite issue');
  if (best.task.column === 'In Progress' || best.task.column === 'Testing') {
    reasons.push(`already in ${best.task.column}`);
  } else {
    reasons.push(`${best.task.priority} priority`);
  }
  if (best.linkedTopics.length > 0) {
    reasons.push(`${best.readyTopics}/${best.linkedTopics.length} linked learning topics started/done`);
  }

  return {
    task: best.task,
    milestone: ms,
    reason: reasons.join(' · '),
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

  const coreMilestones = milestones.filter((m) => !m.isOptionalForRelease);
  const coreCompletedMilestones = coreMilestones.filter((m) => {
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
    coreMilestonesTotal: coreMilestones.length,
    coreCompletedMilestones,
    activeMilestone,
    totalTasks: tasks.length,
    completedTasks,
    inProgressTasks: tasks.filter((t) => t.column === 'In Progress' || t.column === 'Testing').length,
  };
}

export function getWeeklyReview(state: AppState, today = getTodayStr()) {
  const weekStart = getStartOfWeek(today);
  const weekEnd = addDays(weekStart, 6);

  const topicsCompletedThisWeek: { phaseNumber: number; title: string }[] = [];
  for (const p of state.phases) {
    for (const t of p.topics) {
      const day = t.completedAt?.slice(0, 10);
      if (t.status === 'Completed' && day && day >= weekStart && day <= weekEnd) {
        topicsCompletedThisWeek.push({ phaseNumber: p.phaseNumber, title: t.title });
      }
    }
  }

  const issuesCompletedThisWeek = state.sopyTasks.filter((t) => {
    const day = t.completedAt?.slice(0, 10);
    return t.column === 'Completed' && day && day >= weekStart && day <= weekEnd;
  });

  const dsaSolvedThisWeek = state.dsaProblems.filter(
    (p) => p.status === 'Solved' && p.dateSolved && p.dateSolved >= weekStart && p.dateSolved <= weekEnd,
  );

  const trackedHours = getWeeklyStudyHours(state, today);

  const blockedIssues = state.sopyTasks.filter((t) => {
    if (t.column === 'Completed') return false;
    return (t.dependencies ?? []).some(
      (depId) => state.sopyTasks.find((x) => x.id === depId)?.column !== 'Completed',
    );
  });

  const nextRec = getNextRecommendedTopic(state.phases, state.profile.lastActiveTopicId);
  const nextSopy = getSopyNextAction(state);

  return {
    weekStart,
    weekEnd,
    topicsCompletedThisWeek,
    issuesCompletedThisWeek,
    dsaSolvedThisWeek,
    trackedHours,
    blockedIssues,
    nextRec,
    nextSopy,
  };
}

export const CATEGORY_COLORS: Record<
  LearningCategory,
  { badge: string; dot: string; border: string; hex: string }
> = {
  AI: {
    badge: 'bg-[#c8ff4d]/12 text-[#c8ff4d] border-[#c8ff4d]/30',
    dot: 'bg-[#c8ff4d]',
    border: 'border-l-[#c8ff4d]',
    hex: '#c8ff4d',
  },
  ML: {
    badge: 'bg-[#60b0d6]/12 text-[#60b0d6] border-[#60b0d6]/30',
    dot: 'bg-[#60b0d6]',
    border: 'border-l-[#60b0d6]',
    hex: '#60b0d6',
  },
  DSA: {
    badge: 'bg-[#8fc22f]/14 text-[#b4e84c] border-[#8fc22f]/35',
    dot: 'bg-[#8fc22f]',
    border: 'border-l-[#8fc22f]',
    hex: '#8fc22f',
  },
  Mathematics: {
    badge: 'bg-white/[0.06] text-[#eef1ea]/80 border-white/15',
    dot: 'bg-[#eef1ea]/75',
    border: 'border-l-[#eef1ea]/70',
    hex: '#eef1ea',
  },
  SoPY: {
    badge: 'bg-amber-400/12 text-amber-300 border-amber-400/30',
    dot: 'bg-amber-400',
    border: 'border-l-amber-400',
    hex: '#fbbf24',
  },
};
