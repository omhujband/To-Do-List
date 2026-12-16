import React, { useState, useRef, useCallback } from 'react';
import { useBoard } from '../context/BoardContext';
import { ArrowLeft, Plus, Search, LayoutGrid, X } from 'lucide-react';
import {
    DndContext,
    DragOverlay,
    closestCenter,
    closestCorners,
    getFirstCollision,
    pointerWithin,
    rectIntersection,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import type { CollisionDetection, DragStartEvent, DragOverEvent, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { SectionColumn } from './SectionColumn';
import { TaskCard } from './TaskCard';
import type { Card, Section } from '../types';
import {
    getCrossSectionInsertIndex,
    moveCardAcrossSections,
    reorderSameSectionCards,
    reorderSectionsById,
} from '../utils/dnd';

export const Board: React.FC = () => {
    const { state, openWorkspace, reorderSections, updateCardsWithinSection, moveCardBetweenSections, createSection, createCard } = useBoard();
    const [activeId, setActiveId] = useState<string | null>(null);
    const [activeCard, setActiveCard] = useState<Card | null>(null);
    const [activeSection, setActiveSection] = useState<Section | null>(null);
    const [isAddingSection, setIsAddingSection] = useState(false);
    const [newSectionTitle, setNewSectionTitle] = useState('');
    const [isAddingQuickTask, setIsAddingQuickTask] = useState(false);
    const [quickTaskTitle, setQuickTaskTitle] = useState('');
    const [quickTaskSectionId, setQuickTaskSectionId] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const dragStartSectionsRef = useRef<Section[] | null>(null);

    const activeWorkspace = state.workspaces.find((w) => w.id === state.activeWorkspaceId);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const kanbanCollisionDetection: CollisionDetection = useCallback((args) => {
        const activeType = args.active.data.current?.type;

        if (activeType === 'Section') {
            const sectionContainers = args.droppableContainers.filter(
                (container) => container.data.current?.type === 'Section'
            );
            return closestCenter({
                ...args,
                droppableContainers: sectionContainers,
            });
        }

        const pointerCollisions = pointerWithin(args);
        const intersections = pointerCollisions.length > 0 ? pointerCollisions : rectIntersection(args);
        const overId = getFirstCollision(intersections, 'id');

        if (overId != null) {
            const overSection = activeWorkspace?.sections.find((s) => s.id === overId);
            if (overSection && overSection.cards.length > 0) {
                const cardContainers = args.droppableContainers.filter((container) =>
                    overSection.cards.some((c) => c.id === container.id)
                );
                if (cardContainers.length > 0) {
                    const lastCardId = overSection.cards[overSection.cards.length - 1].id;
                    const lastCardRect = args.droppableRects.get(lastCardId);
                    const pointerY = args.pointerCoordinates?.y;
                    if (lastCardRect && pointerY != null && pointerY > lastCardRect.top + lastCardRect.height) {
                        return [{ id: overId }];
                    }
                    const closestCard = closestCorners({
                        ...args,
                        droppableContainers: cardContainers,
                    });
                    if (closestCard.length > 0) {
                        return [{ id: closestCard[0].id }];
                    }
                }
            }
            return [{ id: overId }];
        }

        return closestCorners(args);
    }, [activeWorkspace]);

    if (!activeWorkspace) {
        return <div className="text-text-main p-8">Workspace not found</div>;
    }

    const sectionCount = activeWorkspace.sections.length;
    let columnWidthClass = 'w-[340px] flex-shrink-0';
    let addSectionWidthClass = 'w-[320px] flex-shrink-0';
    if (sectionCount >= 3 && sectionCount <= 4) {
        columnWidthClass = 'flex-1 min-w-[150px]';
        addSectionWidthClass = 'w-[180px] flex-shrink-0';
    } else if (sectionCount > 4) {
        columnWidthClass = 'w-[300px] flex-shrink-0';
        addSectionWidthClass = 'w-[300px] flex-shrink-0';
    }

    const trimmedSearch = searchQuery.trim().toLowerCase();
    const hasSearchMatches = !trimmedSearch || activeWorkspace.sections.some(s =>
        s.cards.some(c =>
            c.title.toLowerCase().includes(trimmedSearch) ||
            c.subtasks.some(st => st.title.toLowerCase().includes(trimmedSearch))
        )
    );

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

    const onDragStart = (event: DragStartEvent) => {
        const { active } = event;
        const { id, data } = active;
        setActiveId(id as string);
        dragStartSectionsRef.current = activeWorkspace.sections;

        if (data.current?.type === 'Section') {
            setActiveSection(data.current.section);
            return;
        }

        if (data.current?.type === 'Card') {
            setActiveCard(data.current.card);
            return;
        }
    };

    const onDragOver = (event: DragOverEvent) => {
        const { active, over } = event;
        if (!over) return;
        const activeIdStr = String(active.id);
        const overIdStr = String(over.id);
        if (activeIdStr === overIdStr) return;

        const isActiveCard = active.data.current?.type === 'Card';
        const isOverCard = over.data.current?.type === 'Card';
        const isOverSection = over.data.current?.type === 'Section';

        if (!isActiveCard) return;

        if (isOverCard) {
            const activeSectionId = activeWorkspace.sections.find(s => s.cards.some(c => c.id === activeIdStr))?.id;
            const overSectionId = activeWorkspace.sections.find(s => s.cards.some(c => c.id === overIdStr))?.id;

            if (!activeSectionId || !overSectionId) return;

            if (activeSectionId === overSectionId) {
                const section = activeWorkspace.sections.find(s => s.id === activeSectionId);
                if (section) {
                    const nextCards = reorderSameSectionCards(section.cards, activeIdStr, overIdStr);
                    if (nextCards !== section.cards) {
                        updateCardsWithinSection(activeWorkspace.id, section.id, nextCards);
                    }
                }
            } else {
                const aSection = activeWorkspace.sections.find(s => s.id === activeSectionId);
                const oSection = activeWorkspace.sections.find(s => s.id === overSectionId);

                if (aSection && oSection) {
                    const overIndex = oSection.cards.findIndex(c => c.id === overIdStr);
                    if (overIndex === -1) return;

                    const insertIndex = getCrossSectionInsertIndex(
                        overIndex,
                        over.rect,
                        active.rect.current.translated,
                        oSection.cards.length
                    );
                    const { sourceCards, targetCards } = moveCardAcrossSections(
                        aSection.cards,
                        oSection.cards,
                        activeIdStr,
                        insertIndex
                    );
                    if (sourceCards !== aSection.cards || targetCards !== oSection.cards) {
                        moveCardBetweenSections(activeWorkspace.id, activeSectionId, overSectionId, sourceCards, targetCards);
                    }
                }
            }
        } else if (isOverSection) {
            const activeSectionId = activeWorkspace.sections.find(s => s.cards.some(c => c.id === activeIdStr))?.id;
            const overSectionId = overIdStr;

            if (activeSectionId && activeSectionId !== overSectionId) {
                const aSection = activeWorkspace.sections.find(s => s.id === activeSectionId);
                const oSection = activeWorkspace.sections.find(s => s.id === overSectionId);
                if (aSection && oSection) {
                    const { sourceCards, targetCards } = moveCardAcrossSections(
                        aSection.cards,
                        oSection.cards,
                        activeIdStr,
                        oSection.cards.length
                    );
                    if (sourceCards !== aSection.cards || targetCards !== oSection.cards) {
                        moveCardBetweenSections(activeWorkspace.id, activeSectionId, overSectionId, sourceCards, targetCards);
                    }
                }
            }
        }
    };

    const onDragCancel = () => {
        if (dragStartSectionsRef.current) {
            reorderSections(activeWorkspace.id, dragStartSectionsRef.current);
        }
        dragStartSectionsRef.current = null;
        setActiveId(null);
        setActiveCard(null);
        setActiveSection(null);
    };

    const onDragEnd = (event: DragEndEvent) => {
        dragStartSectionsRef.current = null;
        setActiveId(null);
        setActiveCard(null);
        setActiveSection(null);

        const { active, over } = event;
        if (!over) return;

        const activeIdStr = String(active.id);
        const overIdStr = String(over.id);

        if (activeIdStr === overIdStr) return;

        const isActiveSection = active.data.current?.type === 'Section';
        const isActiveCard = active.data.current?.type === 'Card';

        if (isActiveSection) {
            let overSectionId: string | undefined;
            if (over.data.current?.type === 'Section') {
                overSectionId = overIdStr;
            } else if (over.data.current?.type === 'Card') {
                overSectionId = activeWorkspace.sections.find(s => s.cards.some(c => c.id === overIdStr))?.id;
            }
            if (!overSectionId || overSectionId === activeIdStr) return;

            const nextSections = reorderSectionsById(activeWorkspace.sections, activeIdStr, overSectionId);
            if (nextSections !== activeWorkspace.sections) {
                reorderSections(activeWorkspace.id, nextSections);
            }
        } else if (isActiveCard && over.data.current?.type === 'Card') {
            const activeSectionId = activeWorkspace.sections.find(s => s.cards.some(c => c.id === activeIdStr))?.id;
            const overSectionId = activeWorkspace.sections.find(s => s.cards.some(c => c.id === overIdStr))?.id;
            if (activeSectionId && activeSectionId === overSectionId) {
                const section = activeWorkspace.sections.find(s => s.id === activeSectionId);
                if (section) {
                    const nextCards = reorderSameSectionCards(section.cards, activeIdStr, overIdStr);
                    if (nextCards !== section.cards) {
                        updateCardsWithinSection(activeWorkspace.id, section.id, nextCards);
                    }
                }
            }
        }
    };

    return (
        <div className="h-full min-w-0 bg-base flex flex-col text-text-main">
            {/* Top Navigation Bar Component (Mocked for Board layout) */}
            <header className="px-8 h-20 flex items-center justify-between border-b border-border-main shrink-0">
                <div className="flex items-center gap-6">
                    <button
                        onClick={() => openWorkspace(null)}
                        className="flex items-center gap-2 text-text-muted hover:text-text-main transition-colors"
                        title="Back to Workspaces"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-2 font-bold text-lg">
                        <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
                            <LayoutGrid className="w-4 h-4 text-white" />
                        </div>
                        Workspace
                    </div>
                    <nav className="flex items-center gap-6 ml-6 text-sm font-medium text-text-muted">
                        <button className="text-text-main border-b-2 border-primary py-7">Board</button>
                    </nav>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                        <input
                            type="text"
                            placeholder="Search tasks..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-surface-hover border border-border-main rounded-lg pl-9 pr-8 py-2 text-sm focus:outline-none focus:border-primary text-text-main placeholder-text-muted w-64 transition-all"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-main p-0.5 rounded"
                                title="Clear search"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Board Header Title Area */}
            <div className="px-8 py-8 shrink-0 flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight mb-2 text-text-main">
                        {activeWorkspace.title}
                    </h1>
                    <p className="text-text-muted text-sm">
                        Manage project stages and upcoming milestones
                    </p>
                </div>
                <button
                    onClick={() => {
                        if (activeWorkspace.sections.length === 0) {
                            setIsAddingSection(true);
                        } else {
                            setQuickTaskSectionId(activeWorkspace.sections[0].id);
                            setIsAddingQuickTask(prev => !prev);
                        }
                    }}
                    className="bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg font-semibold flex items-center gap-2 transition-colors"
                >
                    <Plus className="w-5 h-5" />
                    New Task
                </button>
            </div>

            {isAddingQuickTask && activeWorkspace.sections.length > 0 && (
                <form onSubmit={handleQuickTaskSubmit} className="px-8 pb-6 flex flex-wrap items-center gap-3">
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

            <main className="flex-1 overflow-x-auto overflow-y-hidden px-8 pb-4 custom-scrollbar">
                {trimmedSearch && !hasSearchMatches && (
                    <div className="mb-6 bg-surface border border-border-main rounded-2xl p-6 flex items-center justify-between">
                        <div>
                            <h3 className="text-base font-semibold text-text-main">No matching tasks found</h3>
                            <p className="text-sm text-text-muted">No tasks or subtasks match "{searchQuery.trim()}" in this workspace.</p>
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
                    collisionDetection={kanbanCollisionDetection}
                    onDragStart={onDragStart}
                    onDragOver={onDragOver}
                    onDragEnd={onDragEnd}
                    onDragCancel={onDragCancel}
                >
                    <div className="flex gap-6 h-full items-start pb-4">
                        <SortableContext
                            items={activeWorkspace.sections.map(s => s.id)}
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
                                sectionId={activeWorkspace.sections.find(s => s.cards.some(c => c.id === activeId))?.id || ''}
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
