import React, { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion, useInView, useMotionValue, useSpring, useTransform } from 'motion/react';
import { useApp } from '../store/AppContext';
import { LearningCategory } from '../types';
import {
  CATEGORY_COLORS,
  getCurrentPhase,
  getCurrentStreak,
  getDsaStats,
  getMinutesByDate,
  getNextRecommendedTopic,
  getOverallRoadmapStats,
  getPhaseStats,
  getSopyStats,
  getWeeklyStudyHours,
} from '../utils/metrics';
import { addDays, formatMonthDay, getStartOfWeek, getTodayStr } from '../utils/date';
import {
  BlurText,
  Button,
  CountUp,
  EASE,
  Logo,
  Mark,
  Rise,
  Tag,
  TypeText,
} from '../components/baton/BatonPrimitives';
import Manifesto from '../components/baton/Manifesto';
import { inputClass, selectClass } from '../components/ui';

function useIsMobile(bp = 1024) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.innerWidth < bp);
  useEffect(() => {
    const q = window.matchMedia(`(max-width: ${bp - 1}px)`);
    const on = () => setM(q.matches);
    on();
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, [bp]);
  return m;
}

/* ---------- Hero Flow Card (Connected to Live AppState) ---------- */

type Box = { l: number; t: number; w: number; h: number };
type FlowLayout = {
  w: number;
  h: number;
  trigger: Box;
  cond: Box;
  ledger: Box;
  approve: Box;
  wait: { l: number; t: number };
  trueAt: { l: number; t: number };
  elseAt: { l: number; t: number };
  edges: { d: string; hot: boolean }[];
  pulse: string;
  origin: { l: number; t: number };
};

const WIDE: FlowLayout = {
  w: 52,
  h: 26,
  trigger: { l: -8, t: 13.2, w: 13.8, h: 5.3 },
  cond: { l: 11.6, t: 7.4, w: 15.2, h: 5.4 },
  ledger: { l: 11.6, t: 18.8, w: 15.2, h: 5.4 },
  approve: { l: 32.8, t: 13.4, w: 13.8, h: 5.6 },
  wait: { l: 32.8, t: 20.5 },
  trueAt: { l: 6.6, t: 9.9 },
  elseAt: { l: 6.6, t: 16.9 },
  edges: [
    { d: 'M5.8 15.85 C8.8 15.85 8.6 10.1 11.6 10.1', hot: true },
    { d: 'M5.8 15.85 C8.8 15.85 8.6 21.5 11.6 21.5', hot: false },
    { d: 'M26.8 10.1 C30 10.1 29.6 16.2 32.8 16.2', hot: true },
    { d: 'M26.8 21.5 C30 21.5 29.6 16.2 32.8 16.2', hot: false },
  ],
  pulse: 'M5.8 15.85 C8.8 15.85 8.6 10.1 11.6 10.1 L26.8 10.1 C30 10.1 29.6 16.2 32.8 16.2',
  origin: { l: -8, t: 15.85 },
};

const TALL: FlowLayout = {
  w: 30,
  h: 27.5,
  trigger: { l: 9, t: 0.6, w: 12, h: 4.4 },
  cond: { l: 0, t: 9.6, w: 13.6, h: 4.6 },
  ledger: { l: 16.4, t: 9.6, w: 13.6, h: 4.6 },
  approve: { l: 7.5, t: 19, w: 15, h: 4.8 },
  wait: { l: 12.4, t: 24.8 },
  trueAt: { l: 7.6, t: 6.2 },
  elseAt: { l: 19.2, t: 6.2 },
  edges: [
    { d: 'M15 5 C15 7.6 6.8 7 6.8 9.6', hot: true },
    { d: 'M15 5 C15 7.6 23.2 7 23.2 9.6', hot: false },
    { d: 'M6.8 14.2 C6.8 16.8 15 16.4 15 19', hot: true },
    { d: 'M23.2 14.2 C23.2 16.8 15 16.4 15 19', hot: false },
  ],
  pulse: 'M15 5 C15 7.6 6.8 7 6.8 9.6 L6.8 14.2 C6.8 16.8 15 16.4 15 19',
  origin: { l: 15, t: 0.6 },
};

function FlowNode({
  box,
  name,
  sub,
  delay,
  show,
  accent = false,
  onClick,
}: {
  box: Box;
  name: string;
  sub: string;
  delay: number;
  show: boolean;
  accent?: boolean;
  onClick?: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      className={`absolute flex flex-col justify-center rounded-[0.7em] border px-[1.3em] text-left cursor-pointer transition-colors ${
        accent
          ? 'border-lime/25 bg-[#161b10]/90 hover:border-lime/55'
          : 'border-white/[0.07] bg-[#101210]/92 hover:border-white/25'
      } shadow-[0_1em_2em_-1em_rgb(0_0_0/0.9)]`}
      style={{ left: `${box.l}em`, top: `${box.t}em`, width: `${box.w}em`, height: `${box.h}em` }}
      initial={{ opacity: 0, scale: 0.94, filter: 'blur(6px)' }}
      animate={show ? { opacity: 1, scale: 1, filter: 'blur(0px)' } : undefined}
      transition={{ duration: 0.7, ease: EASE, delay }}
    >
      <span className="text-[1.15em] leading-tight tracking-[-0.01em] text-ink truncate w-full">
        {name}
      </span>
      <span className="mt-[0.35em] font-mono text-[0.95em] text-dim truncate w-full">{sub}</span>
      <span className="absolute top-1/2 -left-[0.25em] h-[0.5em] w-[0.5em] -translate-y-1/2 rounded-full border border-white/40 bg-void" />
      <span className="absolute top-1/2 -right-[0.25em] h-[0.5em] w-[0.5em] -translate-y-1/2 rounded-full bg-white/80" />
    </motion.button>
  );
}

