import type { Note, NoteColor, NoteSortBy } from '../types/notes';
import { generateId } from './id.ts';

export const NOTE_COLORS: { id: NoteColor; label: string; swatch: string; cardClass: string }[] = [
    { id: 'default', label: 'Default', swatch: '#64748b', cardClass: 'bg-surface border-border-main' },
    { id: 'blue', label: 'Blue', swatch: '#3b82f6', cardClass: 'bg-blue-500/10 border-blue-500/30' },
    { id: 'emerald', label: 'Emerald', swatch: '#10b981', cardClass: 'bg-emerald-500/10 border-emerald-500/30' },
    { id: 'amber', label: 'Amber', swatch: '#f59e0b', cardClass: 'bg-amber-500/10 border-amber-500/30' },
    { id: 'rose', label: 'Rose', swatch: '#f43f5e', cardClass: 'bg-rose-500/10 border-rose-500/30' },
    { id: 'violet', label: 'Violet', swatch: '#8b5cf6', cardClass: 'bg-violet-500/10 border-violet-500/30' },
];

const VALID_COLORS = new Set<NoteColor>(['default', 'blue', 'emerald', 'amber', 'rose', 'violet']);

export function isValidNoteColor(value: unknown): value is NoteColor {
    return typeof value === 'string' && VALID_COLORS.has(value as NoteColor);
}

export function sanitizeNoteTags(tags: unknown): string[] {
    if (!Array.isArray(tags)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of tags) {
        if (typeof raw !== 'string') continue;
        const cleaned = raw.trim();
        if (!cleaned) continue;
        const key = cleaned.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            result.push(cleaned);
        }
    }
    return result;
}

export function createNoteRecord(
    partial: Partial<Pick<Note, 'title' | 'content' | 'color' | 'tags' | 'pinned'>> = {},
    now = new Date().toISOString()
): Note {
    return {
        id: generateId('note'),
        title: typeof partial.title === 'string' ? partial.title : '',
        content: typeof partial.content === 'string' ? partial.content : '',
        color: isValidNoteColor(partial.color) ? partial.color : 'default',
        tags: sanitizeNoteTags(partial.tags),
        pinned: Boolean(partial.pinned),
        archived: false,
        createdAt: now,
        updatedAt: now,
    };
}

export function updateNoteRecord(
    notes: Note[],
    id: string,
    updates: Partial<Omit<Note, 'id' | 'createdAt'>>,
    now = new Date().toISOString()
): Note[] {
    return notes.map((note) => {
        if (note.id !== id) return note;
        return {
            ...note,
            ...(updates.title !== undefined ? { title: updates.title } : {}),
            ...(updates.content !== undefined ? { content: updates.content } : {}),
            ...(updates.color !== undefined && isValidNoteColor(updates.color) ? { color: updates.color } : {}),
            ...(updates.tags !== undefined ? { tags: sanitizeNoteTags(updates.tags) } : {}),
            ...(updates.pinned !== undefined ? { pinned: Boolean(updates.pinned) } : {}),
            ...(updates.archived !== undefined ? { archived: Boolean(updates.archived) } : {}),
            updatedAt: now,
        };
    });
}

export function deleteNoteRecord(notes: Note[], id: string): Note[] {
    return notes.filter((note) => note.id !== id);
}

export function duplicateNoteRecord(
    notes: Note[],
    id: string,
    now = new Date().toISOString()
): { notes: Note[]; duplicated: Note | null } {
    const source = notes.find((note) => note.id === id);
    if (!source) return { notes, duplicated: null };

    const copyTitle = source.title.trim() ? `${source.title.trim()} (Copy)` : 'Untitled Note (Copy)';
    const duplicated: Note = {
        ...source,
        id: generateId('note'),
        title: copyTitle,
        pinned: false,
        tags: [...source.tags],
        createdAt: now,
        updatedAt: now,
    };
    return { notes: [duplicated, ...notes], duplicated };
}

export function togglePinNoteRecord(
    notes: Note[],
    id: string,
    now = new Date().toISOString()
): Note[] {
    return notes.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned, updatedAt: now } : note
    );
}

export function toggleArchiveNoteRecord(
    notes: Note[],
    id: string,
    now = new Date().toISOString()
): Note[] {
    return notes.map((note) =>
        note.id === id
            ? {
                  ...note,
                  archived: !note.archived,
                  // Unpin when archiving so archived notes don't appear in pinned section
                  pinned: !note.archived ? false : note.pinned,
                  updatedAt: now,
              }
            : note
    );
}

export function noteMatchesQuery(note: Note, query: string): boolean {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return true;
    if (note.title.toLowerCase().includes(normalized)) return true;
    if (note.content.toLowerCase().includes(normalized)) return true;
    return note.tags.some((tag) => tag.toLowerCase().includes(normalized));
}

export function filterNotes(
    notes: Note[],
    options: { query: string; showArchived: boolean }
): Note[] {
    return notes.filter(
        (note) => note.archived === options.showArchived && noteMatchesQuery(note, options.query)
    );
}

export function sortNotes(notes: Note[], sortBy: NoteSortBy): Note[] {
    return [...notes].sort((a, b) => {
        if (sortBy === 'alphabetical') {
            const titleA = (a.title.trim() || 'Untitled Note').toLowerCase();
            const titleB = (b.title.trim() || 'Untitled Note').toLowerCase();
            return titleA.localeCompare(titleB);
        }
        if (sortBy === 'created') {
            return Date.parse(b.createdAt) - Date.parse(a.createdAt);
        }
        return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });
}

export function sanitizeLinkUrl(rawUrl: string): string | null {
    const trimmed = rawUrl.trim();
    if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) {
        return trimmed;
    }
    return null;
}

export function formatNoteDate(isoString: string): string {
    const parsed = Date.parse(isoString);
    if (Number.isNaN(parsed)) return '';
    return new Date(parsed).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}
