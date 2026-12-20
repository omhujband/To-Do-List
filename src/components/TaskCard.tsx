import React, { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Card as CardType } from '../types';
import { useBoard } from '../context/BoardContext';
import { Trash2, GripVertical, CheckSquare, Pencil, AlignLeft } from 'lucide-react';
import { clsx } from 'clsx';
import { TaskModal } from './TaskModal';
import { useInlineRename } from '../hooks/useInlineRename';

interface TaskCardProps {
    card: CardType;
    workspaceId: string;
    sectionId: string;
}

export const TaskCard: React.FC<TaskCardProps> = ({ card, workspaceId, sectionId }) => {
    const { deleteCard, renameCard } = useBoard();
    const [isModalOpen, setIsModalOpen] = useState(false);

    const {
        isEditing: isEditingTitle,
        draftTitle: editedTitle,
        setDraftTitle: setEditedTitle,
        startEditing,
        commitRename: handleRenameSubmit,
        cancelRename: handleCancelRename,
        markSkipNextBlur,
    } = useInlineRename({
        currentTitle: card.title,
        onRename: (nextTitle) => renameCard(workspaceId, sectionId, card.id, nextTitle),
    });

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: card.id,
        data: {
            type: 'Card',
            card,
        },
    });

    const style = {
        transition,
        transform: CSS.Transform.toString(transform),
    };

    const completedSubtasks = card.subtasks.filter((st) => st.completed).length;
    const totalSubtasks = card.subtasks.length;
    const progressPercent = totalSubtasks > 0 ? (completedSubtasks / totalSubtasks) * 100 : 0;

    return (
        <>
            <div
                ref={setNodeRef}
                style={style}
                onClick={() => !isEditingTitle && !isDragging && setIsModalOpen(true)}
                className={clsx(
                    'bg-surface border rounded-xl p-4 group cursor-pointer transition-colors shadow-sm',
                    isDragging
                        ? 'opacity-30 border-primary ring-2 ring-primary/50'
                        : 'border-border-main hover:border-border-hover'
                )}
            >
                <div className="flex items-start gap-2 mb-3">
                    <div
                        {...attributes}
                        {...listeners}
                        aria-label={`Drag ${card.title}`}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-0.5 cursor-grab text-text-muted hover:text-text-main transition-colors shrink-0"
                    >
                        <GripVertical className="w-5 h-5" />
                    </div>
                <div className="flex-1 min-w-0">
                    {isEditingTitle ? (
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <input
                                autoFocus
                                type="text"
                                value={editedTitle}
                                onChange={(e) => setEditedTitle(e.target.value)}
                                onPointerDown={(e) => e.stopPropagation()}
                                onBlur={() => handleRenameSubmit()}
                                onKeyDown={(e) => {
                                    e.stopPropagation();
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleRenameSubmit();
                                        markSkipNextBlur();
                                    }
                                    if (e.key === 'Escape') {
                                        e.preventDefault();
                                        handleCancelRename();
                                    }
                                }}
                                className="flex-1 bg-surface-hover border border-primary rounded px-2 py-1 text-text-main text-sm focus:outline-none"
                            />
                        </div>
                    ) : (
                        <h4 className="text-text-main font-medium text-sm break-words transition-colors">
                            {card.title}
                        </h4>
                    )}
                </div>
                {!isEditingTitle && (
                    <div className="flex gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                            type="button"
                            aria-label={`Edit ${card.title}`}
                            onClick={() => startEditing(card.title)}
                            className="p-1 text-text-muted hover:text-text-main hover:bg-surface-hover rounded"
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            aria-label={`Delete ${card.title}`}
                            onClick={() => deleteCard(workspaceId, sectionId, card.id)}
                            className="p-1 text-text-muted hover:text-red-500 hover:bg-surface-hover rounded"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>

            {(Boolean(card.description?.trim()) || totalSubtasks > 0) && (
                <div className="flex items-center gap-2 text-xs font-medium mt-1">
                    {card.description?.trim() && (
                        <span className="text-text-muted shrink-0" title="Has description">
                            <AlignLeft className="w-3.5 h-3.5" />
                        </span>
                    )}
                    {totalSubtasks > 0 && (
                        <>
                            <CheckSquare className="w-4 h-4 text-text-muted shrink-0" />
                            <span className={clsx(completedSubtasks === totalSubtasks ? 'text-emerald-500' : 'text-text-muted')}>
                                {completedSubtasks}/{totalSubtasks}
                            </span>
                            <div className="flex-1 h-1.5 bg-surface-hover rounded-full overflow-hidden border border-border-main">
                                <div
                                    className={clsx('h-full transition-all', completedSubtasks === totalSubtasks ? 'bg-emerald-500' : 'bg-primary')}
                                    style={{ width: `${progressPercent}%` }}
                                />
                            </div>
                        </>
                    )}
                </div>
            )}
            </div>

            {isModalOpen && (
                <TaskModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    card={card}
                    workspaceId={workspaceId}
                    sectionId={sectionId}
                />
            )}
        </>
    );
};
