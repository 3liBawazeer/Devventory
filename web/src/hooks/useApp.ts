'use client';

import { useState, useEffect } from 'react';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { systemGateway } from '@/core/system.gateway';
import type { Note } from '@/shared/features/notes/note.types';
import type { Project } from '@/shared/features/projects/project.types';
import type { NavView, ProjectTab } from '@/components/layout/Sidebar';

export type MainView = NavView | 'project_detail' | 'note_editor';

export function useApp() {
  const { isRTL, dir, t } = useLanguage();

  const [currentView, setCurrentView] = useState<MainView>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [activeProjectTab, setActiveProjectTab] = useState<ProjectTab>('apps');

  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  useEffect(() => {
    const saved =
      localStorage.getItem('devventory_theme') || localStorage.getItem('monjez_theme');
    if (saved === 'light' || saved === 'dark') {
      setTheme(saved);
    }
  }, []);

  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const [editorNote, setEditorNote] = useState<Note | null>(null);
  const [editorProjectId, setEditorProjectId] = useState<number | null | undefined>(undefined);
  const [editorAppId, setEditorAppId] = useState<number | null>(null);
  const [editorReturnAppId, setEditorReturnAppId] = useState<number | null>(null);
  const [editorScope, setEditorScope] = useState<{
    projectId: number | null;
    appId: number | null;
    noteId?: number;
  }>({
    projectId: null,
    appId: null,
  });
  const [editorReturnView, setEditorReturnView] = useState<
    'project_detail' | 'dashboard' | 'notes' | 'tasks'
  >('project_detail');

  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isNewIssueModalOpen, setIsNewIssueModalOpen] = useState(false);
  const [isNewServiceModalOpen, setIsNewServiceModalOpen] = useState(false);

  const [modalProjectId, setModalProjectId] = useState<number | null | undefined>(undefined);
  const [modalAppId, setModalAppId] = useState<number | null>(null);
  const [modalNoteId, setModalNoteId] = useState<number | undefined>();

  const [deleteTarget, setDeleteTarget] = useState<{
    id: number;
    title: string;
    type: 'project';
  } | null>(null);

  useEffect(() => {
    localStorage.setItem('devventory_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
    systemGateway.setTheme(theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const openModalWithContext = (
    setter: (open: boolean) => void,
    explicitProjectId?: number | null
  ) => {
    const useEditorScope = currentView === 'note_editor' && explicitProjectId === undefined;
    const targetProject =
      explicitProjectId !== undefined
        ? explicitProjectId
        : useEditorScope
          ? editorScope.projectId
          : (selectedProjectId ?? null);

    setModalProjectId(targetProject);
    setModalAppId(useEditorScope ? editorScope.appId : null);
    setModalNoteId(useEditorScope ? editorScope.noteId : undefined);
    setter(true);
  };

  const handleNavigateToProjectDetail = (
    projectId: number | null,
    tab: ProjectTab = 'apps',
    appId: number | null = null
  ) => {
    setEditorReturnAppId(appId);
    if (projectId === null) {
      setSelectedProjectId(null);
      setCurrentView(tab === 'apps' ? 'tasks' : tab);
      return;
    }
    setSelectedProjectId(projectId);
    setActiveProjectTab(tab);
    setCurrentView('project_detail');
  };

  const handleOpenNewNote = (
    projectId?: number | null,
    returnTo: 'project_detail' | 'dashboard' | 'notes' | 'tasks' =
      currentView === 'project_detail' ? 'project_detail' : 'notes',
    appId: number | null = null,
    returnAppId: number | null = null
  ) => {
    setEditorNote(null);
    setEditorProjectId(projectId !== undefined ? projectId : (selectedProjectId ?? null));
    setEditorAppId(appId);
    setEditorReturnAppId(returnAppId);
    setEditorReturnView(returnTo);
    setCurrentView('note_editor');
  };

  const handleOpenEditNote = (
    note: Note,
    returnTo: 'project_detail' | 'dashboard' | 'notes' | 'tasks' = 'notes',
    returnAppId: number | null = null
  ) => {
    setEditorNote(note);
    setEditorProjectId(note.projectId);
    setEditorAppId(note.appId ?? null);
    setEditorReturnAppId(returnAppId);
    setEditorReturnView(returnTo);
    setCurrentView('note_editor');
  };

  const handleConvertNoteToTask = (note: Note) => {
    openModalWithContext(setIsNewTaskModalOpen, note.projectId);
  };

  const handleDeleteProjectConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await projectsRepository.delete(deleteTarget.id);
      if (selectedProjectId === deleteTarget.id) {
        setCurrentView('projects');
        setSelectedProjectId(null);
      }
      setDeleteTarget(null);
      triggerRefresh();
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
  };

  const isAnyModalOpen =
    isCommandPaletteOpen ||
    isNewProjectModalOpen ||
    isNewTaskModalOpen ||
    isNewIssueModalOpen ||
    isNewServiceModalOpen ||
    deleteTarget !== null;

  useKeyboardShortcuts({
    onOpenCommandPalette: () => setIsCommandPaletteOpen((prev) => !prev),
    onOpenNewTaskModal: () => openModalWithContext(setIsNewTaskModalOpen),
    onOpenNewNoteModal: () => handleOpenNewNote(),
    onOpenNewProjectModal: () => {
      setEditingProject(null);
      setIsNewProjectModalOpen(true);
    },
    onOpenNewIssueModal: () => openModalWithContext(setIsNewIssueModalOpen),
    onOpenNewServiceModal: () => openModalWithContext(setIsNewServiceModalOpen),
    onNavigateToView: (view) => {
      if (view === 'dashboard' || view === 'projects' || view === 'settings') {
        setCurrentView(view);
        if (view !== 'settings') setSelectedProjectId(null);
      } else if (['tasks', 'services', 'issues', 'notes'].includes(view)) {
        if (currentView === 'project_detail' && selectedProjectId !== null) {
          setActiveProjectTab(view as ProjectTab);
        } else {
          setSelectedProjectId(null);
          setCurrentView(view as NavView);
        }
      }
    },
    onToggleTheme: toggleTheme,
    onCloseModal: () => {
      setIsCommandPaletteOpen(false);
      setIsNewProjectModalOpen(false);
      setIsNewTaskModalOpen(false);
      setIsNewIssueModalOpen(false);
      setIsNewServiceModalOpen(false);
      setDeleteTarget(null);
    },
    isAnyModalOpen,
  });

  return {
    isRTL,
    dir,
    t,
    currentView,
    setCurrentView,
    selectedProjectId,
    setSelectedProjectId,
    activeProjectTab,
    setActiveProjectTab,
    handleNavigateToProjectDetail,
    theme,
    toggleTheme,
    refreshKey,
    triggerRefresh,
    editorNote,
    editorProjectId,
    editorAppId,
    editorReturnAppId,
    editorReturnView,
    setEditorScope,
    handleOpenNewNote,
    handleOpenEditNote,
    handleConvertNoteToTask,
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    isNewProjectModalOpen,
    setIsNewProjectModalOpen,
    editingProject,
    setEditingProject,
    isNewTaskModalOpen,
    setIsNewTaskModalOpen,
    isNewIssueModalOpen,
    setIsNewIssueModalOpen,
    isNewServiceModalOpen,
    setIsNewServiceModalOpen,
    modalProjectId,
    modalAppId,
    modalNoteId,
    openModalWithContext,
    deleteTarget,
    setDeleteTarget,
    handleDeleteProjectConfirm,
  };
}
