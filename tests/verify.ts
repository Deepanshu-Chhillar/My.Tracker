import test from 'node:test';
import assert from 'node:assert/strict';

import { INITIAL_PHASES, INITIAL_PORTFOLIO_READINESS } from '../src/data/roadmapData.ts';
import { INITIAL_MATH_TOPICS } from '../src/data/mathData.ts';
import { DSA_TOPICS, INITIAL_DSA_PROBLEMS } from '../src/data/dsaData.ts';
import { INITIAL_SOPY_MILESTONES, INITIAL_SOPY_TASKS, SOPY_COMPONENTS } from '../src/data/sopyData.ts';
import {
  FRIEND_ROADMAP_TEMPLATES,
  INITIAL_FRIEND_PROJECTS,
  INITIAL_FRIEND_RESOURCES,
  INITIAL_JAVA_CLOUD_PHASES,
  KUNAL_OOP_PLAYLIST_URL,
  TELUSKO_JAVA_PLAYLIST_URL,
  instantiateTemplateRoadmap,
} from '../src/data/friendCloudData.ts';
import {
  createInitialFriendState,
  createInitialState,
  migrateAndValidateFriendState,
  migrateAndValidateState,
} from '../src/store/storage.ts';
import {
  getCurrentStreak,
  getDsaStats,
  getNextRecommendedTopic,
  getOverallRoadmapStats,
  getPhaseStats,
  getSopyMilestoneReadiness,
  getSopyNextAction,
  getSopyStats,
  getWeeklyReview,
  getWeeklyStudyHours,
} from '../src/utils/metrics.ts';
import {
  getFriendAllRoadmapsStats,
  getFriendCurrentStreak,
  getFriendProjectStats,
  getFriendWeeklyStudyHours,
} from '../src/utils/friendMetrics.ts';
import { addDays, getTodayStr } from '../src/utils/date.ts';

test('Streamlined AI/ML Roadmap has Phases 0–8, valid prereqs/SoPY links, and zero pre-completed topics', () => {
  assert.equal(INITIAL_PHASES.length, 9);
  assert.equal(INITIAL_PHASES[0].id, 'phase-0');
  assert.equal(INITIAL_PHASES[0].phaseNumber, 0);
  assert.equal(INITIAL_PHASES[8].id, 'phase-8');
  assert.equal(INITIAL_PHASES[8].phaseNumber, 8);
  assert.equal(INITIAL_PORTFOLIO_READINESS.length, 9);

  const topicIds = new Set(INITIAL_PHASES.flatMap((p) => p.topics.map((t) => t.id)));
  const milestoneIds = new Set(INITIAL_SOPY_MILESTONES.map((m) => m.id));
  const taskIds = new Set(INITIAL_SOPY_TASKS.map((t) => t.id));

  for (const phase of INITIAL_PHASES) {
    for (const topic of phase.topics) {
      assert.equal(topic.status, 'Not Started');
      for (const prereq of topic.prerequisites) {
        assert.ok(topicIds.has(prereq), `Missing prerequisite ID ${prereq} in ${topic.id}`);
      }
      for (const msId of topic.linkedSopyMilestoneIds ?? []) {
        assert.ok(milestoneIds.has(msId), `Missing linked SoPY milestone ${msId} in ${topic.id}`);
      }
      for (const tid of topic.linkedSopyTaskIds ?? []) {
        assert.ok(taskIds.has(tid), `Missing linked SoPY task ${tid} in ${topic.id}`);
      }
    }
  }
});

test('Mathematics track covers 16 topics linked to valid Phase 0–8 targets', () => {
  assert.equal(INITIAL_MATH_TOPICS.length, 16);
  const phaseIds = new Set(INITIAL_PHASES.map((p) => p.id));
  const topicIds = new Set(INITIAL_PHASES.flatMap((p) => p.topics.map((t) => t.id)));
  for (const m of INITIAL_MATH_TOPICS) {
    assert.equal(m.status, 'Not Started');
    assert.ok(phaseIds.has(m.connectedPhaseId), `Invalid phase link ${m.connectedPhaseId}`);
    if (m.connectedTopicId) {
      assert.ok(topicIds.has(m.connectedTopicId), `Invalid topic link ${m.connectedTopicId}`);
    }
  }
});

