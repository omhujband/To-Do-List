import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    getCrossSectionInsertIndex,
    moveCardAcrossSections,
    reorderSameSectionCards,
    reorderSectionsById,
} from './dnd.ts';

function makeCard(id, title = id) {
    return { id, title, subtasks: [] };
}

function makeSection(id, cards = []) {
    return { id, title: id, cards };
}

describe('Kanban DND position accuracy helpers', () => {
    it('1. moves a task from Section 1 to the first position in Section 2 (upper half of Task A)', () => {
        const sec1 = [makeCard('x'), makeCard('y')];
        const sec2 = [makeCard('a'), makeCard('b'), makeCard('c')];

        const insertIndex = getCrossSectionInsertIndex(
            0,
            { top: 100, height: 80 }, // center = 140
            { top: 80, height: 80 },  // center = 120 <= 140 (upper half)
            sec2.length
        );
        assert.equal(insertIndex, 0);

        const { sourceCards, targetCards } = moveCardAcrossSections(sec1, sec2, 'x', insertIndex);
        assert.deepEqual(sourceCards.map((c) => c.id), ['y']);
        assert.deepEqual(targetCards.map((c) => c.id), ['x', 'a', 'b', 'c']);
    });

    it('2. moves a task from Section 1 to the second position in Section 2 (lower half of Task A or upper half of Task B)', () => {
        const sec1 = [makeCard('x')];
        const sec2 = [makeCard('a'), makeCard('b'), makeCard('c')];

        // Hovering lower half of Task A (overIndex = 0, center 140 < active center 160)
        const insertAfterA = getCrossSectionInsertIndex(
            0,
            { top: 100, height: 80 }, // center = 140
            { top: 120, height: 80 }, // center = 160 > 140
            sec2.length
        );
        assert.equal(insertAfterA, 1);

        // Hovering upper half of Task B (overIndex = 1, center 240 >= active center 220)
        const insertBeforeB = getCrossSectionInsertIndex(
            1,
            { top: 200, height: 80 }, // center = 240
            { top: 180, height: 80 }, // center = 220 <= 240
            sec2.length
        );
        assert.equal(insertBeforeB, 1);

        const { sourceCards, targetCards } = moveCardAcrossSections(sec1, sec2, 'x', insertAfterA);
        assert.deepEqual(sourceCards.map((c) => c.id), []);
        assert.deepEqual(targetCards.map((c) => c.id), ['a', 'x', 'b', 'c']);
    });

    it('3. moves a task from Section 1 to the last position in Section 2 (lower half of Task C)', () => {
        const sec1 = [makeCard('x')];
        const sec2 = [makeCard('a'), makeCard('b'), makeCard('c')];

        const insertIndex = getCrossSectionInsertIndex(
            2,
            { top: 300, height: 80 }, // center = 340
            { top: 320, height: 80 }, // center = 360 > 340
            sec2.length
        );
        assert.equal(insertIndex, 3);

        const { targetCards } = moveCardAcrossSections(sec1, sec2, 'x', insertIndex);
        assert.deepEqual(targetCards.map((c) => c.id), ['a', 'b', 'c', 'x']);
    });

    it('4. moves a task within the same section from a lower position to a higher position', () => {
        const cards = [makeCard('a'), makeCard('b'), makeCard('c')];
        const next = reorderSameSectionCards(cards, 'c', 'a');
        assert.deepEqual(next.map((c) => c.id), ['c', 'a', 'b']);
    });

    it('5. moves a task within the same section from a higher position to a lower position', () => {
        const cards = [makeCard('a'), makeCard('b'), makeCard('c')];
        const next = reorderSameSectionCards(cards, 'a', 'c');
        assert.deepEqual(next.map((c) => c.id), ['b', 'c', 'a']);
    });

    it('6. moves a task into an empty section', () => {
        const sec1 = [makeCard('x'), makeCard('y')];
        const emptySec = [];
        const insertIndex = getCrossSectionInsertIndex(-1, null, null, emptySec.length);
        assert.equal(insertIndex, 0);

        const { sourceCards, targetCards } = moveCardAcrossSections(sec1, emptySec, 'x', insertIndex);
        assert.deepEqual(sourceCards.map((c) => c.id), ['y']);
        assert.deepEqual(targetCards.map((c) => c.id), ['x']);
    });

    it('7. reorders sections in both directions', () => {
        const sections = [makeSection('s1'), makeSection('s2'), makeSection('s3')];

        const forward = reorderSectionsById(sections, 's1', 's3');
        assert.deepEqual(forward.map((s) => s.id), ['s2', 's3', 's1']);

        const backward = reorderSectionsById(forward, 's1', 's2');
        assert.deepEqual(backward.map((s) => s.id), ['s1', 's2', 's3']);
    });

    it('8. handles invalid/cancelled IDs without mutating or duplicating items', () => {
        const cards = [makeCard('a'), makeCard('b')];
        const unchanged = reorderSameSectionCards(cards, 'a', 'missing');
        assert.strictEqual(unchanged, cards);

        const sections = [makeSection('s1'), makeSection('s2')];
        const unchangedSec = reorderSectionsById(sections, 's1', 'missing');
        assert.strictEqual(unchangedSec, sections);
    });

    it('9. boundary check: exact midpoint stays before overIndex; 1px below midpoint inserts after', () => {
        const targetLength = 3;
        const overRect = { top: 100, height: 80 }; // centerY = 140

        // activeCenterY = 140 (exact midpoint) -> 0 (before Task A)
        assert.equal(
            getCrossSectionInsertIndex(0, overRect, { top: 100, height: 80 }, targetLength),
            0
        );
        // activeCenterY = 141 (1px below midpoint) -> 1 (between Task A and Task B)
        assert.equal(
            getCrossSectionInsertIndex(0, overRect, { top: 101, height: 80 }, targetLength),
            1
        );
    });
});
