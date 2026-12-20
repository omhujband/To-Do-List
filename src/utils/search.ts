import type { Card, Section } from '../types';

/**
 * Returns true if the card title or any of its subtask titles match `query`
 * (case-insensitive, trimmed). Empty/whitespace queries match all cards.
 */
export function cardMatchesQuery(card: Card, query: string): boolean {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return true;
    if (card.title.toLowerCase().includes(normalized)) return true;
    return card.subtasks.some((st) => st.title.toLowerCase().includes(normalized));
}

export function workspaceHasSearchMatches(sections: Section[], query: string): boolean {
    if (!query.trim()) return true;
    return sections.some((section) => section.cards.some((card) => cardMatchesQuery(card, query)));
}
