import {
  AppState,
  FriendWorkspaceState,
  LibraryResource,
  MathTopic,
  PortfolioReadinessItem,
  RoadmapPhase,
  RoadmapTopic,
  SopyMilestone,
  SopyTask,
  TopicStatus,
  WorkspaceId,
} from '../types';
import {
  INITIAL_PHASES,
  INITIAL_PORTFOLIO_READINESS,
  LEGACY_TOPIC_MAP,
} from '../data/roadmapData';
import { INITIAL_MATH_TOPICS } from '../data/mathData';
import { INITIAL_DSA_PROBLEMS } from '../data/dsaData';
import { INITIAL_SOPY_MILESTONES, INITIAL_SOPY_TASKS } from '../data/sopyData';
import { INITIAL_RESOURCES } from '../data/resourcesData';
import {
  INITIAL_FRIEND_PROJECTS,
  INITIAL_FRIEND_RESOURCES,
  INITIAL_FRIEND_ROADMAPS,
  JAVA_CLOUD_ROADMAP_ID,
} from '../data/friendCloudData';

export const STORAGE_KEY = 'aiml_command_center_state_v1';
export const FRIEND_STORAGE_KEY = 'friend_cloud_workspace_state_v1';
export const ACTIVE_WORKSPACE_KEY = 'aiml_active_workspace_v1';
export const CURRENT_SCHEMA_VERSION = 2;

export function createInitialState(): AppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdated: new Date().toISOString(),
    profile: {
      name: 'Personal Workspace',
      degree: 'B.Tech CS / Cybersecurity Track (2025 Batch)',
      primaryLanguage: 'Python',
      targetRole: 'Applied AI / AI Engineering Intern -> ML Engineer',
      longTermSpecialization: 'Model Development & AI Startup',
      hardware: {
        cpu: 'AMD Ryzen 5 5500H',
        gpu: 'NVIDIA RTX 2050 (4GB VRAM)',
        ram: '8GB RAM',
      },
      weeklyStudyGoalHours: 14,
      dsaTargetCount: 135,
      dsaWeeklyTarget: 4,
      examMode: false,
    },
    phases: structuredClone(INITIAL_PHASES),
    mathTopics: structuredClone(INITIAL_MATH_TOPICS),
    dsaProblems: structuredClone(INITIAL_DSA_PROBLEMS),
    sopyMilestones: structuredClone(INITIAL_SOPY_MILESTONES),
    sopyTasks: structuredClone(INITIAL_SOPY_TASKS),
    calendarEvents: [],
    dailyPlans: {},
    studyLogs: [],
    resources: structuredClone(INITIAL_RESOURCES),
    portfolioReadiness: structuredClone(INITIAL_PORTFOLIO_READINESS),
  };
}

function normalizeStatus(status: TopicStatus | string | undefined): TopicStatus {
  if (status === 'Completed') return 'Completed';
  if (status === 'Skipped') return 'Skipped';
  if (status === 'In Progress' || status === 'Learning' || status === 'Practising') {
    return 'In Progress';
  }
  return 'Not Started';
}

const STATUS_RANK: Record<TopicStatus, number> = {
  Completed: 4,
  'In Progress': 3,
  Learning: 3,
  Practising: 3,
  Skipped: 2,
  'Not Started': 1,
};

function mergeResourceLists(
  existing: RoadmapTopic['resources'] = [],
  incoming: RoadmapTopic['resources'] = [],
) {
  const seen = new Set(existing.map((r) => r.url));
  const merged = [...existing];
  for (const r of incoming) {
    if (!seen.has(r.url)) {
      seen.add(r.url);
      merged.push(r);
    }
  }
  return merged;
}

