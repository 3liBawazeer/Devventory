import React, { useState, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, NavView } from './components/layout/Sidebar';
import { DashboardView } from './features/dashboard/DashboardView';
import { ProjectsView } from './features/projects/ProjectsView';
import { ProjectDetailView } from './features/projects/ProjectDetailView';
import { TasksView } from './features/tasks/TasksView';
import { NotesView } from './features/notes/NotesView';
import { NoteEditorView } from './features/notes/NoteEditorView';
import { IssuesView } from './features/issues/IssuesView';
import { ServicesView } from './features/services/ServicesView';
import { SettingsView } from './features/settings/SettingsView';
import { CommandPalette } from './components/common/CommandPalette';
import { NewProjectModal } from './components/modals/NewProjectModal';
import { NewTaskModal } from './components/modals/NewTaskModal';
import { NewIssueModal } from './components/modals/NewIssueModal';
import { NewServiceModal } from './components/modals/NewServiceModal';
import { DeleteConfirmDialog } from './components/common/DeleteConfirmDialog';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { Note } from '@shared/types/note.types';
import { Project } from '@shared/types/project.types';

import { SidebarProvider } from './components/ui/sidebar';

export type MainView = NavView | 'project_detail' | 'note_editor';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<MainView>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('monjez_theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  // Refresh trigger state so all views auto-update when data changes
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Note editor full-view state
  const [editorNote, setEditorNote] = useState<Note | null>(null);
  const [editorProjectId, setEditorProjectId] = useState<number | undefined>(undefined);
  const [editorReturnView, setEditorReturnView] = useState<'notes' | 'project_detail' | 'tasks'>('notes');

  // Modals state
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isNewIssueModalOpen, setIsNewIssueModalOpen] = useState(false);
  const [isNewServiceModalOpen, setIsNewServiceModalOpen] = useState(false);

  // Modal context project id
  const [modalProjectId, setModalProjectId] = useState<number | undefined>(undefined);

  // Delete Dialog state
  const [deleteTarget, setDeleteTarget] = useState<{
    id: number;
    title: string;
    type: 'project';
  } | null>(null);

  // Apply Theme Class
  useEffect(() => {
    localStorage.setItem('monjez_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Helper to open creation modal with active project context
  const openModalWithContext = (setter: (open: boolean) => void, explicitProjectId?: number) => {
    const targetProject = explicitProjectId || selectedProjectId || undefined;
    setModalProjectId(targetProject);
    setter(true);
  };

  const handleOpenNewNote = (projectId?: number, returnTo: 'notes' | 'project_detail' | 'tasks' = 'notes') => {
    setEditorNote(null);
    setEditorProjectId(projectId || selectedProjectId || undefined);
    setEditorReturnView(returnTo);
    setCurrentView('note_editor');
  };

  const handleOpenEditNote = (note: Note, returnTo: 'notes' | 'project_detail' | 'tasks' = 'notes') => {
    setEditorNote(note);
    setEditorProjectId(note.projectId);
    setEditorReturnView(returnTo);
    setCurrentView('note_editor');
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  // Register Keyboard Shortcuts (Cmd+K, Cmd+1..6, Cmd+,, Cmd+D, N, Shift+N, Shift+P, Shift+I, Shift+S)
  useKeyboardShortcuts({
    onOpenCommandPalette: () => setIsCommandPaletteOpen(true),
    onOpenNewTaskModal: () => openModalWithContext(setIsNewTaskModalOpen),
    onOpenNewNoteModal: () => handleOpenNewNote(),
    onOpenNewProjectModal: () => {
      setEditingProject(null);
      setIsNewProjectModalOpen(true);
    },
    onOpenNewIssueModal: () => openModalWithContext(setIsNewIssueModalOpen),
    onOpenNewServiceModal: () => openModalWithContext(setIsNewServiceModalOpen),
    onNavigateToView: (view) => {
      setCurrentView(view);
      setSelectedProjectId(null);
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
  });

  const handleNavigateToProjectDetail = (projectId: number) => {
    setSelectedProjectId(projectId);
    setCurrentView('project_detail');
  };

  const handleConvertNoteToTask = (note: Note) => {
    openModalWithContext(setIsNewTaskModalOpen, note.projectId);
  };

  const handleDeleteProjectConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await window.api.projects.delete(deleteTarget.id);
      if (selectedProjectId === deleteTarget.id) {
        setCurrentView('projects');
      }
      setDeleteTarget(null);
      triggerRefresh();
    } catch (err) {
      console.error('Failed to delete project:', err);
    }
  };

  const getActiveSidebarView = (): NavView => {
    if (currentView === 'project_detail') return 'projects';
    if (currentView === 'note_editor') return 'notes';
    return currentView as NavView;
  };

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="h-screen w-screen bg-background text-foreground dir-rtl font-sans antialiased flex flex-col overflow-hidden select-none">
        {/* Fixed Header */}
        <Header
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenNewTaskModal={() => openModalWithContext(setIsNewTaskModalOpen)}
          onOpenNewProjectModal={() => {
            setEditingProject(null);
            setIsNewProjectModalOpen(true);
          }}
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigateToSettings={() => {
            setCurrentView('settings');
            setSelectedProjectId(null);
          }}
          isSettingsActive={currentView === 'settings'}
        />

        {/* Main Body with Sidebar + Canvas */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar Navigation */}
          <Sidebar
            currentView={getActiveSidebarView()}
            onNavigate={(view) => {
              setCurrentView(view);
              setSelectedProjectId(null);
            }}
            onOpenNewTaskModal={() => openModalWithContext(setIsNewTaskModalOpen)}
          />

          {/* Scrollable View Area */}
          <main className="flex-1 overflow-y-auto bg-background flex flex-col">
            {currentView === 'dashboard' && (
              <DashboardView
                key={`dashboard-${refreshKey}`}
                onNavigateToProject={handleNavigateToProjectDetail}
                onOpenNewTaskModal={() => openModalWithContext(setIsNewTaskModalOpen)}
                onOpenNewProjectModal={() => {
                  setEditingProject(null);
                  setIsNewProjectModalOpen(true);
                }}
              />
            )}

            {currentView === 'projects' && (
              <ProjectsView
                key={`projects-${refreshKey}`}
                onSelectProject={handleNavigateToProjectDetail}
                onOpenNewProjectModal={() => {
                  setEditingProject(null);
                  setIsNewProjectModalOpen(true);
                }}
                onOpenEditProjectModal={(proj: Project) => {
                  setEditingProject(proj);
                  setIsNewProjectModalOpen(true);
                }}
                onDeleteProject={(proj: Project) => {
                  setDeleteTarget({
                    id: proj.id,
                    title: proj.name,
                    type: 'project',
                  });
                }}
              />
            )}

            {currentView === 'project_detail' && selectedProjectId && (
              <ProjectDetailView
                key={`project-detail-${selectedProjectId}-${refreshKey}`}
                projectId={selectedProjectId}
                onBack={() => setCurrentView('projects')}
                onOpenTaskModalForProject={(pId) => openModalWithContext(setIsNewTaskModalOpen, pId)}
                onOpenNoteModalForProject={(pId) => handleOpenNewNote(pId, 'project_detail')}
                onOpenEditNoteModal={(note) => handleOpenEditNote(note, 'project_detail')}
                onOpenIssueModalForProject={(pId) => openModalWithContext(setIsNewIssueModalOpen, pId)}
                onOpenServiceModalForProject={(pId) => openModalWithContext(setIsNewServiceModalOpen, pId)}
                onOpenLinkModalForProject={() => {}}
                onConvertNoteToTask={handleConvertNoteToTask}
              />
            )}

            {currentView === 'tasks' && (
              <TasksView
                key={`tasks-${refreshKey}`}
                onOpenNewTaskModal={() => openModalWithContext(setIsNewTaskModalOpen)}
                onNavigateToProject={handleNavigateToProjectDetail}
                onOpenEditNote={(note) => handleOpenEditNote(note, 'tasks')}
              />
            )}

            {currentView === 'notes' && (
              <NotesView
                key={`notes-${refreshKey}`}
                onOpenNewNoteModal={() => handleOpenNewNote(undefined, 'notes')}
                onOpenEditNoteModal={(note) => handleOpenEditNote(note, 'notes')}
                onNavigateToProject={handleNavigateToProjectDetail}
                onConvertNoteToTask={handleConvertNoteToTask}
              />
            )}

            {currentView === 'note_editor' && (
              <NoteEditorView
                key={`note-editor-${editorNote?.id || 'new'}-${refreshKey}`}
                noteToEdit={editorNote}
                defaultProjectId={editorProjectId}
                onBack={() => {
                  if (editorReturnView === 'project_detail' && selectedProjectId) {
                    setCurrentView('project_detail');
                  } else if (editorReturnView === 'tasks') {
                    setCurrentView('tasks');
                  } else {
                    setCurrentView('notes');
                  }
                }}
                onSuccess={() => triggerRefresh()}
                backLabel={
                  editorReturnView === 'project_detail'
                    ? 'العودة لتفاصيل المشروع'
                    : editorReturnView === 'tasks'
                    ? 'العودة للمهام'
                    : 'العودة للملاحظات'
                }
              />
            )}

            {currentView === 'issues' && (
              <IssuesView
                key={`issues-${refreshKey}`}
                onOpenNewIssueModal={() => openModalWithContext(setIsNewIssueModalOpen)}
                onNavigateToProject={handleNavigateToProjectDetail}
              />
            )}

            {currentView === 'services' && (
              <ServicesView
                key={`services-${refreshKey}`}
                onOpenNewServiceModal={() => openModalWithContext(setIsNewServiceModalOpen)}
                onNavigateToProject={handleNavigateToProjectDetail}
              />
            )}

            {currentView === 'settings' && <SettingsView key={`settings-${refreshKey}`} />}
          </main>
        </div>

        {/* Command Palette */}
        <CommandPalette
          isOpen={isCommandPaletteOpen}
          onClose={() => setIsCommandPaletteOpen(false)}
          onSelectResult={(item) => {
            if (item.projectId) {
              handleNavigateToProjectDetail(item.projectId);
            }
          }}
          onQuickAction={(action) => {
            if (action === 'new_project') {
              setEditingProject(null);
              setIsNewProjectModalOpen(true);
            }
            if (action === 'new_task') openModalWithContext(setIsNewTaskModalOpen);
            if (action === 'new_note') handleOpenNewNote();
            if (action === 'new_issue') openModalWithContext(setIsNewIssueModalOpen);
            if (action === 'new_service') openModalWithContext(setIsNewServiceModalOpen);
          }}
        />

        {/* Creation Modals */}
        <NewProjectModal
          isOpen={isNewProjectModalOpen}
          onClose={() => {
            setIsNewProjectModalOpen(false);
            setEditingProject(null);
          }}
          projectToEdit={editingProject}
          onSuccess={() => triggerRefresh()}
        />

        <NewTaskModal
          isOpen={isNewTaskModalOpen}
          onClose={() => setIsNewTaskModalOpen(false)}
          defaultProjectId={modalProjectId}
          onSuccess={() => triggerRefresh()}
        />

        <NewIssueModal
          isOpen={isNewIssueModalOpen}
          onClose={() => setIsNewIssueModalOpen(false)}
          defaultProjectId={modalProjectId}
          onSuccess={() => triggerRefresh()}
        />

        <NewServiceModal
          isOpen={isNewServiceModalOpen}
          onClose={() => setIsNewServiceModalOpen(false)}
          defaultProjectId={modalProjectId}
          onSuccess={() => triggerRefresh()}
        />

        {/* Delete Confirmation Dialog */}
        {deleteTarget && (
          <DeleteConfirmDialog
            isOpen={!!deleteTarget}
            onClose={() => setDeleteTarget(null)}
            onConfirm={handleDeleteProjectConfirm}
            title={`حذف المشروع "${deleteTarget.title}"`}
            description="هل أنت متأكد من رغبتك في حذف هذا المشروع؟ سيتم حذف جميع البيانات والمهام المرتبطة به نهائياً."
          />
        )}
      </div>
    </SidebarProvider>
  );
};
