import React from 'react';
import { Archive, FileText } from 'lucide-react';
import { clsx } from 'clsx';
import type { NoteSortBy } from '../../types/notes';
import { SearchInput } from '../SearchInput';

interface NotesToolbarProps {
    searchQuery: string;
    onSearchChange: (value: string) => void;
    sortBy: NoteSortBy;
    onSortChange: (value: NoteSortBy) => void;
    showArchived: boolean;
    onToggleArchived: (showArchived: boolean) => void;
    activeCount: number;
    archivedCount: number;
}

export const NotesToolbar: React.FC<NotesToolbarProps> = ({
    searchQuery,
    onSearchChange,
    sortBy,
    onSortChange,
    showArchived,
    onToggleArchived,
    activeCount,
    archivedCount,
}) => {
    return (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 sm:mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
                <SearchInput
                    value={searchQuery}
                    onChange={onSearchChange}
                    placeholder="Search notes by title, content, or tag..."
                    className="relative flex-1 max-w-md min-w-0"
                />
                <div className="flex items-center gap-2 shrink-0">
                    <label htmlFor="notes-sort" className="text-xs font-medium text-text-muted whitespace-nowrap">
                        Sort by:
                    </label>
                    <select
                        id="notes-sort"
                        value={sortBy}
                        onChange={(e) => onSortChange(e.target.value as NoteSortBy)}
                        className="bg-surface border border-border-main rounded-lg px-3 py-2 text-sm text-text-main focus:outline-none focus:border-primary"
                    >
                        <option value="updated">Recently updated</option>
                        <option value="created">Recently created</option>
                        <option value="alphabetical">Alphabetical (A–Z)</option>
                    </select>
                </div>
            </div>

            <div className="flex items-center gap-2 bg-surface border border-border-main rounded-xl p-1 self-start lg:self-auto shrink-0">
                <button
                    type="button"
                    onClick={() => onToggleArchived(false)}
                    className={clsx(
                        'px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors',
                        !showArchived
                            ? 'bg-primary text-white'
                            : 'text-text-muted hover:text-text-main hover:bg-surface-hover'
                    )}
                >
                    <FileText className="w-4 h-4" />
                    <span>Notes ({activeCount})</span>
                </button>
                <button
                    type="button"
                    onClick={() => onToggleArchived(true)}
                    className={clsx(
                        'px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors',
                        showArchived
                            ? 'bg-primary text-white'
                            : 'text-text-muted hover:text-text-main hover:bg-surface-hover'
                    )}
                >
                    <Archive className="w-4 h-4" />
                    <span>Archived ({archivedCount})</span>
                </button>
            </div>
        </div>
    );
};
