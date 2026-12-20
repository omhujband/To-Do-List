import React from 'react';
import { Settings, Trash2, MoreVertical } from 'lucide-react';
import { clsx } from 'clsx';
import type { Workspace } from '../types';
import { useInlineRename } from '../hooks/useInlineRename';

interface WorkspaceCardProps {
    workspace: Workspace;
    gradient: string;
    isMenuOpen: boolean;
    isConfirmingDelete: boolean;
    onOpen: (id: string) => void;
    onToggleMenu: (id: string) => void;
    onCloseMenu: () => void;
    onRequestDelete: (id: string | null) => void;
    onRename: (id: string, title: string) => void;
    onDelete: (id: string) => void;
}

export const WorkspaceCard: React.FC<WorkspaceCardProps> = ({
    workspace,
    gradient,
    isMenuOpen,
    isConfirmingDelete,
    onOpen,
    onToggleMenu,
    onCloseMenu,
    onRequestDelete,
    onRename,
    onDelete,
}) => {
    const {
        isEditing,
        draftTitle,
        setDraftTitle,
        startEditing,
        commitRename,
        cancelRename,
        markSkipNextBlur,
    } = useInlineRename({
        currentTitle: workspace.title,
        onRename: (nextTitle) => onRename(workspace.id, nextTitle),
        onExit: onCloseMenu,
    });

    const itemsCount = workspace.sections.reduce((acc, s) => acc + s.cards.length, 0);

    return (
        <div
            className="group relative bg-surface border border-border-main rounded-2xl p-4 cursor-pointer hover:border-primary/50 transition-all hover:bg-surface-hover shadow-sm"
            onClick={() => onOpen(workspace.id)}
        >
            <div className={`h-36 rounded-xl bg-gradient-to-br ${gradient} mb-4 relative overflow-hidden flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity`}>
                <div className="absolute inset-0 bg-white/5 mix-blend-overlay"></div>

                <div className="absolute top-2 right-2">
                    <button
                        type="button"
                        aria-label={`Workspace options for ${workspace.title}`}
                        aria-expanded={isMenuOpen}
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleMenu(workspace.id);
                        }}
                        className="w-8 h-8 rounded-lg bg-black/25 hover:bg-black/45 backdrop-blur-sm flex items-center justify-center transition-colors text-white"
                    >
                        <MoreVertical className="w-4 h-4" />
                    </button>

                    {isMenuOpen && (
                        <div className="absolute top-10 right-0 w-40 bg-surface border border-border-main rounded-lg shadow-xl overflow-hidden z-20">
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    startEditing(workspace.title);
                                    onCloseMenu();
                                }}
                                className="w-full text-left px-4 py-2 text-sm text-text-muted hover:bg-surface-hover hover:text-text-main flex items-center gap-2"
                            >
                                <Settings className="w-4 h-4" /> Rename
                            </button>
                            {isConfirmingDelete ? (
                                <div className="px-3 py-2 flex items-center justify-between border-t border-border-main bg-red-500/10" onClick={(e) => e.stopPropagation()}>
                                    <span className="text-xs font-medium text-red-500">Delete?</span>
                                    <div className="flex gap-1">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDelete(workspace.id);
                                                onRequestDelete(null);
                                                onCloseMenu();
                                            }}
                                            className="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded"
                                        >
                                            Yes
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onRequestDelete(null);
                                            }}
                                            className="px-2 py-1 text-xs bg-surface border border-border-main hover:bg-surface-hover text-text-main rounded"
                                        >
                                            No
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onRequestDelete(workspace.id);
                                    }}
                                    className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-500/10 flex items-center gap-2 border-t border-border-main"
                                >
                                    <Trash2 className="w-4 h-4" /> Delete
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div>
                {isEditing ? (
                    <form
                        onClick={(e) => e.stopPropagation()}
                        onSubmit={(e) => {
                            e.preventDefault();
                            commitRename(workspace.title);
                            markSkipNextBlur();
                        }}
                    >
                        <input
                            autoFocus
                            type="text"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            onBlur={() => commitRename(workspace.title)}
                            onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                    e.preventDefault();
                                    cancelRename(workspace.title);
                                }
                            }}
                            className="w-full bg-surface-hover border border-primary text-text-main rounded px-2 py-1 text-lg font-bold focus:outline-none mb-1"
                        />
                    </form>
                ) : (
                    <h3 className="text-lg font-bold mb-1 group-hover:text-primary transition-colors truncate">
                        {workspace.title}
                    </h3>
                )}
                <div className="flex items-center gap-2 mb-2">
                    <span className={clsx('w-2 h-2 rounded-full shrink-0', itemsCount > 0 ? 'bg-emerald-500' : 'bg-neutral-500')}></span>
                    <p className="text-sm text-text-muted truncate">
                        {workspace.sections.length} {workspace.sections.length === 1 ? 'section' : 'sections'} · {itemsCount} {itemsCount === 1 ? 'task' : 'tasks'}
                    </p>
                </div>
            </div>
        </div>
    );
};
