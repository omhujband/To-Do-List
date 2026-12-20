import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    createNoteRecord,
    deleteNoteRecord,
    duplicateNoteRecord,
    filterNotes,
    isValidNoteColor,
    sanitizeLinkUrl,
    sanitizeNoteTags,
    sortNotes,
    toggleArchiveNoteRecord,
    togglePinNoteRecord,
    updateNoteRecord,
} from './notes.ts';
import {
    CORRUPTED_NOTES_BACKUP_KEY,
    NOTES_STORAGE_KEY,
    loadNotesFromStorage,
    parseSavedNotesState,
    saveNotesToStorage,
} from './notesStorage.ts';
import { LOCAL_STORAGE_KEY, parseSavedBoardState } from './storage.ts';
import { parseMarkdownBlocks, tokenizeInlineMarkdown } from './markdown.ts';

function createMockLocalStorage(initial = {}) {
    const store = new Map(Object.entries(initial));
    return {
        getItem(key) {
            return store.has(key) ? store.get(key) : null;
        },
        setItem(key, value) {
            store.set(key, String(value));
        },
        removeItem(key) {
            store.delete(key);
        },
    };
}

describe('Notes CRUD, search, sort, and validation', () => {
    it('1. creates a note with defaults and unique ID', () => {
        const n1 = createNoteRecord({ title: 'Meeting Notes', content: 'Agenda' }, '2026-01-01T10:00:00.000Z');
        const n2 = createNoteRecord({ title: 'Second' }, '2026-01-01T10:01:00.000Z');
        assert.ok(n1.id.startsWith('note-'));
        assert.notEqual(n1.id, n2.id);
        assert.equal(n1.color, 'default');
        assert.equal(n1.pinned, false);
        assert.equal(n1.archived, false);
    });

    it('2. edits an existing note without mutating other notes', () => {
        const n1 = createNoteRecord({ title: 'One', content: 'A' }, '2026-01-01T10:00:00.000Z');
        const n2 = createNoteRecord({ title: 'Two', content: 'B' }, '2026-01-01T10:01:00.000Z');
        const updated = updateNoteRecord(
            [n1, n2],
            n1.id,
            { title: 'One Updated', content: 'A+', color: 'blue', tags: ['work'] },
            '2026-01-02T10:00:00.000Z'
        );
        assert.equal(updated[0].title, 'One Updated');
        assert.equal(updated[0].color, 'blue');
        assert.deepEqual(updated[0].tags, ['work']);
        assert.equal(updated[0].updatedAt, '2026-01-02T10:00:00.000Z');
        assert.equal(updated[1].title, 'Two');
    });

    it('3. deletes a note by ID', () => {
        const n1 = createNoteRecord({ title: 'Keep' });
        const n2 = createNoteRecord({ title: 'Remove' });
        const next = deleteNoteRecord([n1, n2], n2.id);
        assert.equal(next.length, 1);
        assert.equal(next[0].id, n1.id);
    });

    it('4. duplicates a note with a new ID and unpinned state', () => {
        const n1 = createNoteRecord({ title: 'Spec', content: 'Body', color: 'emerald', tags: ['v1'], pinned: true });
        const { notes, duplicated } = duplicateNoteRecord([n1], n1.id, '2026-01-03T10:00:00.000Z');
        assert.ok(duplicated);
        assert.notEqual(duplicated.id, n1.id);
        assert.equal(duplicated.title, 'Spec (Copy)');
        assert.equal(duplicated.pinned, false);
        assert.equal(duplicated.color, 'emerald');
        assert.equal(notes.length, 2);
    });

    it('5. pins and unpins a note', () => {
        const n1 = createNoteRecord({ title: 'Pin me' });
        const pinned = togglePinNoteRecord([n1], n1.id);
        assert.equal(pinned[0].pinned, true);
        const unpinned = togglePinNoteRecord(pinned, n1.id);
        assert.equal(unpinned[0].pinned, false);
    });

    it('6. archives and restores a note (and unpins on archive)', () => {
        const n1 = createNoteRecord({ title: 'Archive me', pinned: true });
        const archived = toggleArchiveNoteRecord([n1], n1.id);
        assert.equal(archived[0].archived, true);
        assert.equal(archived[0].pinned, false);
        const restored = toggleArchiveNoteRecord(archived, n1.id);
        assert.equal(restored[0].archived, false);
    });

    it('7. searches notes by title, content, and tags case-insensitively', () => {
        const n1 = createNoteRecord({ title: 'Sprint Plan', content: 'Discuss roadmap', tags: ['planning'] });
        const n2 = createNoteRecord({ title: 'Grocery', content: 'Buy apples', tags: ['personal'] });
        const archived = toggleArchiveNoteRecord([createNoteRecord({ title: 'Old Roadmap' })], 'missing');
        archived[0].archived = true;

        const all = [n1, n2, archived[0]];
        assert.deepEqual(
            filterNotes(all, { query: 'ROADMAP', showArchived: false }).map((n) => n.id),
            [n1.id]
        );
        assert.deepEqual(
            filterNotes(all, { query: 'personal', showArchived: false }).map((n) => n.id),
            [n2.id]
        );
        assert.deepEqual(
            filterNotes(all, { query: 'roadmap', showArchived: true }).map((n) => n.id),
            [archived[0].id]
        );
    });

    it('8. sorts notes by recently updated, recently created, and alphabetical', () => {
        const olderCreatedNewerUpdated = {
            ...createNoteRecord({ title: 'Zebra' }, '2026-01-01T10:00:00.000Z'),
            updatedAt: '2026-01-05T10:00:00.000Z',
        };
        const newerCreatedOlderUpdated = {
            ...createNoteRecord({ title: 'Alpha' }, '2026-01-04T10:00:00.000Z'),
            updatedAt: '2026-01-04T10:00:00.000Z',
        };

        const byUpdated = sortNotes([newerCreatedOlderUpdated, olderCreatedNewerUpdated], 'updated');
        assert.equal(byUpdated[0].title, 'Zebra');

        const byCreated = sortNotes([olderCreatedNewerUpdated, newerCreatedOlderUpdated], 'created');
        assert.equal(byCreated[0].title, 'Alpha');

        const byAlpha = sortNotes([olderCreatedNewerUpdated, newerCreatedOlderUpdated], 'alphabetical');
        assert.equal(byAlpha[0].title, 'Alpha');
    });

    it('9. validates note colors, tags, and link URLs', () => {
        assert.equal(isValidNoteColor('blue'), true);
        assert.equal(isValidNoteColor('neon'), false);
        assert.deepEqual(sanitizeNoteTags([' Work ', 'work', '', 'Ideas']), ['Work', 'Ideas']);
        assert.equal(sanitizeLinkUrl('https://example.com'), 'https://example.com');
        assert.equal(sanitizeLinkUrl('javascript:alert(1)'), null);
    });
});

