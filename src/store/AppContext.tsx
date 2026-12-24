import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  CalendarEvent,
  DailyPlan,
  DsaProblem,
  FriendCalendarEvent,
  FriendDailyPlan,
  FriendPlannerTask,
  FriendProfile,
  FriendProjectMilestone,
  FriendResource,
  FriendRoadmap,
  FriendStudySessionLog,
  FriendWorkspaceState,
  LibraryResource,
  MathTopic,
  MultiWorkspaceBackup,
  NavSection,
  PlannerTask,
  PortfolioReadinessItem,
  RoadmapPhase,
  RoadmapTopic,
  SopyKanbanColumn,
  SopyTask,
  StudySessionLog,
  UserProfile,
  WorkspaceId,
} from '../types';
import {
  createInitialFriendState,
  createInitialState,
  loadActiveWorkspace,
  loadAppState,
  loadFriendState,
  migrateAndValidateFriendState,
  migrateAndValidateState,
  saveActiveWorkspace,
  saveAppState,
  saveFriendState,
} from './storage';
import { getTodayStr, uid } from '../utils/date';

interface NavigationTarget {
  section: NavSection;
  phaseId?: string;
  topicId?: string;
  milestoneId?: string;
}

interface ToastItem {
  id: string;
  tone: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  activeWorkspace: WorkspaceId;
  switchWorkspace: (workspace: WorkspaceId) => void;
  state: AppState;
  friendState: FriendWorkspaceState;
  activeSection: NavSection;
  focusedPhaseId: string | null;
  focusedTopicId: string | null;
  focusedMilestoneId: string | null;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  navigate: (target: NavigationTarget | NavSection) => void;
  clearFocus: () => void;

  // Roadmap actions
  updateTopic: (phaseId: string, topicId: string, patch: Partial<RoadmapTopic>) => void;
  addTopic: (phaseId: string, topic: RoadmapTopic) => void;
  deleteTopic: (phaseId: string, topicId: string) => void;
  moveTopic: (phaseId: string, topicId: string, direction: 'up' | 'down') => void;
  updatePhase: (phaseId: string, patch: Partial<RoadmapPhase>) => void;
  addPhase: (phase: RoadmapPhase) => void;
  deletePhase: (phaseId: string) => void;

  // Math actions
  updateMathTopic: (id: string, patch: Partial<MathTopic>) => void;
  addMathTopic: (topic: MathTopic) => void;
  deleteMathTopic: (id: string) => void;

  // DSA actions
  updateDsaProblem: (id: string, patch: Partial<DsaProblem>) => void;
  addDsaProblem: (problem: DsaProblem) => void;
  deleteDsaProblem: (id: string) => void;

