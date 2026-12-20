import React, { useState, useRef } from 'react';
import {
    X,
    Pin,
    Archive,
    ArchiveRestore,
    Trash2,
    Heading,
    Bold,
    Italic,
    List,
    ListOrdered,
    CheckSquare,
    Link as LinkIcon,
    Eye,
    Edit3,
    Tag,
    Check,
} from 'lucide-react';
import { clsx } from 'clsx';
import type { Note, NoteColor } from '../../types/notes';
import type { SaveStatus } from '../../hooks/useNotes';
import { NOTE_COLORS, formatNoteDate, sanitizeLinkUrl } from '../../utils/notes';
import { useModalKeyboard } from '../../hooks/useModalKeyboard';

interface NoteEditorProps {
    note: Note;
    saveStatus: SaveStatus;
    onUpdate: (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => void;
    onTogglePin: (id: string) => void;
    onToggleArchive: (id: string) => void;
    onDelete: (id: string) => void;
    onFlushSave: () => void;
    onClose: () => void;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
    const tokens: React.ReactNode[] = [];
    const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let keyIdx = 0;

    while ((match = pattern.exec(text)) !== null) {
        if (match.index > lastIndex) {
            tokens.push(text.slice(lastIndex, match.index));
        }
        const token = match[0];
        if (token.startsWith('**') && token.endsWith('**')) {
            tokens.push(
                <strong key={keyIdx++} className="font-semibold text-text-main">
                    {token.slice(2, -2)}
                </strong>
            );
        } else if (token.startsWith('*') && token.endsWith('*')) {
            tokens.push(
                <em key={keyIdx++} className="italic">
                    {token.slice(1, -1)}
                </em>
            );
        } else if (token.startsWith('[')) {
            const closeBracket = token.indexOf(']');
            const label = token.slice(1, closeBracket);
            const rawUrl = token.slice(closeBracket + 2, -1);
            const safeUrl = sanitizeLinkUrl(rawUrl);
            if (safeUrl) {
                tokens.push(
                    <a
                        key={keyIdx++}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline hover:text-primary-hover"
                    >
                        {label}
                    </a>
                );
            } else {
                tokens.push(label);
            }
        }
        lastIndex = pattern.lastIndex;
    }

    if (lastIndex < text.length) {
        tokens.push(text.slice(lastIndex));
    }
    return tokens;
}

export const NoteEditor: React.FC<NoteEditorProps> = ({
    note,
    saveStatus,
    onUpdate,
    onTogglePin,
    onToggleArchive,
    onDelete,
    onFlushSave,
    onClose,
}) => {
    const [isPreview, setIsPreview] = useState(false);
    const [tagInput, setTagInput] = useState('');
    const [confirmDelete, setConfirmDelete] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const handleClose = () => {
        onFlushSave();
        onClose();
    };

    const modalRef = useModalKeyboard({
        isOpen: true,
        onClose: handleClose,
    });

    const colorMeta = NOTE_COLORS.find((c) => c.id === note.color) ?? NOTE_COLORS[0];

    const applyFormatting = (type: 'heading' | 'bold' | 'italic' | 'bullet' | 'numbered' | 'checklist' | 'link') => {
        const el = textareaRef.current;
        if (!el) return;

        const start = el.selectionStart;
        const end = el.selectionEnd;
        const selected = note.content.slice(start, end);
        let replacement = '';
        let cursorOffset = 0;

        if (type === 'bold') {
            replacement = `**${selected || 'bold text'}**`;
            cursorOffset = selected ? replacement.length : 2;
        } else if (type === 'italic') {
            replacement = `*${selected || 'italic text'}*`;
            cursorOffset = selected ? replacement.length : 1;
        } else if (type === 'link') {
            replacement = `[${selected || 'link text'}](https://example.com)`;
            cursorOffset = replacement.length;
        } else {
            const linePrefix =
                type === 'heading'
                    ? '# '
                    : type === 'bullet'
                    ? '- '
                    : type === 'numbered'
                    ? '1. '
                    : '- [ ] ';
            const needsNewline = start > 0 && note.content[start - 1] !== '\n';
            const prefix = needsNewline ? `\n${linePrefix}` : linePrefix;
            replacement = `${prefix}${selected}`;
            cursorOffset = replacement.length;
        }

        const nextContent =
            note.content.slice(0, start) + replacement + note.content.slice(end);
        onUpdate(note.id, { content: nextContent });

        requestAnimationFrame(() => {
            el.focus();
            const pos = start + cursorOffset;
            el.setSelectionRange(pos, pos);
        });
    };

    const handleToggleChecklistLine = (lineIndex: number) => {
        const lines = note.content.split('\n');
        const line = lines[lineIndex];
        if (line === undefined) return;
        if (/^- \[ \] /.test(line)) {
            lines[lineIndex] = line.replace(/^- \[ \] /, '- [x] ');
        } else if (/^- \[[xX]\] /.test(line)) {
            lines[lineIndex] = line.replace(/^- \[[xX]\] /, '- [ ] ');
        }
        onUpdate(note.id, { content: lines.join('\n') });
    };

    const handleAddTag = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = tagInput.trim();
        if (!trimmed) return;
        if (!note.tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
            onUpdate(note.id, { tags: [...note.tags, trimmed] });
        }
        setTagInput('');
    };

