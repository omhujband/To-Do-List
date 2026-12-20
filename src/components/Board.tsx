import React, { useState } from 'react';
import { useBoard } from '../context/BoardContext';
import { ArrowLeft, Plus, LayoutGrid } from 'lucide-react';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import { SortableContext, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { SectionColumn } from './SectionColumn';
import { TaskCard } from './TaskCard';
import { SearchInput } from './SearchInput';
import { useBoardDnd } from '../hooks/useBoardDnd';
import { workspaceHasSearchMatches } from '../utils/search';

export const Board: React.FC = () => {
    const {
        state,
        openWorkspace,
        reorderSections,
        updateCardsWithinSection,
        moveCardBetweenSections,
        createSection,
        createCard,
    } = useBoard();
    const [isAddingSection, setIsAddingSection] = useState(false);
    const [newSectionTitle, setNewSectionTitle] = useState('');
    const [isAddingQuickTask, setIsAddingQuickTask] = useState(false);
    const [quickTaskTitle, setQuickTaskTitle] = useState('');
    const [quickTaskSectionId, setQuickTaskSectionId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const activeWorkspace = state.workspaces.find((w) => w.id === state.activeWorkspaceId);

    const {
        sensors,
        collisionDetection,
        activeId,
        activeCard,
        activeSection,
        onDragStart,
        onDragOver,
        onDragCancel,
        onDragEnd,
    } = useBoardDnd({
        activeWorkspace,
        reorderSections,
        updateCardsWithinSection,
        moveCardBetweenSections,
    });

    if (!activeWorkspace) {
        return <div className="text-text-main p-8">Workspace not found</div>;
    }

    const sectionCount = activeWorkspace.sections.length;
    let columnWidthClass = 'w-[280px] sm:w-[340px] flex-shrink-0';
    let addSectionWidthClass = 'w-[260px] sm:w-[320px] flex-shrink-0';
    if (sectionCount >= 3 && sectionCount <= 4) {
        columnWidthClass = 'w-[280px] flex-shrink-0 md:w-auto md:flex-1 md:min-w-[150px]';
        addSectionWidthClass = 'w-[260px] flex-shrink-0 md:w-[180px]';
    } else if (sectionCount > 4) {
        columnWidthClass = 'w-[280px] sm:w-[300px] flex-shrink-0';
        addSectionWidthClass = 'w-[280px] sm:w-[300px] flex-shrink-0';
    }

    const trimmedSearch = searchQuery.trim();
    const hasSearchMatches = workspaceHasSearchMatches(activeWorkspace.sections, searchQuery);

    const handleAddSection = (e: React.FormEvent) => {
        e.preventDefault();
        if (newSectionTitle.trim()) {
            createSection(activeWorkspace.id, newSectionTitle.trim());
            setNewSectionTitle('');
            setIsAddingSection(false);
        }
    };

    const handleQuickTaskSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const targetSectionId = quickTaskSectionId || activeWorkspace.sections[0]?.id;
        if (quickTaskTitle.trim() && targetSectionId) {
            createCard(activeWorkspace.id, targetSectionId, quickTaskTitle.trim());
            setQuickTaskTitle('');
            setIsAddingQuickTask(false);
        }
    };

    return (
        <div className="h-full min-w-0 bg-base flex flex-col text-text-main">
            {/* Top Navigation Bar */}
            <header className="px-4 sm:px-8 h-16 sm:h-20 flex items-center justify-between gap-3 border-b border-border-main shrink-0">
                <div className="flex items-center gap-3 sm:gap-6 min-w-0">
                    <button
                        type="button"
                        onClick={() => openWorkspace(null)}
                        className="flex items-center gap-2 text-text-muted hover:text-text-main transition-colors p-1.5 -ml-1.5 rounded-lg hover:bg-surface-hover"
                        title="Back to Workspaces"
                        aria-label="Back to Workspaces"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-2 font-bold text-base sm:text-lg truncate">
                        <div className="w-6 h-6 bg-primary rounded flex items-center justify-center shrink-0">
                            <LayoutGrid className="w-4 h-4 text-white" />
                        </div>
                        <span className="hidden sm:inline">Workspace</span>
                    </div>
                    <nav className="hidden sm:flex items-center gap-6 ml-4 text-sm font-medium text-text-muted">
                        <span className="text-text-main border-b-2 border-primary py-7">Board</span>
                    </nav>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    <SearchInput
                        value={searchQuery}
                        onChange={setSearchQuery}
                        placeholder="Search tasks..."
                        inputClassName="bg-surface-hover border border-border-main rounded-lg pl-9 pr-8 py-2 text-sm focus:outline-none focus:border-primary text-text-main placeholder-text-muted w-40 sm:w-56 md:w-64 transition-all"
                    />
                </div>
            </header>

            {/* Board Header Title Area */}
            <div className="px-4 sm:px-8 py-5 sm:py-8 shrink-0 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mb-1 text-text-main truncate">
                        {activeWorkspace.title}
                    </h1>
                    <p className="text-text-muted text-xs sm:text-sm">
                        Manage project stages and upcoming milestones
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        if (activeWorkspace.sections.length === 0) {
                            setIsAddingSection(true);
                        } else {
                            setQuickTaskSectionId(activeWorkspace.sections[0].id);
                            setIsAddingQuickTask((prev) => !prev);
                        }
                    }}
                    className="bg-primary hover:bg-primary-hover text-white px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                    <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                    New Task
                </button>
            </div>

            {isAddingQuickTask && activeWorkspace.sections.length > 0 && (
                <form onSubmit={handleQuickTaskSubmit} className="px-4 sm:px-8 pb-6 flex flex-wrap items-center gap-3">
                    <input
                        autoFocus
                        type="text"
                        placeholder="Task name..."
                        value={quickTaskTitle}
                        onChange={(e) => setQuickTaskTitle(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                                setIsAddingQuickTask(false);
                                setQuickTaskTitle('');
                            }
                        }}
                        className="flex-1 min-w-[220px] max-w-md bg-surface border border-primary rounded-lg px-4 py-2 text-sm text-text-main focus:outline-none"
                    />
                    <select
                        value={quickTaskSectionId || activeWorkspace.sections[0].id}
                        onChange={(e) => setQuickTaskSectionId(e.target.value)}
                        className="bg-surface border border-border-main rounded-lg px-3 py-2 text-sm text-text-main focus:outline-none focus:border-primary"
                    >
                        {activeWorkspace.sections.map((sec) => (
                            <option key={sec.id} value={sec.id}>
                                {sec.title}
                            </option>
                        ))}
                    </select>
                    <button
                        type="submit"
                        disabled={!quickTaskTitle.trim()}
                        className="bg-primary hover:bg-primary-hover disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
                    >
                        Add Task
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setIsAddingQuickTask(false);
                            setQuickTaskTitle('');
                        }}
                        className="text-text-muted hover:text-text-main px-3 py-2 text-sm font-medium transition-colors"
                    >
                        Cancel
                    </button>
                </form>
            )}

            <main className="flex-1 overflow-x-auto overflow-y-hidden px-4 sm:px-8 pb-4 custom-scrollbar">
                {trimmedSearch && !hasSearchMatches && (
                    <div className="mb-6 bg-surface border border-border-main rounded-2xl p-6 flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-semibold text-text-main">No matching tasks found</h3>
                            <p className="text-sm text-text-muted">No tasks or subtasks match "{trimmedSearch}" in this workspace.</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="text-sm font-semibold text-primary hover:underline shrink-0 ml-4"
                        >
                            Clear search
                        </button>
                    </div>
                )}
                <DndContext
                    sensors={sensors}
                    collisionDetection={collisionDetection}
                    onDragStart={onDragStart}
                    onDragOver={onDragOver}
                    onDragEnd={onDragEnd}
                    onDragCancel={onDragCancel}
                >
                    <div className="flex gap-6 h-full items-start pb-4">
                        <SortableContext
                            items={activeWorkspace.sections.map((s) => s.id)}
                            strategy={horizontalListSortingStrategy}
                        >
                            {activeWorkspace.sections.map((section) => (
                                <SectionColumn
                                    key={section.id}
                                    section={section}
                                    workspaceId={activeWorkspace.id}
                                    columnWidthClass={columnWidthClass}
                                    searchQuery={searchQuery}
                                />
                            ))}
                        </SortableContext>

                        {/* Add Section Button */}
                        <div className={`${addSectionWidthClass} transition-all duration-300`}>
                            {isAddingSection ? (
                                <form onSubmit={handleAddSection} className="bg-surface border border-primary p-3 rounded-2xl">
                                    <input
                                        autoFocus
                                        type="text"
                                        value={newSectionTitle}
                                        onChange={(e) => setNewSectionTitle(e.target.value)}
                                        placeholder="Section title..."
                                        className="w-full bg-surface-hover border border-border-hover rounded-xl px-3 py-2 text-text-main font-semibold focus:outline-none focus:border-primary mb-3"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Escape') setIsAddingSection(false);
                                        }}
                                    />
                                    <div className="flex gap-2">
                                        <button
                                            type="submit"
                                            disabled={!newSectionTitle.trim()}
                                            className="bg-primary hover:bg-primary-hover disabled:opacity-50 text-white px-4 py-1.5 rounded-lg text-sm font-medium transition-colors"
                                        >
                                            Add Section
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setIsAddingSection(false)}
                                            className="text-text-muted hover:text-text-main px-3 py-1.5 text-sm font-medium transition-colors"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <button
                                    onClick={() => setIsAddingSection(true)}
                                    className="w-full h-24 bg-surface-hover hover:bg-surface border border-border-hover border-dashed rounded-2xl flex items-center justify-center gap-2 text-text-muted hover:text-text-main font-semibold transition-all"
                                >
                                    <Plus className="w-5 h-5 text-text-muted" />
                                    Add New Section
                                </button>
                            )}
                        </div>
                    </div>

                    <DragOverlay>
                        {activeCard ? (
                            <TaskCard
                                card={activeCard}
                                sectionId={activeWorkspace.sections.find((s) => s.cards.some((c) => c.id === activeId))?.id || ''}
                                workspaceId={activeWorkspace.id}
                            />
                        ) : null}
                        {activeSection ? (
                            <SectionColumn
                                section={activeSection}
                                workspaceId={activeWorkspace.id}
                                columnWidthClass={columnWidthClass}
                                searchQuery={searchQuery}
                            />
                        ) : null}
                    </DragOverlay>
                </DndContext>
            </main>
        </div>
    );
};
