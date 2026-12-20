import React from 'react';
import type { Note } from '../../types/notes';
import { NoteCard } from './NoteCard';

interface NotesGridProps {
    notes: Note[];
    onEdit: (note: Note) => void;
    onDuplicate: (id: string) => void;
    onTogglePin: (id: string) => void;
    onToggleArchive: (id: string) => void;
    onDelete: (id: string) => void;
}

export const NotesGrid: React.FC<NotesGridProps> = ({
    notes,
    onEdit,
    onDuplicate,
    onTogglePin,
    onToggleArchive,
    onDelete,
}) => {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {notes.map((note) => (
                <NoteCard
                    key={note.id}
                    note={note}
                    onEdit={onEdit}
                    onDuplicate={onDuplicate}
                    onTogglePin={onTogglePin}
                    onToggleArchive={onToggleArchive}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
};
