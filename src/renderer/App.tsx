import React, { useState, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, NavView, ProjectTab } from './components/layout/Sidebar';
import { DashboardView } from './features/dashboard/DashboardView';
import { ProjectsView } from './features/projects/ProjectsView';
import { ProjectDetailView } from './features/projects/ProjectDetailView';
import { NoteEditorView } from './features/notes/NoteEditorView';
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
import { useLanguage } from './lib/i18n/LanguageContext';
import { cn } from './lib/utils';

import { SidebarProvider } from './components/ui/sidebar';

export type MainView = NavView | 'project_detail' | 'note_editor';

export const App: React.FC = () => {
  const { isRTL, dir, t } = useLanguage();
  const [currentView, setCurrentView] = useState<MainView>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [activeProjectTab, setActiveProjectTab] = useState<ProjectTab>('apps');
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
  const [editorReturnView, setEditorReturnView] = useState<'project_detail' | 'dashboard'>('project_detail');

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

  const handleOpenNewNote = (projectId?: number, returnTo: 'project_detail' | 'dashboard' = 'project_detail') => {
    setEditorNote(null);
    setEditorProjectId(projectId || selectedProjectId || undefined);
    setEditorReturnView(returnTo);
    setCurrentView('note_editor');
  };

  const handleOpenEditNote = (note: Note, returnTo: 'project_detail' | 'dashboard' = 'project_detail') => {
    setEditorNote(note);
    setEditorProjectId(note.projectId);
    setEditorReturnView(returnTo);
    setCurrentView('note_editor');
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleNavigateToProjectDetail = (projectId: number, tab: ProjectTab = 'apps') => {
    setSelectedProjectId(projectId);
    setActiveProjectTab(tab);
    setCurrentView('project_detail');
  };

  // Register Keyboard Shortcuts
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
      if (view === 'dashboard' || view === 'projects' || view === 'settings') {
        setCurrentView(view);
        if (view !== 'settings') setSelectedProjectId(null);
      } else if (['tasks', 'services', 'issues', 'notes'].includes(view)) {
        const targetTab = view as ProjectTab;
        setActiveProjectTab(targetTab);
        if (selectedProjectId) {
          setCurrentView('project_detail');
        } else {
          window.api.projects.getAll().then((res) => {
            if (res.success && res.data && res.data.length > 0) {
              setSelectedProjectId(res.data[0].id);
              setCurrentView('project_detail');
            } else {
              setCurrentView('projects');
            }
          });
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
  });

  const handleConvertNoteToTask = (note: Note) => {
    openModalWithContext(setIsNewTaskModalOpen, note.projectId);
  };

  const handleDeleteProjectConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await window.api.projects.delete(deleteTarget.id);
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

  return (
    <SidebarProvider defaultOpen={true}>
      <div
        dir={dir}
        className={cn(
          'h-screen w-screen bg-background text-foreground font-sans antialiased flex flex-col overflow-hidden select-none',
          isRTL ? 'dir-rtl' : 'dir-ltr'
        )}
      >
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
            currentView={currentView}
            selectedProjectId={selectedProjectId}
            activeProjectTab={activeProjectTab}
            onNavigate={(view) => {
              setCurrentView(view);
              if (view === 'dashboard' || view === 'projects') {
                setSelectedProjectId(null);
              }
            }}
            onSelectProject={(pId, tab) => {
              handleNavigateToProjectDetail(pId, tab || activeProjectTab);
            }}
            onOpenNewProjectModal={() => {
              setEditingProject(null);
              setIsNewProjectModalOpen(true);
            }}
            onOpenNewTaskModal={() => openModalWithContext(setIsNewTaskModalOpen)}
            refreshTrigger={refreshKey}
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
                onSelectProject={(pId) => handleNavigateToProjectDetail(pId, 'apps')}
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
                key={`project-detail-${selectedProjectId}`}
                projectId={selectedProjectId}
                refreshTrigger={refreshKey}
                initialTab={activeProjectTab}
                onTabChange={(tab) => setActiveProjectTab(tab)}
                onSwitchProject={(newId) => handleNavigateToProjectDetail(newId, activeProjectTab)}
                onBack={() => {
                  setCurrentView('projects');
                  setSelectedProjectId(null);
                }}
                onOpenTaskModalForProject={(pId) => openModalWithContext(setIsNewTaskModalOpen, pId)}
                onOpenNoteModalForProject={(pId) => handleOpenNewNote(pId, 'project_detail')}
                onOpenEditNoteModal={(note) => handleOpenEditNote(note, 'project_detail')}
                onOpenIssueModalForProject={(pId) => openModalWithContext(setIsNewIssueModalOpen, pId)}
                onOpenServiceModalForProject={(pId) => openModalWithContext(setIsNewServiceModalOpen, pId)}
                onConvertNoteToTask={handleConvertNoteToTask}
              />
            )}

            {currentView === 'note_editor' && (
              <NoteEditorView
                key={`note-editor-${editorNote?.id || 'new'}`}
                noteToEdit={editorNote}
                defaultProjectId={editorProjectId}
                onBack={() => {
                  if (editorReturnView === 'project_detail' && selectedProjectId) {
                    setCurrentView('project_detail');
                  } else {
                    setCurrentView('dashboard');
                  }
                }}
                onSuccess={() => triggerRefresh()}
                backLabel={
                  editorReturnView === 'project_detail'
                    ? 'العودة لتفاصيل المشروع'
                    : 'العودة للرئيسية'
                }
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
              const tabMap: Record<string, ProjectTab> = {
                app: 'apps',
                task: 'tasks',
                service: 'services',
                issue: 'issues',
                note: 'notes',
              };
              const tab = tabMap[item.category] || 'tasks';
              handleNavigateToProjectDetail(item.projectId, tab);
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
            title={isRTL ? `حذف المشروع "${deleteTarget.title}"` : `Delete Project "${deleteTarget.title}"`}
            description={
              isRTL
                ? 'هل أنت متأكد من رغبتك في حذف هذا المشروع؟ سيتم حذف جميع البيانات والمهام المرتبطة به نهائياً.'
                : 'Are you sure you want to delete this project? All associated tasks and services will be permanently removed.'
            }
          />
        )}
      </div>
    </SidebarProvider>
  );
};
