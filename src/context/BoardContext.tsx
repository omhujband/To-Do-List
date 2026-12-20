import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import type { BoardState, Workspace, Section, Card, Subtask } from '../types';
import {
    defaultState,
    loadBoardStateFromStorage,
    saveBoardStateToStorage,
} from '../utils/storage';
import { generateId } from '../utils/id';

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

export const BoardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [initialLoad] = useState(() => loadBoardStateFromStorage());
    const [state, setState] = useState<BoardState>(initialLoad.state);
    const skipInitialPersistRef = useRef(initialLoad.corrupted);

    useEffect(() => {
        if (skipInitialPersistRef.current) {
            skipInitialPersistRef.current = false;
            return;
        }
        saveBoardStateToStorage(state);
    }, [state]);

    const setTheme = useCallback((theme: string) => {
        setState(prev => ({ ...prev, theme }));
    }, []);

    const clearAllData = useCallback(() => {
        setState(prev => ({ ...defaultState, theme: prev.theme }));
    }, []);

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
            if (workspaceId === 'global') {
                setState(prev => ({
                    ...prev,
                    globalTasks: (prev.globalTasks || []).map(t => (t.id === cardId ? updater(t) : t)),
                }));
                return;
            }
            updateSection(workspaceId, sectionId, (s) => ({
                ...s,
                cards: s.cards.map((c) => (c.id === cardId ? updater(c) : c)),
            }));
        },
        [updateSection]
    );

    // --- Workspaces ---
    const createWorkspace = useCallback((title: string) => {
        const newWorkspace: Workspace = { id: generateId('ws'), title, sections: [] };
        setState((prev) => ({
            ...prev,
            workspaces: [...prev.workspaces, newWorkspace],
        }));
    }, []);

    const renameWorkspace = useCallback((id: string, newTitle: string) => {
        updateWorkspace(id, (w) => ({ ...w, title: newTitle }));
    }, [updateWorkspace]);

    const deleteWorkspace = useCallback((id: string) => {
        setState((prev) => ({
            ...prev,
            workspaces: prev.workspaces.filter((w) => w.id !== id),
            activeWorkspaceId: prev.activeWorkspaceId === id ? null : prev.activeWorkspaceId,
        }));
    }, []);

    const openWorkspace = useCallback((id: string | null) => {
        setState((prev) => ({ ...prev, activeWorkspaceId: id }));
    }, []);

    // --- Sections ---
    const createSection = useCallback((workspaceId: string, title: string) => {
        const newSection: Section = { id: generateId('sec'), title, cards: [] };
        updateWorkspace(workspaceId, (w) => ({ ...w, sections: [...w.sections, newSection] }));
    }, [updateWorkspace]);

    const renameSection = useCallback((workspaceId: string, sectionId: string, newTitle: string) => {
        updateSection(workspaceId, sectionId, (s) => ({ ...s, title: newTitle }));
    }, [updateSection]);

    const deleteSection = useCallback((workspaceId: string, sectionId: string) => {
        updateWorkspace(workspaceId, (w) => ({
            ...w,
            sections: w.sections.filter((s) => s.id !== sectionId),
        }));
    }, [updateWorkspace]);

    const reorderSections = useCallback((workspaceId: string, newSections: Section[]) => {
        updateWorkspace(workspaceId, (w) => ({ ...w, sections: newSections }));
    }, [updateWorkspace]);

    // --- Global Tasks ---
    const createGlobalTask = useCallback((title: string) => {
        const newCard: Card = { id: generateId('g-card'), title, subtasks: [] };
        setState(prev => ({ ...prev, globalTasks: [...(prev.globalTasks || []), newCard] }));
    }, []);

    // --- Cards ---
    const createCard = useCallback((workspaceId: string, sectionId: string, title: string) => {
        const newCard: Card = { id: generateId('card'), title, subtasks: [] };
        updateSection(workspaceId, sectionId, (s) => ({ ...s, cards: [...s.cards, newCard] }));
    }, [updateSection]);

    const renameCard = useCallback((workspaceId: string, sectionId: string, cardId: string, newTitle: string) => {
        updateCard(workspaceId, sectionId, cardId, (c) => ({ ...c, title: newTitle }));
    }, [updateCard]);

    const updateCardDescription = useCallback((workspaceId: string, sectionId: string, cardId: string, description: string) => {
        updateCard(workspaceId, sectionId, cardId, (c) => ({ ...c, description }));
    }, [updateCard]);

    const deleteCard = useCallback((workspaceId: string, sectionId: string, cardId: string) => {
        if (workspaceId === 'global') {
            setState(prev => ({ ...prev, globalTasks: (prev.globalTasks || []).filter(t => t.id !== cardId) }));
            return;
        }
        updateSection(workspaceId, sectionId, (s) => ({
            ...s,
            cards: s.cards.filter((c) => c.id !== cardId),
        }));
    }, [updateSection]);

    const updateCardsWithinSection = useCallback((workspaceId: string, sectionId: string, newCards: Card[]) => {
        updateSection(workspaceId, sectionId, (s) => ({ ...s, cards: newCards }));
    }, [updateSection]);

    const moveCardBetweenSections = useCallback((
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
    }, [updateWorkspace]);

    // --- Subtasks ---
    const createSubtask = useCallback((workspaceId: string, sectionId: string, cardId: string, title: string) => {
        const newSubtask: Subtask = { id: generateId('sub'), title, completed: false };
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: [...c.subtasks, newSubtask],
        }));
    }, [updateCard]);

    const renameSubtask = useCallback((workspaceId: string, sectionId: string, cardId: string, subtaskId: string, newTitle: string) => {
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: c.subtasks.map((sub) => (sub.id === subtaskId ? { ...sub, title: newTitle } : sub)),
        }));
    }, [updateCard]);

    const updateSubtaskDescription = useCallback((workspaceId: string, sectionId: string, cardId: string, subtaskId: string, description: string) => {
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: c.subtasks.map((sub) => (sub.id === subtaskId ? { ...sub, description } : sub)),
        }));
    }, [updateCard]);

    const deleteSubtask = useCallback((workspaceId: string, sectionId: string, cardId: string, subtaskId: string) => {
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: c.subtasks.filter((sub) => sub.id !== subtaskId),
        }));
    }, [updateCard]);

    const toggleSubtaskComplete = useCallback((workspaceId: string, sectionId: string, cardId: string, subtaskId: string) => {
        updateCard(workspaceId, sectionId, cardId, (c) => ({
            ...c,
            subtasks: c.subtasks.map((sub) => (sub.id === subtaskId ? { ...sub, completed: !sub.completed } : sub)),
        }));
    }, [updateCard]);

    const contextValue = useMemo<BoardContextType>(() => ({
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
    }), [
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
    ]);

    return (
        <BoardContext.Provider value={contextValue}>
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