test('DSA track covers all 17 Striver A2Z topics and 120-150 initial problems', () => {
  assert.equal(DSA_TOPICS.length, 17);
  assert.ok(INITIAL_DSA_PROBLEMS.length >= 120 && INITIAL_DSA_PROBLEMS.length <= 150);
  for (const t of DSA_TOPICS) {
    const count = INITIAL_DSA_PROBLEMS.filter((p) => p.topic === t).length;
    assert.ok(count > 0, `Topic ${t} has 0 problems`);
  }
  for (const p of INITIAL_DSA_PROBLEMS) {
    assert.equal(p.status, 'Todo');
  }
});

test('SoPY track preserves S0-S13 IDs, core components, readiness gates, and Next Action ordering', () => {
  assert.equal(SOPY_COMPONENTS.length, 9);
  assert.equal(INITIAL_SOPY_MILESTONES.length, 14);
  assert.equal(INITIAL_SOPY_MILESTONES[0].code, 'S0');
  assert.equal(INITIAL_SOPY_MILESTONES[13].code, 'S13');
  assert.equal(INITIAL_SOPY_MILESTONES[12].isOptionalForRelease, true);
  assert.equal(INITIAL_SOPY_MILESTONES[13].isOptionalForRelease, true);
  assert.ok(INITIAL_SOPY_TASKS.length >= 11);

  const state = createInitialState();
  // Marking learning topics complete must NEVER auto-complete S0 engineering milestone
  for (const t of state.phases[0].topics) {
    t.status = 'Completed';
  }
  const s0Readiness = getSopyMilestoneReadiness(state, state.sopyMilestones[0]);
  assert.equal(s0Readiness.isCompleted, false);

  const nextAct = getSopyNextAction(state);
  assert.ok(nextAct);
  assert.equal(nextAct.task.id, 'st-1');
  assert.ok(nextAct.reason.includes('all issue dependencies clear'));
});

test('Metrics derive strictly from saved state, count Skipped separately, and compute Weekly Review accurately', () => {
  const state = createInitialState();
  const initialOverall = getOverallRoadmapStats(state.phases);
  assert.equal(initialOverall.completed, 0);
  assert.equal(initialOverall.skipped, 0);
  assert.equal(initialOverall.pct, 0);
  assert.equal(getCurrentStreak(state), 0);
  assert.equal(getWeeklyStudyHours(state), 0);

  // Skip first Python topic (already known) & complete second without inflating completed count for Skipped
  state.phases[0].topics[0].status = 'Skipped';
  const targetTopic = state.phases[0].topics[1];
  targetTopic.status = 'Completed';
  targetTopic.completedAt = new Date().toISOString();

  const updatedOverall = getOverallRoadmapStats(state.phases);
  assert.equal(updatedOverall.completed, 1);
  assert.equal(updatedOverall.skipped, 1);
  assert.equal(getPhaseStats(state.phases[0]).completed, 1);
  assert.equal(getPhaseStats(state.phases[0]).skipped, 1);

  const nextRec = getNextRecommendedTopic(state.phases);
  assert.equal(nextRec?.topic.id, 'p0-oop-protocols');

  // Study logs & streak
  const today = getTodayStr();
  state.studyLogs.push({
    id: 'log-1',
    date: today,
    category: 'AI',
    durationMinutes: 90,
    title: 'Python Protocols practice',
    createdAt: new Date().toISOString(),
  });
  state.studyLogs.push({
    id: 'log-2',
    date: addDays(today, -1),
    category: 'DSA',
    durationMinutes: 60,
    title: 'Arrays problems',
    createdAt: new Date().toISOString(),
  });
  assert.equal(getCurrentStreak(state, today), 2);
  assert.ok(getWeeklyStudyHours(state, today) >= 1.5);

  // DSA stats & weekly pace
  state.dsaProblems[0].status = 'Solved';
  state.dsaProblems[0].dateSolved = today;
  const dsaStats = getDsaStats(state, today);
  assert.equal(dsaStats.solvedCount, 1);
  assert.equal(dsaStats.solvedThisWeek, 1);
  assert.equal(dsaStats.weeklyTarget, 4);

  const review = getWeeklyReview(state, today);
  assert.equal(review.topicsCompletedThisWeek.length, 1);
  assert.equal(review.dsaSolvedThisWeek.length, 1);
  assert.ok(review.trackedHours >= 1.5);
});

