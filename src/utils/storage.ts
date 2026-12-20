import type { BoardState, Card, Section, Subtask, Workspace } from '../types';

export const LOCAL_STORAGE_KEY = 'todo_app_data';
export const CORRUPTED_BACKUP_KEY = 'todo_app_data_corrupted_backup';

const LEGACY_THEMES = new Set(['onyx', 'emerald', 'blush', 'pearl']);

export const defaultState: BoardState = {
    workspaces: [],
    globalTasks: [],
    activeWorkspaceId: null,
    theme: 'ash',
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeSubtask(raw: unknown): Subtask | null {
    if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.title !== 'string') {
        return null;
    }
    return {
        id: raw.id,
        title: raw.title,
        ...(typeof raw.description === 'string' ? { description: raw.description } : {}),
        completed: Boolean(raw.completed),
    };
}

function normalizeCard(raw: unknown): Card | null {
    if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.title !== 'string') {
        return null;
    }
    const subtasks = Array.isArray(raw.subtasks)
        ? raw.subtasks.map(normalizeSubtask).filter((s): s is Subtask => s !== null)
        : [];
    return {
        id: raw.id,
        title: raw.title,
        ...(typeof raw.description === 'string' ? { description: raw.description } : {}),
        subtasks,
    };
}

function normalizeSection(raw: unknown): Section | null {
    if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.title !== 'string') {
        return null;
    }
    const cards = Array.isArray(raw.cards)
        ? raw.cards.map(normalizeCard).filter((c): c is Card => c !== null)
        : [];
    return {
        id: raw.id,
        title: raw.title,
        cards,
    };
}

function normalizeWorkspace(raw: unknown): Workspace | null {
    if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.title !== 'string') {
        return null;
    }
    const sections = Array.isArray(raw.sections)
        ? raw.sections.map(normalizeSection).filter((s): s is Section => s !== null)
        : [];
    return {
        id: raw.id,
        title: raw.title,
        sections,
    };
}

export interface LoadResult {
    state: BoardState;
    corrupted: boolean;
}

/**
 * Applies any future schema migrations without altering the current v1 structure.
 */
function migrateRawBoardState(parsed: Record<string, unknown>): Record<string, unknown> {
    return parsed;
}

export function parseSavedBoardState(raw: string | null): LoadResult {
    if (!raw) {
        return { state: defaultState, corrupted: false };
    }
    try {
        const parsed: unknown = JSON.parse(raw);
        if (!isRecord(parsed)) {
            return { state: defaultState, corrupted: true };
        }

        const migrated = migrateRawBoardState(parsed);
        const workspaces = Array.isArray(migrated.workspaces)
            ? migrated.workspaces.map(normalizeWorkspace).filter((w): w is Workspace => w !== null)
            : [];
        const globalTasks = Array.isArray(migrated.globalTasks)
            ? migrated.globalTasks.map(normalizeCard).filter((c): c is Card => c !== null)
            : [];
        const theme =
            typeof migrated.theme === 'string' && migrated.theme && !LEGACY_THEMES.has(migrated.theme)
                ? migrated.theme
                : 'ash';

        return {
            state: {
                workspaces,
                globalTasks,
                // Reset active workspace on reload to always show dashboard
                activeWorkspaceId: null,
                theme,
            },
            corrupted: false,
        };
    } catch {
        return { state: defaultState, corrupted: true };
    }
}

export function loadBoardStateFromStorage(): LoadResult {
    try {
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
        const result = parseSavedBoardState(saved);
        if (result.corrupted && saved) {
            console.error('Failed to parse local storage data; preserving backup.');
            try {
                localStorage.setItem(CORRUPTED_BACKUP_KEY, saved);
            } catch {
                // Ignore backup write errors
            }
        }
        return result;
    } catch (err) {
        console.error('Failed to read local storage data', err);
        return { state: defaultState, corrupted: false };
    }
}

export function saveBoardStateToStorage(state: BoardState): void {
    try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
        console.error('Failed to save local storage data', err);
    }
}
