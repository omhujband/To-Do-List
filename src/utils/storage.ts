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

export function parseSavedBoardState(raw: string | null): LoadResult {
    if (!raw) {
        return { state: defaultState, corrupted: false };
    }
    try {
        const parsed: unknown = JSON.parse(raw);
        if (!isRecord(parsed)) {
            return { state: defaultState, corrupted: true };
        }

        const workspaces = Array.isArray(parsed.workspaces)
            ? parsed.workspaces.map(normalizeWorkspace).filter((w): w is Workspace => w !== null)
            : [];
        const globalTasks = Array.isArray(parsed.globalTasks)
            ? parsed.globalTasks.map(normalizeCard).filter((c): c is Card => c !== null)
            : [];
        const theme =
            typeof parsed.theme === 'string' && parsed.theme && !LEGACY_THEMES.has(parsed.theme)
                ? parsed.theme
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
