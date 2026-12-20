import { useState, useRef, useCallback } from 'react';
import {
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
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import type { Card, Section, Workspace } from '../types';
import {
    getCrossSectionInsertIndex,
    moveCardAcrossSections,
    reorderSameSectionCards,
    reorderSectionsById,
} from '../utils/dnd';

interface UseBoardDndOptions {
    activeWorkspace: Workspace | undefined;
    reorderSections: (workspaceId: string, newSections: Section[]) => void;
    updateCardsWithinSection: (workspaceId: string, sectionId: string, newCards: Card[]) => void;
    moveCardBetweenSections: (
        workspaceId: string,
        activeSectionId: string,
        overSectionId: string,
        newActiveSectionCards: Card[],
        newOverSectionCards: Card[]
    ) => void;
}

export function useBoardDnd({
    activeWorkspace,
    reorderSections,
    updateCardsWithinSection,
    moveCardBetweenSections,
}: UseBoardDndOptions) {
    const [activeId, setActiveId] = useState<string | null>(null);
    const [activeCard, setActiveCard] = useState<Card | null>(null);
    const [activeSection, setActiveSection] = useState<Section | null>(null);
    const dragStartSectionsRef = useRef<Section[] | null>(null);

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    const collisionDetection: CollisionDetection = useCallback(
        (args) => {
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
        },
        [activeWorkspace]
    );

    const onDragStart = useCallback(
        (event: DragStartEvent) => {
            if (!activeWorkspace) return;
            const { active } = event;
            const { id, data } = active;
            setActiveId(String(id));
            dragStartSectionsRef.current = activeWorkspace.sections;

            if (data.current?.type === 'Section') {
                setActiveSection(data.current.section);
                return;
            }

            if (data.current?.type === 'Card') {
                setActiveCard(data.current.card);
            }
        },
        [activeWorkspace]
    );

    const onDragOver = useCallback(
        (event: DragOverEvent) => {
            if (!activeWorkspace) return;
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
                const activeSectionId = activeWorkspace.sections.find((s) =>
                    s.cards.some((c) => c.id === activeIdStr)
                )?.id;
                const overSectionId = activeWorkspace.sections.find((s) =>
                    s.cards.some((c) => c.id === overIdStr)
                )?.id;

                if (!activeSectionId || !overSectionId) return;

                if (activeSectionId === overSectionId) {
                    const section = activeWorkspace.sections.find((s) => s.id === activeSectionId);
                    if (section) {
                        const nextCards = reorderSameSectionCards(section.cards, activeIdStr, overIdStr);
                        if (nextCards !== section.cards) {
                            updateCardsWithinSection(activeWorkspace.id, section.id, nextCards);
                        }
                    }
                } else {
                    const aSection = activeWorkspace.sections.find((s) => s.id === activeSectionId);
                    const oSection = activeWorkspace.sections.find((s) => s.id === overSectionId);

                    if (aSection && oSection) {
                        const overIndex = oSection.cards.findIndex((c) => c.id === overIdStr);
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
                            moveCardBetweenSections(
                                activeWorkspace.id,
                                activeSectionId,
                                overSectionId,
                                sourceCards,
                                targetCards
                            );
                        }
                    }
                }
            } else if (isOverSection) {
                const activeSectionId = activeWorkspace.sections.find((s) =>
                    s.cards.some((c) => c.id === activeIdStr)
                )?.id;
                const overSectionId = overIdStr;

                if (activeSectionId && activeSectionId !== overSectionId) {
                    const aSection = activeWorkspace.sections.find((s) => s.id === activeSectionId);
                    const oSection = activeWorkspace.sections.find((s) => s.id === overSectionId);
                    if (aSection && oSection) {
                        const { sourceCards, targetCards } = moveCardAcrossSections(
                            aSection.cards,
                            oSection.cards,
                            activeIdStr,
                            oSection.cards.length
                        );
                        if (sourceCards !== aSection.cards || targetCards !== oSection.cards) {
                            moveCardBetweenSections(
                                activeWorkspace.id,
                                activeSectionId,
                                overSectionId,
                                sourceCards,
                                targetCards
                            );
                        }
                    }
                }
            }
        },
        [activeWorkspace, moveCardBetweenSections, updateCardsWithinSection]
    );

    const onDragCancel = useCallback(() => {
        if (activeWorkspace && dragStartSectionsRef.current) {
            reorderSections(activeWorkspace.id, dragStartSectionsRef.current);
        }
        dragStartSectionsRef.current = null;
        setActiveId(null);
        setActiveCard(null);
        setActiveSection(null);
    }, [activeWorkspace, reorderSections]);

    const onDragEnd = useCallback(
        (event: DragEndEvent) => {
            dragStartSectionsRef.current = null;
            setActiveId(null);
            setActiveCard(null);
            setActiveSection(null);

            if (!activeWorkspace) return;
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
                    overSectionId = activeWorkspace.sections.find((s) =>
                        s.cards.some((c) => c.id === overIdStr)
                    )?.id;
                }
                if (!overSectionId || overSectionId === activeIdStr) return;

                const nextSections = reorderSectionsById(
                    activeWorkspace.sections,
                    activeIdStr,
                    overSectionId
                );
                if (nextSections !== activeWorkspace.sections) {
                    reorderSections(activeWorkspace.id, nextSections);
                }
            } else if (isActiveCard && over.data.current?.type === 'Card') {
                const activeSectionId = activeWorkspace.sections.find((s) =>
                    s.cards.some((c) => c.id === activeIdStr)
                )?.id;
                const overSectionId = activeWorkspace.sections.find((s) =>
                    s.cards.some((c) => c.id === overIdStr)
                )?.id;
                if (activeSectionId && activeSectionId === overSectionId) {
                    const section = activeWorkspace.sections.find((s) => s.id === activeSectionId);
                    if (section) {
                        const nextCards = reorderSameSectionCards(section.cards, activeIdStr, overIdStr);
                        if (nextCards !== section.cards) {
                            updateCardsWithinSection(activeWorkspace.id, section.id, nextCards);
                        }
                    }
                }
            }
        },
        [activeWorkspace, reorderSections, updateCardsWithinSection]
    );

    return {
        sensors,
        collisionDetection,
        activeId,
        activeCard,
        activeSection,
        onDragStart,
        onDragOver,
        onDragCancel,
        onDragEnd,
    };
}