test('Non-destructive, idempotent v1 -> v2 migration preserves progress, custom topics, math & SoPY edits', () => {
  const legacyV1State = {
    schemaVersion: 1,
    lastUpdated: '2026-12-15T00:00:00.000Z',
    profile: {
      name: 'Personal Workspace',
      degree: 'B.Tech',
      primaryLanguage: 'Python',
      targetRole: 'AI Engineer',
      longTermSpecialization: 'Model Dev',
      hardware: { cpu: 'Ryzen', gpu: 'RTX 2050', ram: '8GB' },
      weeklyStudyGoalHours: 14,
      dsaTargetCount: 135,
      pinnedPhaseId: 'phase-2',
    },
    phases: [
      {
        id: 'phase-1',
        phaseNumber: 1,
        title: 'Python Engineering Foundations',
        subtitle: 'old',
        goal: 'old',
        technologies: [],
        practicalAssignment: 'old',
        milestoneTitle: 'old',
        completionCriteria: [],
        topics: [
          {
            id: 'p1-oop-classes',
            title: 'OOP and classes',
            module: 'Core',
            subtopics: [],
            status: 'Completed',
            priority: 'Essential',
            estimatedHours: 6,
            prerequisites: [],
            notes: 'Finished Protocol pattern notes',
            resources: [{ id: 'custom-r', title: 'My Blog', url: 'https://example.com/oop' }],
            practicalTask: 'task',
            completedAt: '2026-12-14T10:00:00.000Z',
          },
          {
            id: 'custom-user-topic',
            title: 'Custom Linux Kernel Trick',
            module: 'Custom',
            subtopics: [],
            status: 'Learning',
            priority: 'Important',
            estimatedHours: 3,
            prerequisites: [],
            notes: 'Keep this custom topic safe',
            resources: [],
            practicalTask: 'custom task',
          },
        ],
      },
      {
        id: 'phase-10',
        phaseNumber: 10,
        title: 'Advanced',
        subtitle: 'old',
        goal: 'old',
        technologies: [],
        practicalAssignment: 'old',
        milestoneTitle: 'old',
        completionCriteria: [],
        topics: [],
      },
    ],
    mathTopics: INITIAL_MATH_TOPICS.map((m) =>
      m.id === 'math-bayes' ? { ...m, status: 'Already Known' as const } : m,
    ),
    dsaProblems: createInitialState().dsaProblems,
    sopyMilestones: [
      {
        ...INITIAL_SOPY_MILESTONES[0],
        checklist: [
          { id: 's0-c1', text: 'Initialize SoPY repo with uv, Ruff, and pytest', completed: true },
          { id: 's0-c2', text: 'Define core interfaces/Protocols for Model, Tool, and State', completed: false },
          { id: 's0-c3', text: 'Create ARCHITECTURE.md documenting the 9 components', completed: false },
        ],
      },
    ],
    sopyTasks: [
      {
        ...INITIAL_SOPY_TASKS[0],
        column: 'In Progress' as const,
        notes: 'Started uv setup',
      },
      {
        id: 'st-custom-user',
        milestoneId: 's0',
        title: 'User custom SoPY issue',
        description: 'Preserve me',
        column: 'To Do' as const,
        priority: 'Important' as const,
        acceptanceCriteria: 'ok',
        notes: 'custom notes',
        createdAt: '2026-12-14T00:00:00.000Z',
        updatedAt: '2026-12-14T00:00:00.000Z',
      },
    ],
    calendarEvents: [],
    dailyPlans: {},
    studyLogs: [],
    resources: [],
  };

  const migrated = migrateAndValidateState(legacyV1State);
  assert.ok(migrated);
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.profile.pinnedPhaseId, 'phase-1');

  // Mapped Python OOP topic retained status, notes, and custom resource
  const mappedOop = migrated.phases[0].topics.find((t) => t.id === 'p0-oop-protocols');
  assert.equal(mappedOop?.status, 'Completed');
  assert.ok(mappedOop?.notes.includes('Finished Protocol pattern notes'));
  assert.ok(mappedOop?.resources.some((r) => r.url === 'https://example.com/oop'));

  // Ambiguous/custom progressed topic safely preserved in legacy archive
  const legacyPhase = migrated.phases.find((p) => p.id === 'phase-legacy');
  assert.ok(legacyPhase);
  const preservedCustom = legacyPhase.topics.find((t) => t.id === 'custom-user-topic');
  assert.equal(preservedCustom?.status, 'In Progress');
  assert.equal(preservedCustom?.notes, 'Keep this custom topic safe');

  // Synced math status propagated cleanly without resetting anything
  const p4Bayes = migrated.phases
    .find((p) => p.id === 'phase-4')
    ?.topics.find((t) => t.id === 'p4-bayes');
  assert.equal(p4Bayes?.status, 'Skipped');

  // SoPY checklist & custom tasks preserved
  assert.equal(migrated.sopyMilestones[0].checklist[0].completed, true);
  const preservedTask = migrated.sopyTasks.find((t) => t.id === 'st-1');
  assert.equal(preservedTask?.column, 'In Progress');
  assert.equal(preservedTask?.notes, 'Started uv setup');
  assert.ok(migrated.sopyTasks.some((t) => t.id === 'st-custom-user'));

  // Idempotence: running migrateAndValidateState a second time produces identical counts and leaves deletions untouched
  const roundTrip = migrateAndValidateState(JSON.parse(JSON.stringify(migrated)));
  assert.ok(roundTrip);
  assert.equal(roundTrip.phases.length, migrated.phases.length);
  assert.equal(roundTrip.sopyTasks.length, migrated.sopyTasks.length);
});

