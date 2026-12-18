import { useState } from 'react';
import {
  Activity,
  BookOpen,
  Box,
  Cpu,
  FolderKanban,
  Globe,
  Home,
  Layers,
  LayoutDashboard,
  Library,
  Menu,
  Radio,
  Settings,
  UserCheck,
  UserCircle,
  X,
  Zap,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WorkspaceProvider, useWorkspace, type NavSection } from './context/WorkspaceContext';
import { HomeView } from './components/HomeView';
import { DashboardView } from './components/DashboardView';
import { Universe3DStudio } from './components/studios/Universe3DStudio';
import { PcbDesignerStudio } from './components/studios/PcbDesignerStudio';
import { IotStudio } from './components/studios/IotStudio';
import { ArduinoLabStudio } from './components/studios/ArduinoLabStudio';
import { PlcStudio } from './components/studios/PlcStudio';
import { CircuitSimulatorStudio } from './components/studios/CircuitSimulatorStudio';
import { LibraryView } from './components/LibraryView';
import { ProjectsView } from './components/ProjectsView';
import { CommunityView } from './components/CommunityView';
import { ProfileView } from './components/ProfileView';
import { DocsView } from './components/DocsView';
import { SettingsView } from './components/SettingsView';
import { AccountView } from './components/AccountView';

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'universe3d', label: '3D Universe', icon: Box },
  { id: 'pcb', label: 'PCB Designer', icon: Layers },
  { id: 'iot', label: 'IoT Studio', icon: Radio },
  { id: 'arduino', label: 'Arduino Lab', icon: Cpu },
  { id: 'plc', label: 'PLC Studio', icon: Activity },
  { id: 'circuit', label: 'Circuit Simulator', icon: Zap },
  { id: 'library', label: 'Component Library', icon: Library },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'community', label: 'Community', icon: Globe },
  { id: 'profile', label: 'My Profile', icon: UserCheck },
  { id: 'docs', label: 'Documentation', icon: BookOpen },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'account', label: 'Account', icon: UserCircle },
];

function WorkspaceShell() {
  const { activeNav, setActiveNav, user } = useWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigateTo = (id: NavSection) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#070A12] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#090D18]/95 backdrop-blur px-4 lg:px-6 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            aria-label="Toggle workspace navigation"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 font-display"
          >
            WindsCircuit
          </button>
        </div>

        <nav
          aria-label="Primary sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'dashboard' ? 'text-blue-600 dark:text-cyan-400' : ''
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigateTo('universe3d')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'universe3d' ? 'text-blue-600 dark:text-cyan-400' : ''
            }`}
          >
            3D Universe
          </button>
          <button
            type="button"
            onClick={() => navigateTo('pcb')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'pcb' ? 'text-blue-600 dark:text-cyan-400' : ''
            }`}
          >
            PCB Designer
          </button>
          <button
            type="button"
            onClick={() => navigateTo('community')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'community' ? 'text-blue-600 dark:text-cyan-400' : ''
            }`}
          >
            Community
          </button>
          <button
            type="button"
            onClick={() => navigateTo('profile')}
            className={`hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              activeNav === 'profile' ? 'text-blue-600 dark:text-cyan-400' : ''
            }`}
          >
            Profile
          </button>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => navigateTo(activeNav === 'universe3d' ? 'account' : 'universe3d')}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
          >
            {activeNav === 'universe3d'
              ? user
                ? 'Account'
                : 'Sign In'
              : 'Launch 3D Lab'}
          </button>
        </div>
      </header>

      <div className="flex-1 flex">
        {/* Desktop Engineering Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090D18] p-3">
          <nav aria-label="Workspace modules" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors text-left whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600/10 text-blue-600 dark:text-cyan-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Slide-Down Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-x-0 top-14 bottom-0 z-40 bg-white dark:bg-[#090D18] border-t border-slate-200 dark:border-slate-800 p-4 overflow-y-auto">
            <nav aria-label="Mobile workspace modules" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg text-left ${
                      isActive
                        ? 'bg-blue-600/10 text-blue-600 dark:text-cyan-400 font-semibold'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Active Module Viewport */}
        <main className="flex-1 min-w-0">
          {activeNav === 'home' && <HomeView />}
          {activeNav === 'dashboard' && <DashboardView />}
          {activeNav === 'universe3d' && <Universe3DStudio />}
          {activeNav === 'pcb' && <PcbDesignerStudio />}
          {activeNav === 'iot' && <IotStudio />}
          {activeNav === 'arduino' && <ArduinoLabStudio />}
          {activeNav === 'plc' && <PlcStudio />}
          {activeNav === 'circuit' && <CircuitSimulatorStudio />}
          {activeNav === 'library' && <LibraryView />}
          {activeNav === 'projects' && <ProjectsView />}
          {activeNav === 'community' && <CommunityView />}
          {activeNav === 'profile' && <ProfileView />}
          {activeNav === 'docs' && <DocsView />}
          {activeNav === 'settings' && <SettingsView />}
          {activeNav === 'account' && <AccountView />}
        </main>
      </div>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090D18] px-6 py-4 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-4">
        <span>WindsCircuit · Design. Connect. Simulate. Engineer the Future.</span>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => navigateTo('community')} className="hover:underline">
            Community
          </button>
          <button type="button" onClick={() => navigateTo('docs')} className="hover:underline">
            Documentation
          </button>
          <button type="button" onClick={() => navigateTo('settings')} className="hover:underline">
            Error Monitor
          </button>
          <button type="button" onClick={() => navigateTo('account')} className="hover:underline">
            Account
          </button>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