  // SoPY actions
  toggleSopyChecklist: (milestoneId: string, checklistId: string) => void;
  addSopyTask: (task: Omit<SopyTask, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateSopyTask: (id: string, patch: Partial<SopyTask>) => void;
  moveSopyTask: (id: string, column: SopyKanbanColumn) => void;
  deleteSopyTask: (id: string) => void;

  // Calendar actions
  addCalendarEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  deleteCalendarEvent: (id: string) => void;

  // Daily Planner & Study Log actions
  ensureDailyPlan: (date: string) => DailyPlan;
  updateDailyPlanMeta: (date: string, patch: Partial<Pick<DailyPlan, 'targetMinutes' | 'notes'>>) => void;
  addPlannerTask: (date: string, task: Omit<PlannerTask, 'id' | 'date'>) => void;
  updatePlannerTask: (date: string, taskId: string, patch: Partial<PlannerTask>) => void;
  postponePlannerTask: (fromDate: string, taskId: string, toDate: string) => void;
  deletePlannerTask: (date: string, taskId: string) => void;
  applyDailyPlanPreset: (date: string, mode: 'balanced' | 'exam') => void;
  addStudyLog: (log: Omit<StudySessionLog, 'id' | 'createdAt'>) => void;
  deleteStudyLog: (id: string) => void;

  // Portfolio Readiness
  togglePortfolioReadiness: (id: string) => void;
  updatePortfolioReadiness: (id: string, patch: Partial<PortfolioReadinessItem>) => void;

  // Resource Library actions
  addResource: (resource: Omit<LibraryResource, 'id' | 'createdAt'>) => void;
  updateResource: (id: string, patch: Partial<LibraryResource>) => void;
  deleteResource: (id: string) => void;

  // Settings / Backup
  updateProfile: (patch: Partial<UserProfile>) => void;
  importBackup: (jsonData: unknown) => { ok: boolean; error?: string };
  resetAllData: () => void;

  // Isolated Friend Workspace Actions (Java + Future Cloud Roadmaps)
  setActiveFriendRoadmap: (roadmapId: string) => void;
  createFriendRoadmap: (roadmap: FriendRoadmap) => void;
  deleteFriendRoadmap: (roadmapId: string) => void;
  updateFriendRoadmapMeta: (roadmapId: string, patch: Partial<Omit<FriendRoadmap, 'id' | 'phases'>>) => void;
  updateFriendTopic: (roadmapId: string, phaseId: string, topicId: string, patch: Partial<RoadmapTopic>) => void;
  addFriendTopic: (roadmapId: string, phaseId: string, topic: RoadmapTopic) => void;
  deleteFriendTopic: (roadmapId: string, phaseId: string, topicId: string) => void;
  updateFriendPhase: (roadmapId: string, phaseId: string, patch: Partial<RoadmapPhase>) => void;
  addFriendPhase: (roadmapId: string, phase: RoadmapPhase) => void;
  deleteFriendPhase: (roadmapId: string, phaseId: string) => void;

  updateFriendProject: (id: string, patch: Partial<FriendProjectMilestone>) => void;
  toggleFriendProjectDeliverable: (projectId: string, deliverableId: string) => void;
  addFriendProject: (project: Omit<FriendProjectMilestone, 'id' | 'order'>) => void;
  deleteFriendProject: (id: string) => void;

  addFriendCalendarEvent: (event: Omit<FriendCalendarEvent, 'id'>) => void;
  updateFriendCalendarEvent: (id: string, patch: Partial<FriendCalendarEvent>) => void;
  deleteFriendCalendarEvent: (id: string) => void;

  ensureFriendDailyPlan: (date: string) => FriendDailyPlan;
  updateFriendDailyPlanMeta: (
    date: string,
    patch: Partial<Pick<FriendDailyPlan, 'targetMinutes' | 'notes'>>,
  ) => void;
  addFriendPlannerTask: (date: string, task: Omit<FriendPlannerTask, 'id' | 'date'>) => void;
  updateFriendPlannerTask: (date: string, taskId: string, patch: Partial<FriendPlannerTask>) => void;
  postponeFriendPlannerTask: (fromDate: string, taskId: string, toDate: string) => void;
  deleteFriendPlannerTask: (date: string, taskId: string) => void;
  addFriendStudyLog: (log: Omit<FriendStudySessionLog, 'id' | 'createdAt'>) => void;
  deleteFriendStudyLog: (id: string) => void;

  addFriendResource: (resource: Omit<FriendResource, 'id' | 'createdAt'>) => void;
  updateFriendResource: (id: string, patch: Partial<FriendResource>) => void;
  deleteFriendResource: (id: string) => void;

  updateFriendProfile: (patch: Partial<FriendProfile>) => void;
  importFriendBackup: (jsonData: unknown) => { ok: boolean; error?: string };
  resetFriendData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const UI_PREFS_KEY = 'aiml_ui_prefs_v1';

function loadUiPrefs(): { theme: 'dark' | 'light'; collapsed: boolean } {
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        collapsed: Boolean(parsed.collapsed),
      };
    }
  } catch {
    // ignore
  }
  return { theme: 'dark', collapsed: false };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>(() => loadActiveWorkspace());
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [friendState, setFriendState] = useState<FriendWorkspaceState>(() => loadFriendState());
  const [activeSection, setActiveSection] = useState<NavSection>(() =>
    loadActiveWorkspace() === 'friend' ? 'friend-dashboard' : 'dashboard',
  );
  const [focusedPhaseId, setFocusedPhaseId] = useState<string | null>(null);
  const [focusedTopicId, setFocusedTopicId] = useState<string | null>(null);
  const [focusedMilestoneId, setFocusedMilestoneId] = useState<string | null>(null);
  const [uiPrefs, setUiPrefs] = useState<{ theme: 'dark' | 'light'; collapsed: boolean }>(() =>
    loadUiPrefs(),
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;
  const latestFriendStateRef = useRef(friendState);
  latestFriendStateRef.current = friendState;

  // Debounce expensive JSON.stringify + localStorage writes to prevent typing/click lag,
  // while flushing synchronously on page hide/unload so no edits are lost.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveAppState(state);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveFriendState(friendState);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [friendState]);

  useEffect(() => {
    const flush = () => {
      saveAppState(latestStateRef.current);
      saveFriendState(latestFriendStateRef.current);
    };
    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(UI_PREFS_KEY, JSON.stringify(uiPrefs));
    } catch {
      // ignore
    }
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(uiPrefs.theme);
  }, [uiPrefs]);

  const toggleTheme = useCallback(() => {
    setUiPrefs((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setSidebarCollapsed = useCallback((collapsed: boolean) => {
    setUiPrefs((p) => ({ ...p, collapsed }));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const switchWorkspace = useCallback(
    (workspace: WorkspaceId) => {
      setActiveWorkspace(workspace);
      saveActiveWorkspace(workspace);
      setFocusedPhaseId(null);
      setFocusedTopicId(null);
      setFocusedMilestoneId(null);
      setActiveSection((cur) => {
        if (workspace === 'friend') {
          if (cur.startsWith('friend-')) return cur;
          const map: Partial<Record<NavSection, NavSection>> = {
            dashboard: 'friend-dashboard',
            roadmap: 'friend-roadmap',
            calendar: 'friend-calendar',
            planner: 'friend-planner',
            resources: 'friend-resources',
            analytics: 'friend-analytics',
            reports: 'friend-reports',
            preferences: 'friend-preferences',
            settings: 'friend-preferences',
            data: 'friend-data',
          };
          return map[cur] ?? 'friend-dashboard';
        }
        if (!cur.startsWith('friend-')) return cur;
        const map: Partial<Record<NavSection, NavSection>> = {
          'friend-dashboard': 'dashboard',
          'friend-roadmap': 'roadmap',
          'friend-calendar': 'calendar',
          'friend-planner': 'planner',
          'friend-resources': 'resources',
          'friend-analytics': 'analytics',
          'friend-reports': 'reports',
          'friend-preferences': 'preferences',
          'friend-data': 'data',
        };
        return map[cur] ?? 'dashboard';
      });
    },
    [],
  );

  const navigate = useCallback((target: NavigationTarget | NavSection) => {
    const nextSection = typeof target === 'string' ? target : target.section;
    const targetWorkspace: WorkspaceId = nextSection.startsWith('friend-') ? 'friend' : 'personal';
    setActiveWorkspace((prev) => {
      if (prev !== targetWorkspace) saveActiveWorkspace(targetWorkspace);
      return targetWorkspace;
    });
    if (typeof target === 'string') {
      setActiveSection(target);
      return;
    }
    setActiveSection(target.section);
    setFocusedPhaseId(target.phaseId ?? null);
    setFocusedTopicId(target.topicId ?? null);
    setFocusedMilestoneId(target.milestoneId ?? null);
  }, []);

  const clearFocus = useCallback(() => {
    setFocusedPhaseId(null);
    setFocusedTopicId(null);
    setFocusedMilestoneId(null);
  }, []);

  // Roadmap CRUD (with bidirectional Math sync & lastActiveTopicId tracking)
  const updateTopic = (phaseId: string, topicId: string, patch: Partial<RoadmapTopic>) => {
    setState((prev) => {
      let linkedMathIdsToSync: string[] = [];
      let syncedMathStatus: MathTopic['status'] | null = null;
      if (patch.status) {
        if (patch.status === 'Completed') syncedMathStatus = 'Completed';
        else if (patch.status === 'Skipped') syncedMathStatus = 'Already Known';
        else if (
          patch.status === 'In Progress' ||
          patch.status === 'Learning' ||
          patch.status === 'Practising'
        ) {
          syncedMathStatus = 'Learning';
        } else {
          syncedMathStatus = 'Not Started';
        }
      }

      const nextPhases = prev.phases.map((p) =>
        p.id !== phaseId
          ? p
          : {
              ...p,
              topics: p.topics.map((t) => {
                if (t.id !== topicId) return t;
                if (patch.status && t.linkedMathTopicIds?.length) {
                  linkedMathIdsToSync = t.linkedMathTopicIds;
                }
                const nextStatus = patch.status ?? t.status;
                let completedAt = patch.completedAt !== undefined ? patch.completedAt : t.completedAt;
                if (patch.status === 'Completed' && !completedAt) {
                  completedAt = new Date().toISOString();
                } else if (patch.status && patch.status !== 'Completed') {
                  completedAt = undefined;
                }
                return { ...t, ...patch, status: nextStatus, completedAt };
              }),
            },
      );

      const syncSet = new Set(linkedMathIdsToSync);
      const nextMathTopics =
        syncSet.size > 0 && syncedMathStatus
          ? prev.mathTopics.map((m) => {
              if (!syncSet.has(m.id)) return m;
              const completedAt =
                syncedMathStatus === 'Completed' || syncedMathStatus === 'Already Known'
                  ? m.completedAt ?? new Date().toISOString()
                  : undefined;
              return { ...m, status: syncedMathStatus!, completedAt };
            })
          : prev.mathTopics;

      const shouldTrackLast =
        patch.status === 'In Progress' ||
        patch.status === 'Learning' ||
        patch.notes !== undefined ||
        patch.resources !== undefined;

      return {
        ...prev,
        phases: nextPhases,
        mathTopics: nextMathTopics,
        profile: shouldTrackLast
          ? { ...prev.profile, lastActiveTopicId: topicId }
          : prev.profile,
      };
    });
  };

  const addTopic = (phaseId: string, topic: RoadmapTopic) => {
    setState((prev) => ({
      ...prev,
      phases: prev.phases.map((p) => (p.id === phaseId ? { ...p, topics: [...p.topics, topic] } : p)),
    }));
  };

  const deleteTopic = (phaseId: string, topicId: string) => {
    setState((prev) => ({
      ...prev,
      phases: prev.phases.map((p) =>
        p.id !== phaseId
          ? {
              ...p,
              topics: p.topics.map((t) => ({
                ...t,
                prerequisites: t.prerequisites.filter((pr) => pr !== topicId),
              })),
            }
          : {
              ...p,
              topics: p.topics
                .filter((t) => t.id !== topicId)
                .map((t) => ({
                  ...t,
                  prerequisites: t.prerequisites.filter((pr) => pr !== topicId),
                })),
            },
      ),
    }));
  };

  const moveTopic = (phaseId: string, topicId: string, direction: 'up' | 'down') => {
    setState((prev) => ({
      ...prev,
      phases: prev.phases.map((p) => {
        if (p.id !== phaseId) return p;
        const idx = p.topics.findIndex((t) => t.id === topicId);
        if (idx === -1) return p;
        const swapWith = direction === 'up' ? idx - 1 : idx + 1;
        if (swapWith < 0 || swapWith >= p.topics.length) return p;
        const nextTopics = [...p.topics];
        [nextTopics[idx], nextTopics[swapWith]] = [nextTopics[swapWith], nextTopics[idx]];
        return { ...p, topics: nextTopics };
      }),
    }));
  };

  const updatePhase = (phaseId: string, patch: Partial<RoadmapPhase>) => {
    setState((prev) => ({
      ...prev,
      phases: prev.phases.map((p) => (p.id === phaseId ? { ...p, ...patch } : p)),
    }));
  };

  const addPhase = (phase: RoadmapPhase) => {
    setState((prev) => ({
      ...prev,
      phases: [...prev.phases, phase],
    }));
  };

  const deletePhase = (phaseId: string) => {
    setState((prev) => ({
      ...prev,
      phases: prev.phases.filter((p) => p.id !== phaseId),
    }));
  };

  // Math CRUD (synced back to linked Phase 4 roadmap topics)
  const updateMathTopic = (id: string, patch: Partial<MathTopic>) => {
    setState((prev) => {
      const nextMathTopics = prev.mathTopics.map((m) => {
        if (m.id !== id) return m;
        const nextStatus = patch.status ?? m.status;
        let completedAt = m.completedAt;
        if ((nextStatus === 'Completed' || nextStatus === 'Already Known') && !completedAt) {
          completedAt = new Date().toISOString();
        } else if (nextStatus !== 'Completed' && nextStatus !== 'Already Known') {
          completedAt = undefined;
        }
        return { ...m, ...patch, status: nextStatus, completedAt };
      });

      let nextPhases = prev.phases;
      if (patch.status) {
        const mathMap = new Map(nextMathTopics.map((m) => [m.id, m]));
        nextPhases = prev.phases.map((p) => ({
          ...p,
          topics: p.topics.map((t) => {
            if (!t.linkedMathTopicIds || !t.linkedMathTopicIds.includes(id)) return t;
            const linked = t.linkedMathTopicIds
              .map((mid) => mathMap.get(mid))
              .filter((m): m is MathTopic => Boolean(m));
            if (linked.length === 0) return t;
            let derivedStatus: RoadmapTopic['status'] = 'Not Started';
            if (linked.every((m) => m.status === 'Completed')) {
              derivedStatus = 'Completed';
            } else if (linked.every((m) => m.status === 'Completed' || m.status === 'Already Known')) {
              derivedStatus = 'Skipped';
            } else if (linked.some((m) => m.status === 'Learning' || m.status === 'Practising')) {
              derivedStatus = 'In Progress';
            }
            return {
              ...t,
              status: derivedStatus,
              completedAt:
                derivedStatus === 'Completed'
                  ? t.completedAt ?? new Date().toISOString()
                  : undefined,
            };
          }),
        }));
      }

      return { ...prev, mathTopics: nextMathTopics, phases: nextPhases };
    });
  };

  const addMathTopic = (topic: MathTopic) => {
    setState((prev) => ({ ...prev, mathTopics: [...prev.mathTopics, topic] }));
  };

  const deleteMathTopic = (id: string) => {
    setState((prev) => ({ ...prev, mathTopics: prev.mathTopics.filter((m) => m.id !== id) }));
  };

  // DSA CRUD
  const updateDsaProblem = (id: string, patch: Partial<DsaProblem>) => {
    setState((prev) => ({
      ...prev,
      dsaProblems: prev.dsaProblems.map((prob) => {
        if (prob.id !== id) return prob;
        const nextStatus = patch.status ?? prob.status;
        let dateSolved = patch.dateSolved !== undefined ? patch.dateSolved : prob.dateSolved;
        if (nextStatus === 'Solved' && !dateSolved) {
          dateSolved = getTodayStr();
        }
        return { ...prob, ...patch, status: nextStatus, dateSolved };
      }),
    }));
  };

  const addDsaProblem = (problem: DsaProblem) => {
    setState((prev) => ({ ...prev, dsaProblems: [problem, ...prev.dsaProblems] }));
  };

  const deleteDsaProblem = (id: string) => {
    setState((prev) => ({ ...prev, dsaProblems: prev.dsaProblems.filter((p) => p.id !== id) }));
  };

  // SoPY CRUD
  const toggleSopyChecklist = (milestoneId: string, checklistId: string) => {
    setState((prev) => ({
      ...prev,
      sopyMilestones: prev.sopyMilestones.map((m) =>
        m.id !== milestoneId
          ? m
          : {
              ...m,
              checklist: m.checklist.map((c) => (c.id === checklistId ? { ...c, completed: !c.completed } : c)),
            },
      ),
    }));
  };

  const addSopyTask = (task: Omit<SopyTask, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const newTask: SopyTask = {
      ...task,
      id: uid('st'),
      createdAt: now,
      updatedAt: now,
      completedAt: task.column === 'Completed' ? now : undefined,
    };
    setState((prev) => ({ ...prev, sopyTasks: [newTask, ...prev.sopyTasks] }));
  };

  const updateSopyTask = (id: string, patch: Partial<SopyTask>) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      sopyTasks: prev.sopyTasks.map((t) => {
        if (t.id !== id) return t;
        const col = patch.column ?? t.column;
        return {
          ...t,
          ...patch,
          updatedAt: now,
          completedAt: col === 'Completed' ? t.completedAt ?? now : undefined,
        };
      }),
    }));
  };

  const moveSopyTask = (id: string, column: SopyKanbanColumn) => {
    updateSopyTask(id, { column });
  };

  const deleteSopyTask = (id: string) => {
    setState((prev) => ({ ...prev, sopyTasks: prev.sopyTasks.filter((t) => t.id !== id) }));
  };

  // Calendar CRUD
  const addCalendarEvent = (event: Omit<CalendarEvent, 'id'>) => {
    setState((prev) => ({
      ...prev,
      calendarEvents: [...prev.calendarEvents, { ...event, id: uid('ev') }],
    }));
  };

  const updateCalendarEvent = (id: string, patch: Partial<CalendarEvent>) => {
    setState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const deleteCalendarEvent = (id: string) => {
    setState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
    }));
  };

  // Daily Planner & Study Logs
  const ensureDailyPlan = (date: string): DailyPlan => {
    return (
      state.dailyPlans[date] ?? {
        date,
        targetMinutes: 120,
        notes: '',
        tasks: [],
      }
    );
  };

  const updateDailyPlanMeta = (
    date: string,
    patch: Partial<Pick<DailyPlan, 'targetMinutes' | 'notes'>>,
  ) => {
    setState((prev) => {
      const existing = prev.dailyPlans[date] ?? { date, targetMinutes: 120, notes: '', tasks: [] };
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: { ...existing, ...patch },
        },
      };
    });
  };

  const addPlannerTask = (date: string, task: Omit<PlannerTask, 'id' | 'date'>) => {
    const newTask: PlannerTask = { ...task, id: uid('pt'), date };
    setState((prev) => {
      const existing = prev.dailyPlans[date] ?? { date, targetMinutes: 120, notes: '', tasks: [] };
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: { ...existing, tasks: [...existing.tasks, newTask] },
        },
      };
    });
  };

  const updatePlannerTask = (date: string, taskId: string, patch: Partial<PlannerTask>) => {
    setState((prev) => {
      const existing = prev.dailyPlans[date];
      if (!existing) return prev;
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: {
            ...existing,
            tasks: existing.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
          },
        },
      };
    });
  };

  const postponePlannerTask = (fromDate: string, taskId: string, toDate: string) => {
    setState((prev) => {
      const source = prev.dailyPlans[fromDate];
      if (!source) return prev;
      const task = source.tasks.find((t) => t.id === taskId);
      if (!task) return prev;
      const target = prev.dailyPlans[toDate] ?? { date: toDate, targetMinutes: 120, notes: '', tasks: [] };
      const movedTask: PlannerTask = {
        ...task,
        date: toDate,
        completed: false,
        postponedFrom: task.postponedFrom ?? fromDate,
      };
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [fromDate]: { ...source, tasks: source.tasks.filter((t) => t.id !== taskId) },
          [toDate]: { ...target, tasks: [...target.tasks, movedTask] },
        },
      };
    });
  };

  const deletePlannerTask = (date: string, taskId: string) => {
    setState((prev) => {
      const existing = prev.dailyPlans[date];
      if (!existing) return prev;
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: {
            ...existing,
            tasks: existing.tasks.filter((t) => t.id !== taskId),
          },
        },
      };
    });
  };

  const addStudyLog = (log: Omit<StudySessionLog, 'id' | 'createdAt'>) => {
    const newLog: StudySessionLog = {
      ...log,
      id: uid('log'),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, studyLogs: [newLog, ...prev.studyLogs] }));
  };

  const deleteStudyLog = (id: string) => {
    setState((prev) => ({ ...prev, studyLogs: prev.studyLogs.filter((l) => l.id !== id) }));
  };

  // Resources CRUD
  const addResource = (resource: Omit<LibraryResource, 'id' | 'createdAt'>) => {
    const newRes: LibraryResource = {
      ...resource,
      id: uid('res'),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, resources: [newRes, ...prev.resources] }));
  };

  const updateResource = (id: string, patch: Partial<LibraryResource>) => {
    setState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const deleteResource = (id: string) => {
    setState((prev) => ({ ...prev, resources: prev.resources.filter((r) => r.id !== id) }));
  };

  // Profile & Backup
  const updateProfile = (patch: Partial<UserProfile>) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
        hardware: {
          ...prev.profile.hardware,
          ...(patch.hardware ?? {}),
        },
      },
    }));
  };

  const importBackup = (jsonData: unknown): { ok: boolean; error?: string } => {
    if (jsonData && typeof jsonData === 'object' && 'workspaceBundle' in jsonData) {
      const bundle = jsonData as Partial<MultiWorkspaceBackup>;
      const validMy = migrateAndValidateState(bundle.myWorkspace);
      const validFriend = migrateAndValidateFriendState(bundle.friendWorkspace);
      if (!validMy || !validFriend) {
        return { ok: false, error: 'Invalid multi-workspace backup JSON.' };
      }
      setState(validMy);
      setFriendState(validFriend);
      return { ok: true };
    }
    const validated = migrateAndValidateState(jsonData);
    if (!validated) {
      return { ok: false, error: 'Invalid backup file format. Expected valid AI/ML Command Center JSON.' };
    }
    setState(validated);
    return { ok: true };
  };

  const resetAllData = () => {
    const fresh = createInitialState();
    setState(fresh);
  };

  /* ---------- Isolated Friend Workspace CRUD ---------- */

  const setActiveFriendRoadmap = (roadmapId: string) => {
    setFriendState((prev) => ({
      ...prev,
      activeRoadmapId: prev.roadmaps.some((r) => r.id === roadmapId)
        ? roadmapId
        : prev.activeRoadmapId,
    }));
  };

  const createFriendRoadmap = (roadmap: FriendRoadmap) => {
    setFriendState((prev) => ({
      ...prev,
      roadmaps: [...prev.roadmaps, roadmap],
      activeRoadmapId: roadmap.id,
    }));
  };

  const deleteFriendRoadmap = (roadmapId: string) => {
    setFriendState((prev) => {
      if (prev.roadmaps.length <= 1) return prev;
      const remaining = prev.roadmaps.filter((r) => r.id !== roadmapId);
      return {
        ...prev,
        roadmaps: remaining,
        activeRoadmapId:
          prev.activeRoadmapId === roadmapId ? remaining[0].id : prev.activeRoadmapId,
      };
    });
  };

  const updateFriendRoadmapMeta = (
    roadmapId: string,
    patch: Partial<Omit<FriendRoadmap, 'id' | 'phases'>>,
  ) => {
    setFriendState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.map((r) => (r.id === roadmapId ? { ...r, ...patch } : r)),
    }));
  };

  const updateFriendTopic = (
    roadmapId: string,
    phaseId: string,
    topicId: string,
    patch: Partial<RoadmapTopic>,
  ) => {
    setFriendState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.map((r) =>
        r.id !== roadmapId
          ? r
          : {
              ...r,
              phases: r.phases.map((p) =>
                p.id !== phaseId
                  ? p
                  : {
                      ...p,
                      topics: p.topics.map((t) => {
                        if (t.id !== topicId) return t;
                        const nextStatus = patch.status ?? t.status;
                        let completedAt =
                          patch.completedAt !== undefined ? patch.completedAt : t.completedAt;
                        if (patch.status === 'Completed' && !completedAt) {
                          completedAt = new Date().toISOString();
                        } else if (patch.status && patch.status !== 'Completed') {
                          completedAt = undefined;
                        }
                        return { ...t, ...patch, status: nextStatus, completedAt };
                      }),
                    },
              ),
            },
      ),
    }));
  };

  const addFriendTopic = (roadmapId: string, phaseId: string, topic: RoadmapTopic) => {
    setFriendState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.map((r) =>
        r.id !== roadmapId
          ? r
          : {
              ...r,
              phases: r.phases.map((p) =>
                p.id === phaseId ? { ...p, topics: [...p.topics, topic] } : p,
              ),
            },
      ),
    }));
  };

  const deleteFriendTopic = (roadmapId: string, phaseId: string, topicId: string) => {
    setFriendState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.map((r) =>
        r.id !== roadmapId
          ? r
          : {
              ...r,
              phases: r.phases.map((p) =>
                p.id !== phaseId
                  ? {
                      ...p,
                      topics: p.topics.map((t) => ({
                        ...t,
                        prerequisites: t.prerequisites.filter((pr) => pr !== topicId),
                      })),
                    }
                  : {
                      ...p,
                      topics: p.topics
                        .filter((t) => t.id !== topicId)
                        .map((t) => ({
                          ...t,
                          prerequisites: t.prerequisites.filter((pr) => pr !== topicId),
                        })),
                    },
              ),
            },
      ),
    }));
  };

  const updateFriendPhase = (
    roadmapId: string,
    phaseId: string,
    patch: Partial<RoadmapPhase>,
  ) => {
    setFriendState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.map((r) =>
        r.id !== roadmapId
          ? r
          : {
              ...r,
              phases: r.phases.map((p) => (p.id === phaseId ? { ...p, ...patch } : p)),
            },
      ),
    }));
  };

  const addFriendPhase = (roadmapId: string, phase: RoadmapPhase) => {
    setFriendState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.map((r) =>
        r.id !== roadmapId ? r : { ...r, phases: [...r.phases, phase] },
      ),
    }));
  };

  const deleteFriendPhase = (roadmapId: string, phaseId: string) => {
    setFriendState((prev) => ({
      ...prev,
      roadmaps: prev.roadmaps.map((r) =>
        r.id !== roadmapId
          ? r
          : { ...r, phases: r.phases.filter((p) => p.id !== phaseId) },
      ),
    }));
  };

  const updateFriendProject = (id: string, patch: Partial<FriendProjectMilestone>) => {
    setFriendState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => {
        if (p.id !== id) return p;
        const nextStatus = patch.status ?? p.status;
        let completedAt = patch.completedAt !== undefined ? patch.completedAt : p.completedAt;
        if (patch.status === 'Completed' && !completedAt) {
          completedAt = new Date().toISOString();
        } else if (patch.status && patch.status !== 'Completed') {
          completedAt = undefined;
        }
        return { ...p, ...patch, status: nextStatus, completedAt };
      }),
    }));
  };

  const toggleFriendProjectDeliverable = (projectId: string, deliverableId: string) => {
    setFriendState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id !== projectId
          ? p
          : {
              ...p,
              deliverables: p.deliverables.map((d) =>
                d.id === deliverableId ? { ...d, completed: !d.completed } : d,
              ),
            },
      ),
    }));
  };

  const addFriendProject = (project: Omit<FriendProjectMilestone, 'id' | 'order'>) => {
    setFriendState((prev) => {
      const nextOrder =
        prev.projects.length > 0 ? Math.max(...prev.projects.map((p) => p.order)) + 1 : 1;
      const created: FriendProjectMilestone = {
        ...project,
        id: uid('fp'),
        order: nextOrder,
        completedAt: project.status === 'Completed' ? new Date().toISOString() : undefined,
      };
      return { ...prev, projects: [...prev.projects, created] };
    });
  };

  const deleteFriendProject = (id: string) => {
    setFriendState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  const addFriendCalendarEvent = (event: Omit<FriendCalendarEvent, 'id'>) => {
    setFriendState((prev) => ({
      ...prev,
      calendarEvents: [...prev.calendarEvents, { ...event, id: uid('fev') }],
    }));
  };

  const updateFriendCalendarEvent = (id: string, patch: Partial<FriendCalendarEvent>) => {
    setFriendState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  };

  const deleteFriendCalendarEvent = (id: string) => {
    setFriendState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
    }));
  };

  const ensureFriendDailyPlan = (date: string): FriendDailyPlan => {
    return (
      friendState.dailyPlans[date] ?? {
        date,
        targetMinutes: 120,
        notes: '',
        tasks: [],
      }
    );
  };

  const updateFriendDailyPlanMeta = (
    date: string,
    patch: Partial<Pick<FriendDailyPlan, 'targetMinutes' | 'notes'>>,
  ) => {
    setFriendState((prev) => {
      const existing = prev.dailyPlans[date] ?? {
        date,
        targetMinutes: 120,
        notes: '',
        tasks: [],
      };
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: { ...existing, ...patch },
        },
      };
    });
  };

  const addFriendPlannerTask = (date: string, task: Omit<FriendPlannerTask, 'id' | 'date'>) => {
    const newTask: FriendPlannerTask = { ...task, id: uid('fpt'), date };
    setFriendState((prev) => {
      const existing = prev.dailyPlans[date] ?? {
        date,
        targetMinutes: 120,
        notes: '',
        tasks: [],
      };
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: { ...existing, tasks: [...existing.tasks, newTask] },
        },
      };
    });
  };

  const updateFriendPlannerTask = (
    date: string,
    taskId: string,
    patch: Partial<FriendPlannerTask>,
  ) => {
    setFriendState((prev) => {
      const existing = prev.dailyPlans[date];
      if (!existing) return prev;
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: {
            ...existing,
            tasks: existing.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
          },
        },
      };
    });
  };

  const postponeFriendPlannerTask = (fromDate: string, taskId: string, toDate: string) => {
    setFriendState((prev) => {
      const source = prev.dailyPlans[fromDate];
      if (!source) return prev;
      const task = source.tasks.find((t) => t.id === taskId);
      if (!task) return prev;
      const target = prev.dailyPlans[toDate] ?? {
        date: toDate,
        targetMinutes: 120,
        notes: '',
        tasks: [],
      };
      const movedTask: FriendPlannerTask = {
        ...task,
        date: toDate,
        completed: false,
        postponedFrom: task.postponedFrom ?? fromDate,
      };
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [fromDate]: { ...source, tasks: source.tasks.filter((t) => t.id !== taskId) },
          [toDate]: { ...target, tasks: [...target.tasks, movedTask] },
        },
      };
    });
  };

  const deleteFriendPlannerTask = (date: string, taskId: string) => {
    setFriendState((prev) => {
      const existing = prev.dailyPlans[date];
      if (!existing) return prev;
      return {
        ...prev,
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: {
            ...existing,
            tasks: existing.tasks.filter((t) => t.id !== taskId),
          },
        },
      };
    });
  };

  const addFriendStudyLog = (log: Omit<FriendStudySessionLog, 'id' | 'createdAt'>) => {
    const newLog: FriendStudySessionLog = {
      ...log,
      id: uid('flog'),
      createdAt: new Date().toISOString(),
    };
    setFriendState((prev) => ({ ...prev, studyLogs: [newLog, ...prev.studyLogs] }));
  };

  const deleteFriendStudyLog = (id: string) => {
    setFriendState((prev) => ({
      ...prev,
      studyLogs: prev.studyLogs.filter((l) => l.id !== id),
    }));
  };

  const addFriendResource = (resource: Omit<FriendResource, 'id' | 'createdAt'>) => {
    const newRes: FriendResource = {
      ...resource,
      id: uid('fres'),
      createdAt: new Date().toISOString(),
    };
    setFriendState((prev) => ({ ...prev, resources: [newRes, ...prev.resources] }));
  };

  const updateFriendResource = (id: string, patch: Partial<FriendResource>) => {
    setFriendState((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const deleteFriendResource = (id: string) => {
    setFriendState((prev) => ({
      ...prev,
      resources: prev.resources.filter((r) => r.id !== id),
    }));
  };

  const updateFriendProfile = (patch: Partial<FriendProfile>) => {
    setFriendState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  };

  const importFriendBackup = (jsonData: unknown): { ok: boolean; error?: string } => {
    if (jsonData && typeof jsonData === 'object' && 'workspaceBundle' in jsonData) {
      const bundle = jsonData as Partial<MultiWorkspaceBackup>;
      const validFriend = migrateAndValidateFriendState(bundle.friendWorkspace);
      if (!validFriend) {
        return { ok: false, error: 'Invalid friend workspace backup inside bundle JSON.' };
      }
      setFriendState(validFriend);
      return { ok: true };
    }
    const validated = migrateAndValidateFriendState(jsonData);
    if (!validated) {
      return { ok: false, error: 'Invalid backup file format. Expected Friend Workspace JSON.' };
    }
    setFriendState(validated);
    return { ok: true };
  };

  const resetFriendData = () => {
    setFriendState(createInitialFriendState());
  };

  const applyDailyPlanPreset = (date: string, mode: 'balanced' | 'exam') => {
    setState((prev) => {
      const existing = prev.dailyPlans[date] ?? {
        date,
        targetMinutes: mode === 'balanced' ? 150 : 75,
        notes: '',
        tasks: [],
      };
      const template: Omit<PlannerTask, 'id' | 'date'>[] =
        mode === 'balanced'
          ? [
              {
                title: 'AI/ML Roadmap Topic Study (40m focus)',
                category: 'AI',
                estimatedMinutes: 40,
                actualMinutes: 0,
                completed: false,
                notes: '2.5h balanced block: concept + mini exercise',
              },
              {
                title: 'SoPY Coding Agent Implementation (65m build)',
                category: 'SoPY',
                estimatedMinutes: 65,
                actualMinutes: 0,
                completed: false,
                notes: '2.5h balanced block: write code + pytest',
              },
              {
                title: 'DSA Python Problem Practice (25m)',
                category: 'DSA',
                estimatedMinutes: 25,
                actualMinutes: 0,
                completed: false,
                notes: '2.5h balanced block: Striver A2Z target (3–5/week)',
              },
              {
                title: 'Notes & Weak-Spot Revision (20m)',
                category: 'Mathematics',
                estimatedMinutes: 20,
                actualMinutes: 0,
                completed: false,
                notes: '2.5h balanced block: consolidate pitfalls & recall',
              },
            ]
          : [
              {
                title: 'Light Topic / Docs Review (Exam Mode · 30m)',
                category: 'AI',
                estimatedMinutes: 30,
                actualMinutes: 0,
                completed: false,
                notes: 'College exam preservation workload',
              },
              {
                title: 'Quick SoPY Maintenance / Notes (25m)',
                category: 'SoPY',
                estimatedMinutes: 25,
                actualMinutes: 0,
                completed: false,
                notes: 'Keep codebase warm during exams',
              },
              {
                title: '1 Easy/Review DSA Problem in Python (20m)',
                category: 'DSA',
                estimatedMinutes: 20,
                actualMinutes: 0,
                completed: false,
                notes: 'Streak & syntax maintenance',
              },
            ];

      const existingTitles = new Set(existing.tasks.map((t) => t.title));
      const newTasks: PlannerTask[] = template
        .filter((t) => !existingTitles.has(t.title))
        .map((t) => ({ ...t, id: uid('pt'), date }));

      return {
        ...prev,
        profile: { ...prev.profile, examMode: mode === 'exam' },
        dailyPlans: {
          ...prev.dailyPlans,
          [date]: {
            ...existing,
            targetMinutes: mode === 'balanced' ? 150 : 75,
            tasks: [...existing.tasks, ...newTasks],
          },
        },
      };
    });
  };

  const togglePortfolioReadiness = (id: string) => {
    setState((prev) => ({
      ...prev,
      portfolioReadiness: (prev.portfolioReadiness ?? []).map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      ),
    }));
  };

  const updatePortfolioReadiness = (id: string, patch: Partial<PortfolioReadinessItem>) => {
    setState((prev) => ({
      ...prev,
      portfolioReadiness: (prev.portfolioReadiness ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  };

  const contextValue = useMemo<AppContextValue>(
    () => ({
      activeWorkspace,
      switchWorkspace,
      state,
      friendState,
      activeSection,
      focusedPhaseId,
      focusedTopicId,
      focusedMilestoneId,
      theme: uiPrefs.theme,
      toggleTheme,
      sidebarCollapsed: uiPrefs.collapsed,
      setSidebarCollapsed,
      toasts,
      notify,
      dismissToast,
      navigate,
      clearFocus,
      updateTopic,
      addTopic,
      deleteTopic,
      moveTopic,
      updatePhase,
      addPhase,
      deletePhase,
      updateMathTopic,
      addMathTopic,
      deleteMathTopic,
      updateDsaProblem,
      addDsaProblem,
      deleteDsaProblem,
      toggleSopyChecklist,
      addSopyTask,
      updateSopyTask,
      moveSopyTask,
      deleteSopyTask,
      addCalendarEvent,
      updateCalendarEvent,
      deleteCalendarEvent,
      ensureDailyPlan,
      updateDailyPlanMeta,
      addPlannerTask,
      updatePlannerTask,
      postponePlannerTask,
      deletePlannerTask,
      applyDailyPlanPreset,
      addStudyLog,
      deleteStudyLog,
      togglePortfolioReadiness,
      updatePortfolioReadiness,
      addResource,
      updateResource,
      deleteResource,
      updateProfile,
      importBackup,
      resetAllData,
      setActiveFriendRoadmap,
      createFriendRoadmap,
      deleteFriendRoadmap,
      updateFriendRoadmapMeta,
      updateFriendTopic,
      addFriendTopic,
      deleteFriendTopic,
      updateFriendPhase,
      addFriendPhase,
      deleteFriendPhase,
      updateFriendProject,
      toggleFriendProjectDeliverable,
      addFriendProject,
      deleteFriendProject,
      addFriendCalendarEvent,
      updateFriendCalendarEvent,
      deleteFriendCalendarEvent,
      ensureFriendDailyPlan,
      updateFriendDailyPlanMeta,
      addFriendPlannerTask,
      updateFriendPlannerTask,
      postponeFriendPlannerTask,
      deleteFriendPlannerTask,
      addFriendStudyLog,
      deleteFriendStudyLog,
      addFriendResource,
      updateFriendResource,
      deleteFriendResource,
      updateFriendProfile,
      importFriendBackup,
      resetFriendData,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      activeWorkspace,
      state,
      friendState,
      activeSection,
      focusedPhaseId,
      focusedTopicId,
      focusedMilestoneId,
      uiPrefs,
      toasts,
    ],
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