describe('Notes persistence, recovery, and workspace isolation', () => {
    it('10. persists and restores notes across reloads', () => {
        const mockStorage = createMockLocalStorage();
        globalThis.localStorage = mockStorage;

        const n1 = createNoteRecord({ title: 'Saved Note', content: 'Persisted', color: 'violet', tags: ['docs'] });
        const savedOk = saveNotesToStorage([n1]);
        assert.equal(savedOk, true);

        const loaded = loadNotesFromStorage();
        assert.equal(loaded.corrupted, false);
        assert.equal(loaded.notes.length, 1);
        assert.equal(loaded.notes[0].title, 'Saved Note');
        assert.equal(loaded.notes[0].color, 'violet');
    });

    it('11. handles malformed stored notes data safely and preserves backup', () => {
        const mockStorage = createMockLocalStorage({
            [NOTES_STORAGE_KEY]: '{broken-json',
        });
        globalThis.localStorage = mockStorage;

        const loaded = loadNotesFromStorage();
        assert.equal(loaded.corrupted, true);
        assert.deepEqual(loaded.notes, []);
        assert.equal(mockStorage.getItem(CORRUPTED_NOTES_BACKUP_KEY), '{broken-json');

        assert.equal(parseSavedNotesState('{"notes": "bad"}').corrupted, true);
        assert.equal(parseSavedNotesState('null').corrupted, true);
    });

    it('12. leaves existing workspace and task data untouched when saving notes', () => {
        const existingBoardRaw = JSON.stringify({
            workspaces: [{ id: 'ws-1', title: 'Main', sections: [] }],
            globalTasks: [],
            activeWorkspaceId: null,
            theme: 'ash',
        });
        const mockStorage = createMockLocalStorage({
            [LOCAL_STORAGE_KEY]: existingBoardRaw,
        });
        globalThis.localStorage = mockStorage;

        saveNotesToStorage([createNoteRecord({ title: 'Independent Note' })]);

        assert.equal(mockStorage.getItem(LOCAL_STORAGE_KEY), existingBoardRaw);
        const boardResult = parseSavedBoardState(mockStorage.getItem(LOCAL_STORAGE_KEY));
        assert.equal(boardResult.state.workspaces[0].title, 'Main');
    });
});

describe('Shared Markdown preview parser & raw source preservation', () => {
    it('parses headings, bold, italic, bullet/numbered lists, checklists, and safe links', () => {
        const md = [
            '# Heading 1',
            '## Heading 2',
            'Text with **bold** and *italic* and [Docs](https://example.com)',
            '- Bullet item',
            '1. First item',
            '- [ ] Todo item',
            '- [x] Done item',
        ].join('\n');

        const blocks = parseMarkdownBlocks(md);
        assert.equal(blocks[0].type, 'heading');
        assert.equal(blocks[1].type, 'heading');
        assert.equal(blocks[2].type, 'paragraph');
        assert.deepEqual(blocks[2].tokens, [
            { type: 'text', value: 'Text with ' },
            { type: 'bold', value: 'bold' },
            { type: 'text', value: ' and ' },
            { type: 'italic', value: 'italic' },
            { type: 'text', value: ' and ' },
            { type: 'link', label: 'Docs', url: 'https://example.com' },
        ]);
        assert.equal(blocks[3].type, 'bullet');
        assert.equal(blocks[4].type, 'numbered');
        assert.equal(blocks[5].type, 'checklist');
        assert.equal(blocks[5].checked, false);
        assert.equal(blocks[6].type, 'checklist');
        assert.equal(blocks[6].checked, true);
    });

    it('rejects unsafe link protocols and renders them as plain text', () => {
        const tokens = tokenizeInlineMarkdown('[Click](javascript:alert(1)) and [Safe](mailto:a@b.com)');
        assert.deepEqual(tokens, [
            { type: 'text', value: 'Click' },
            { type: 'text', value: ' and ' },
            { type: 'link', label: 'Safe', url: 'mailto:a@b.com' },
        ]);
    });

    it('preserves raw Markdown source unchanged in storage', () => {
        const mockStorage = createMockLocalStorage();
        globalThis.localStorage = mockStorage;

        const rawMarkdown = '# Title\n- [ ] **Important** task';
        const note = createNoteRecord({ title: 'MD Note', content: rawMarkdown });
        saveNotesToStorage([note]);

        const loaded = loadNotesFromStorage();
        assert.equal(loaded.notes[0].content, rawMarkdown);
    });
});
