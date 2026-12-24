export type WorkspaceId = 'personal' | 'friend';

export type PersonalNavSection =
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

export type FriendNavSection =
  | 'friend-dashboard'
  | 'friend-roadmap'
  | 'friend-projects'
  | 'friend-calendar'
  | 'friend-planner'
  | 'friend-resources'
  | 'friend-analytics'
  | 'friend-reports'
  | 'friend-preferences'
  | 'friend-data';

export type NavSection = PersonalNavSection | FriendNavSection;

export type TopicStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Learning'
  | 'Practising'
  | 'Completed'
  | 'Skipped';
export type TopicPriority = 'Essential' | 'Important' | 'Advanced';
export type CurriculumTier = 'Core' | 'Optional';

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
  needsRevision?: boolean;
  priority: TopicPriority;
  tier?: CurriculumTier;
  estimatedHours: number;
  prerequisites: string[]; // Topic IDs
  linkedSopyMilestoneIds?: string[];
  linkedSopyTaskIds?: string[];
  linkedMathTopicIds?: string[];
  isCustom?: boolean;
  isLegacyPreserved?: boolean;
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
  estimatedDuration?: string;
  jobRelevance?: string;
  hardwareNote?: string;
  technologies: string[];
  practicalAssignment: string;
  milestoneTitle: string;
  linkedSopyMilestones?: string[];
  prerequisites?: string[];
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
  connectedTopicId?: string;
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
  objective?: string;
  relatedPhaseId?: string;
  estimatedEffort?: string;
  isOptionalForRelease?: boolean;
  prerequisites: string[];
  roadmapConnections: string[];
  deliverables: string[];
  acceptanceCriteria?: string[];
  resources?: ResourceLink[];
  checklist: SopyChecklistItem[];
}

export interface SopyTask {
  id: string;
  milestoneId: string;
  title: string;
  description: string;
  column: SopyKanbanColumn;
  priority: TopicPriority;
  estimatedHours?: number;
  dependencies?: string[];
  subtasks?: SopyChecklistItem[];
  linkedTopicIds?: string[];
  dueDate?: string;
  testChecklist?: SopyChecklistItem[];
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
  linkedTopicId?: string;
  linkedSopyTaskId?: string;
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

export interface PortfolioReadinessItem {
  id: string;
  label: string;
  description: string;
  category: 'SoPY Demo' | 'Documentation' | 'Quality & Eval' | 'Applications & DSA';
  completed: boolean;
  evidenceUrl?: string;
  notes?: string;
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
  dsaWeeklyTarget?: number;
  examMode?: boolean;
  pinnedPhaseId?: string;
  lastActiveTopicId?: string;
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
  portfolioReadiness?: PortfolioReadinessItem[];
}

/* ---------- Isolated Friend Workspace (Java + Cloud Career Track) ---------- */

export type FriendLearningCategory =
  | 'Java'
  | 'Spring Boot'
  | 'AWS & Cloud'
  | 'DevOps'
  | 'Linux & Networking'
  | 'Project';

export type FriendRoadmapCategory =
  | 'Java & Backend'
  | 'Cloud'
  | 'DevOps'
  | 'Linux & Networking'
  | 'System Design'
  | 'Custom';

export interface FriendRoadmap {
  id: string;
  title: string;
  subtitle: string;
  category: FriendRoadmapCategory;
  description: string;
  isPrimary?: boolean;
  pinnedPhaseId?: string;
  createdAt: string;
  phases: RoadmapPhase[];
}

export type FriendProjectStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface FriendProjectDeliverable {
  id: string;
  text: string;
  completed: boolean;
}

export interface FriendProjectMilestone {
  id: string;
  order: number;
  title: string;
  description: string;
  roadmapId: string;
  linkedPhaseNumber?: number;
  techStack: string[];
  status: FriendProjectStatus;
  githubUrl: string;
  documentationUrl: string;
  notes: string;
  deliverables: FriendProjectDeliverable[];
  completedAt?: string;
}

export type FriendCalendarEventKind =
  | 'Study Session'
  | 'Task Deadline'
  | 'Exam Date'
  | 'Project Session';

export interface FriendCalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  durationMinutes: number;
  category: FriendLearningCategory;
  kind: FriendCalendarEventKind;
  completed: boolean;
  linkedTopicId?: string;
  notes: string;
}

export interface FriendPlannerTask {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: FriendLearningCategory;
  estimatedMinutes: number;
  actualMinutes: number;
  completed: boolean;
  postponedFrom?: string;
  linkedLabel?: string;
  notes: string;
}

export interface FriendDailyPlan {
  date: string; // YYYY-MM-DD
  targetMinutes: number;
  notes: string;
  tasks: FriendPlannerTask[];
}

export interface FriendStudySessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  category: FriendLearningCategory;
  durationMinutes: number;
  title: string;
  linkedTopicId?: string;
  createdAt: string;
}

export type FriendResourceType =
  | 'YouTube Course'
  | 'Documentation'
  | 'Tutorial'
  | 'GitHub Repo'
  | 'Course'
  | 'Personal Note';

export interface FriendResource {
  id: string;
  title: string;
  creator: string;
  url: string;
  type: FriendResourceType;
  category: FriendLearningCategory | 'General';
  roadmapId?: string;
  linkedTopicIds: string[];
  completed: boolean;
  bookmarked: boolean;
  notes: string;
  createdAt: string;
}

export interface FriendProfile {
  name: string;
  targetRole: string;
  primaryLanguage: string;
  primaryCloud: string;
  weeklyStudyGoalHours: number;
  pinnedRoadmapId?: string;
}

export interface FriendWorkspaceState {
  schemaVersion: number;
  lastUpdated: string;
  profile: FriendProfile;
  activeRoadmapId: string;
  roadmaps: FriendRoadmap[];
  projects: FriendProjectMilestone[];
  calendarEvents: FriendCalendarEvent[];
  dailyPlans: Record<string, FriendDailyPlan>;
  studyLogs: FriendStudySessionLog[];
  resources: FriendResource[];
}

export interface MultiWorkspaceBackup {
  workspaceBundle: true;
  schemaVersion: number;
  exportedAt: string;
  myWorkspace: AppState;
  friendWorkspace: FriendWorkspaceState;
}