    const handleRemoveTag = (tagToRemove: string) => {
        onUpdate(note.id, { tags: note.tags.filter((t) => t !== tagToRemove) });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleClose} />
            <div
                ref={modalRef}
                role="dialog"
                aria-modal="true"
                aria-label={`Edit note: ${note.title.trim() || 'Untitled Note'}`}
                tabIndex={-1}
                className={clsx(
                    'relative w-full max-w-3xl max-h-[90vh] border rounded-2xl shadow-2xl flex flex-col text-text-main overflow-hidden focus:outline-none bg-surface',
                    colorMeta.cardClass
                )}
            >
                {/* Header */}
                <div className="px-4 sm:px-6 py-3.5 border-b border-border-main flex items-center justify-between gap-3 bg-surface/90 shrink-0">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                        <input
                            type="text"
                            aria-label="Note title"
                            value={note.title}
                            onChange={(e) => onUpdate(note.id, { title: e.target.value })}
                            placeholder="Untitled Note"
                            className="text-lg sm:text-xl font-bold bg-transparent border-none focus:outline-none focus:ring-2 focus:ring-primary rounded px-2 py-1 -ml-2 flex-1 min-w-0 text-text-main placeholder-text-muted"
                        />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <span
                            aria-live="polite"
                            className={clsx(
                                'text-xs font-medium px-2 py-1 rounded-md hidden sm:inline-flex items-center gap-1',
                                saveStatus === 'error'
                                    ? 'text-red-500 bg-red-500/10'
                                    : saveStatus === 'saving'
                                    ? 'text-amber-500 bg-amber-500/10'
                                    : 'text-emerald-500 bg-emerald-500/10'
                            )}
                        >
                            {saveStatus === 'saved' && <Check className="w-3 h-3" />}
                            {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'error' ? 'Save failed' : 'Saved'}
                        </span>

