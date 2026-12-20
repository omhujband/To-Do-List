export type NoteColor = 'default' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';

export type NoteSortBy = 'updated' | 'created' | 'alphabetical';

export interface Note {
    id: string;
    title: string;
    content: string;
    color: NoteColor;
    tags: string[];
    pinned: boolean;
    archived: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface NotesStoragePayload {
    version: 1;
    notes: Note[];
}
