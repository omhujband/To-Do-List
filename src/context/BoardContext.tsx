import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { BoardState, Workspace, Section, Card, Subtask } from '../types';
import {
    CORRUPTED_BACKUP_KEY,
    LOCAL_STORAGE_KEY,
    defaultState,
    parseSavedBoardState,
} from '../utils/storage';

type BoardContextType = {
    state: BoardState;

    // Settings Actions
    setTheme: (theme: string) => void;
    clearAllData: () => void;

    // Workspace Actions
    createWorkspace: (title: string) => void;
    renameWorkspace: (id: string, newTitle: string) => void;
    deleteWorkspace: (id: string) => void;
    openWorkspace: (id: string | null) => void;

    // Section Actions
    createSection: (workspaceId: string, title: string) => void;
    renameSection: (workspaceId: string, sectionId: string, newTitle: string) => void;
    deleteSection: (workspaceId: string, sectionId: string) => void;
    reorderSections: (workspaceId: string, newSections: Section[]) => void;

    // Card Actions
    createCard: (workspaceId: string, sectionId: string, title: string) => void;
    renameCard: (workspaceId: string, sectionId: string, cardId: string, newTitle: string) => void;
    updateCardDescription: (workspaceId: string, sectionId: string, cardId: string, description: string) => void;
    deleteCard: (workspaceId: string, sectionId: string, cardId: string) => void;
    updateCardsWithinSection: (workspaceId: string, sectionId: string, newCards: Card[]) => void;
    moveCardBetweenSections: (
        workspaceId: string,
        activeSectionId: string,
        overSectionId: string,
        newActiveSectionCards: Card[],
        newOverSectionCards: Card[]
    ) => void;

    // Global Task Actions
    createGlobalTask: (title: string) => void;

    // Subtask Actions
    createSubtask: (workspaceId: string, sectionId: string, cardId: string, title: string) => void;
    renameSubtask: (workspaceId: string, sectionId: string, cardId: string, subtaskId: string, newTitle: string) => void;
    updateSubtaskDescription: (workspaceId: string, sectionId: string, cardId: string, subtaskId: string, description: string) => void;
    deleteSubtask: (workspaceId: string, sectionId: string, cardId: string, subtaskId: string) => void;
    toggleSubtaskComplete: (workspaceId: string, sectionId: string, cardId: string, subtaskId: string) => void;
};

const BoardContext = createContext<BoardContextType | undefined>(undefined);