function migratePhasesV1ToV2(oldPhases: RoadmapPhase[]): RoadmapPhase[] {
  const migrated = structuredClone(INITIAL_PHASES);
  const newTopicById = new Map<string, RoadmapTopic>();
  for (const p of migrated) {
    for (const t of p.topics) {
      newTopicById.set(t.id, t);
    }
  }

  const legacyPreserved: RoadmapTopic[] = [];
  const defaultNewIds = new Set(newTopicById.keys());

  for (const oldPhase of oldPhases) {
    for (const oldTopic of oldPhase.topics ?? []) {
      const normalizedStatus = normalizeStatus(oldTopic.status);
      const hasProgressOrEdits =
        normalizedStatus !== 'Not Started' ||
        (oldTopic.notes?.trim().length ?? 0) > 0 ||
        Boolean(oldTopic.needsRevision) ||
        Boolean(oldTopic.isCustom);

      // Direct match (e.g. partial bundle already containing new IDs)
      const directTarget = newTopicById.get(oldTopic.id);
      if (directTarget) {
        if (STATUS_RANK[normalizedStatus] > STATUS_RANK[directTarget.status]) {
          directTarget.status = normalizedStatus;
          directTarget.completedAt = oldTopic.completedAt;
        }
        if (oldTopic.notes?.trim()) {
          directTarget.notes = oldTopic.notes;
        }
        directTarget.needsRevision = directTarget.needsRevision || oldTopic.needsRevision;
        directTarget.estimatedHours = oldTopic.estimatedHours || directTarget.estimatedHours;
        directTarget.resources = mergeResourceLists(directTarget.resources, oldTopic.resources);
        continue;
      }

      const mappedId = LEGACY_TOPIC_MAP[oldTopic.id];
      const mappedTarget = mappedId ? newTopicById.get(mappedId) : undefined;
      if (mappedTarget) {
        if (STATUS_RANK[normalizedStatus] > STATUS_RANK[mappedTarget.status]) {
          mappedTarget.status = normalizedStatus;
          if (normalizedStatus === 'Completed') {
            mappedTarget.completedAt = oldTopic.completedAt ?? mappedTarget.completedAt;
          }
        }
        if (oldTopic.notes?.trim()) {
          const prefix =
            mappedTarget.notes && !mappedTarget.notes.includes(oldTopic.notes)
              ? `${mappedTarget.notes}\n[${oldTopic.title}]: ${oldTopic.notes}`
              : oldTopic.notes;
          mappedTarget.notes = prefix;
        }
        if (oldTopic.needsRevision) {
          mappedTarget.needsRevision = true;
        }
        const extraResources = (oldTopic.resources ?? []).filter(
          (r) => !r.id.endsWith('-res-1'),
        );
        mappedTarget.resources = mergeResourceLists(mappedTarget.resources, extraResources);
      } else if (hasProgressOrEdits && !defaultNewIds.has(oldTopic.id)) {
        legacyPreserved.push({
          ...oldTopic,
          status: normalizedStatus,
          tier: oldTopic.tier ?? 'Optional',
          isLegacyPreserved: true,
          prerequisites: [],
        });
      }
    }
  }

  if (legacyPreserved.length > 0) {
    migrated.push({
      id: 'phase-legacy',
      phaseNumber: 9,
      title: 'Preserved Legacy & Custom Items',
      subtitle: 'Custom or unmapped v1 topics preserved safely from your previous workspace state',
      goal: 'Keep every prior note, custom topic, and completed legacy topic intact without losing history.',
      estimatedDuration: 'Optional',
      isOptionalForInitialJob: true,
      technologies: ['Legacy v1 Preserved'],
      practicalAssignment: 'Review and optionally migrate custom notes into Phase 0–8 topics.',
      milestoneTitle: 'Legacy Archive',
      completionCriteria: ['Optional archive — never blocks Phase 0–8 progression'],
      topics: legacyPreserved,
    });
  }

  return migrated;
}

function migrateLegacyPhasePin(oldPin?: string): string | undefined {
  if (!oldPin) return undefined;
  const map: Record<string, string | undefined> = {
    'phase-1': 'phase-0',
    'phase-2': 'phase-1',
    'phase-3': 'phase-2',
    'phase-4': 'phase-3',
    'phase-5': 'phase-4',
    'phase-6': 'phase-6',
    'phase-7': 'phase-8',
    'phase-8': 'phase-7',
    'phase-9': 'phase-8',
    'phase-10': undefined,
  };
  return oldPin in map ? map[oldPin] : oldPin;
}

