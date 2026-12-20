import React, { useState } from 'react';
import { useBoard } from '../context/BoardContext';
import { Plus, Search, Rocket } from 'lucide-react';
import { SearchInput } from './SearchInput';
import { WorkspaceCard } from './WorkspaceCard';

// Predefined gradient classes for workspace cards
const gradients = [
    'from-blue-600 to-indigo-600',
    'from-purple-500 to-pink-500',
    'from-cyan-500 to-blue-500',
    'from-emerald-500 to-teal-500',
    'from-orange-500 to-red-500',
];

interface HomeProps {
    setActiveTab: (tab: string) => void;
}

export const Home: React.FC<HomeProps> = ({ setActiveTab }) => {
    const { state, createWorkspace, deleteWorkspace, openWorkspace, renameWorkspace } = useBoard();
    const [isCreating, setIsCreating] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (newTitle.trim()) {
            createWorkspace(newTitle.trim());
            setNewTitle('');
            setIsCreating(false);
        }
    };

    const filteredWorkspaces = state.workspaces.filter((ws) =>
        ws.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
    );

    return (
        <div className="min-h-full flex flex-col bg-base text-text-main">
            {/* Top Navigation Bar */}
            <header className="px-4 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-3 border-b border-border-main shrink-0">
                <SearchInput
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Search workspaces..."
                    className="flex-1 max-w-xl relative min-w-0"
                    iconClassName="w-4 h-4 sm:w-5 sm:h-5"
                />
                <div className="flex items-center gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={() => setActiveTab('my-tasks')}
                        className="bg-primary hover:bg-primary-hover text-white px-3 sm:px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                        <Plus className="w-4 h-4" />
                        <span>New Task</span>
                    </button>
                </div>
            </header>

            <main className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-7xl mx-auto w-full custom-scrollbar">
                {/* Greeting Area */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-1.5">Welcome back 👋</h1>
                        <p className="text-sm sm:text-base text-text-muted">Here's what's happening in your workspaces today.</p>
                    </div>
                    {isCreating ? (
                        <form onSubmit={handleCreate} className="flex flex-wrap gap-2 items-center w-full sm:w-auto">
                            <input
                                autoFocus
                                type="text"
                                placeholder="Workspace Name..."
                                value={newTitle}
                                onChange={(e) => setNewTitle(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                        setIsCreating(false);
                                        setNewTitle('');
                                    }
                                }}
                                className="flex-1 sm:w-56 bg-surface border border-primary text-text-main rounded-lg px-3.5 py-2 text-sm focus:outline-none"
                            />
                            <button type="submit" disabled={!newTitle.trim()} className="bg-primary hover:bg-primary-hover text-white disabled:opacity-50 px-4 py-2 rounded-lg text-sm font-semibold">
                                Create
                            </button>
                            <button type="button" onClick={() => setIsCreating(false)} className="text-text-muted hover:text-text-main px-2 py-2 text-sm font-semibold">
                                Cancel
                            </button>
                        </form>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setIsCreating(true)}
                            className="flex items-center justify-center gap-2 border border-primary/50 text-primary hover:bg-primary-light px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap self-start sm:self-auto"
                        >
                            <Plus className="w-4 h-4" />
                            Create New Workspace
                        </button>
                    )}
                </div>

                {/* Workspaces Section */}
                <div className="mb-6 flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <h2 className="text-xl font-bold">Active Workspaces</h2>
                        <span className="bg-surface-hover text-text-muted border border-border-main text-[10px] font-bold px-2 py-1 rounded-full tracking-wide">
                            {state.workspaces.length} ACTIVE
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-12">
                    {filteredWorkspaces.map((ws, i) => (
                        <WorkspaceCard
                            key={ws.id}
                            workspace={ws}
                            gradient={gradients[i % gradients.length]}
                            isMenuOpen={activeMenuId === ws.id}
                            isConfirmingDelete={confirmDeleteId === ws.id}
                            onOpen={openWorkspace}
                            onToggleMenu={(id) => {
                                setConfirmDeleteId(null);
                                setActiveMenuId(activeMenuId === id ? null : id);
                            }}
                            onCloseMenu={() => setActiveMenuId(null)}
                            onRequestDelete={setConfirmDeleteId}
                            onRename={renameWorkspace}
                            onDelete={deleteWorkspace}
                        />
                    ))}
                    {filteredWorkspaces.length === 0 && searchQuery.trim() && (
                        <div className="col-span-full py-20 text-center">
                            <div className="w-16 h-16 bg-surface-hover rounded-2xl flex items-center justify-center mb-4 border border-border-main mx-auto">
                                <Search className="w-8 h-8 text-text-muted" />
                            </div>
                            <h3 className="text-xl font-bold mb-1">No workspaces found</h3>
                            <p className="text-text-muted">No workspaces match your search for "{searchQuery}"</p>
                            <button
                                onClick={() => setSearchQuery('')}
                                className="mt-4 text-primary font-semibold hover:underline"
                            >
                                Clear search
                            </button>
                        </div>
                    )}
                </div>

                {/* Banner block */}
                <div className="bg-surface border border-border-main border-dashed rounded-3xl p-6 sm:p-10 flex flex-col items-center text-center mb-12 relative overflow-hidden">
                    <div className="w-16 h-16 bg-surface-hover rounded-2xl flex items-center justify-center mb-6 border border-border-main">
                        <Rocket className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-2xl font-bold mb-3">Ready for a new project?</h2>
                    <p className="text-text-muted max-w-md mb-8">
                        Track your progress and hit milestones faster by creating a dedicated workspace for your next big idea.
                    </p>

                    {!isCreating && (
                        <button
                            onClick={() => setIsCreating(true)}
                            className="bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-xl font-semibold transition-colors"
                        >
                            Create Workspace
                        </button>
                    )}
                </div>
            </main>
        </div>
    );
};
