import { AppState, FriendWorkspaceState, WorkspaceId } from '../types';
import { INITIAL_PHASES } from '../data/roadmapData';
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
export const CURRENT_SCHEMA_VERSION = 1;

export function createInitialState(): AppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdated: new Date().toISOString(),
    profile: {
      name: 'Personal Workspace',
      degree: 'B.Tech — Network Engineering & Security',
      primaryLanguage: 'Python',
      targetRole: 'AI Engineer / AI-ML Engineer',
      longTermSpecialization: 'Model Development & AI Startup',
      hardware: {
        cpu: 'AMD Ryzen 5 5500H',
        gpu: 'NVIDIA RTX 2050 (4GB VRAM)',
        ram: '8GB RAM',
      },
      weeklyStudyGoalHours: 14,
      dsaTargetCount: 135,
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
  };
}

export function migrateAndValidateState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<AppState>;
  const defaults = createInitialState();

  // Basic structural checks before merging user data with defaults
  if (!Array.isArray(candidate.phases) || !Array.isArray(candidate.dsaProblems)) {
    return null;
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdated: typeof candidate.lastUpdated === 'string' ? candidate.lastUpdated : new Date().toISOString(),
    profile: {
      ...defaults.profile,
      ...(candidate.profile ?? {}),
      hardware: {
        ...defaults.profile.hardware,
        ...(candidate.profile?.hardware ?? {}),
      },
    },
    phases: candidate.phases.length > 0 ? candidate.phases : defaults.phases,
    mathTopics: Array.isArray(candidate.mathTopics) && candidate.mathTopics.length > 0 ? candidate.mathTopics : defaults.mathTopics,
    dsaProblems: candidate.dsaProblems,
    sopyMilestones:
      Array.isArray(candidate.sopyMilestones) && candidate.sopyMilestones.length > 0
        ? candidate.sopyMilestones
        : defaults.sopyMilestones,
    sopyTasks: Array.isArray(candidate.sopyTasks) ? candidate.sopyTasks : defaults.sopyTasks,
    calendarEvents: Array.isArray(candidate.calendarEvents) ? candidate.calendarEvents : [],
    dailyPlans: candidate.dailyPlans && typeof candidate.dailyPlans === 'object' ? candidate.dailyPlans : {},
    studyLogs: Array.isArray(candidate.studyLogs) ? candidate.studyLogs : [],
    resources: Array.isArray(candidate.resources) ? candidate.resources : defaults.resources,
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
    if (migrated) return migrated;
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

/* ---------- Isolated Friend Workspace Storage ---------- */

export function createInitialFriendState(): FriendWorkspaceState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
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
    schemaVersion: CURRENT_SCHEMA_VERSION,
    lastUpdated:
      typeof candidate.lastUpdated === 'string' ? candidate.lastUpdated : new Date().toISOString(),
    profile: {
      ...defaults.profile,
      ...(candidate.profile ?? {}),
    },
    activeRoadmapId,
    roadmaps,
    projects: Array.isArray(candidate.projects) ? candidate.projects : defaults.projects,
    calendarEvents: Array.isArray(candidate.calendarEvents) ? candidate.calendarEvents : [],
    dailyPlans:
      candidate.dailyPlans && typeof candidate.dailyPlans === 'object' ? candidate.dailyPlans : {},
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
      schemaVersion: CURRENT_SCHEMA_VERSION,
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