function reconcileSopyMilestonesV1ToV2(oldMilestones: SopyMilestone[]): SopyMilestone[] {
  const oldById = new Map(oldMilestones.map((m) => [m.id, m]));
  const result: SopyMilestone[] = INITIAL_SOPY_MILESTONES.map((fresh) => {
    const prev = oldById.get(fresh.id);
    if (!prev) return structuredClone(fresh);

    const prevChecks = new Map(prev.checklist.map((c) => [c.id, c]));
    const mergedChecklist = fresh.checklist.map((fc) => ({
      ...fc,
      completed: prevChecks.get(fc.id)?.completed ?? fc.completed,
    }));
    const freshCheckIds = new Set(fresh.checklist.map((c) => c.id));
    for (const c of prev.checklist) {
      if (!freshCheckIds.has(c.id)) mergedChecklist.push(c);
    }

    return {
      ...fresh,
      checklist: mergedChecklist,
      resources: fresh.resources ?? prev.resources,
    };
  });

  // Preserve any custom milestones created by user
  const freshIds = new Set(INITIAL_SOPY_MILESTONES.map((m) => m.id));
  for (const prev of oldMilestones) {
    if (!freshIds.has(prev.id)) {
      result.push(prev);
    }
  }
  return result;
}

function reconcileSopyTasksV1ToV2(oldTasks: SopyTask[]): SopyTask[] {
  const freshById = new Map(INITIAL_SOPY_TASKS.map((t) => [t.id, t]));
  const merged = oldTasks.map((prev) => {
    const fresh = freshById.get(prev.id);
    if (!fresh) return prev;
    return {
      ...prev,
      estimatedHours: prev.estimatedHours ?? fresh.estimatedHours,
      dependencies: prev.dependencies ?? fresh.dependencies,
      linkedTopicIds: prev.linkedTopicIds ?? fresh.linkedTopicIds,
      subtasks: prev.subtasks ?? fresh.subtasks,
      testChecklist: prev.testChecklist ?? fresh.testChecklist,
    };
  });

  const existingIds = new Set(merged.map((t) => t.id));
  // Seed only newly introduced S8/S10/S11 core tasks missing from v1
  for (const seedId of ['st-12', 'sopy-st-13', 'sopy-st-14']) {
    if (!existingIds.has(seedId)) {
      const seed = freshById.get(seedId);
      if (seed) merged.push(structuredClone(seed));
    }
  }
  return merged;
}

function reconcileMathTopicsV1ToV2(
  oldMath: MathTopic[],
  migratedPhases: RoadmapPhase[],
): MathTopic[] {
  const freshById = new Map(INITIAL_MATH_TOPICS.map((m) => [m.id, m]));
  const updated = oldMath.map((prev) => {
    const fresh = freshById.get(prev.id);
    if (!fresh) return prev;
    return {
      ...prev,
      connectedPhaseId: fresh.connectedPhaseId,
      connectedTopicId: fresh.connectedTopicId,
      connectedTopicLabel: fresh.connectedTopicLabel,
      resources: mergeResourceLists(prev.resources, fresh.resources),
    };
  });

  // Reflect explicit user math progress onto linked Phase 4 topics without auto-completing empty topics
  const mathStatusById = new Map(updated.map((m) => [m.id, m]));
  for (const phase of migratedPhases) {
    for (const topic of phase.topics) {
      if (!topic.linkedMathTopicIds || topic.linkedMathTopicIds.length === 0) continue;
      if (topic.status !== 'Not Started') continue;
      const linked = topic.linkedMathTopicIds
        .map((id) => mathStatusById.get(id))
        .filter((m): m is MathTopic => Boolean(m));
      if (linked.length === 0) continue;
      if (linked.every((m) => m.status === 'Completed')) {
        topic.status = 'Completed';
        topic.completedAt = linked[0].completedAt;
      } else if (linked.every((m) => m.status === 'Already Known')) {
        topic.status = 'Skipped';
      } else if (linked.some((m) => m.status === 'Learning' || m.status === 'Practising')) {
        topic.status = 'In Progress';
      }
    }
  }

  return updated;
}

