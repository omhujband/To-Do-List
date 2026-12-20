import { useState, useEffect, useRef, useCallback } from 'react';
import type { Note } from '../types/notes';
import {
    createNoteRecord,
    deleteNoteRecord,
    duplicateNoteRecord,
    toggleArchiveNoteRecord,
    togglePinNoteRecord,
    updateNoteRecord,
} from '../utils/notes';
import { loadNotesFromStorage, saveNotesToStorage } from '../utils/notesStorage';

export type SaveStatus = 'saved' | 'saving' | 'error';

export function useNotes() {
    const [initialLoad] = useState(() => loadNotesFromStorage());
    const [notes, setNotes] = useState<Note[]>(initialLoad.notes);
    const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');

    const skipInitialPersistRef = useRef(initialLoad.corrupted);
    const latestNotesRef = useRef<Note[]>(initialLoad.notes);
    const hasPendingSaveRef = useRef(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const flushSave = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
        if (hasPendingSaveRef.current) {
            const ok = saveNotesToStorage(latestNotesRef.current);
            hasPendingSaveRef.current = false;
            setSaveStatus(ok ? 'saved' : 'error');
        }
    }, []);

    useEffect(() => {
        latestNotesRef.current = notes;
        if (skipInitialPersistRef.current) {
            skipInitialPersistRef.current = false;
            return;
        }
        hasPendingSaveRef.current = true;
        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }
        timerRef.current = setTimeout(() => {
            const ok = saveNotesToStorage(latestNotesRef.current);
            hasPendingSaveRef.current = false;
            timerRef.current = null;
            setSaveStatus(ok ? 'saved' : 'error');
        }, 350);
    }, [notes]);

    useEffect(() => {
        const handleBeforeUnload = () => {
            if (hasPendingSaveRef.current) {
                saveNotesToStorage(latestNotesRef.current);
                hasPendingSaveRef.current = false;
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
            if (hasPendingSaveRef.current) {
                saveNotesToStorage(latestNotesRef.current);
                hasPendingSaveRef.current = false;
            }
        };
    }, []);

    const createNote = useCallback(
        (partial?: Partial<Pick<Note, 'title' | 'content' | 'color' | 'tags' | 'pinned'>>) => {
            const created = createNoteRecord(partial);
            setSaveStatus('saving');
            setNotes((prev) => [created, ...prev]);
            return created;
        },
        []
    );

    const updateNote = useCallback(
        (id: string, updates: Partial<Omit<Note, 'id' | 'createdAt'>>) => {
            setSaveStatus('saving');
            setNotes((prev) => updateNoteRecord(prev, id, updates));
        },
        []
    );

    const deleteNote = useCallback((id: string) => {
        setSaveStatus('saving');
        setNotes((prev) => deleteNoteRecord(prev, id));
    }, []);

    const duplicateNote = useCallback((id: string): Note | null => {
        const result = duplicateNoteRecord(latestNotesRef.current, id);
        if (!result.duplicated) {
            return null;
        }
        setSaveStatus('saving');
        setNotes(result.notes);
        return result.duplicated;
    }, []);

    const togglePinNote = useCallback((id: string) => {
        setSaveStatus('saving');
        setNotes((prev) => togglePinNoteRecord(prev, id));
    }, []);

    const toggleArchiveNote = useCallback((id: string) => {
        setSaveStatus('saving');
        setNotes((prev) => toggleArchiveNoteRecord(prev, id));
    }, []);

    return {
        notes,
        saveStatus,
        flushSave,
        createNote,
        updateNote,
        deleteNote,
        duplicateNote,
        togglePinNote,
        toggleArchiveNote,
    };
}
