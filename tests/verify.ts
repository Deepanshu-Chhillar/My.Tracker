import test from 'node:test';
import assert from 'node:assert/strict';

import { INITIAL_PHASES } from '../src/data/roadmapData.ts';
import { INITIAL_MATH_TOPICS } from '../src/data/mathData.ts';
import { DSA_TOPICS, INITIAL_DSA_PROBLEMS } from '../src/data/dsaData.ts';
import { INITIAL_SOPY_MILESTONES, INITIAL_SOPY_TASKS, SOPY_COMPONENTS } from '../src/data/sopyData.ts';
import { createInitialState, migrateAndValidateState } from '../src/store/storage.ts';
import {
  getCurrentStreak,
  getDsaStats,
  getNextRecommendedTopic,
  getOverallRoadmapStats,
  getPhaseStats,
  getSopyStats,
  getWeeklyStudyHours,
} from '../src/utils/metrics.ts';
import { addDays, getTodayStr } from '../src/utils/date.ts';

test('Roadmap has all 10 phases and zero pre-completed topics', () => {
  assert.equal(INITIAL_PHASES.length, 10);
  const phase7 = INITIAL_PHASES.find((p) => p.phaseNumber === 7);
  assert.ok(phase7);
  assert.equal(phase7.title, 'Inference Engineering and Model Optimization');
  assert.equal(phase7.topics.length, 22);

  const phase10 = INITIAL_PHASES.find((p) => p.phaseNumber === 10);
  assert.ok(phase10?.isOptionalForInitialJob);

  const topicIds = new Set(INITIAL_PHASES.flatMap((p) => p.topics.map((t) => t.id)));
  for (const phase of INITIAL_PHASES) {
    for (const topic of phase.topics) {
      assert.equal(topic.status, 'Not Started');
      for (const prereq of topic.prerequisites) {
        assert.ok(topicIds.has(prereq), `Missing prerequisite ID ${prereq} in ${topic.id}`);
      }
    }
  }
});

test('Mathematics track covers 16 topics linked to valid roadmap phases', () => {
  assert.equal(INITIAL_MATH_TOPICS.length, 16);
  const phaseIds = new Set(INITIAL_PHASES.map((p) => p.id));
  for (const m of INITIAL_MATH_TOPICS) {
    assert.equal(m.status, 'Not Started');
    assert.ok(phaseIds.has(m.connectedPhaseId), `Invalid phase link ${m.connectedPhaseId}`);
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

test('SoPY track has 9 core components and S0-S13 milestones', () => {
  assert.equal(SOPY_COMPONENTS.length, 9);
  assert.equal(INITIAL_SOPY_MILESTONES.length, 14);
  assert.equal(INITIAL_SOPY_MILESTONES[0].code, 'S0');
  assert.equal(INITIAL_SOPY_MILESTONES[13].code, 'S13');
  assert.ok(INITIAL_SOPY_TASKS.length > 0);
});

test('Metrics derive strictly from saved state and handle updates accurately', () => {
  const state = createInitialState();
  const initialOverall = getOverallRoadmapStats(state.phases);
  assert.equal(initialOverall.completed, 0);
  assert.equal(initialOverall.pct, 0);
  assert.equal(getCurrentStreak(state), 0);
  assert.equal(getWeeklyStudyHours(state), 0);

  // Mark one topic complete and check metrics update without touching prerequisites
  const targetTopic = state.phases[0].topics[1]; // OOP and classes (has prereq p1-advanced-python)
  targetTopic.status = 'Completed';
  targetTopic.completedAt = new Date().toISOString();

  assert.equal(state.phases[0].topics[0].status, 'Not Started');
  const updatedOverall = getOverallRoadmapStats(state.phases);
  assert.equal(updatedOverall.completed, 1);
  assert.equal(getPhaseStats(state.phases[0]).completed, 1);

  const nextRec = getNextRecommendedTopic(state.phases);
  assert.equal(nextRec?.topic.id, 'p1-advanced-python');

  // Study logs & streak
  const today = getTodayStr();
  state.studyLogs.push({
    id: 'log-1',
    date: today,
    category: 'AI',
    durationMinutes: 90,
    title: 'Python OOP practice',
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

  // DSA stats
  state.dsaProblems[0].status = 'Solved';
  state.dsaProblems[0].dateSolved = today;
  const dsaStats = getDsaStats(state);
  assert.equal(dsaStats.solvedCount, 1);

  // SoPY stats
  const sopyStats = getSopyStats(state);
  assert.equal(sopyStats.completedMilestones, 0);
  assert.equal(sopyStats.activeMilestone.code, 'S0');
});

test('JSON backup validation preserves user edits and rejects invalid payloads', () => {
  const state = createInitialState();
  state.phases[0].topics[0].status = 'Completed';
  state.phases[0].topics[0].notes = 'Verified context managers';
  const roundTrip = JSON.parse(JSON.stringify(state));

  const restored = migrateAndValidateState(roundTrip);
  assert.ok(restored);
  assert.equal(restored.phases[0].topics[0].status, 'Completed');
  assert.equal(restored.phases[0].topics[0].notes, 'Verified context managers');

  assert.equal(migrateAndValidateState(null), null);
  assert.equal(migrateAndValidateState({ invalid: true }), null);
});