function reconcileResourcesV1ToV2(oldResources: LibraryResource[]): LibraryResource[] {
  const freshById = new Map(INITIAL_RESOURCES.map((r) => [r.id, r]));
  const updated = oldResources.map((prev) => {
    const fresh = freshById.get(prev.id);
    const remappedTopicIds = prev.linkedTopicIds.map((id) => LEGACY_TOPIC_MAP[id] ?? id);
    if (fresh) {
      return {
        ...prev,
        linkedTopicIds: Array.from(new Set([...fresh.linkedTopicIds, ...remappedTopicIds])),
      };
    }
    return {
      ...prev,
      linkedTopicIds: Array.from(new Set(remappedTopicIds)),
    };
  });

  const existingUrls = new Set(updated.map((r) => r.url));
  for (const res of INITIAL_RESOURCES) {
    if (!existingUrls.has(res.url)) {
      updated.push(structuredClone(res));
    }
  }
  return updated;
}

export function migrateAndValidateState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<AppState>;
  const defaults = createInitialState();

  if (!Array.isArray(candidate.phases) || !Array.isArray(candidate.dsaProblems)) {
    return null;
  }

  const isLegacyV1 =
    (candidate.schemaVersion ?? 1) < CURRENT_SCHEMA_VERSION ||
    (candidate.phases.length > 0 && !candidate.phases.some((p) => p.id === 'phase-0'));

  const phases = isLegacyV1
    ? migratePhasesV1ToV2(candidate.phases)
    : candidate.phases.length > 0
    ? candidate.phases
    : defaults.phases;

  const mathTopicsBase =
    Array.isArray(candidate.mathTopics) && candidate.mathTopics.length > 0
      ? candidate.mathTopics
      : defaults.mathTopics;
  const mathTopics = isLegacyV1 ? reconcileMathTopicsV1ToV2(mathTopicsBase, phases) : mathTopicsBase;

  const sopyMilestonesBase =
    Array.isArray(candidate.sopyMilestones) && candidate.sopyMilestones.length > 0
      ? candidate.sopyMilestones
      : defaults.sopyMilestones;
  const sopyMilestones = isLegacyV1
    ? reconcileSopyMilestonesV1ToV2(sopyMilestonesBase)
    : sopyMilestonesBase;

  const sopyTasksBase = Array.isArray(candidate.sopyTasks)
    ? candidate.sopyTasks
    : defaults.sopyTasks;
  const sopyTasks = isLegacyV1 ? reconcileSopyTasksV1ToV2(sopyTasksBase) : sopyTasksBase;

  const resourcesBase = Array.isArray(candidate.resources)
    ? candidate.resources
    : defaults.resources;
  const resources = isLegacyV1 ? reconcileResourcesV1ToV2(resourcesBase) : resourcesBase;

  const portfolioReadiness: PortfolioReadinessItem[] =
    Array.isArray(candidate.portfolioReadiness) && candidate.portfolioReadiness.length > 0
      ? candidate.portfolioReadiness
      : defaults.portfolioReadiness!;

  const pinnedPhaseId = isLegacyV1
    ? migrateLegacyPhasePin(candidate.profile?.pinnedPhaseId)
    : candidate.profile?.pinnedPhaseId;

  const lastActiveTopicId =
    isLegacyV1 && candidate.profile?.lastActiveTopicId
      ? LEGACY_TOPIC_MAP[candidate.profile.lastActiveTopicId] ?? candidate.profile.lastActiveTopicId
      : candidate.profile?.lastActiveTopicId;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdated:
      typeof candidate.lastUpdated === 'string'
        ? candidate.lastUpdated
        : new Date().toISOString(),
    profile: {
      ...defaults.profile,
      ...(candidate.profile ?? {}),
      pinnedPhaseId,
      lastActiveTopicId,
      hardware: {
        ...defaults.profile.hardware,
        ...(candidate.profile?.hardware ?? {}),
      },
    },
    phases,
    mathTopics,
    dsaProblems: candidate.dsaProblems,
    sopyMilestones,
    sopyTasks,
    calendarEvents: Array.isArray(candidate.calendarEvents) ? candidate.calendarEvents : [],
    dailyPlans:
      candidate.dailyPlans && typeof candidate.dailyPlans === 'object' ? candidate.dailyPlans : {},
    studyLogs: Array.isArray(candidate.studyLogs) ? candidate.studyLogs : [],
    resources,
    portfolioReadiness,
  };
}