function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}-${Math.random().toString(36).slice(2, 11)}`;
}

export const BoardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [initialLoad] = useState(() => {
        try {
            const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
            const result = parseSavedBoardState(saved);
            if (result.corrupted && saved) {
                console.error('Failed to parse local storage data; preserving backup.');
                try {
                    localStorage.setItem(CORRUPTED_BACKUP_KEY, saved);
                } catch {
                    // Ignore backup write errors
                }
            }
            return result;
        } catch (err) {
            console.error('Failed to read local storage data', err);
            return { state: defaultState, corrupted: false };
        }
    });

    const [state, setState] = useState<BoardState>(initialLoad.state);
    const skipInitialPersistRef = useRef(initialLoad.corrupted);

    useEffect(() => {
        if (skipInitialPersistRef.current) {
            skipInitialPersistRef.current = false;
            return;
        }
        try {
            localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
        } catch (err) {
            console.error('Failed to save local storage data', err);
        }
    }, [state]);

    const setTheme = (theme: string) => {
        setState(prev => ({ ...prev, theme }));
    };

    const clearAllData = () => {
        setState(prev => ({ ...defaultState, theme: prev.theme })); // Keep the theme, reset everything else
    };

    const updateWorkspace = useCallback((workspaceId: string, updater: (w: Workspace) => Workspace) => {
        setState((prev) => ({
            ...prev,
            workspaces: prev.workspaces.map((w) => (w.id === workspaceId ? updater(w) : w)),
        }));
    }, []);

    const updateSection = useCallback(
        (workspaceId: string, sectionId: string, updater: (s: Section) => Section) => {
            updateWorkspace(workspaceId, (w) => ({
                ...w,
                sections: w.sections.map((s) => (s.id === sectionId ? updater(s) : s)),
            }));
        },
        [updateWorkspace]
    );

    const updateCard = useCallback(
        (workspaceId: string, sectionId: string, cardId: string, updater: (c: Card) => Card) => {
            updateSection(workspaceId, sectionId, (s) => ({
                ...s,
                cards: s.cards.map((c) => (c.id === cardId ? updater(c) : c)),
            }));
        },
        [updateSection]
    );

    // --- Workspaces ---
    const createWorkspace = (title: string) => {
        const newWorkspace: Workspace = { id: `ws-${generateId()}`, title, sections: [] };
        setState((prev) => ({
            ...prev,
            workspaces: [...prev.workspaces, newWorkspace],
        }));
    };

    const renameWorkspace = (id: string, newTitle: string) => {
        updateWorkspace(id, (w) => ({ ...w, title: newTitle }));
    };

    const deleteWorkspace = (id: string) => {
        setState((prev) => ({
            ...prev,
            workspaces: prev.workspaces.filter((w) => w.id !== id),
            activeWorkspaceId: prev.activeWorkspaceId === id ? null : prev.activeWorkspaceId,
        }));
    };

    const openWorkspace = (id: string | null) => {
        setState((prev) => ({ ...prev, activeWorkspaceId: id }));
    };

    // --- Sections ---
    const createSection = (workspaceId: string, title: string) => {
        const newSection: Section = { id: `sec-${generateId()}`, title, cards: [] };
        updateWorkspace(workspaceId, (w) => ({ ...w, sections: [...w.sections, newSection] }));
    };

    const renameSection = (workspaceId: string, sectionId: string, newTitle: string) => {
        updateSection(workspaceId, sectionId, (s) => ({ ...s, title: newTitle }));
    };

    const deleteSection = (workspaceId: string, sectionId: string) => {
        updateWorkspace(workspaceId, (w) => ({
            ...w,
            sections: w.sections.filter((s) => s.id !== sectionId),
        }));
    };

    const reorderSections = (workspaceId: string, newSections: Section[]) => {
        updateWorkspace(workspaceId, (w) => ({ ...w, sections: newSections }));
    };

    // --- Global Tasks ---
    const createGlobalTask = (title: string) => {
        const newCard: Card = { id: `g-card-${generateId()}`, title, subtasks: [] };
        setState(prev => ({ ...prev, globalTasks: [...(prev.globalTasks || []), newCard] }));
    };

    // --- Cards ---
    const createCard = (workspaceId: string, sectionId: string, title: string) => {
        const newCard: Card = { id: `card-${generateId()}`, title, subtasks: [] };
        updateSection(workspaceId, sectionId, (s) => ({ ...s, cards: [...s.cards, newCard] }));
    };

    const renameCard = (workspaceId: string, sectionId: string, cardId: string, newTitle: string) => {
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).map(t => t.id === cardId ? { ...t, title: newTitle } : t) }));
            return;
        }
        updateCard(workspaceId, sectionId, cardId, (c) => ({ ...c, title: newTitle }));
    };

    const updateCardDescription = (workspaceId: string, sectionId: string, cardId: string, description: string) => {
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).map(t => t.id === cardId ? { ...t, description } : t) }));
            return;
        }
        updateCard(workspaceId, sectionId, cardId, (c) => ({ ...c, description }));
    };

    const deleteCard = (workspaceId: string, sectionId: string, cardId: string) => {
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).filter(t => t.id !== cardId) }));
            return;
        }
        updateSection(workspaceId, sectionId, (s) => ({
            ...s,
            cards: s.cards.filter((c) => c.id !== cardId),
        }));
    };

    const updateCardsWithinSection = (workspaceId: string, sectionId: string, newCards: Card[]) => {
        updateSection(workspaceId, sectionId, (s) => ({ ...s, cards: newCards }));
    };

    const moveCardBetweenSections = (
        workspaceId: string,
        activeSectionId: string,
        overSectionId: string,
        newActiveSectionCards: Card[],
        newOverSectionCards: Card[]
    ) => {
        updateWorkspace(workspaceId, (w) => {
            const newSections = w.sections.map((s) => {
                if (s.id === activeSectionId) return { ...s, cards: newActiveSectionCards };
                if (s.id === overSectionId) return { ...s, cards: newOverSectionCards };
                return s;
            });
            return { ...w, sections: newSections };
        });
    };

    // --- Subtasks ---
    const createSubtask = (workspaceId: string, sectionId: string, cardId: string, title: string) => {
        const newSubtask: Subtask = { id: `sub-${generateId()}`, title, completed: false };
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).map(t => t.id === cardId ? { ...t, subtasks: [...t.subtasks, newSubtask] } : t) }));
            return;
        }
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: [...c.subtasks, newSubtask],
        }));
    };

    const renameSubtask = (workspaceId: string, sectionId: string, cardId: string, subtaskId: string, newTitle: string) => {
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).map(t => t.id === cardId ? { ...t, subtasks: t.subtasks.map(sub => sub.id === subtaskId ? { ...sub, title: newTitle } : sub) } : t) }));
            return;
        }
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: c.subtasks.map((sub) => (sub.id === subtaskId ? { ...sub, title: newTitle } : sub)),
        }));
    };

    const updateSubtaskDescription = (workspaceId: string, sectionId: string, cardId: string, subtaskId: string, description: string) => {
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).map(t => t.id === cardId ? { ...t, subtasks: t.subtasks.map(sub => sub.id === subtaskId ? { ...sub, description } : sub) } : t) }));
            return;
        }
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: c.subtasks.map((sub) => (sub.id === subtaskId ? { ...sub, description } : sub)),
        }));
    };

    const deleteSubtask = (workspaceId: string, sectionId: string, cardId: string, subtaskId: string) => {
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).map(t => t.id === cardId ? { ...t, subtasks: t.subtasks.filter(sub => sub.id !== subtaskId) } : t) }));
            return;
        }
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: c.subtasks.filter((sub) => sub.id !== subtaskId),
        }));
    };

    const toggleSubtaskComplete = (workspaceId: string, sectionId: string, cardId: string, subtaskId: string) => {
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).map(t => t.id === cardId ? { ...t, subtasks: t.subtasks.map(sub => sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub) } : t) }));
            return;
        }
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: c.subtasks.map((sub) => (sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub)),
        }));
    };

    return (
        <BoardContext.Provider
            value={{
                state,
                setTheme,
                clearAllData,
                createWorkspace,
                renameWorkspace,
                deleteWorkspace,
                openWorkspace,
                createSection,
                renameSection,
                deleteSection,
                reorderSections,
                createCard,
                renameCard,
                updateCardDescription,
                deleteCard,
                updateCardsWithinSection,
                moveCardBetweenSections,
                createGlobalTask,
                createSubtask,
                renameSubtask,
                updateSubtaskDescription,
                deleteSubtask,
                toggleSubtaskComplete,
            }}
        >
            {children}
        </BoardContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useBoard = () => {
    const context = useContext(BoardContext);
    if (!context) {
        throw new Error('useBoard must be used within a BoardProvider');
    }
    return context;
};
