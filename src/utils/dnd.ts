import { arrayMove } from '@dnd-kit/sortable';
import type { Card, Section } from '../types';

export interface RectLike {
    top: number;
    height: number;
}

/**
 * Computes the insertion index in a destination section when dragging a card
 * from another section over `overIndex`.
 *
 * Uses the vertical midpoint of the dragged item's translated rect compared to
 * the target card's midpoint so that hovering in the upper half inserts before
 * `overIndex` and hovering in the lower half inserts after (`overIndex + 1`).
 */
export function getCrossSectionInsertIndex(
    overIndex: number,
    overRect: RectLike | null | undefined,
    activeTranslatedRect: RectLike | null | undefined,
    targetLength: number
): number {
    if (overIndex < 0) {
        return targetLength;
    }
    if (!overRect || !activeTranslatedRect) {
        return overIndex;
    }
    const activeCenterY = activeTranslatedRect.top + activeTranslatedRect.height / 2;
    const overCenterY = overRect.top + overRect.height / 2;
    const isBelowOverItem = activeCenterY > overCenterY;
    const insertIndex = overIndex + (isBelowOverItem ? 1 : 0);
    return Math.max(0, Math.min(insertIndex, targetLength));
}

export function reorderSameSectionCards(
    cards: Card[],
    activeId: string,
    overId: string
): Card[] {
    const oldIndex = cards.findIndex((c) => c.id === activeId);
    const newIndex = cards.findIndex((c) => c.id === overId);
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
        return cards;
    }
    return arrayMove(cards, oldIndex, newIndex);
}

export function moveCardAcrossSections(
    sourceCards: Card[],
    targetCards: Card[],
    activeId: string,
    insertIndex: number
): { sourceCards: Card[]; targetCards: Card[] } {
    const activeCard = sourceCards.find((c) => c.id === activeId);
    if (!activeCard) {
        return { sourceCards, targetCards };
    }
    const nextSource = sourceCards.filter((c) => c.id !== activeId);
    const boundedIndex = Math.max(0, Math.min(insertIndex, targetCards.length));
    const nextTarget = [
        ...targetCards.slice(0, boundedIndex),
        activeCard,
        ...targetCards.slice(boundedIndex),
    ];
    return { sourceCards: nextSource, targetCards: nextTarget };
}

export function reorderSectionsById(
    sections: Section[],
    activeId: string,
    overSectionId: string
): Section[] {
    const oldIndex = sections.findIndex((s) => s.id === activeId);
    const newIndex = sections.findIndex((s) => s.id === overSectionId);
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
        return sections;
    }
    return arrayMove(sections, oldIndex, newIndex);
}
