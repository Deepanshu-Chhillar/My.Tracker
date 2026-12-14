export type NavSection =
  | 'dashboard'
  | 'roadmap'
  | 'math'
  | 'dsa'
  | 'sopy'
  | 'calendar'
  | 'planner'
  | 'resources'
  | 'analytics'
  | 'reports'
  | 'preferences'
  | 'data'
  | 'settings';

export type TopicStatus = 'Not Started' | 'Learning' | 'Practising' | 'Completed';
export type TopicPriority = 'Essential' | 'Important' | 'Advanced';

export interface ResourceLink {
  id: string;
  title: string;
  url: string;
}

export interface RoadmapTopic {
  id: string;
  title: string;
  module: string;
  subtopics: string[];
  status: TopicStatus;
  priority: TopicPriority;
  estimatedHours: number;
  prerequisites: string[]; // Topic IDs
  notes: string;
  resources: ResourceLink[];
  practicalTask: string;
  completedAt?: string;
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: number;
  title: string;
  subtitle: string;
  goal: string;
  hardwareNote?: string;
  technologies: string[];
  practicalAssignment: string;
  milestoneTitle: string;
  completionCriteria: string[];
  isOptionalForInitialJob?: boolean;
  topics: RoadmapTopic[];
}

export type MathStatus =
  | 'Already Known'
  | 'Not Started'
  | 'Learning'
  | 'Practising'
  | 'Completed';

export interface MathTopic {
  id: string;
  title: string;
  category: 'Linear Algebra' | 'Probability & Statistics' | 'Calculus & Optimization';
  status: MathStatus;
  estimatedHours: number;
  connectedPhaseId: string;
  connectedTopicLabel: string;
  whyItMatters: string;
  notes: string;
  resources: ResourceLink[];
  completedAt?: string;
}

export type DsaDifficulty = 'Easy' | 'Medium' | 'Hard';
export type DsaStatus = 'Todo' | 'Attempted' | 'Solved' | 'Revisit';

export interface DsaProblem {
  id: string;
  name: string;
  topic: string;
  difficulty: DsaDifficulty;
  link: string;
  dateSolved?: string;
  status: DsaStatus;
  notes: string;
  approach: string;
  revisionDate?: string;
  attempts: number;
}

export type SopyKanbanColumn =
  | 'Backlog'
  | 'To Do'
  | 'In Progress'
  | 'Testing'
  | 'Completed';

export interface SopyChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface SopyMilestone {
  id: string;
  code: string;
  title: string;
  description: string;
  prerequisites: string[];
  roadmapConnections: string[];
  deliverables: string[];
  checklist: SopyChecklistItem[];
}

export interface SopyTask {
  id: string;
  milestoneId: string;
  title: string;
  description: string;
  column: SopyKanbanColumn;
  priority: TopicPriority;
  acceptanceCriteria: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface SopyComponentSpec {
  id: string;
  name: string;
  summary: string;
  responsibilities: string[];
}

export type LearningCategory = 'AI' | 'ML' | 'DSA' | 'Mathematics' | 'SoPY';
export type CalendarEventKind =
  | 'Study Session'
  | 'Task Deadline'
  | 'Exam Date'
  | 'DSA Practice'
  | 'SoPY Session';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  durationMinutes: number;
  category: LearningCategory;
  kind: CalendarEventKind;
  completed: boolean;
  linkedTopicId?: string;
  notes: string;
}

export interface PlannerTask {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: LearningCategory;
  estimatedMinutes: number;
  actualMinutes: number;
  completed: boolean;
  postponedFrom?: string;
  linkedLabel?: string;
  notes: string;
}

export interface DailyPlan {
  date: string; // YYYY-MM-DD
  targetMinutes: number;
  notes: string;
  tasks: PlannerTask[];
}

export interface StudySessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  category: LearningCategory;
  durationMinutes: number;
  title: string;
  linkedTopicId?: string;
  createdAt: string;
}

export type ResourceType =
  | 'Documentation'
  | 'YouTube Course'
  | 'Tutorial'
  | 'GitHub Repo'
  | 'Research Paper'
  | 'Personal Note';

export interface LibraryResource {
  id: string;
  title: string;
  url: string;
  type: ResourceType;
  category: LearningCategory | 'General';
  linkedTopicIds: string[];
  linkedMilestoneIds: string[];
  notes: string;
  bookmarked: boolean;
  createdAt: string;
}

export interface UserProfile {
  name: string;
  degree: string;
  primaryLanguage: string;
  targetRole: string;
  longTermSpecialization: string;
  hardware: {
    cpu: string;
    gpu: string;
    ram: string;
  };
  weeklyStudyGoalHours: number;
  dsaTargetCount: number;
  pinnedPhaseId?: string;
}

export interface AppState {
  schemaVersion: number;
  lastUpdated: string;
  profile: UserProfile;
  phases: RoadmapPhase[];
  mathTopics: MathTopic[];
  dsaProblems: DsaProblem[];
  sopyMilestones: SopyMilestone[];
  sopyTasks: SopyTask[];
  calendarEvents: CalendarEvent[];
  dailyPlans: Record<string, DailyPlan>;
  studyLogs: StudySessionLog[];
  resources: LibraryResource[];
}

