import React, { useState, useMemo } from 'react';
import { Plus, FileText, Pin, Archive } from 'lucide-react';
import type { Note, NoteSortBy } from '../../types/notes';
import { useNotes } from '../../hooks/useNotes';
import { filterNotes, sortNotes } from '../../utils/notes';
import { NotesToolbar } from './NotesToolbar';
import { NotesGrid } from './NotesGrid';
import { NoteEditor } from './NoteEditor';

export const NotesPage: React.FC = () => {
    const {
        notes,
        saveStatus,
        flushSave,
        createNote,
        updateNote,
        deleteNote,
        duplicateNote,
        togglePinNote,
        toggleArchiveNote,
    } = useNotes();

    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<NoteSortBy>('updated');
    const [showArchived, setShowArchived] = useState(false);
    const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

    const activeCount = useMemo(() => notes.filter((n) => !n.archived).length, [notes]);
    const archivedCount = useMemo(() => notes.filter((n) => n.archived).length, [notes]);

    const visibleNotes = useMemo(() => {
        const filtered = filterNotes(notes, { query: searchQuery, showArchived });
        return sortNotes(filtered, sortBy);
    }, [notes, searchQuery, showArchived, sortBy]);

    const pinnedNotes = useMemo(
        () => (showArchived ? [] : visibleNotes.filter((n) => n.pinned)),
        [showArchived, visibleNotes]
    );
    const unpinnedNotes = useMemo(
        () => (showArchived ? visibleNotes : visibleNotes.filter((n) => !n.pinned)),
        [showArchived, visibleNotes]
    );

    const activeNote = activeNoteId ? notes.find((n) => n.id === activeNoteId) || null : null;

    const handleCreateNote = () => {
        setShowArchived(false);
        const created = createNote({ title: '', content: '' });
        setActiveNoteId(created.id);
    };

    const handleEditNote = (note: Note) => {
        setActiveNoteId(note.id);
    };

    const handleDuplicateNote = (id: string) => {
        const duplicated = duplicateNote(id);
        if (duplicated) {
            setActiveNoteId(duplicated.id);
        }
    };

    return (
        <div className="min-h-full flex flex-col bg-base text-text-main">
            <header className="px-4 sm:px-8 py-5 sm:py-7 border-b border-border-main flex flex-wrap items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-primary-light rounded-xl flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-text-main">
                            Notes
                        </h1>
                        <p className="text-xs sm:text-sm text-text-muted">
                            Capture ideas, checklists, and project documentation
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleCreateNote}
                    className="bg-primary hover:bg-primary-hover text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                    <Plus className="w-4 h-4" />
                    <span>Create Note</span>
                </button>
            </header>

            <main className="flex-1 overflow-y-auto p-4 sm:p-8 max-w-7xl mx-auto w-full custom-scrollbar">
                <NotesToolbar
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    sortBy={sortBy}
                    onSortChange={setSortBy}
                    showArchived={showArchived}
                    onToggleArchived={setShowArchived}
                    activeCount={activeCount}
                    archivedCount={archivedCount}
                />

                {visibleNotes.length === 0 ? (
                    <div className="bg-surface border border-border-main border-dashed rounded-3xl p-8 sm:p-12 text-center flex flex-col items-center">
                        <div className="w-14 h-14 bg-surface-hover rounded-2xl flex items-center justify-center mb-4 border border-border-main">
                            {showArchived ? (
                                <Archive className="w-7 h-7 text-text-muted" />
                            ) : (
                                <FileText className="w-7 h-7 text-primary" />
                            )}
                        </div>
                        <h2 className="text-xl font-bold mb-2">
                            {searchQuery.trim()
                                ? 'No matching notes found'
                                : showArchived
                                ? 'No archived notes'
                                : 'No notes yet'}
                        </h2>
                        <p className="text-sm text-text-muted max-w-md mb-6">
                            {searchQuery.trim()
                                ? `No ${showArchived ? 'archived ' : ''}notes match "${searchQuery.trim()}".`
                                : showArchived
                                ? 'Notes you archive will appear here for safekeeping.'
                                : 'Create your first note to store meeting notes, checklists, or quick ideas.'}
                        </p>
                        {searchQuery.trim() ? (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="text-primary font-semibold text-sm hover:underline"
                            >
                                Clear search
                            </button>
                        ) : (
                            !showArchived && (
                                <button
                                    type="button"
                                    onClick={handleCreateNote}
                                    className="bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-colors"
                                >
                                    <Plus className="w-4 h-4" />
                                    Create Note
                                </button>
                            )
                        )}
                    </div>
                ) : (
                    <div className="space-y-8 pb-8">
                        {pinnedNotes.length > 0 && (
                            <section aria-labelledby="pinned-notes-heading">
                                <h2
                                    id="pinned-notes-heading"
                                    className="text-sm font-bold uppercase tracking-wider text-text-muted mb-4 flex items-center gap-2"
                                >
                                    <Pin className="w-4 h-4 text-primary" />
                                    Pinned ({pinnedNotes.length})
                                </h2>
                                <NotesGrid
                                    notes={pinnedNotes}
                                    onEdit={handleEditNote}
                                    onDuplicate={handleDuplicateNote}
                                    onTogglePin={togglePinNote}
                                    onToggleArchive={toggleArchiveNote}
                                    onDelete={deleteNote}
                                />
                            </section>
                        )}

                        {unpinnedNotes.length > 0 && (
                            <section aria-labelledby="all-notes-heading">
                                {pinnedNotes.length > 0 && (
                                    <h2
                                        id="all-notes-heading"
                                        className="text-sm font-bold uppercase tracking-wider text-text-muted mb-4"
                                    >
                                        Notes ({unpinnedNotes.length})
                                    </h2>
                                )}
                                <NotesGrid
                                    notes={unpinnedNotes}
                                    onEdit={handleEditNote}
                                    onDuplicate={handleDuplicateNote}
                                    onTogglePin={togglePinNote}
                                    onToggleArchive={toggleArchiveNote}
                                    onDelete={deleteNote}
                                />
                            </section>
                        )}
                    </div>
                )}
            </main>

            {activeNote && (
                <NoteEditor
                    key={activeNote.id}
                    note={activeNote}
                    saveStatus={saveStatus}
                    onUpdate={updateNote}
                    onTogglePin={togglePinNote}
                    onToggleArchive={toggleArchiveNote}
                    onDelete={deleteNote}
                    onFlushSave={flushSave}
                    onClose={() => setActiveNoteId(null)}
                />
            )}
        </div>
    );
};
