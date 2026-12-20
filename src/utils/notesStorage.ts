import type { Note, NotesStoragePayload } from '../types/notes';
import { isValidNoteColor, sanitizeNoteTags } from './notes.ts';

export const NOTES_STORAGE_KEY = 'todo_app_notes_v1';
export const CORRUPTED_NOTES_BACKUP_KEY = 'todo_app_notes_corrupted_backup';

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeNote(raw: unknown): Note | null {
    if (!isRecord(raw) || typeof raw.id !== 'string') {
        return null;
    }
    const fallbackNow = new Date().toISOString();
    const createdAt =
        typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
            ? raw.createdAt
            : fallbackNow;
    const updatedAt =
        typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
            ? raw.updatedAt
            : createdAt;

    return {
        id: raw.id,
        title: typeof raw.title === 'string' ? raw.title : '',
        content: typeof raw.content === 'string' ? raw.content : '',
        color: isValidNoteColor(raw.color) ? raw.color : 'default',
        tags: sanitizeNoteTags(raw.tags),
        pinned: Boolean(raw.pinned),
        archived: Boolean(raw.archived),
        createdAt,
        updatedAt,
    };
}

export interface NotesLoadResult {
    notes: Note[];
    corrupted: boolean;
}

export function parseSavedNotesState(raw: string | null): NotesLoadResult {
    if (!raw) {
        return { notes: [], corrupted: false };
    }
    try {
        const parsed: unknown = JSON.parse(raw);
        let rawNotes: unknown;
        if (Array.isArray(parsed)) {
            rawNotes = parsed;
        } else if (isRecord(parsed) && Array.isArray(parsed.notes)) {
            rawNotes = parsed.notes;
        } else {
            return { notes: [], corrupted: true };
        }

        const notes = (rawNotes as unknown[])
            .map(normalizeNote)
            .filter((n): n is Note => n !== null);

        return { notes, corrupted: false };
    } catch {
        return { notes: [], corrupted: true };
    }
}

export function loadNotesFromStorage(): NotesLoadResult {
    try {
        const saved = localStorage.getItem(NOTES_STORAGE_KEY);
        const result = parseSavedNotesState(saved);
        if (result.corrupted && saved) {
            console.error('Failed to parse notes local storage data; preserving backup.');
            try {
                localStorage.setItem(CORRUPTED_NOTES_BACKUP_KEY, saved);
            } catch {
                // Ignore backup write errors
            }
        }
        return result;
    } catch (err) {
        console.error('Failed to read notes from local storage', err);
        return { notes: [], corrupted: false };
    }
}

export function saveNotesToStorage(notes: Note[]): boolean {
    try {
        const payload: NotesStoragePayload = {
            version: 1,
            notes,
        };
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(payload));
        return true;
    } catch (err) {
        console.error('Failed to save notes to local storage', err);
        return false;
    }
}
