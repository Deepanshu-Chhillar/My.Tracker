import React, { Suspense, lazy, useCallback, useState } from 'react';
import { ReactLenis } from 'lenis/react';
import { MotionConfig } from 'motion/react';
import { AppProvider, useApp } from './store/AppContext';
import { Layout } from './components/Layout';
import Threads from './components/Threads';
import Preloader from './components/Preloader';
import { CursorRing } from './components/baton/BatonPrimitives';
import { DashboardView } from './views/DashboardView';

const RoadmapView = lazy(() => import('./views/RoadmapView').then((m) => ({ default: m.RoadmapView })));
const MathView = lazy(() => import('./views/MathView').then((m) => ({ default: m.MathView })));
const DsaView = lazy(() => import('./views/DsaView').then((m) => ({ default: m.DsaView })));
const SopyView = lazy(() => import('./views/SopyView').then((m) => ({ default: m.SopyView })));
const CalendarView = lazy(() => import('./views/CalendarView').then((m) => ({ default: m.CalendarView })));
const PlannerView = lazy(() => import('./views/PlannerView').then((m) => ({ default: m.PlannerView })));
const ResourcesView = lazy(() => import('./views/ResourcesView').then((m) => ({ default: m.ResourcesView })));
const AnalyticsView = lazy(() => import('./views/AnalyticsView').then((m) => ({ default: m.AnalyticsView })));
const ReportsView = lazy(() => import('./views/ReportsView').then((m) => ({ default: m.ReportsView })));
const SettingsView = lazy(() => import('./views/SettingsView').then((m) => ({ default: m.SettingsView })));

const reduceMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const ActiveView: React.FC<{ revealed: boolean }> = ({ revealed }) => {
  const { activeSection } = useApp();

  switch (activeSection) {
    case 'dashboard':
      return <DashboardView show={revealed} />;
    case 'roadmap':
      return <RoadmapView />;
    case 'math':
      return <MathView />;
    case 'dsa':
      return <DsaView />;
    case 'sopy':
      return <SopyView />;
    case 'calendar':
      return <CalendarView />;
    case 'planner':
      return <PlannerView />;
    case 'resources':
      return <ResourcesView />;
    case 'analytics':
      return <AnalyticsView />;
    case 'reports':
      return <ReportsView />;
    case 'data':
      return <SettingsView initialTab="data" />;
    case 'preferences':
    case 'settings':
      return <SettingsView initialTab="preferences" />;
  }
};

export function App() {
  const [revealed, setRevealed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const onReveal = useCallback(() => setRevealed(true), []);
  const onDone = useCallback(() => setLoaded(true), []);

  return (
    <MotionConfig reducedMotion="user">
      <ReactLenis root options={{ lerp: 0.1, smoothWheel: !reduceMotion }}>
        <AppProvider>
          <Threads start={loaded} />
          <Layout showNav={revealed}>
            <Suspense
              fallback={
                <div className="flex-1 flex items-center justify-center p-8 text-xs font-mono text-dim">
                  Loading workspace…
                </div>
              }
            >
              <ActiveView revealed={revealed} />
            </Suspense>
          </Layout>
          {!loaded && <Preloader onReveal={onReveal} onDone={onDone} />}
          <CursorRing />
        </AppProvider>
      </ReactLenis>
    </MotionConfig>
  );
}

export default App;
