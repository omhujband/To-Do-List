import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cardMatchesQuery, workspaceHasSearchMatches } from './search.ts';
import { generateId } from './id.ts';

describe('search utilities', () => {
    const sampleSections = [
        {
            id: 'sec-1',
            title: 'To Do',
            cards: [
                {
                    id: 'c-1',
                    title: 'Build Kanban Board',
                    subtasks: [
                        { id: 's-1', title: 'Add Drag and Drop', completed: false },
                        { id: 's-2', title: 'Write Unit Tests', completed: true },
                    ],
                },
                {
                    id: 'c-2',
                    title: 'Deploy App',
                    subtasks: [],
                },
            ],
        },
    ];

    it('matches empty or whitespace queries against all cards', () => {
        assert.equal(cardMatchesQuery(sampleSections[0].cards[0], ''), true);
        assert.equal(cardMatchesQuery(sampleSections[0].cards[0], '   '), true);
        assert.equal(workspaceHasSearchMatches(sampleSections, '  '), true);
    });

    it('matches card titles case-insensitively and partially', () => {
        assert.equal(cardMatchesQuery(sampleSections[0].cards[0], 'kanban'), true);
        assert.equal(cardMatchesQuery(sampleSections[0].cards[0], '  BOARD '), true);
        assert.equal(cardMatchesQuery(sampleSections[0].cards[1], 'kanban'), false);
    });

    it('matches subtask titles case-insensitively', () => {
        assert.equal(cardMatchesQuery(sampleSections[0].cards[0], 'unit tests'), true);
        assert.equal(workspaceHasSearchMatches(sampleSections, 'drag and drop'), true);
        assert.equal(workspaceHasSearchMatches(sampleSections, 'nonexistent'), false);
    });
});

describe('generateId utility', () => {
    it('generates unique prefixed IDs', () => {
        const id1 = generateId('card');
        const id2 = generateId('card');
        assert.ok(id1.startsWith('card-'));
        assert.ok(id2.startsWith('card-'));
        assert.notEqual(id1, id2);
    });
});