test('JSON backup validation preserves user edits and rejects invalid payloads', () => {
  const state = createInitialState();
  state.phases[0].topics[0].status = 'Completed';
  state.phases[0].topics[0].notes = 'Verified remaining Python stdlib';
  const roundTrip = JSON.parse(JSON.stringify(state));

  const restored = migrateAndValidateState(roundTrip);
  assert.ok(restored);
  assert.equal(restored.phases[0].topics[0].status, 'Completed');
  assert.equal(restored.phases[0].topics[0].notes, 'Verified remaining Python stdlib');

  assert.equal(migrateAndValidateState(null), null);
  assert.equal(migrateAndValidateState({ invalid: true }), null);
});

test('Friend Java-to-Cloud roadmap has 8 phases, verified links, 8 projects, and zero pre-completed items', () => {
  assert.equal(INITIAL_JAVA_CLOUD_PHASES.length, 8);
  assert.equal(INITIAL_FRIEND_PROJECTS.length, 8);
  assert.equal(INITIAL_JAVA_CLOUD_PHASES[0].title, 'Java Fundamentals');
  assert.equal(INITIAL_JAVA_CLOUD_PHASES[1].title, 'Object-Oriented Programming in Java');
  assert.equal(INITIAL_JAVA_CLOUD_PHASES[5].title, 'Cloud Computing Foundations');

  const topicIds = new Set(INITIAL_JAVA_CLOUD_PHASES.flatMap((p) => p.topics.map((t) => t.id)));
  for (const phase of INITIAL_JAVA_CLOUD_PHASES) {
    for (const topic of phase.topics) {
      assert.equal(topic.status, 'Not Started');
      for (const prereq of topic.prerequisites) {
        assert.ok(topicIds.has(prereq), `Missing prerequisite ID ${prereq} in ${topic.id}`);
      }
    }
  }

  const teluskoRes = INITIAL_FRIEND_RESOURCES.find((r) => r.url === TELUSKO_JAVA_PLAYLIST_URL);
  const kunalRes = INITIAL_FRIEND_RESOURCES.find((r) => r.url === KUNAL_OOP_PLAYLIST_URL);
  assert.ok(teluskoRes, 'Verified Telusko Java playlist should exist in initial resources');
  assert.ok(kunalRes, 'Verified Kunal Kushwaha OOP playlist should exist in initial resources');
  for (const res of INITIAL_FRIEND_RESOURCES) {
    assert.equal(res.completed, false);
  }
});

