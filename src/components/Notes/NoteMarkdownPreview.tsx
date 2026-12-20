import React from 'react';
import { clsx } from 'clsx';
import { parseMarkdownBlocks, type InlineToken } from '../../utils/markdown';

interface NoteMarkdownPreviewProps {
    content: string;
    compact?: boolean;
    onToggleChecklistLine?: (lineIndex: number) => void;
    emptyMessage?: string;
}

function renderInlineTokens(tokens: InlineToken[], stopLinkPropagation: boolean): React.ReactNode[] {
    return tokens.map((token, idx) => {
        if (token.type === 'bold') {
            return (
                <strong key={idx} className="font-semibold text-text-main">
                    {token.value}
                </strong>
            );
        }
        if (token.type === 'italic') {
            return (
                <em key={idx} className="italic">
                    {token.value}
                </em>
            );
        }
        if (token.type === 'link') {
            return (
                <a
                    key={idx}
                    href={token.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={stopLinkPropagation ? (e) => e.stopPropagation() : undefined}
                    className="text-primary underline hover:text-primary-hover"
                >
                    {token.label}
                </a>
            );
        }
        return <React.Fragment key={idx}>{token.value}</React.Fragment>;
    });
}

export const NoteMarkdownPreview: React.FC<NoteMarkdownPreviewProps> = ({
    content,
    compact = false,
    onToggleChecklistLine,
    emptyMessage = 'No content yet...',
}) => {
    const blocks = parseMarkdownBlocks(content);

    if (blocks.length === 0) {
        return <p className="text-sm text-text-muted italic">{emptyMessage}</p>;
    }

    return (
        <div
            className={clsx(
                'text-sm leading-relaxed break-words',
                compact ? 'text-text-muted space-y-1 max-h-28 overflow-hidden' : 'text-text-main space-y-2'
            )}
        >
            {blocks.map((block, idx) => {
                if (block.type === 'heading') {
                    const headingClass = compact
                        ? block.level === 1
                            ? 'text-base font-bold text-text-main'
                            : 'text-sm font-bold text-text-main'
                        : block.level === 1
                        ? 'text-xl font-bold pt-1 text-text-main'
                        : block.level === 2
                        ? 'text-lg font-bold pt-1 text-text-main'
                        : 'text-base font-bold pt-1 text-text-main';
                    return (
                        <div key={idx} className={headingClass}>
                            {renderInlineTokens(block.tokens, compact)}
                        </div>
                    );
                }

                if (block.type === 'checklist') {
                    return (
                        <label
                            key={idx}
                            onClick={compact ? (e) => e.stopPropagation() : undefined}
                            className={clsx(
                                'flex items-center gap-2 py-0.5',
                                onToggleChecklistLine ? 'cursor-pointer' : 'pointer-events-none'
                            )}
                        >
                            <input
                                type="checkbox"
                                checked={block.checked}
                                readOnly={!onToggleChecklistLine}
                                onChange={
                                    onToggleChecklistLine
                                        ? () => onToggleChecklistLine(block.lineIndex)
                                        : undefined
                                }
                                tabIndex={onToggleChecklistLine ? 0 : -1}
                                className="w-3.5 h-3.5 rounded border-border-hover shrink-0"
                            />
                            <span className={block.checked ? 'line-through text-text-muted' : ''}>
                                {renderInlineTokens(block.tokens, compact)}
                            </span>
                        </label>
                    );
                }

                if (block.type === 'bullet') {
                    return (
                        <div key={idx} className="flex items-start gap-2 pl-2">
                            <span className="text-text-muted">•</span>
                            <span>{renderInlineTokens(block.tokens, compact)}</span>
                        </div>
                    );
                }

                if (block.type === 'numbered') {
                    return (
                        <div key={idx} className="flex items-start gap-2 pl-2">
                            <span className="text-text-muted font-medium">{block.number}.</span>
                            <span>{renderInlineTokens(block.tokens, compact)}</span>
                        </div>
                    );
                }

                if (block.type === 'blank') {
                    return <div key={idx} className={compact ? 'h-1' : 'h-2'} />;
                }

                return <p key={idx}>{renderInlineTokens(block.tokens, compact)}</p>;
            })}
        </div>
    );
};
