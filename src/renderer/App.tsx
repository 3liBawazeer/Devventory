import { projectsRepository } from '@/features/projects/data/projects.repository';
import { TasksView } from './features/tasks/TasksView';
import { IssuesView } from './features/issues/IssuesView';
import { NotesView } from './features/notes/NotesView';
import { ServicesView } from './features/services/ServicesView';
import React, { useState, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, NavView, ProjectTab } from './components/layout/Sidebar';
import { DashboardView } from './features/dashboard/DashboardView';
import { ProjectsView } from './features/projects/ProjectsView';
import { ProjectDetailView } from './features/projects/ProjectDetailView';
import { NoteEditorView } from './features/notes/NoteEditorView';
import { SettingsView } from './features/settings/SettingsView';
import { CommandPalette } from './components/common/CommandPalette';
import { NewProjectModal } from '@/features/projects/components/NewProjectModal';
import { NewTaskModal } from '@/features/tasks/components/NewTaskModal';
import { NewIssueModal } from '@/features/issues/components/NewIssueModal';
import { NewServiceModal } from '@/features/services/components/NewServiceModal';
import { DeleteConfirmDialog } from './components/common/DeleteConfirmDialog';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { Note } from '@shared/features/notes/note.types';
import { Project } from '@shared/features/projects/project.types';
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
    const saved = localStorage.getItem('devventory_theme') || localStorage.getItem('monjez_theme');
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  // Refresh trigger state so all views auto-update when data changes
  const [refreshKey, setRefreshKey] = useState(0);

  const triggerRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Note editor full-view state
  const [editorNote, setEditorNote] = useState<Note | null>(null);
  const [editorProjectId, setEditorProjectId] = useState<number | null | undefined>(undefined);
  const [editorAppId, setEditorAppId] = useState<number | null>(null);
  const [editorReturnAppId, setEditorReturnAppId] = useState<number | null>(null);
  const [editorScope, setEditorScope] = useState<{ projectId: number | null; appId: number | null; noteId?: number }>({ projectId: null, appId: null });
  const [editorReturnView, setEditorReturnView] = useState<'project_detail' | 'dashboard' | 'notes' | 'tasks'>('project_detail');

  // Modals state
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isNewIssueModalOpen, setIsNewIssueModalOpen] = useState(false);
  const [isNewServiceModalOpen, setIsNewServiceModalOpen] = useState(false);

  // Modal context project id
  const [modalProjectId, setModalProjectId] = useState<number | null | undefined>(undefined);
  const [modalAppId, setModalAppId] = useState<number | null>(null);
  const [modalNoteId, setModalNoteId] = useState<number | undefined>();

  // Delete Dialog state
  const [deleteTarget, setDeleteTarget] = useState<{
    id: number;
    title: string;
    type: 'project';
  } | null>(null);

  // Apply Theme Class
  useEffect(() => {
    localStorage.setItem('devventory_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
    // Update native window titlebar overlay
    (window.api?.system as any)?.setTheme?.(theme);
  }, [theme]);

  // Helper to open creation modal with active project context
  const openModalWithContext = (setter: (open: boolean) => void, explicitProjectId?: number | null) => {
    const useEditorScope = currentView === 'note_editor' && explicitProjectId === undefined;
    const targetProject = explicitProjectId !== undefined ? explicitProjectId : useEditorScope ? editorScope.projectId : selectedProjectId ?? null;
    setModalProjectId(targetProject);
    setModalAppId(useEditorScope ? editorScope.appId : null);
    setModalNoteId(useEditorScope ? editorScope.noteId : undefined);
    setter(true);
  };

  const handleOpenNewNote = (projectId?: number | null, returnTo: 'project_detail' | 'dashboard' | 'notes' | 'tasks' = currentView === 'project_detail' ? 'project_detail' : 'notes', appId: number | null = null, returnAppId: number | null = null) => {
    setEditorNote(null);
    setEditorProjectId(projectId !== undefined ? projectId : selectedProjectId ?? null);
    setEditorAppId(appId);
    setEditorReturnAppId(returnAppId);
    setEditorReturnView(returnTo);
    setCurrentView('note_editor');
  };

  const handleOpenEditNote = (note: Note, returnTo: 'project_detail' | 'dashboard' | 'notes' | 'tasks' = 'notes', returnAppId: number | null = null) => {
    setEditorNote(note);
    setEditorProjectId(note.projectId);
    setEditorAppId(note.appId ?? null);
    setEditorReturnAppId(returnAppId);
    setEditorReturnView(returnTo);
    setCurrentView('note_editor');
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleNavigateToProjectDetail = (projectId: number | null, tab: ProjectTab = 'apps') => {
    setEditorReturnAppId(null);
    if (projectId === null) {
      setSelectedProjectId(null);
      setCurrentView(tab === 'apps' ? 'tasks' : tab);
      return;
    }
    setSelectedProjectId(projectId);
    setActiveProjectTab(tab);
    setCurrentView('project_detail');
  };

  const isAnyModalOpen =
    isCommandPaletteOpen ||
    isNewProjectModalOpen ||
    isNewTaskModalOpen ||
    isNewIssueModalOpen ||
    isNewServiceModalOpen ||
    deleteTarget !== null;

  // Register Keyboard Shortcuts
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

  return (
    <SidebarProvider defaultOpen={true}>
      <div
        dir={dir}
        className={cn(
          'h-screen w-screen bg-background text-foreground font-sans antialiased flex flex-col overflow-hidden select-none',
          isRTL ? 'dir-rtl' : 'dir-ltr'
        )}
      >
        {/* Unified Header with Custom Window Controls */}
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
              if (view !== 'settings') {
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
          <main className="flex-1 min-w-0 overflow-y-auto bg-background flex flex-col">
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

            {currentView === 'tasks' && <TasksView key={`tasks-${refreshKey}`} onOpenNewTaskModal={(projectId) => openModalWithContext(setIsNewTaskModalOpen, projectId)} onNavigateToProject={(id) => handleNavigateToProjectDetail(id, 'tasks')} onOpenEditNote={(note) => handleOpenEditNote(note, 'tasks')} />}
            {currentView === 'issues' && <IssuesView key={`issues-${refreshKey}`} onOpenNewIssueModal={(projectId) => openModalWithContext(setIsNewIssueModalOpen, projectId)} onNavigateToProject={(id) => handleNavigateToProjectDetail(id, 'issues')} />}
            {currentView === 'notes' && <NotesView key={`notes-${refreshKey}`} onOpenNewNoteModal={(projectId) => handleOpenNewNote(projectId ?? null, 'notes')} onOpenEditNoteModal={(note) => handleOpenEditNote(note, 'notes')} onNavigateToProject={(id) => handleNavigateToProjectDetail(id, 'notes')} onConvertNoteToTask={handleConvertNoteToTask} />}
            {currentView === 'services' && <ServicesView key={`services-${refreshKey}`} onOpenNewServiceModal={(projectId) => openModalWithContext(setIsNewServiceModalOpen, projectId)} onNavigateToProject={(id) => handleNavigateToProjectDetail(id, 'services')} />}

            {currentView === 'project_detail' && selectedProjectId && (
              <ProjectDetailView
                key={`project-detail-${selectedProjectId}`}
                projectId={selectedProjectId}
                initialAppId={editorReturnAppId}
                refreshTrigger={refreshKey}
                onOpenEditProjectModal={(project) => {
                  setEditingProject(project);
                  setIsNewProjectModalOpen(true);
                }}
                initialTab={activeProjectTab}
                onTabChange={(tab) => setActiveProjectTab(tab)}
                onSwitchProject={(newId) => handleNavigateToProjectDetail(newId, activeProjectTab)}
                onBack={() => {
                  setCurrentView('projects');
                  setSelectedProjectId(null);
                }}
                onOpenTaskModalForProject={(pId) => openModalWithContext(setIsNewTaskModalOpen, pId)}
                onOpenNoteModalForProject={(pId, appId, returnAppId) => { setActiveProjectTab('notes'); handleOpenNewNote(pId, 'project_detail', appId, returnAppId); }}
                onOpenEditNoteModal={(note, returnAppId) => handleOpenEditNote(note, 'project_detail', returnAppId)}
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
                defaultAppId={editorAppId}
                onScopeChange={setEditorScope}
                onBack={() => {
                  if (editorReturnView === 'project_detail' && selectedProjectId) {
                    setCurrentView('project_detail');
                  } else {
                    setCurrentView(editorReturnView === 'project_detail' ? 'projects' : editorReturnView);
                  }
                }}
                onSuccess={() => triggerRefresh()}
                breadcrumbParentLabel={editorReturnView === 'project_detail' ? undefined : editorReturnView === 'notes' ? t.sidebar.notes : editorReturnView === 'tasks' ? t.tasks.title : t.dashboard.title}
                backLabel={
                  editorReturnView === 'project_detail'
                    ? editorReturnAppId !== null ? 'العودة لتفاصيل التطبيق' : 'العودة لتفاصيل المشروع'
                    : editorReturnView === 'notes' ? 'العودة للملاحظات' : editorReturnView === 'tasks' ? 'العودة للمهام' : 'العودة للرئيسية'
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
            } else {
              const categoryViews: Record<string, NavView> = { task: 'tasks', issue: 'issues', note: 'notes', service: 'services' };
              const view = categoryViews[item.category];
              if (view) { setSelectedProjectId(null); setCurrentView(view); }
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
          defaultAppId={modalAppId ?? undefined}
          onSuccess={() => triggerRefresh()}
        />

        <NewIssueModal
          isOpen={isNewIssueModalOpen}
          onClose={() => setIsNewIssueModalOpen(false)}
          defaultProjectId={modalProjectId}
          defaultAppId={modalAppId ?? undefined}
          defaultNoteId={modalNoteId}
          onSuccess={() => triggerRefresh()}
        />

        <NewServiceModal
          isOpen={isNewServiceModalOpen}
          onClose={() => setIsNewServiceModalOpen(false)}
          defaultProjectId={modalProjectId}
          defaultAppId={modalAppId ?? undefined}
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
