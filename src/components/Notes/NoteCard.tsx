import React, { useState } from 'react';
import { Pin, Copy, Archive, ArchiveRestore, Trash2, Pencil } from 'lucide-react';
import { clsx } from 'clsx';
import type { Note } from '../../types/notes';
import { NOTE_COLORS, formatNoteDate } from '../../utils/notes';
import { NoteMarkdownPreview } from './NoteMarkdownPreview';

interface NoteCardProps {
    note: Note;
    onEdit: (note: Note) => void;
    onDuplicate: (id: string) => void;
    onTogglePin: (id: string) => void;
    onToggleArchive: (id: string) => void;
    onDelete: (id: string) => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({
    note,
    onEdit,
    onDuplicate,
    onTogglePin,
    onToggleArchive,
    onDelete,
}) => {
    const [confirmDelete, setConfirmDelete] = useState(false);
    const colorMeta = NOTE_COLORS.find((c) => c.id === note.color) ?? NOTE_COLORS[0];
    const displayTitle = note.title.trim() || 'Untitled Note';

    return (
        <article
            onClick={() => onEdit(note)}
            className={clsx(
                'group relative rounded-2xl border p-4 sm:p-5 cursor-pointer transition-all hover:border-primary/50 shadow-sm flex flex-col justify-between min-h-[180px]',
                colorMeta.cardClass
            )}
        >
            <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                    <h3 className="font-bold text-base sm:text-lg text-text-main line-clamp-2 break-words group-hover:text-primary transition-colors">
                        {displayTitle}
                    </h3>
                    {!note.archived && (
                        <button
                            type="button"
                            aria-label={note.pinned ? `Unpin ${displayTitle}` : `Pin ${displayTitle}`}
                            aria-pressed={note.pinned}
                            onClick={(e) => {
                                e.stopPropagation();
                                onTogglePin(note.id);
                            }}
                            className={clsx(
                                'p-1.5 rounded-lg transition-colors shrink-0',
                                note.pinned
                                    ? 'text-primary bg-primary-light'
                                    : 'text-text-muted hover:text-text-main hover:bg-surface-hover opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100'
                            )}
                            title={note.pinned ? 'Unpin note' : 'Pin note'}
                        >
                            <Pin className="w-4 h-4" />
                        </button>
                    )}
                </div>

                <div className="mb-4">
                    <NoteMarkdownPreview
                        content={note.content}
                        compact
                        emptyMessage="No content yet..."
                    />
                </div>

                {note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                        {note.tags.slice(0, 3).map((tag) => (
                            <span
                                key={tag}
                                className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-surface-hover border border-border-main text-text-muted"
                            >
                                #{tag}
                            </span>
                        ))}
                        {note.tags.length > 3 && (
                            <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-surface-hover text-text-muted">
                                +{note.tags.length - 3}
                            </span>
                        )}
                    </div>
                )}
            </div>

            <div className="pt-3 border-t border-border-main/60 flex items-center justify-between gap-2">
                <span className="text-xs text-text-muted truncate">
                    Updated {formatNoteDate(note.updatedAt)}
                </span>

                {confirmDelete ? (
                    <div
                        className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-lg px-2 py-1"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <span className="text-xs font-medium text-red-500">Delete?</span>
                        <button
                            type="button"
                            onClick={() => onDelete(note.id)}
                            className="px-2 py-0.5 text-xs bg-red-600 hover:bg-red-700 text-white rounded"
                        >
                            Yes
                        </button>
                        <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="px-2 py-0.5 text-xs bg-surface border border-border-main hover:bg-surface-hover text-text-main rounded"
                        >
                            No
                        </button>
                    </div>
                ) : (
                    <div
                        className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity shrink-0"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            aria-label={`Edit ${displayTitle}`}
                            onClick={() => onEdit(note)}
                            className="p-1.5 text-text-muted hover:text-text-main hover:bg-surface-hover rounded-lg transition-colors"
                            title="Edit"
                        >
                            <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            aria-label={`Duplicate ${displayTitle}`}
                            onClick={() => onDuplicate(note.id)}
                            className="p-1.5 text-text-muted hover:text-text-main hover:bg-surface-hover rounded-lg transition-colors"
                            title="Duplicate"
                        >
                            <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                            type="button"
                            aria-label={note.archived ? `Restore ${displayTitle}` : `Archive ${displayTitle}`}
                            onClick={() => onToggleArchive(note.id)}
                            className="p-1.5 text-text-muted hover:text-text-main hover:bg-surface-hover rounded-lg transition-colors"
                            title={note.archived ? 'Restore from archive' : 'Archive'}
                        >
                            {note.archived ? (
                                <ArchiveRestore className="w-3.5 h-3.5" />
                            ) : (
                                <Archive className="w-3.5 h-3.5" />
                            )}
                        </button>
                        <button
                            type="button"
                            aria-label={`Delete ${displayTitle}`}
                            onClick={() => setConfirmDelete(true)}
                            className="p-1.5 text-text-muted hover:text-red-500 hover:bg-surface-hover rounded-lg transition-colors"
                            title="Delete"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
};