export function loadAppState(): AppState {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      const initial = createInitialState();
      saveAppState(initial);
      return initial;
    }
    const parsed = JSON.parse(serialized);
    const migrated = migrateAndValidateState(parsed);
    if (migrated) {
      if ((parsed?.schemaVersion ?? 1) < CURRENT_SCHEMA_VERSION) {
        saveAppState(migrated);
      }
      return migrated;
    }
  } catch (err) {
    console.error('Failed to load state from localStorage:', err);
  }
  return createInitialState();
}

export function saveAppState(state: AppState): void {
  try {
    const toPersist: AppState = {
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
  } catch (err) {
    console.error('Failed to save state to localStorage:', err);
  }
}

/* ---------- Isolated Friend Workspace Storage (Untouched) ---------- */

export function createInitialFriendState(): FriendWorkspaceState {
  return {
    schemaVersion: 1,
    lastUpdated: new Date().toISOString(),
    profile: {
      name: 'Friend Workspace',
      targetRole: 'Java Backend & Cloud Engineer',
      primaryLanguage: 'Java',
      primaryCloud: 'AWS',
      weeklyStudyGoalHours: 12,
      pinnedRoadmapId: JAVA_CLOUD_ROADMAP_ID,
    },
    activeRoadmapId: JAVA_CLOUD_ROADMAP_ID,
    roadmaps: structuredClone(INITIAL_FRIEND_ROADMAPS),
    projects: structuredClone(INITIAL_FRIEND_PROJECTS),
    calendarEvents: [],
    dailyPlans: {},
    studyLogs: [],
    resources: structuredClone(INITIAL_FRIEND_RESOURCES),
  };
}

export function migrateAndValidateFriendState(raw: unknown): FriendWorkspaceState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<FriendWorkspaceState>;
  const defaults = createInitialFriendState();

  if (!Array.isArray(candidate.roadmaps)) {
    return null;
  }

  const roadmaps = candidate.roadmaps.length > 0 ? candidate.roadmaps : defaults.roadmaps;
  const activeRoadmapId =
    typeof candidate.activeRoadmapId === 'string' &&
    roadmaps.some((r) => r.id === candidate.activeRoadmapId)
      ? candidate.activeRoadmapId
      : roadmaps[0].id;

  return {
    schemaVersion: 1,
    lastUpdated:
      typeof candidate.lastUpdated === 'string'
        ? candidate.lastUpdated
        : new Date().toISOString(),
    profile: {
      ...defaults.profile,
      ...(candidate.profile ?? {}),
    },
    activeRoadmapId,
    roadmaps,
    projects: Array.isArray(candidate.projects) ? candidate.projects : defaults.projects,
    calendarEvents: Array.isArray(candidate.calendarEvents) ? candidate.calendarEvents : [],
    dailyPlans:
      candidate.dailyPlans && typeof candidate.dailyPlans === 'object'
        ? candidate.dailyPlans
        : {},
    studyLogs: Array.isArray(candidate.studyLogs) ? candidate.studyLogs : [],
    resources: Array.isArray(candidate.resources) ? candidate.resources : defaults.resources,
  };
}

export function loadFriendState(): FriendWorkspaceState {
  try {
    const serialized = localStorage.getItem(FRIEND_STORAGE_KEY);
    if (!serialized) {
      const initial = createInitialFriendState();
      saveFriendState(initial);
      return initial;
    }
    const parsed = JSON.parse(serialized);
    const migrated = migrateAndValidateFriendState(parsed);
    if (migrated) return migrated;
  } catch (err) {
    console.error('Failed to load friend state from localStorage:', err);
  }
  return createInitialFriendState();
}

export function saveFriendState(friendState: FriendWorkspaceState): void {
  try {
    const toPersist: FriendWorkspaceState = {
      ...friendState,
      schemaVersion: 1,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(FRIEND_STORAGE_KEY, JSON.stringify(toPersist));
  } catch (err) {
    console.error('Failed to save friend state to localStorage:', err);
  }
}

export function loadActiveWorkspace(): WorkspaceId {
  try {
    const raw = localStorage.getItem(ACTIVE_WORKSPACE_KEY);
    if (raw === 'friend') return 'friend';
  } catch {
    // ignore
  }
  return 'personal';
}

export function saveActiveWorkspace(ws: WorkspaceId): void {
  try {
    localStorage.setItem(ACTIVE_WORKSPACE_KEY, ws);
  } catch {
    // ignore
  }
}