                        {!note.archived && (
                            <button
                                type="button"
                                aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                                aria-pressed={note.pinned}
                                onClick={() => onTogglePin(note.id)}
                                className={clsx(
                                    'p-1.5 rounded-lg transition-colors',
                                    note.pinned
                                        ? 'text-primary bg-primary-light'
                                        : 'text-text-muted hover:text-text-main hover:bg-surface-hover'
                                )}
                                title={note.pinned ? 'Unpin' : 'Pin'}
                            >
                                <Pin className="w-4 h-4" />
                            </button>
                        )}
                        <button
                            type="button"
                            aria-label={note.archived ? 'Restore note from archive' : 'Archive note'}
                            onClick={() => onToggleArchive(note.id)}
                            className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-hover transition-colors"
                            title={note.archived ? 'Restore' : 'Archive'}
                        >
                            {note.archived ? (
                                <ArchiveRestore className="w-4 h-4" />
                            ) : (
                                <Archive className="w-4 h-4" />
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={handleClose}
                            aria-label="Close note editor"
                            className="p-1.5 rounded-lg text-text-muted hover:text-text-main hover:bg-surface-hover transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Formatting & Mode Toolbar */}
                <div className="px-4 sm:px-6 py-2 border-b border-border-main bg-surface-hover/50 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex flex-wrap items-center gap-1">
                        <button
                            type="button"
                            disabled={isPreview}
                            onClick={() => applyFormatting('heading')}
                            aria-label="Insert heading"
                            title="Heading"
                            className="p-1.5 rounded text-text-muted hover:text-text-main hover:bg-surface disabled:opacity-40"
                        >
                            <Heading className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            disabled={isPreview}
                            onClick={() => applyFormatting('bold')}
                            aria-label="Bold text"
                            title="Bold"
                            className="p-1.5 rounded text-text-muted hover:text-text-main hover:bg-surface disabled:opacity-40"
                        >
                            <Bold className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            disabled={isPreview}
                            onClick={() => applyFormatting('italic')}
                            aria-label="Italic text"
                            title="Italic"
                            className="p-1.5 rounded text-text-muted hover:text-text-main hover:bg-surface disabled:opacity-40"
                        >
                            <Italic className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            disabled={isPreview}
                            onClick={() => applyFormatting('bullet')}
                            aria-label="Insert bulleted list"
                            title="Bulleted list"
                            className="p-1.5 rounded text-text-muted hover:text-text-main hover:bg-surface disabled:opacity-40"
                        >
                            <List className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            disabled={isPreview}
                            onClick={() => applyFormatting('numbered')}
                            aria-label="Insert numbered list"
                            title="Numbered list"
                            className="p-1.5 rounded text-text-muted hover:text-text-main hover:bg-surface disabled:opacity-40"
                        >
                            <ListOrdered className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            disabled={isPreview}
                            onClick={() => applyFormatting('checklist')}
                            aria-label="Insert checklist"
                            title="Checklist"
                            className="p-1.5 rounded text-text-muted hover:text-text-main hover:bg-surface disabled:opacity-40"
                        >
                            <CheckSquare className="w-4 h-4" />
                        </button>
                        <button
                            type="button"
                            disabled={isPreview}
                            onClick={() => applyFormatting('link')}
                            aria-label="Insert link"
                            title="Link"
                            className="p-1.5 rounded text-text-muted hover:text-text-main hover:bg-surface disabled:opacity-40"
                        >
                            <LinkIcon className="w-4 h-4" />
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsPreview((prev) => !prev)}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium bg-surface border border-border-main hover:bg-surface-hover text-text-main flex items-center gap-1.5 transition-colors"
                    >
                        {isPreview ? (
                            <>
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                            </>
                        ) : (
                            <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>Preview</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Body */}
                <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar flex-1 flex flex-col gap-5 bg-surface/60">
                    {isPreview ? (
                        <div className="min-h-[220px] text-sm text-text-main space-y-2 leading-relaxed">
                            {note.content.trim() ? (
                                note.content.split('\n').map((line, idx) => {
                                    if (/^### /.test(line)) {
                                        return (
                                            <h4 key={idx} className="text-base font-bold pt-1">
                                                {renderInlineMarkdown(line.slice(4))}
                                            </h4>
                                        );
                                    }
                                    if (/^## /.test(line)) {
                                        return (
                                            <h3 key={idx} className="text-lg font-bold pt-1">
                                                {renderInlineMarkdown(line.slice(3))}
                                            </h3>
                                        );
                                    }
                                    if (/^# /.test(line)) {
                                        return (
                                            <h2 key={idx} className="text-xl font-bold pt-1">
                                                {renderInlineMarkdown(line.slice(2))}
                                            </h2>
                                        );
                                    }
                                    if (/^- \[[ xX]\] /.test(line)) {
                                        const checked = /^- \[[xX]\] /.test(line);
                                        const label = line.replace(/^- \[[ xX]\] /, '');
                                        return (
                                            <label key={idx} className="flex items-center gap-2 cursor-pointer py-0.5">
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() => handleToggleChecklistLine(idx)}
                                                    className="w-4 h-4 rounded border-border-hover cursor-pointer"
                                                />
                                                <span className={checked ? 'line-through text-text-muted' : ''}>
                                                    {renderInlineMarkdown(label)}
                                                </span>
                                            </label>
                                        );
                                    }
                                    if (/^- /.test(line)) {
                                        return (
                                            <div key={idx} className="flex items-start gap-2 pl-2">
                                                <span className="text-text-muted">•</span>
                                                <span>{renderInlineMarkdown(line.slice(2))}</span>
                                            </div>
                                        );
                                    }
                                    if (/^\d+\. /.test(line)) {
                                        const numMatch = line.match(/^(\d+)\. (.*)$/);
                                        if (numMatch) {
                                            return (
                                                <div key={idx} className="flex items-start gap-2 pl-2">
                                                    <span className="text-text-muted font-medium">{numMatch[1]}.</span>
                                                    <span>{renderInlineMarkdown(numMatch[2])}</span>
                                                </div>
                                            );
                                        }
                                    }
                                    if (!line.trim()) {
                                        return <div key={idx} className="h-2" />;
                                    }
                                    return <p key={idx}>{renderInlineMarkdown(line)}</p>;
                                })
                            ) : (
                                <p className="text-text-muted italic">Nothing to preview yet. Switch to Edit to start writing.</p>
                            )}
                        </div>
                    ) : (
                        <textarea
                            ref={textareaRef}
                            aria-label="Note content"
                            value={note.content}
                            onChange={(e) => onUpdate(note.id, { content: e.target.value })}
                            placeholder="Write your note here... Supports # Headings, **bold**, *italic*, - lists, - [ ] checklists, and [links](https://...)"
                            className="w-full min-h-[220px] flex-1 bg-surface-hover/70 border border-border-main rounded-xl px-4 py-3 text-sm text-text-main placeholder-text-muted focus:outline-none focus:border-primary resize-y custom-scrollbar leading-relaxed"
                        />
                    )}

                    {/* Customization: Color & Tags */}
                    <div className="pt-4 border-t border-border-main flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-text-muted mr-1">Color:</span>
                            {NOTE_COLORS.map((color) => (
                                <button
                                    key={color.id}
                                    type="button"
                                    aria-label={`Set note color to ${color.label}`}
                                    aria-pressed={note.color === color.id}
                                    onClick={() => onUpdate(note.id, { color: color.id as NoteColor })}
                                    className={clsx(
                                        'w-6 h-6 rounded-full border-2 transition-transform',
                                        note.color === color.id
                                            ? 'border-primary scale-110'
                                            : 'border-border-main hover:scale-105'
                                    )}
                                    style={{ backgroundColor: color.swatch }}
                                    title={color.label}
                                />
                            ))}
                        </div>

                        <form onSubmit={handleAddTag} className="flex items-center gap-2">
                            <div className="relative">
                                <Tag className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    aria-label="Add tag"
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    placeholder="Add tag..."
                                    className="bg-surface-hover border border-border-main rounded-lg pl-8 pr-3 py-1.5 text-xs text-text-main placeholder-text-muted focus:outline-none focus:border-primary w-36"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={!tagInput.trim()}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-surface-hover border border-border-main hover:border-primary text-text-main disabled:opacity-40"
                            >
                                Add
                            </button>
                        </form>
                    </div>

                    {note.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                            {note.tags.map((tag) => (
                                <span
                                    key={tag}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-surface-hover border border-border-main text-text-main"
                                >
                                    #{tag}
                                    <button
                                        type="button"
                                        aria-label={`Remove tag ${tag}`}
                                        onClick={() => handleRemoveTag(tag)}
                                        className="text-text-muted hover:text-red-500"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 sm:px-6 py-3 border-t border-border-main bg-surface/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
                    <div className="text-xs text-text-muted flex flex-wrap gap-x-3 gap-y-1">
                        <span>Created {formatNoteDate(note.createdAt)}</span>
                        <span>•</span>
                        <span>Modified {formatNoteDate(note.updatedAt)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        {confirmDelete ? (
                            <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-lg px-2.5 py-1">
                                <span className="text-xs font-medium text-red-500">Delete note?</span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        onDelete(note.id);
                                        onClose();
                                    }}
                                    className="px-2 py-0.5 text-xs bg-red-600 hover:bg-red-700 text-white rounded"
                                >
                                    Yes
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete(false)}
                                    className="px-2 py-0.5 text-xs bg-surface border border-border-main text-text-main rounded"
                                >
                                    No
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setConfirmDelete(true)}
                                className="px-3 py-1.5 rounded-lg text-xs font-medium text-red-500 hover:bg-red-500/10 flex items-center gap-1.5 transition-colors"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleClose}
                            className="bg-primary hover:bg-primary-hover text-white px-4 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors"
                        >
                            Done
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
