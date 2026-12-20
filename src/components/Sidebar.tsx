import React from 'react';
import { Layout, CheckCircle2, Settings, CheckSquare, X, FileText } from 'lucide-react';
import { useBoard } from '../context/BoardContext';
import { clsx } from 'clsx';

interface SidebarProps {
    activeTab: string;
    setActiveTab: (tab: string) => void;
    onOpenSettings: () => void;
    isMobileOpen?: boolean;
    onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
    activeTab,
    setActiveTab,
    onOpenSettings,
    isMobileOpen = false,
    onCloseMobile,
}) => {
    const { openWorkspace } = useBoard();

    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: Layout },
        { id: 'my-tasks', label: 'My Tasks', icon: CheckCircle2 },
        { id: 'notes', label: 'Notes', icon: FileText },
    ];

    const handleNavClick = (id: string) => {
        setActiveTab(id);
        if (id === 'dashboard') {
            openWorkspace(null);
        }
        onCloseMobile?.();
    };

    const handleSettingsClick = () => {
        onOpenSettings();
        onCloseMobile?.();
    };

    return (
        <>
            {isMobileOpen && (
                <div
                    className="fixed inset-0 bg-black/50 backdrop-blur-xs z-30 md:hidden"
                    onClick={onCloseMobile}
                    aria-hidden="true"
                />
            )}
            <aside
                aria-label="Primary navigation"
                className={clsx(
                    'fixed inset-y-0 left-0 z-40 w-64 h-screen flex flex-col bg-sidebar text-text-main border-r border-border-main shrink-0 transition-transform duration-200 md:static md:translate-x-0',
                    isMobileOpen ? 'translate-x-0' : '-translate-x-full'
                )}
            >
                {/* Logo Area */}
                <div className="p-6 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                            <CheckSquare className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                            <h1 className="font-bold text-lg leading-tight truncate">To-Do-List</h1>
                            <p className="text-xs text-text-muted truncate">Workspace</p>
                        </div>
                    </div>
                    {onCloseMobile && (
                        <button
                            type="button"
                            onClick={onCloseMobile}
                            aria-label="Close navigation menu"
                            className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-hover md:hidden"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    )}
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-4 py-2 space-y-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                aria-current={isActive ? 'page' : undefined}
                                onClick={() => handleNavClick(item.id)}
                                className={clsx(
                                    'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                                    isActive
                                        ? 'bg-primary-light text-primary font-semibold'
                                        : 'text-text-muted hover:text-text-main hover:bg-surface-hover'
                                )}
                            >
                                <Icon className="w-5 h-5 shrink-0" />
                                <span className="truncate">{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Settings & Bottom Area */}
                <div className="p-4 border-t border-border-main/60 space-y-2">
                    <button
                        type="button"
                        onClick={handleSettingsClick}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-text-muted hover:text-text-main hover:bg-surface-hover transition-colors"
                    >
                        <Settings className="w-5 h-5 shrink-0" />
                        <span>Settings</span>
                    </button>
                </div>
            </aside>
        </>
    );
};
