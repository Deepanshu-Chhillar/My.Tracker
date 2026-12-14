import React from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { Layout } from './components/Layout';
import { DashboardView } from './views/DashboardView';
import { RoadmapView } from './views/RoadmapView';
import { MathView } from './views/MathView';
import { DsaView } from './views/DsaView';
import { SopyView } from './views/SopyView';
import { CalendarView } from './views/CalendarView';
import { PlannerView } from './views/PlannerView';
import { ResourcesView } from './views/ResourcesView';
import { AnalyticsView } from './views/AnalyticsView';
import { SettingsView } from './views/SettingsView';

const ActiveView: React.FC = () => {
  const { activeSection } = useApp();

  switch (activeSection) {
    case 'dashboard':
      return <DashboardView />;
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
    case 'settings':
      return <SettingsView />;
  }
};

export function App() {
  return (
    <AppProvider>
      <Layout>
        <ActiveView />
      </Layout>
    </AppProvider>
  );
}

export default App;

