import { useState, useEffect } from 'react';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { useLanguage } from '../lib/i18n/LanguageContext';
import { systemGateway } from '../core/system.gateway';
import { Note } from '@shared/features/notes/note.types';
import { Project } from '@shared/features/projects/project.types';
import { NavView, ProjectTab } from '../components/layout/Sidebar';

export type MainView = NavView | 'project_detail' | 'note_editor';

export function useApp() {
  const { isRTL, dir, t } = useLanguage();

  // Navigation & active view states
  const [currentView, setCurrentView] = useState<MainView>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [activeProjectTab, setActiveProjectTab] = useState<ProjectTab>('apps');

  // Theme state
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('devventory_theme') || localStorage.getItem('monjez_theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  // Global refresh trigger for views
  const [refreshKey, setRefreshKey] = useState(0);
  const triggerRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Note editor view state
  const [editorNote, setEditorNote] = useState<Note | null>(null);
  const [editorProjectId, setEditorProjectId] = useState<number | null | undefined>(undefined);
  const [editorAppId, setEditorAppId] = useState<number | null>(null);
  const [editorReturnAppId, setEditorReturnAppId] = useState<number | null>(null);
  const [editorScope, setEditorScope] = useState<{ projectId: number | null; appId: number | null; noteId?: number }>({
    projectId: null,
    appId: null,
  });
  const [editorReturnView, setEditorReturnView] = useState<'project_detail' | 'dashboard' | 'notes' | 'tasks'>('project_detail');

  // Modals state
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isNewIssueModalOpen, setIsNewIssueModalOpen] = useState(false);
  const [isNewServiceModalOpen, setIsNewServiceModalOpen] = useState(false);

  // Modal context (project, app, note)
  const [modalProjectId, setModalProjectId] = useState<number | null | undefined>(undefined);
  const [modalAppId, setModalAppId] = useState<number | null>(null);
  const [modalNoteId, setModalNoteId] = useState<number | undefined>();

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState<{
    id: number;
    title: string;
    type: 'project';
  } | null>(null);

  // Apply theme class and notify system titlebar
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

  // Open modal with inherited project/app/note context
  const openModalWithContext = (setter: (open: boolean) => void, explicitProjectId?: number | null) => {
    const useEditorScope = currentView === 'note_editor' && explicitProjectId === undefined;
    const targetProject = explicitProjectId !== undefined
      ? explicitProjectId
      : useEditorScope
      ? editorScope.projectId
      : selectedProjectId ?? null;

    setModalProjectId(targetProject);
    setModalAppId(useEditorScope ? editorScope.appId : null);
    setModalNoteId(useEditorScope ? editorScope.noteId : undefined);
    setter(true);
  };

  // Navigation handlers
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
    returnTo: 'project_detail' | 'dashboard' | 'notes' | 'tasks' = currentView === 'project_detail' ? 'project_detail' : 'notes',
    appId: number | null = null,
    returnAppId: number | null = null
  ) => {
    setEditorNote(null);
    setEditorProjectId(projectId !== undefined ? projectId : selectedProjectId ?? null);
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

  // Keyboard shortcuts registration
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
    // Localization
    isRTL,
    dir,
    t,

    // Navigation & Views
    currentView,
    setCurrentView,
    selectedProjectId,
    setSelectedProjectId,
    activeProjectTab,
    setActiveProjectTab,
    handleNavigateToProjectDetail,

    // Theme
    theme,
    toggleTheme,

    // Refresh
    refreshKey,
    triggerRefresh,

    // Note editor
    editorNote,
    editorProjectId,
    editorAppId,
    editorReturnAppId,
    editorReturnView,
    setEditorScope,
    handleOpenNewNote,
    handleOpenEditNote,
    handleConvertNoteToTask,

    // Modals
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

    // Delete confirmation
    deleteTarget,
    setDeleteTarget,
    handleDeleteProjectConfirm,
  };
}
