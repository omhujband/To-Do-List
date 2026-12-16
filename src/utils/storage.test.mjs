import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, parseSavedBoardState } from './storage.ts';

describe('parseSavedBoardState', () => {
    it('returns defaultState with corrupted=false when saved data is null or empty', () => {
        assert.deepEqual(parseSavedBoardState(null), { state: defaultState, corrupted: false });
        assert.deepEqual(parseSavedBoardState(''), { state: defaultState, corrupted: false });
    });

    it('flags corrupted JSON without throwing', () => {
        const result = parseSavedBoardState('{not-valid-json');
        assert.equal(result.corrupted, true);
        assert.deepEqual(result.state, defaultState);
    });

    it('flags non-object JSON values as corrupted', () => {
        assert.equal(parseSavedBoardState('null').corrupted, true);
        assert.equal(parseSavedBoardState('[]').corrupted, true);
        assert.equal(parseSavedBoardState('"hello"').corrupted, true);
    });

    it('preserves valid workspaces, sections, cards, and subtasks and resets activeWorkspaceId', () => {
        const raw = JSON.stringify({
            workspaces: [
                {
                    id: 'ws-1',
                    title: 'Work',
                    sections: [
                        {
                            id: 'sec-1',
                            title: 'To Do',
                            cards: [
                                {
                                    id: 'card-1',
                                    title: 'Task A',
                                    description: 'Details here',
                                    subtasks: [
                                        { id: 'sub-1', title: 'Sub 1', completed: true },
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
            globalTasks: [],
            activeWorkspaceId: 'ws-1',
            theme: 'sapphire',
        });

        const result = parseSavedBoardState(raw);
        assert.equal(result.corrupted, false);
        assert.equal(result.state.activeWorkspaceId, null);
        assert.equal(result.state.theme, 'sapphire');
        assert.equal(result.state.workspaces.length, 1);
        assert.equal(result.state.workspaces[0].title, 'Work');
        assert.equal(result.state.workspaces[0].sections[0].cards[0].subtasks[0].completed, true);
    });

    it('safely normalizes partially missing fields and legacy themes', () => {
        const raw = JSON.stringify({
            workspaces: [{ id: 'ws-1', title: 'Partial' }],
            theme: 'onyx',
        });

        const result = parseSavedBoardState(raw);
        assert.equal(result.corrupted, false);
        assert.equal(result.state.theme, 'ash');
        assert.deepEqual(result.state.globalTasks, []);
        assert.deepEqual(result.state.workspaces[0].sections, []);
    });
});
