import { useState, useRef, useCallback } from 'react';

interface UseInlineRenameOptions {
    currentTitle: string;
    onRename: (nextTitle: string) => void;
    onExit?: () => void;
}

/**
 * Manages inline rename state with Escape-vs-onBlur race protection,
 * empty-title rejection, and duplicate-save prevention.
 */
export function useInlineRename({ currentTitle, onRename, onExit }: UseInlineRenameOptions) {
    const [isEditing, setIsEditing] = useState(false);
    const [draftTitle, setDraftTitle] = useState(currentTitle);
    const skipBlurRef = useRef(false);

    const startEditing = useCallback(
        (initialTitle = currentTitle) => {
            skipBlurRef.current = false;
            setDraftTitle(initialTitle);
            setIsEditing(true);
        },
        [currentTitle]
    );

    const commitRename = useCallback(
        (originalTitle = currentTitle) => {
            if (skipBlurRef.current) {
                skipBlurRef.current = false;
                return;
            }
            const trimmed = draftTitle.trim();
            if (trimmed && trimmed !== originalTitle) {
                onRename(trimmed);
            } else {
                setDraftTitle(originalTitle);
            }
            setIsEditing(false);
            onExit?.();
        },
        [currentTitle, draftTitle, onExit, onRename]
    );

    const cancelRename = useCallback(
        (originalTitle = currentTitle) => {
            skipBlurRef.current = true;
            setDraftTitle(originalTitle);
            setIsEditing(false);
            onExit?.();
        },
        [currentTitle, onExit]
    );

    const markSkipNextBlur = useCallback(() => {
        skipBlurRef.current = true;
    }, []);

    return {
        isEditing,
        draftTitle,
        setDraftTitle,
        startEditing,
        commitRename,
        cancelRename,
        markSkipNextBlur,
    };
}
