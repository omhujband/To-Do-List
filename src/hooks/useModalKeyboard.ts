import { useEffect, useRef } from 'react';

interface UseModalKeyboardOptions {
    isOpen: boolean;
    isTopmost?: boolean;
    onClose: () => void;
}

/**
 * Manages modal focus on open/restoration and registers a document-level
 * Escape key handler only when the modal is open and topmost.
 */
export function useModalKeyboard({
    isOpen,
    isTopmost = true,
    onClose,
}: UseModalKeyboardOptions) {
    const modalRef = useRef<HTMLDivElement>(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    });

    useEffect(() => {
        if (isOpen && isTopmost) {
            modalRef.current?.focus();
        }
    }, [isOpen, isTopmost]);

    useEffect(() => {
        if (!isOpen || !isTopmost) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                onCloseRef.current();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, isTopmost]);

    return modalRef;
}
