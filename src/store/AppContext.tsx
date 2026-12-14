import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  CalendarEvent,
  DailyPlan,
  DsaProblem,
  LibraryResource,
  MathTopic,
  NavSection,
  PlannerTask,
  RoadmapPhase,
  RoadmapTopic,
  SopyKanbanColumn,
  SopyTask,
  StudySessionLog,
  UserProfile,
} from '../types';
import { createInitialState, loadAppState, migrateAndValidateState, saveAppState } from './storage';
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
  state: AppState;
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
  addStudyLog: (log: Omit<StudySessionLog, 'id' | 'createdAt'>) => void;
  deleteStudyLog: (id: string) => void;

  // Resource Library actions
  addResource: (resource: Omit<LibraryResource, 'id' | 'createdAt'>) => void;
  updateResource: (id: string, patch: Partial<LibraryResource>) => void;
  deleteResource: (id: string) => void;

  // Settings / Backup
  updateProfile: (patch: Partial<UserProfile>) => void;
  importBackup: (jsonData: unknown) => { ok: boolean; error?: string };
  resetAllData: () => void;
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
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [focusedPhaseId, setFocusedPhaseId] = useState<string | null>(null);
  const [focusedTopicId, setFocusedTopicId] = useState<string | null>(null);
  const [focusedMilestoneId, setFocusedMilestoneId] = useState<string | null>(null);
  const [uiPrefs, setUiPrefs] = useState<{ theme: 'dark' | 'light'; collapsed: boolean }>(() =>
    loadUiPrefs(),
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  // Debounce expensive JSON.stringify + localStorage writes to prevent typing/click lag,
  // while flushing synchronously on page hide/unload so no edits are lost.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveAppState(state);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const flush = () => saveAppState(latestStateRef.current);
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

  const navigate = useCallback((target: NavigationTarget | NavSection) => {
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

  // Roadmap CRUD
  const updateTopic = (phaseId: string, topicId: string, patch: Partial<RoadmapTopic>) => {
    setState((prev) => ({
      ...prev,
      phases: prev.phases.map((p) =>
        p.id !== phaseId
          ? p
          : {
              ...p,
              topics: p.topics.map((t) => {
                if (t.id !== topicId) return t;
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
      ),
    }));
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

  // Math CRUD
  const updateMathTopic = (id: string, patch: Partial<MathTopic>) => {
    setState((prev) => ({
      ...prev,
      mathTopics: prev.mathTopics.map((m) => {
        if (m.id !== id) return m;
        const nextStatus = patch.status ?? m.status;
        let completedAt = m.completedAt;
        if ((nextStatus === 'Completed' || nextStatus === 'Already Known') && !completedAt) {
          completedAt = new Date().toISOString();
        } else if (nextStatus !== 'Completed' && nextStatus !== 'Already Known') {
          completedAt = undefined;
        }
        return { ...m, ...patch, status: nextStatus, completedAt };
      }),
    }));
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

  const contextValue = useMemo<AppContextValue>(
    () => ({
      state,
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
      addStudyLog,
      deleteStudyLog,
      addResource,
      updateResource,
      deleteResource,
      updateProfile,
      importBackup,
      resetAllData,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, activeSection, focusedPhaseId, focusedTopicId, focusedMilestoneId, uiPrefs, toasts],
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

