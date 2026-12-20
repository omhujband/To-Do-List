import React, { useState } from 'react';
import { Menu, CheckSquare } from 'lucide-react';
import { BoardProvider, useBoard } from './context/BoardContext';
import { Home } from './components/Home';
import { Board } from './components/Board';
import { Sidebar } from './components/Sidebar';
import { MyTasks } from './components/MyTasks';
import { NotesPage } from './components/Notes/NotesPage';
import { SettingsModal } from './components/SettingsModal';

const AppContent: React.FC = () => {
  const { state, openWorkspace } = useBoard();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    openWorkspace(null);
  };

  let content;
  if (state.activeWorkspaceId) {
    content = <Board />;
  } else if (activeTab === 'dashboard') {
    content = <Home setActiveTab={setActiveTab} />;
  } else if (activeTab === 'my-tasks') {
    content = <MyTasks />;
  } else if (activeTab === 'notes') {
    content = <NotesPage />;
  } else {
    content = (
      <div className="p-8 text-center text-text-muted pt-24">
        <h2 className="text-2xl font-bold text-text-main mb-2 capitalize">{activeTab.replace('-', ' ')}</h2>
        <p>This view is under construction. Please use the Dashboard for now.</p>
      </div>
    );
  }

  return (
    <div data-theme={state.theme} className="flex h-screen overflow-hidden bg-base font-sans antialiased text-text-main">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        onOpenSettings={() => setIsSettingsOpen(true)}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-base">
        {/* Mobile top bar */}
        <div className="flex items-center justify-between px-4 h-14 border-b border-border-main bg-sidebar shrink-0 md:hidden">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            aria-label="Open navigation menu"
            className="p-2 -ml-2 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-hover"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 font-bold text-sm">
            <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
              <CheckSquare className="w-3.5 h-3.5 text-white" />
            </div>
            <span>To-Do-List</span>
          </div>
          <div className="w-9" />
        </div>

        <div className="flex-1 min-w-0 overflow-auto bg-base">
          {content}
        </div>
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
};

function App() {
  return (
    <BoardProvider>
      <AppContent />
    </BoardProvider>
  );
}

export default App;
