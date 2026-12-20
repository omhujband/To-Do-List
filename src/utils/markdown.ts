import { sanitizeLinkUrl } from './notes.ts';

export type InlineToken =
    | { type: 'text'; value: string }
    | { type: 'bold'; value: string }
    | { type: 'italic'; value: string }
    | { type: 'link'; label: string; url: string };

export type MarkdownBlock =
    | { type: 'heading'; level: 1 | 2 | 3; tokens: InlineToken[] }
    | { type: 'checklist'; checked: boolean; lineIndex: number; tokens: InlineToken[] }
    | { type: 'bullet'; tokens: InlineToken[] }
    | { type: 'numbered'; number: string; tokens: InlineToken[] }
    | { type: 'blank' }
    | { type: 'paragraph'; tokens: InlineToken[] };

export function tokenizeInlineMarkdown(text: string): InlineToken[] {
    const tokens: InlineToken[] = [];
    const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\((?:[^()]+|\([^()]*\))*\))/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(text)) !== null) {
        if (match.index > lastIndex) {
            tokens.push({ type: 'text', value: text.slice(lastIndex, match.index) });
        }
        const raw = match[0];
        if (raw.startsWith('**') && raw.endsWith('**')) {
            tokens.push({ type: 'bold', value: raw.slice(2, -2) });
        } else if (raw.startsWith('*') && raw.endsWith('*')) {
            tokens.push({ type: 'italic', value: raw.slice(1, -1) });
        } else if (raw.startsWith('[')) {
            const closeBracket = raw.indexOf(']');
            const label = raw.slice(1, closeBracket);
            const rawUrl = raw.slice(closeBracket + 2, -1);
            const safeUrl = sanitizeLinkUrl(rawUrl);
            if (safeUrl) {
                tokens.push({ type: 'link', label, url: safeUrl });
            } else {
                tokens.push({ type: 'text', value: label });
            }
        }
        lastIndex = pattern.lastIndex;
    }

    if (lastIndex < text.length) {
        tokens.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return tokens;
}

export function parseMarkdownBlocks(content: string): MarkdownBlock[] {
    if (!content.trim()) return [];
    return content.split('\n').map((line, lineIndex): MarkdownBlock => {
        if (/^### /.test(line)) {
            return { type: 'heading', level: 3, tokens: tokenizeInlineMarkdown(line.slice(4)) };
        }
        if (/^## /.test(line)) {
            return { type: 'heading', level: 2, tokens: tokenizeInlineMarkdown(line.slice(3)) };
        }
        if (/^# /.test(line)) {
            return { type: 'heading', level: 1, tokens: tokenizeInlineMarkdown(line.slice(2)) };
        }
        if (/^- \[[ xX]\] /.test(line)) {
            return {
                type: 'checklist',
                checked: /^- \[[xX]\] /.test(line),
                lineIndex,
                tokens: tokenizeInlineMarkdown(line.replace(/^- \[[ xX]\] /, '')),
            };
        }
        if (/^- /.test(line)) {
            return { type: 'bullet', tokens: tokenizeInlineMarkdown(line.slice(2)) };
        }
        const numMatch = line.match(/^(\d+)\. (.*)$/);
        if (numMatch) {
            return {
                type: 'numbered',
                number: numMatch[1],
                tokens: tokenizeInlineMarkdown(numMatch[2]),
            };
        }
        if (!line.trim()) {
            return { type: 'blank' };
        }
        return { type: 'paragraph', tokens: tokenizeInlineMarkdown(line) };
    });
}