test('Strict workspace analytics isolation: My Workspace vs Friend Workspace never mix', () => {
  const myState = createInitialState();
  const friendState = createInitialFriendState();
  const today = getTodayStr();

  // Friend completes 10 Java topics and logs 4 study hours
  let completedCount = 0;
  for (const phase of friendState.roadmaps[0].phases) {
    for (const topic of phase.topics) {
      if (completedCount < 10) {
        topic.status = 'Completed';
        topic.completedAt = new Date().toISOString();
        completedCount += 1;
      }
    }
  }
  friendState.studyLogs.push({
    id: 'flog-1',
    date: today,
    category: 'Java',
    durationMinutes: 240,
    title: 'Telusko + Kunal OOP practice',
    createdAt: new Date().toISOString(),
  });
  friendState.projects[0].status = 'Completed';
  friendState.projects[0].completedAt = new Date().toISOString();

  // Verify Friend analytics reflect +10 topics & +4h, while My Workspace stays 0
  assert.equal(getFriendAllRoadmapsStats(friendState.roadmaps).completed, 10);
  assert.equal(getFriendWeeklyStudyHours(friendState, today), 4);
  assert.equal(getFriendCurrentStreak(friendState, today), 1);
  assert.equal(getFriendProjectStats(friendState).completed, 1);

  assert.equal(getOverallRoadmapStats(myState.phases).completed, 0);
  assert.equal(getWeeklyStudyHours(myState, today), 0);
  assert.equal(getCurrentStreak(myState, today), 0);

  // Now complete 5 AI topics & 3 study hours in My Workspace
  let aiDone = 0;
  for (const phase of myState.phases) {
    for (const topic of phase.topics) {
      if (aiDone < 5) {
        topic.status = 'Completed';
        topic.completedAt = new Date().toISOString();
        aiDone += 1;
      }
    }
  }
  myState.studyLogs.push({
    id: 'log-ai-1',
    date: today,
    category: 'AI',
    durationMinutes: 180,
    title: 'Python Engineering sprint',
    createdAt: new Date().toISOString(),
  });

  // Verify My Workspace updated independently and Friend analytics stayed unchanged at 10 & 4h
  assert.equal(getOverallRoadmapStats(myState.phases).completed, 5);
  assert.equal(getWeeklyStudyHours(myState, today), 3);
  assert.equal(getCurrentStreak(myState, today), 1);

  assert.equal(getFriendAllRoadmapsStats(friendState.roadmaps).completed, 10);
  assert.equal(getFriendWeeklyStudyHours(friendState, today), 4);
});

test('Friend Workspace supports adding future Cloud roadmaps with independent progress & valid persistence', () => {
  const friendState = createInitialFriendState();
  const awsTpl = FRIEND_ROADMAP_TEMPLATES.find((t) => t.key === 'aws-advanced');
  assert.ok(awsTpl);

  const awsRoadmap = instantiateTemplateRoadmap(awsTpl, 'roadmap-aws-adv');
  awsRoadmap.phases[0].topics[0].status = 'Completed';
  awsRoadmap.phases[0].topics[0].completedAt = new Date().toISOString();
  friendState.roadmaps.push(awsRoadmap);

  assert.equal(friendState.roadmaps.length, 2);
  assert.equal(getOverallRoadmapStats(friendState.roadmaps[0].phases).completed, 0);
  assert.equal(getOverallRoadmapStats(friendState.roadmaps[1].phases).completed, 1);
  assert.equal(getFriendAllRoadmapsStats(friendState.roadmaps).completed, 1);

  const roundTrip = JSON.parse(JSON.stringify(friendState));
  const restored = migrateAndValidateFriendState(roundTrip);
  assert.ok(restored);
  assert.equal(restored.roadmaps.length, 2);
  assert.equal(restored.roadmaps[1].phases[0].topics[0].status, 'Completed');
  assert.equal(migrateAndValidateFriendState(null), null);
});