function ToolIcon({ i }: { i: number }) {
  const paths = [
    'M8 6.5 15.5 12 12 12.6 10.4 16Z',
    'M12 7v10M7 12h10',
    'M8 15c0-4 2-6 6-6h2m0 0-2.4-2.4M16 9l-2.4 2.4',
    'M10 8.5 6.5 12l3.5 3.5M14 8.5l3.5 3.5-3.5 3.5',
  ];
  return (
    <svg viewBox="0 0 24 24" className="h-[1.2em] w-[1.2em]" aria-hidden>
      <path
        d={paths[i]}
        fill={i === 0 ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={i === 0 ? 0.8 : 1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const STACK_APPS = [
  ['PY', 'python'],
  ['FA', 'fastapi'],
  ['HF', 'transformers'],
  ['PT', 'pytorch'],
  ['LC', 'llama.cpp'],
  ['CH', 'chromadb'],
  ['DK', 'docker'],
  ['SP', 'sopy'],
] as const;

export const DashboardView: React.FC<{ show?: boolean }> = ({ show = true }) => {
  const {
    state,
    navigate,
    updatePlannerTask,
    addPlannerTask,
    toggleSopyChecklist,
    updateProfile,
    addStudyLog,
    notify,
  } = useApp();

  const today = getTodayStr();
  const mobile = useIsMobile(1024);
  const L = mobile ? TALL : WIDE;

  const overall = getOverallRoadmapStats(state.phases);
  const currentPhase = getCurrentPhase(state);
  const nextRec = getNextRecommendedTopic(state.phases);
  const weeklyHours = getWeeklyStudyHours(state, today);
  const dsaStats = getDsaStats(state);
  const sopyStats = getSopyStats(state);
  const streak = getCurrentStreak(state, today);
  const minutesByDate = useMemo(() => getMinutesByDate(state), [state]);
  const mathDone = state.mathTopics.filter(
    (m) => m.status === 'Completed' || m.status === 'Already Known',
  ).length;

  const todayPlan = state.dailyPlans[today];
  const todayTasks = todayPlan?.tasks ?? [];
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickTaskCat, setQuickTaskCat] = useState<LearningCategory>('AI');

  // Closing CTA quick session log
  const [quickLogNote, setQuickLogNote] = useState('');
  const [quickLogSent, setQuickLogSent] = useState(false);

  // Tilted card spring
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const rotY = useTransform(sx, (v) => -13 + v * 4);
  const rotX = useTransform(sy, (v) => 5 - v * 4);

  useEffect(() => {
    if (mobile) return;
    const move = (e: globalThis.PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [mobile, mx, my]);

  // Stack strip animation
  const [activeApp, setActiveApp] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setActiveApp((a) => (a + 1) % 6), 1400);
    return () => window.clearInterval(id);
  }, []);

  const recentRuns = useMemo(() => {
    const items: { at: string; name: string; ms: string; live: boolean; section: 'roadmap' | 'dsa' | 'planner' }[] = [];
    for (const l of state.studyLogs.slice(0, 3)) {
      items.push({ at: l.date.slice(5), name: l.title, ms: `${l.durationMinutes}m`, live: l.date === today, section: 'planner' });
    }
    for (const p of state.phases) {
      for (const t of p.topics) {
        if (t.status === 'Completed' && t.completedAt) {
          items.push({
            at: t.completedAt.slice(5, 10),
            name: t.title,
            ms: `P${p.phaseNumber}`,
            live: t.completedAt.slice(0, 10) === today,
            section: 'roadmap',
          });
        }
      }
    }
    for (const d of state.dsaProblems) {
      if (d.status === 'Solved' && d.dateSolved) {
        items.push({
          at: d.dateSolved.slice(5),
          name: d.name,
          ms: d.difficulty,
          live: d.dateSolved === today,
          section: 'dsa',
        });
      }
    }
    const sorted = items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3);
    if (sorted.length > 0) return sorted;
    return [
      { at: 'phase-1', name: 'python engineering', ms: `${getPhaseStats(state.phases[0]).pct}%`, live: true, section: 'roadmap' as const },
      { at: 'dsa-a2z', name: 'striver a2z sheet', ms: `${dsaStats.solvedCount}/${dsaStats.target}`, live: false, section: 'dsa' as const },
      { at: 'sopy-s0', name: sopyStats.activeMilestone?.title.toLowerCase() ?? 'sopy core', ms: sopyStats.activeMilestone?.code ?? 'S0', live: false, section: 'roadmap' as const },
    ];
  }, [state.studyLogs, state.phases, state.dsaProblems, today, dsaStats, sopyStats]);

  // Weekly bars data (Mon -> Sun) from real minutesByDate
  const weekStart = getStartOfWeek(today);
  const weekDaysBars = useMemo(() => {
    const labels = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    const raw = labels.map((day, idx) => {
      const dateStr = addDays(weekStart, idx);
      const mins = minutesByDate.get(dateStr) ?? 0;
      return { day, dateStr, mins, isToday: dateStr === today };
    });
    const maxMins = Math.max(120, ...raw.map((r) => r.mins));
    return raw.map((r) => ({ ...r, ratio: Math.max(0.08, r.mins / maxMins) }));
  }, [weekStart, minutesByDate, today]);

  // Goal slider (5h to 40h/wk) connected directly to profile.weeklyStudyGoalHours
  const goalSliderTrack = useRef<HTMLDivElement>(null);
  const goalHours = Math.min(40, Math.max(5, state.profile.weeklyStudyGoalHours));
  const goalPos = (goalHours - 5) / 35;
  const remainingRoadmapHours = Math.max(0, overall.totalHours - overall.completedHours);
  const estimatedWeeks = Math.max(1, Math.ceil(remainingRoadmapHours / goalHours));

  const setGoalFromPointer = (clientX: number) => {
    const r = goalSliderTrack.current!.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    const hrs = Math.round(5 + p * 35);
    updateProfile({ weeklyStudyGoalHours: hrs });
  };

  const handleQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    addPlannerTask(today, {
      title: quickTaskTitle.trim(),
      category: quickTaskCat,
      estimatedMinutes: 45,
      actualMinutes: 0,
      completed: false,
      notes: '',
    });
    setQuickTaskTitle('');
    notify('Added target to today’s plan.');
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aiml-command-center-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported full JSON workspace backup.');
  };

  // Phase sparkline points for CountUp section
  const phaseSpark = useMemo(() => {
    const w = 500;
    const h = 90;
    const pts = state.phases.map((p, i) => {
      const pct = getPhaseStats(p).pct / 100;
      const x = (i / Math.max(1, state.phases.length - 1)) * w;
      const y = h - Math.max(0.05, pct) * (h - 10);
      return [x, y] as const;
    });
    const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    return { d, last: pts[pts.length - 1] ?? [w, h], w, h };
  }, [state.phases]);

  // In-view triggers
  const timelineRef = useRef<HTMLDivElement>(null);
  const timelineInView = useInView(timelineRef, { once: true, margin: '0px 0px -15% 0px' });
  const barsRef = useRef<HTMLDivElement>(null);
  const barsInView = useInView(barsRef, { once: true, margin: '0px 0px -15% 0px' });
  const ringRef = useRef<HTMLDivElement>(null);
  const ringInView = useInView(ringRef, { once: true, margin: '0px 0px -15% 0px' });
  const numsRef = useRef<HTMLDivElement>(null);
  const numsInView = useInView(numsRef, { once: true, margin: '0px 0px -15% 0px' });

  const ringCirc = 2 * Math.PI * 44;

  return (
    <div className="flex-1">
      {/* ==================== 1. HERO (Sharp glowing fibres, pose = hero) ==================== */}
      <section id="top" data-pose="hero" className="relative overflow-x-clip">
        <div className="dot-grid pointer-events-none absolute inset-0" aria-hidden />
        <div className="frame relative grid min-h-[100svh] grid-cols-1 items-center pt-24 pb-14 md:block md:pt-[clamp(140px,18vw,340px)] md:pb-[6vw]">
          <div className="relative z-10 lg:max-w-[46vw]">
            <motion.div
              className="inline-flex items-center gap-[0.8em] rounded-[0.4em] border border-lime/30 bg-black/40 px-[0.9em] py-[0.45em] text-[12px] md:text-[clamp(12px,0.95vw,18px)]"
              initial={{ opacity: 0 }}
              animate={show ? { opacity: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <span className="h-[0.42em] w-[0.42em] bg-lime" />
              <TypeText
                text={`phase ${currentPhase?.phaseNumber ?? 1} / ${overall.completed}/${overall.total} topics · ${dsaStats.solvedCount} dsa`}
                trigger={show}
                delay={0.15}
                speed={26}
                className="text-ink/85"
              />
            </motion.div>

            <h1
              id="hero-title"
              className="mt-6 text-[clamp(42px,5.05vw,100px)] leading-[1.02] font-medium tracking-[-0.035em] md:mt-[3vw]"
            >
              <BlurText as="span" text="The baton never" trigger={show} delay={0.15} className="block" />{' '}
              <BlurText
                as="span"
                text="*hits the floor.*"
                trigger={show}
                delay={0.35}
                className="block pt-[0.08em] text-[1.06em]"
              />
            </h1>

            <BlurText
              as="p"
              text={`Master Phases 0–8 from Python & Applied AI to RAG, Agents, PyTorch & MLOps while shipping SoPY alongside Striver’s A2Z.`}
              trigger={show}
              delay={0.55}
              stagger={0.018}
              className="mt-5 max-w-[34em] text-[16px] leading-[1.55] text-mute md:mt-[3vw] md:text-[clamp(15px,1.18vw,23px)]"
            />

            <motion.div
              className="mt-7 flex flex-col gap-3 sm:flex-row md:mt-[3vw] md:gap-[0.85vw]"
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={show ? { opacity: 1, y: 0, filter: 'blur(0px)' } : undefined}
              transition={{ duration: 0.9, ease: EASE, delay: 0.8 }}
            >
              <Button
                onClick={() =>
                  nextRec
                    ? navigate({
                        section: 'roadmap',
                        phaseId: nextRec.phase.id,
                        topicId: nextRec.topic.id,
                      })
                    : navigate('roadmap')
                }
                className="h-12 px-6 text-[16px] md:h-[clamp(46px,3.25vw,62px)] md:px-[1.6em] md:text-[clamp(15px,1.08vw,21px)]"
              >
                Continue Learning
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate('sopy')}
                className="h-12 px-6 text-[16px] md:h-[clamp(46px,3.25vw,62px)] md:px-[1.6em] md:text-[clamp(15px,1.08vw,21px)]"
              >
                Open SoPY Board
              </Button>
            </motion.div>

            <p className="mt-5 text-center text-[13px] text-mute/90 sm:text-left md:mt-[2vw] md:text-[clamp(12px,0.95vw,18px)]">
              <TypeText
                text={`local-first persistence / ${state.profile.hardware.gpu.toLowerCase()} / ctrl+k command palette`}
                trigger={show}
                delay={1.05}
                speed={20}
              />
            </p>
          </div>

          {/* Tilted Glass FlowCard (Live Connected Data) */}
          <div className="relative mt-12 text-[clamp(9px,2.7vw,14px)] md:mx-auto md:mt-[8vw] md:max-w-[44em] lg:absolute lg:top-[clamp(115px,15vw,290px)] lg:left-[53.2%] lg:mx-0 lg:mt-0 lg:w-[49em] lg:max-w-none lg:text-[clamp(9px,0.94vw,18px)]">
            <div className={mobile ? '' : '[perspective:1800px]'}>
              <motion.div
                className={`glass relative rounded-[1.6em] ${mobile ? 'p-[1.4em] pb-[1.6em]' : 'py-[2.6em] pr-[2em] pl-[2.9em]'}`}
                style={mobile ? undefined : { rotateY: rotY, rotateX: rotX, transformOrigin: '0% 50%' }}
                initial={{ opacity: 0, x: mobile ? 0 : '6em', y: mobile ? 30 : 0, filter: 'blur(14px)' }}
                animate={show ? { opacity: 1, x: 0, y: 0, filter: 'blur(0px)' } : undefined}
                transition={{ duration: 1.2, ease: EASE, delay: 0.1 }}
              >
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-[1.4em]">
                  <div className="flex items-center gap-[1.1em] text-[1.1em]">
                    <span className="text-mute">AI/ML → SoPY Pipeline</span>
                    <span className="hidden h-[1em] w-px bg-white/15 md:block" />
                    <span className="hidden font-mono text-ink/80 md:inline">
                      {overall.completed}/{overall.total} topics
                    </span>
                  </div>
                  <span className="caret font-mono text-[1.05em] text-lime [animation-duration:2.4s]">
                    active
                  </span>
                </div>

                <div
                  className={`flex ${
                    mobile
                      ? 'mt-[1.2em] flex-row items-center gap-[0.6em]'
                      : 'absolute top-[8.2em] left-[2.9em] flex-col gap-[0.7em]'
                  }`}
                >
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={`grid h-[2.5em] w-[2.5em] place-items-center rounded-[0.55em] border border-white/[0.07] ${
                        i === 0 ? 'bg-white/10 text-ink' : 'bg-white/[0.03] text-ink/55'
                      }`}
                    >
                      <ToolIcon i={i} />
                    </span>
                  ))}
                  {mobile && (
                    <span className="ml-auto rounded-[0.5em] border border-white/[0.07] px-[0.7em] py-[0.3em] font-mono text-[0.95em] text-ink/70">
                      {overall.pct}%
                    </span>
                  )}
                </div>
                {!mobile && (
                  <span className="absolute top-[8.2em] right-[2em] rounded-[0.5em] border border-white/[0.07] bg-white/[0.03] px-[0.75em] py-[0.35em] font-mono text-[0.95em] text-ink/70 tabular-nums">
                    {overall.pct}%
                  </span>
                )}

                <div
                  className={`relative ${mobile ? 'mx-auto mt-[1.6em]' : 'mt-[0.4em] -ml-[2.9em]'}`}
                  style={{ width: `${L.w}em`, maxWidth: mobile ? undefined : '100%', height: `${L.h}em` }}
                >
                  <div className="absolute inset-y-0 left-0" style={{ width: `${L.w}em` }}>
                    <svg
                      className="absolute inset-0 overflow-visible"
                      width={`${L.w}em`}
                      height={`${L.h}em`}
                      viewBox={`0 0 ${L.w} ${L.h}`}
                      aria-hidden
                    >
                      {L.edges.map((e, i) => (
                        <motion.path
                          key={i}
                          d={e.d}
                          fill="none"
                          stroke={e.hot ? '#c8ff4d' : 'rgba(255,255,255,0.28)'}
                          strokeWidth={0.09}
                          initial={{ pathLength: 0 }}
                          animate={show ? { pathLength: 1 } : undefined}
                          transition={{
                            duration: 0.8,
                            ease: EASE,
                            delay: 0.7 + (i % 2) * 0.1 + (i > 1 ? 0.5 : 0),
                          }}
                        />
                      ))}
                      {show && (
                        <circle r={0.28} fill="#e6ffb0">
                          <animateMotion
                            dur="2.6s"
                            begin="1.8s"
                            repeatCount="indefinite"
                            path={L.pulse}
                            keyPoints="0;1"
                            keyTimes="0;1"
                            calcMode="linear"
                          />
                        </circle>
                      )}
                    </svg>
                    <span
                      id="flow-origin"
                      className="absolute h-[0.5em] w-[0.5em]"
                      style={{ left: `${L.origin.l - 0.25}em`, top: `${L.origin.t - 0.25}em` }}
                    />
                    <FlowNode
                      box={L.trigger}
                      name={nextRec ? nextRec.topic.title : 'Roadmap Complete'}
                      sub={nextRec ? `phase ${nextRec.phase.phaseNumber}` : 'all done'}
                      delay={0.45}
                      show={show}
                      onClick={() =>
                        nextRec
                          ? navigate({
                              section: 'roadmap',
                              phaseId: nextRec.phase.id,
                              topicId: nextRec.topic.id,
                            })
                          : navigate('roadmap')
                      }
                    />
                    <FlowNode
                      box={L.cond}
                      name="DSA · Striver A2Z"
                      sub={`${dsaStats.solvedCount}/${dsaStats.target} solved`}
                      delay={0.9}
                      show={show}
                      onClick={() => navigate('dsa')}
                    />
                    <FlowNode
                      box={L.ledger}
                      name="Math Foundations"
                      sub={`${mathDone}/${state.mathTopics.length} covered`}
                      delay={1.0}
                      show={show}
                      onClick={() => navigate('math')}
                    />
                    <FlowNode
                      box={L.approve}
                      name={`SoPY · ${sopyStats.activeMilestone?.code ?? 'S0'}`}
                      sub={sopyStats.activeMilestone?.title ?? 'agent core'}
                      delay={1.45}
                      show={show}
                      accent
                      onClick={() => navigate('sopy')}
                    />
                    {[
                      ['next', L.trueAt],
                      ['math', L.elseAt],
                    ].map(([t, p]) => {
                      const pos = p as { l: number; t: number };
                      return (
                        <motion.span
                          key={t as string}
                          className="absolute rounded-[0.4em] bg-[#191c18] px-[0.5em] py-[0.15em] font-mono text-[1em] text-ink/70"
                          style={{ left: `${pos.l}em`, top: `${pos.t}em` }}
                          initial={{ opacity: 0 }}
                          animate={show ? { opacity: 1 } : undefined}
                          transition={{ delay: 1.1, duration: 0.5 }}
                        >
                          {t as string}
                        </motion.span>
                      );
                    })}
                    <motion.span
                      className="absolute flex items-center gap-[0.5em] rounded-[0.5em] border border-white/[0.08] bg-white/[0.03] px-[0.8em] py-[0.25em] font-mono text-[1em] text-ink/70 tabular-nums"
                      style={{ left: `${L.wait.l}em`, top: `${L.wait.t}em` }}
                      initial={{ opacity: 0, y: 6 }}
                      animate={show ? { opacity: 1, y: 0 } : undefined}
                      transition={{ delay: 1.8, duration: 0.6 }}
                    >
                      <span className="h-[0.35em] w-[0.35em] rounded-full bg-lime" />
                      {weeklyHours}h / wk
                    </motion.span>
                  </div>
                </div>

                {/* Live recent runs */}
                <div className="mt-[1.4em] border-t border-white/[0.06] pt-[1.6em]">
                  <TypeText
                    text="recent workspace runs"
                    trigger={show}
                    delay={1.2}
                    className="text-[1em] text-dim"
                  />
                  <ul className="mt-[1em] space-y-[0.85em] font-mono text-[1.05em]">
                    {recentRuns.map((r, i) => (
                      <motion.li
                        key={`${r.name}-${i}`}
                        initial={{ opacity: 0, x: -10 }}
                        animate={show ? { opacity: 1, x: 0 } : undefined}
                        transition={{ delay: 1.5 + i * 0.15, duration: 0.6, ease: EASE }}
                      >
                        <button
                          type="button"
                          onClick={() => navigate(r.section)}
                          className="w-full flex items-center gap-[1.4em] text-left hover:text-lime transition-colors cursor-pointer"
                        >
                          <span
                            className={`h-[0.4em] w-[0.4em] rounded-full shrink-0 ${
                              r.live ? 'live-dot bg-lime' : 'bg-white/30'
                            }`}
                          />
                          <span className="text-dim shrink-0">{r.at}</span>
                          <span className="text-ink/80 truncate">{r.name}</span>
                          <span className="ml-auto text-ink/55 shrink-0">{r.ms}</span>
                        </button>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Core Tech Stack Strip */}
        <div className="frame relative pt-6 pb-24 md:pt-[3vw] md:pb-[9vw]">
          <TypeText
            text="core engineering stack across phases 0–8 and sopy"
            className="text-[12px] text-dim md:text-[clamp(12px,0.92vw,17px)]"
          />
          <div className="mt-5 flex gap-4 overflow-hidden [mask-image:linear-gradient(90deg,black_55%,transparent_95%)] md:mt-[2vw] md:gap-[3.1vw]">
            {STACK_APPS.map(([code, name], i) => {
              const on = i === activeApp;
              return (
                <motion.div
                  key={code}
                  className="flex shrink-0 flex-col items-center gap-2.5"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.06 }}
                >
                  <span
                    className={`relative grid h-12 w-12 place-items-center rounded-[10px] border font-mono text-[13px] transition-all duration-500 md:h-[clamp(44px,3.9vw,76px)] md:w-[clamp(44px,3.9vw,76px)] md:rounded-[0.8vw] md:text-[clamp(12px,0.85vw,16px)] ${
                      on
                        ? 'border-lime/40 bg-lime/15 text-lime shadow-[0_0_30px_-6px_rgb(200_255_77/0.5)]'
                        : 'border-white/[0.07] bg-white/[0.03] text-ink/45'
                    }`}
                  >
                    {code}
                    {on && (
                      <motion.span
                        layoutId="stack-dot"
                        className="absolute top-1/2 -right-[clamp(10px,1.7vw,34px)] h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-lime"
                        transition={{ duration: 0.6, ease: EASE }}
                      />
                    )}
                  </span>
                  <span
                    className={`font-mono text-[11px] transition-colors md:text-[clamp(11px,0.82vw,15px)] ${
                      on ? 'text-ink/80' : 'text-dim'
                    }`}
                  >
                    {name}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== 2. VEIL (Blurred Aurora Fibres) ==================== */}
      <div className="veil">
        {/* Daily Execution & Live Workspace Rows (Process Layout) */}
        <section id="how" data-pose="flow" className="frame pt-24 pb-10 md:pt-[8vw] md:pb-[4vw]">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_minmax(0,0.52fr)] md:items-end md:gap-[4vw]">
            <div>
              <Rise y={10}>
                <Tag>today &amp; active work</Tag>
              </Rise>
              <BlurText
                text="The real progress happens *in between.*"
                className="mt-5 max-w-[16em] text-[clamp(30px,2.45vw,50px)] leading-[1.12] font-medium tracking-[-0.03em] md:mt-[1.6vw]"
              />
            </div>
            <Rise delay={0.2}>
              <p className="max-w-[30em] text-[15px] leading-[1.6] text-mute md:pb-[0.4vw] md:text-[clamp(14px,1.02vw,20px)]">
                Daily execution, active SoPY engineering checklists, and real weekly study effort—all live and saved locally.
              </p>
            </Rise>
          </div>

          <div className="mt-14 md:mt-[5.5vw]">
            {/* Row 01: Today's Priorities + Live Run Timeline */}
            <div className="grid grid-cols-1 gap-8 border-t border-white/[0.06] py-12 md:grid-cols-12 md:items-center md:gap-[3vw] md:py-[4vw]">
              <div className="md:col-span-5 space-y-4">
                <TypeText text="01 / today’s queue" className="text-[13px] text-lime/75 md:text-[clamp(12px,0.9vw,17px)]" />
                <BlurText
                  as="h3"
                  text={`Priorities for ${formatMonthDay(today)}`}
                  className="text-[24px] leading-tight font-medium tracking-[-0.025em] md:text-[clamp(20px,1.75vw,34px)]"
                />
                <form onSubmit={handleQuickTask} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={quickTaskTitle}
                    onChange={(e) => setQuickTaskTitle(e.target.value)}
                    placeholder="Add focus target for today..."
                    className={`${inputClass} flex-1`}
                  />
                  <div className="flex gap-2">
                    <select
                      value={quickTaskCat}
                      onChange={(e) => setQuickTaskCat(e.target.value as LearningCategory)}
                      className={selectClass}
                    >
                      {(['AI', 'ML', 'DSA', 'Mathematics', 'SoPY'] as LearningCategory[]).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <Button type="submit" className="h-9 px-4 text-xs">
                      Add
                    </Button>
                  </div>
                </form>
                <div className="flex items-center gap-4 text-xs font-mono text-dim">
                  <button
                    type="button"
                    onClick={() => navigate('planner')}
                    className="text-lime hover:underline cursor-pointer"
                  >
                    open daily planner →
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('calendar')}
                    className="hover:text-ink cursor-pointer"
                  >
                    schedule on calendar →
                  </button>
                </div>
              </div>

              <div ref={timelineRef} className="md:col-span-7 md:col-start-6 text-[clamp(10px,2.9vw,13px)] md:text-[clamp(9px,0.94vw,18px)]">
                <div className="glass rounded-[1.4em] px-[2.2em] pt-[1.9em] pb-[2.2em]">
                  <div className="flex items-center justify-between">
                    <TypeText
                      text={`daily plan · ${todayTasks.filter((t) => t.completed).length}/${todayTasks.length} completed`}
                      trigger={timelineInView}
                      className="text-[1em] text-ink/80"
                    />
                    <span className="font-mono text-[0.95em] text-lime tabular-nums">
                      {Math.round(minutesByDate.get(today) ?? 0)}m logged
                    </span>
                  </div>

                  {todayTasks.length === 0 ? (
                    <div className="mt-[1.6em] py-[2.5em] text-center border border-dashed border-white/10 rounded-[0.8em] text-[1.05em] text-mute">
                      No targets queued for today yet — add one on the left to build today’s run timeline.
                    </div>
                  ) : (
                    <div className="mt-[1.4em] border-t border-white/[0.06]">
                      {todayTasks.map((task, idx) => (
                        <div
                          key={task.id}
                          className="grid grid-cols-[1.8em_1fr_auto_5em] items-center gap-2 border-b border-white/[0.05] py-[0.9em] font-mono text-[1em]"
                        >
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() =>
                              updatePlannerTask(today, task.id, {
                                completed: !task.completed,
                                actualMinutes:
                                  !task.completed && task.actualMinutes === 0
                                    ? task.estimatedMinutes
                                    : task.actualMinutes,
                              })
                            }
                            className="accent-[#c8ff4d] cursor-pointer"
                          />
                          <span
                            className={`truncate ${
                              task.completed ? 'line-through text-dim' : 'text-ink/90'
                            }`}
                          >
                            {task.title}
                          </span>
                          <span
                            className={`text-[0.8em] px-2 py-0.5 rounded-full border ${CATEGORY_COLORS[task.category].badge}`}
                          >
                            {task.category}
                          </span>
                          <div className="relative h-[0.75em] rounded-[0.25em] bg-white/[0.05] overflow-hidden">
                            <motion.span
                              className={`block h-full rounded-[0.25em] ${
                                task.completed
                                  ? 'bg-gradient-to-r from-lime-deep to-lime'
                                  : 'bg-[repeating-linear-gradient(90deg,rgb(200_255_77/0.35)_0_2px,transparent_2px_4px)]'
                              }`}
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ delay: 0.1 + idx * 0.08, duration: 0.6, ease: EASE }}
                              style={{ transformOrigin: 'left' }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Row 02: Active SoPY Milestone & Interactive Checklist */}
            <div className="grid grid-cols-1 gap-8 border-t border-white/[0.06] py-12 md:grid-cols-12 md:items-center md:gap-[3vw] md:py-[4vw]">
              <div className="md:col-span-5 md:order-2 md:col-start-8 space-y-3">
                <TypeText text="02 / sopy agent" className="text-[13px] text-lime/75 md:text-[clamp(12px,0.9vw,17px)]" />
                <BlurText
                  as="h3"
                  text={`${sopyStats.activeMilestone?.code ?? 'S0'}: ${sopyStats.activeMilestone?.title ?? 'SoPY Foundation'}`}
                  className="text-[24px] leading-tight font-medium tracking-[-0.025em] md:text-[clamp(20px,1.75vw,34px)]"
                />
                <Rise delay={0.15}>
                  <p className="max-w-[27em] text-[15px] leading-[1.6] text-mute md:text-[clamp(14px,1.08vw,21px)]">
                    {sopyStats.activeMilestone?.description}
                  </p>
                </Rise>
                <div className="pt-2">
                  <Button variant="ghost" onClick={() => navigate('sopy')} className="h-9 px-4 text-xs">
                    Open SoPY Kanban ({sopyStats.inProgressTasks} active)
                  </Button>
                </div>
              </div>

              <Rise className="md:order-1 md:col-span-7 text-[clamp(10px,2.9vw,13px)] md:text-[clamp(9px,0.94vw,18px)]">
                <div className="glass rounded-[1.4em] px-[2.2em] pt-[1.9em] pb-[2em]">
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-[1.2em]">
                    <span className="text-[1.1em] font-medium">
                      #sopy-{sopyStats.activeMilestone?.code.toLowerCase() ?? 's0'}
                    </span>
                    <span className="font-mono text-[0.95em] text-lime">
                      {sopyStats.completedMilestones}/{sopyStats.totalMilestones} milestones
                    </span>
                  </div>
                  <div className="pt-[1.6em] flex gap-[1em]">
                    <span className="grid h-[2.4em] w-[2.4em] shrink-0 place-items-center rounded-[0.6em] bg-lime text-on-lime">
                      <Mark className="h-[60%] w-[60%]" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-[0.9em]">
                      <p className="text-[1em]">
                        <span className="font-medium">SoPY Checklist</span>
                        <span className="ml-[0.7em] font-mono text-[0.9em] text-dim">
                          {sopyStats.activeMilestone?.roadmapConnections[0] ?? 'Python Core'}
                        </span>
                      </p>
                      <div className="space-y-[0.65em]">
                        {(sopyStats.activeMilestone?.checklist ?? []).map((item) => (
                          <label
                            key={item.id}
                            className="flex items-start gap-[0.7em] text-[1.02em] cursor-pointer text-ink/85 hover:text-ink"
                          >
                            <input
                              type="checkbox"
                              checked={item.completed}
                              onChange={() =>
                                sopyStats.activeMilestone &&
                                toggleSopyChecklist(sopyStats.activeMilestone.id, item.id)
                              }
                              className="mt-[0.25em] accent-[#c8ff4d] cursor-pointer"
                            />
                            <span className={item.completed ? 'line-through text-dim' : ''}>
                              {item.text}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </Rise>
            </div>

            {/* Row 03: Weekly Effort Isometric 3D Bars */}
            <div className="grid grid-cols-1 gap-8 border-t border-white/[0.06] py-12 md:grid-cols-12 md:items-center md:gap-[3vw] md:py-[4vw]">
              <div className="md:col-span-5">
                <TypeText text="03 / consistency" className="text-[13px] text-lime/75 md:text-[clamp(12px,0.9vw,17px)]" />
                <BlurText
                  as="h3"
                  text="Every study minute logged, *never estimated.*"
                  className="mt-3 text-[24px] leading-tight font-medium tracking-[-0.025em] md:mt-[1.4vw] md:text-[clamp(20px,1.75vw,34px)]"
                />
                <Rise delay={0.15}>
                  <p className="mt-3 max-w-[27em] text-[15px] leading-[1.6] text-mute md:mt-[1.2vw] md:text-[clamp(14px,1.08vw,21px)]">
                    Weekly study hours ({weeklyHours}h of {state.profile.weeklyStudyGoalHours}h goal) derive strictly from your completed planner targets, logged sessions, and completed calendar blocks.
                  </p>
                </Rise>
              </div>

              <div ref={barsRef} className="md:col-span-7 md:col-start-6 text-[clamp(10px,2.9vw,13px)] md:text-[clamp(9px,0.94vw,18px)]">
                <div className="glass rounded-[1.4em] px-[2.2em] pt-[1.9em] pb-[1.8em]">
                  <div className="flex justify-between gap-[2em] font-mono text-[1em]">
                    <span className="text-dim">this week (mon–sun)</span>
                    <span className="text-lime tabular-nums">
                      {weeklyHours}h logged · {streak}d streak
                    </span>
                  </div>
                  <svg viewBox="0 0 960 400" className="mt-[1em] w-full overflow-visible" aria-hidden>
                    <defs>
                      <linearGradient id="iso-l" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#2c2f2b" />
                        <stop offset="1" stopColor="#111311" />
                      </linearGradient>
                      <linearGradient id="iso-r" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#3a3d39" />
                        <stop offset="1" stopColor="#1a1c19" />
                      </linearGradient>
                      <linearGradient id="iso-gl" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#47661c" />
                        <stop offset="1" stopColor="#1d2a0b" />
                      </linearGradient>
                      <linearGradient id="iso-gr" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#7aa634" />
                        <stop offset="1" stopColor="#2f4413" />
                      </linearGradient>
                    </defs>
                    <line x1="10" x2="950" y1="370" y2="370" stroke="rgba(255,255,255,0.08)" />
                    {weekDaysBars.map((b, i) => {
                      const cx = 75 + i * ((960 - 150) / 6);
                      const base = 330;
                      const half = 46;
                      const q = 24;
                      const h = b.ratio * 220;
                      const hot = b.isToday;
                      const topY = base - h;
                      const top = `M${cx} ${topY - q} L${cx + half} ${topY} L${cx} ${topY + q} L${cx - half} ${topY}Z`;
                      const left = `M${cx - half} ${topY} L${cx} ${topY + q} L${cx} ${base + q} L${cx - half} ${base}Z`;
                      const right = `M${cx + half} ${topY} L${cx} ${topY + q} L${cx} ${base + q} L${cx + half} ${base}Z`;
                      const d = 0.15 + i * 0.1;
                      return (
                        <g key={b.day}>
                          <motion.g
                            style={{ transformOrigin: `${cx}px ${base + q}px`, transformBox: 'view-box' }}
                            initial={{ scaleY: 0.02 }}
                            animate={barsInView ? { scaleY: 1 } : undefined}
                            transition={{ delay: d, duration: 0.9, ease: EASE }}
                          >
                            <path d={left} fill={hot ? 'url(#iso-gl)' : 'url(#iso-l)'} />
                            <path d={right} fill={hot ? 'url(#iso-gr)' : 'url(#iso-r)'} />
                            <path d={top} fill={hot ? '#3c5617' : '#3d403c'} />
                          </motion.g>
                          <motion.path
                            d={top}
                            fill={hot ? '#c8ff4d' : '#c9ccc6'}
                            initial={{ y: -80, opacity: 0 }}
                            animate={barsInView ? { y: [-80, -40, -24], opacity: [0, 1, 1] } : undefined}
                            transition={{ delay: d + 0.4, duration: 1.2, ease: EASE, times: [0, 0.6, 1] }}
                            style={hot ? { filter: 'drop-shadow(0 0 14px rgb(200 255 77 / 0.6))' } : undefined}
                          />
                          <text
                            x={cx}
                            y={base + q + 56}
                            textAnchor="middle"
                            className="font-mono"
                            fontSize="24"
                            fill={hot ? '#c8ff4d' : '#61665d'}
                          >
                            {b.day}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Scroll-Scrubbed Lime Manifesto */}
        <Manifesto />

        {/* Live Telemetry Bento (Daily Style, Real Data, pose = drift) */}
        <section data-pose="drift" className="frame pt-20 pb-12 md:pt-[7vw] md:pb-[5vw]">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_minmax(0,0.52fr)] md:items-end md:gap-[4vw]">
            <div>
              <Rise y={10}>
                <Tag>workspace telemetry</Tag>
              </Rise>
              <BlurText
                text="Learning velocity, *at a glance.*"
                className="mt-5 max-w-[16em] text-[clamp(30px,2.45vw,50px)] leading-[1.12] font-medium tracking-[-0.03em] md:mt-[1.6vw]"
              />
            </div>
            <Rise delay={0.2}>
              <p className="max-w-[30em] text-[15px] leading-[1.6] text-mute md:pb-[0.4vw] md:text-[clamp(14px,1.02vw,20px)]">
                Four-week activity consistency, overall roadmap completion, DSA difficulty distribution, and phase-by-phase mastery.
              </p>
            </Rise>
          </div>

          <div className="mt-10 grid gap-4 text-[clamp(10px,3vw,13px)] md:mt-[3.4vw] md:gap-[1.5vw] md:text-[clamp(9px,0.92vw,18px)]">
            <Rise className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-[1.5vw]">
              {/* 28-Day Activity Matrix */}
              <div className="glass md:col-span-2 relative overflow-hidden rounded-[1.3em] px-[1.8em] pt-[1.6em] pb-[1.6em]">
                <div className="flex items-start justify-between gap-4">
                  <span className="font-mono text-[0.95em] text-dim">last 28 days, day by day</span>
                  <span className="flex items-center gap-[0.5em] rounded-[0.5em] border border-lime/35 px-[0.8em] py-[0.35em] font-mono text-[0.95em] text-ink/85 tabular-nums">
                    {streak}d current streak
                  </span>
                </div>
                <div className="mt-[1.4em] grid grid-cols-7 gap-[0.55em]">
                  {Array.from({ length: 28 }, (_, i) => {
                    const d = addDays(today, -(27 - i));
                    const mins = minutesByDate.get(d) ?? 0;
                    const hot = mins >= 90;
                    const mid = mins > 0 && mins < 90;
                    return (
                      <div
                        key={d}
                        title={`${d}: ${(mins / 60).toFixed(1)}h`}
                        className={`h-[2.4em] rounded-[0.35em] flex items-center justify-center font-mono text-[0.85em] ${
                          hot
                            ? 'bg-gradient-to-r from-lime-deep to-lime text-on-lime font-medium shadow-[0_0_18px_-2px_rgb(200_255_77/0.55)]'
                            : mid
                            ? 'bg-lime/25 text-lime border border-lime/35'
                            : 'bg-white/[0.04] text-dim border border-white/[0.05]'
                        }`}
                      >
                        {d.slice(8)}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Overall Roadmap Ring */}
              <div ref={ringRef} className="glass flex flex-col rounded-[1.3em] px-[1.8em] pt-[1.6em] pb-[1.6em]">
                <span className="font-mono text-[0.95em] text-dim">roadmap mastery</span>
                <div className="relative mx-auto my-[1em] aspect-square w-[9.5em]">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
                    <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r="44"
                      fill="none"
                      stroke="#c8ff4d"
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      initial={{ strokeDashoffset: ringCirc }}
                      animate={ringInView ? { strokeDashoffset: ringCirc * (1 - overall.pct / 100) } : undefined}
                      transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
                      style={{ filter: 'drop-shadow(0 0 4px rgb(200 255 77 / 0.6))' }}
                    />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center text-[2.2em] font-medium tracking-[-0.03em] tabular-nums">
                    {overall.pct}%
                  </span>
                </div>
                <p className="mt-auto text-center text-[1.02em] text-mute tabular-nums">
                  {overall.completed} of {overall.total} topics completed
                </p>
              </div>
            </Rise>

            <Rise delay={0.08} className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-[1.5vw]">
              {/* DSA Difficulty Breakdown */}
              <div className="glass rounded-[1.3em] px-[1.8em] pt-[1.6em] pb-[1.6em] flex flex-col justify-between">
                <span className="font-mono text-[0.95em] text-dim">striver a2z (python)</span>
                <div className="my-[1.4em] space-y-[0.8em] font-mono text-[0.98em]">
                  <div className="flex justify-between">
                    <span className="text-lime">Easy</span>
                    <span className="tabular-nums">
                      {dsaStats.byDifficulty.Easy.solved}/{dsaStats.byDifficulty.Easy.total}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-amber-300">Medium</span>
                    <span className="tabular-nums">
                      {dsaStats.byDifficulty.Medium.solved}/{dsaStats.byDifficulty.Medium.total}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-rose-400">Hard</span>
                    <span className="tabular-nums">
                      {dsaStats.byDifficulty.Hard.solved}/{dsaStats.byDifficulty.Hard.total}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('dsa')}
                  className="text-left font-mono text-[0.95em] text-lime hover:underline cursor-pointer"
                >
                  {dsaStats.revisionCount} due for revision →
                </button>
              </div>

              {/* Phase Pins (P0–P8) */}
              <div className="glass rounded-[1.3em] px-[1.8em] pt-[1.6em] pb-[1.6em] flex flex-col justify-between">
                <span className="font-mono text-[0.95em] text-dim">phases 0–8</span>
                <div className="my-[1.2em] grid grid-cols-5 gap-[0.55em]">
                  {state.phases
                    .filter((p) => p.id !== 'phase-legacy')
                    .map((p) => {
                    const st = getPhaseStats(p);
                    const done = st.pct === 100;
                    const active = p.id === currentPhase?.id || st.completed > 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => navigate({ section: 'roadmap', phaseId: p.id })}
                        title={`Phase ${p.phaseNumber}: ${p.title} (${st.pct}%)`}
                        className={`py-[0.65em] rounded-[0.45em] font-mono text-[0.9em] border transition-colors cursor-pointer ${
                          done
                            ? 'bg-lime text-on-lime border-lime font-semibold'
                            : active
                            ? 'bg-lime/15 text-lime border-lime/40'
                            : 'bg-white/[0.03] text-dim border-white/[0.08] hover:text-ink'
                        }`}
                      >
                        P{p.phaseNumber}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => navigate('roadmap')}
                  className="text-left font-mono text-[0.95em] text-mute hover:text-lime cursor-pointer"
                >
                  explore all phases →
                </button>
              </div>

              {/* Hardware & Math Summary */}
              <div className="glass rounded-[1.3em] px-[1.8em] pt-[1.6em] pb-[1.6em] flex flex-col justify-between">
                <span className="font-mono text-[0.95em] text-dim">environment &amp; math</span>
                <div className="my-[1.2em] space-y-[0.55em] font-mono text-[0.95em] text-ink/85">
                  <div>{state.profile.hardware.cpu}</div>
                  <div className="text-lime">{state.profile.hardware.gpu}</div>
                  <div className="text-mute">{state.profile.hardware.ram}</div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('math')}
                  className="text-left font-mono text-[0.95em] text-mute hover:text-lime cursor-pointer"
                >
                  math track: {mathDone}/{state.mathTopics.length} covered →
                </button>
              </div>
            </Rise>
          </div>
        </section>

        {/* Three Live CountUp Pillars (Numbers Layout) */}
        <section data-pose="drift" className="frame pt-20 pb-24 md:pt-[6vw] md:pb-[8vw]">
          <div ref={numsRef} className="grid grid-cols-1 gap-14 text-[clamp(10px,3.4vw,14px)] md:grid-cols-3 md:gap-[2.8vw] md:text-[clamp(9px,0.94vw,18px)]">
            <div className="flex flex-col">
              <TypeText text="roadmap topics" trigger={numsInView} className="text-[1em] text-dim" />
              <span className="mt-[0.4em] text-[4.2em] leading-none font-medium tracking-[-0.04em]">
                <CountUp to={overall.completed} duration={1.6} />
              </span>
              <span className="mt-[0.9em] font-mono text-[1em] text-mute">
                of {overall.total} topics completed ({overall.completedHours}h / {overall.totalHours}h)
              </span>
              <div className="mt-[2em] h-[6.5em]">
                <svg viewBox={`0 0 ${phaseSpark.w} ${phaseSpark.h + 20}`} className="w-full overflow-visible" aria-hidden>
                  <motion.path
                    d={phaseSpark.d}
                    fill="none"
                    stroke="#c8ff4d"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={numsInView ? { pathLength: 1 } : undefined}
                    transition={{ duration: 1.6, ease: EASE }}
                  />
                  <circle cx={phaseSpark.last[0]} cy={phaseSpark.last[1]} r="5" fill="#c8ff4d" />
                </svg>
              </div>
            </div>

            <div className="flex flex-col">
              <TypeText text="dsa problems" trigger={numsInView} delay={0.1} className="text-[1em] text-dim" />
              <span className="mt-[0.4em] text-[4.2em] leading-none font-medium tracking-[-0.04em]">
                <CountUp to={dsaStats.solvedCount} duration={1.6} />
              </span>
              <span className="mt-[0.9em] font-mono text-[1em] text-mute">
                of {dsaStats.target} Striver A2Z target solved
              </span>
              <div className="mt-[2em] h-[6.5em] flex items-end">
                <div className="flex h-[4em] w-full items-end gap-[0.45em]">
                  {Array.from({ length: 14 }, (_, i) => {
                    const litCount = Math.round((dsaStats.solvedCount / Math.max(1, dsaStats.target)) * 14);
                    const lit = i < litCount;
                    return (
                      <span
                        key={i}
                        className={`h-full flex-1 rounded-[0.35em] ${
                          lit ? 'bg-gradient-to-b from-[#e2ff9e] to-lime' : 'bg-white/[0.06]'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-col">
              <TypeText text="sopy milestones" trigger={numsInView} delay={0.2} className="text-[1em] text-dim" />
              <span className="mt-[0.4em] text-[4.2em] leading-none font-medium tracking-[-0.04em]">
                <CountUp to={sopyStats.completedMilestones} duration={1.6} />
              </span>
              <span className="mt-[0.9em] font-mono text-[1em] text-mute">
                of {sopyStats.totalMilestones} milestones (S0–S13) · {sopyStats.completedTasks}/{sopyStats.totalTasks} tasks
              </span>
              <div className="mt-[2em] h-[6.5em]">
                <div className="mt-[1.8em] h-[0.65em] rounded-full bg-white/[0.07]">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-lime-deep to-lime shadow-[0_0_20px_-2px_rgb(200_255_77/0.6)]"
                    initial={{ width: '0%' }}
                    animate={
                      numsInView
                        ? { width: `${Math.round((sopyStats.completedMilestones / Math.max(1, sopyStats.totalMilestones)) * 100)}%` }
                        : undefined
                    }
                    transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ==================== 3. SHARP RISING WAVES (pose = wave) ==================== */}
      <section data-pose="wave" className="frame pt-20 pb-14 md:pt-[7vw] md:pb-[5vw]">
        <div className="text-[clamp(10px,3.4vw,14px)] md:text-[clamp(9px,0.94vw,18px)]">
          {/* Interactive Weekly Study Pacing Slider (updates AppContext profile!) */}
          <Rise>
            <div className="glass grid grid-cols-1 rounded-[1.5em] md:grid-cols-[1fr_auto]">
              <div className="px-[2.2em] pt-[2.4em] pb-[2.6em] md:px-[2.9em]">
                <span className="font-mono text-[0.95em] text-dim">pacing estimator</span>
                <p className="mt-[0.5em] text-[1.4em] tracking-[-0.02em]">
                  How many hours a week can you commit?
                </p>
                <div
                  ref={goalSliderTrack}
                  role="slider"
                  tabIndex={0}
                  aria-label="Weekly study hours goal"
                  aria-valuemin={5}
                  aria-valuemax={40}
                  aria-valuenow={goalHours}
                  onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setGoalFromPointer(e.clientX);
                  }}
                  onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                      setGoalFromPointer(e.clientX);
                    }
                  }}
                  onKeyDown={(e: KeyboardEvent) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      updateProfile({ weeklyStudyGoalHours: Math.min(40, goalHours + 1) });
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      updateProfile({ weeklyStudyGoalHours: Math.max(5, goalHours - 1) });
                    }
                  }}
                  className="relative mt-[3.2em] h-[2em] cursor-pointer touch-none outline-none md:mr-[5em]"
                >
                  <span className="absolute top-1/2 h-[0.8em] w-full -translate-y-1/2 rounded-full bg-white/[0.07]" />
                  <span
                    className="absolute top-1/2 h-[0.8em] -translate-y-1/2 rounded-full bg-gradient-to-r from-lime-deep/50 to-lime"
                    style={{ width: `${goalPos * 100}%` }}
                  />
                  <span
                    className="absolute top-1/2 h-[2em] w-[2em] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime shadow-[0_0_0_0.35em_rgb(200_255_77/0.15),0_0_30px_rgb(200_255_77/0.6)]"
                    style={{ left: `${goalPos * 100}%` }}
                  />
                </div>
                <div className="mt-[1.2em] flex justify-between font-mono text-[0.95em] text-dim md:mr-[5em]">
                  <span>5h / wk</span>
                  <span>20h / wk</span>
                  <span>40h / wk</span>
                </div>
              </div>

              <div className="border-t border-white/[0.06] px-[2.2em] pt-[2.2em] pb-[2.4em] md:w-[23em] md:border-t-0 md:border-l md:px-[2.9em]">
                <span className="font-mono text-[0.95em] text-dim">saved target</span>
                <p className="mt-[0.6em] flex items-baseline gap-[0.6em] border-b border-white/[0.07] pb-[0.9em]">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={goalHours}
                      initial={{ y: '40%', opacity: 0 }}
                      animate={{ y: '0%', opacity: 1 }}
                      exit={{ y: '-40%', opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="text-[3.3em] font-medium tracking-[-0.04em] tabular-nums"
                    >
                      {goalHours}h
                    </motion.span>
                  </AnimatePresence>
                  <span className="font-mono text-[0.95em] text-mute">a week</span>
                </p>
                <p className="mt-[0.9em] font-mono text-[0.95em] text-dim tabular-nums">
                  ~{estimatedWeeks} weeks for remaining {remainingRoadmapHours}h · {(goalHours / 7).toFixed(1)}h/day
                </p>
                <Button onClick={() => navigate('analytics')} className="mt-[1.4em] h-[3.4em] w-full text-[1.1em]">
                  View Analytics
                </Button>
              </div>
            </div>
          </Rise>

          {/* Closing Brand + Quick Study Log / Backup Card */}
          <div className="mt-10 grid grid-cols-1 gap-4 md:mt-[3vw] md:grid-cols-[0.72fr_1fr] md:gap-[1.5vw]">
            <Rise className="h-full">
              <div className="glass relative flex h-full min-h-[22em] flex-col overflow-hidden rounded-[1.5em] px-[2.3em] pt-[2.3em] pb-[2em]">
                <Mark className="pointer-events-none absolute top-[1.4em] right-[1.2em] h-[12em] w-[12em] text-white/[0.06]" />
                <Logo label="Baton × AI/ML" className="text-[1.45em]" />
                <p className="mt-auto max-w-[18em] text-[1.35em] leading-[1.4] text-ink/90">
                  Python engineering → LLMs → RAG → Agents → ML/DL → Inference → Production &amp; SoPY.
                </p>
                <div className="mt-[1.6em] flex items-center justify-between border-t border-white/[0.08] pt-[1.3em]">
                  <span className="font-mono text-[1em] text-mute">backup</span>
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className="rounded-[0.5em] border border-white/10 bg-white/[0.04] px-[0.9em] py-[0.45em] font-mono text-[0.95em] text-ink/85 hover:border-lime/40 hover:text-lime transition-colors cursor-pointer"
                  >
                    export json
                  </button>
                </div>
              </div>
            </Rise>

            <Rise delay={0.1} className="h-full">
              <div className="flex h-full flex-col rounded-[1.5em] bg-lime px-[2.3em] pt-[2.6em] pb-[2.4em] text-on-lime md:px-[2.9em]">
                <TypeText text="quick capture" className="text-[1em] text-on-lime/60" />
                <BlurText
                  text="Log a 45-min study block *right now.*"
                  className="mt-[0.8em] text-[clamp(28px,2.5vw,50px)] leading-[1.08] font-medium tracking-[-0.035em]"
                />
                <p className="mt-[0.9em] max-w-[44em] text-[1.15em] leading-[1.55] text-on-lime/75">
                  Records directly into your local study logs, increments your streak, and updates weekly telemetry.
                </p>
                <form
                  className="mt-auto flex items-center gap-2 rounded-full bg-white/80 p-[0.35em] pl-[1.4em] shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)] max-md:mt-8"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!quickLogNote.trim()) return;
                    addStudyLog({
                      date: today,
                      category: 'AI',
                      durationMinutes: 45,
                      title: quickLogNote.trim(),
                    });
                    setQuickLogNote('');
                    setQuickLogSent(true);
                    notify('Logged 45m study session.');
                  }}
                >
                  <input
                    type="text"
                    required
                    value={quickLogNote}
                    onChange={(e) => {
                      setQuickLogNote(e.target.value);
                      setQuickLogSent(false);
                    }}
                    placeholder={
                      quickLogSent ? 'Logged 45m! Add another session...' : 'e.g. Phase 1 FastAPI + pytest practice'
                    }
                    className="w-full min-w-0 flex-1 bg-transparent text-[1.1em] text-on-lime outline-none placeholder:text-on-lime/50"
                  />
                  <Button type="submit" variant="dark" className="h-[3em] shrink-0 px-[1.5em] text-[1.02em]">
                    Log 45m
                  </Button>
                </form>
              </div>
            </Rise>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer data-pose="wave" className="bg-gradient-to-b from-void/80 to-void text-[clamp(12px,3.4vw,14px)] backdrop-blur-2xl md:text-[clamp(11px,0.92vw,18px)]">
        <div className="frame pt-8 pb-8 md:pt-[2.5vw] md:pb-[2vw]">
          <div className="flex flex-col gap-2 border-b border-white/[0.07] pb-[1.5em] font-mono text-[0.95em] text-mute md:flex-row md:justify-between">
            <span className="flex items-center gap-[0.6em]">
              <span className="h-[0.42em] w-[0.42em] rounded-full bg-lime" />
              local-first persistence active (schema v{state.schemaVersion})
            </span>
            <span className="flex items-center gap-[0.6em]">
              <span className="h-[0.42em] w-[0.42em] rounded-full bg-lime" />
              {state.profile.degree}
            </span>
            <span className="flex items-center gap-[0.6em]">
              <span className="h-[0.42em] w-[0.42em] rounded-full bg-lime" />
              {state.profile.hardware.gpu}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
