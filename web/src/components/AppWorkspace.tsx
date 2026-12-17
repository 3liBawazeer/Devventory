'use client';

import React from 'react';
import { LanguageProvider } from '@/lib/i18n/LanguageContext';
import { Header } from './layout/Header';
import { Sidebar, NavView, ProjectTab } from './layout/Sidebar';
import { MobileBottomNav } from './layout/MobileBottomNav';
import { DashboardView } from '@/features/dashboard/DashboardView';
import { ProjectsView } from '@/features/projects/ProjectsView';
import { ProjectDetailView } from '@/features/projects/ProjectDetailView';
import { NoteEditorView } from '@/features/notes/NoteEditorView';
import { SettingsView } from '@/features/settings/SettingsView';
import { QuickNotesView } from '@/features/quick-notes/QuickNotesView';
import { TasksView } from '@/features/tasks/TasksView';
import { IssuesView } from '@/features/issues/IssuesView';
import { NotesView } from '@/features/notes/NotesView';
import { ServicesView } from '@/features/services/ServicesView';
import { CommandPalette } from './common/CommandPalette';
import { NewProjectModal } from '@/features/projects/components/NewProjectModal';
import { NewTaskModal } from '@/features/tasks/components/NewTaskModal';
import { NewIssueModal } from '@/features/issues/components/NewIssueModal';
import { NewServiceModal } from '@/features/services/components/NewServiceModal';
import { DeleteConfirmDialog } from './common/DeleteConfirmDialog';
import { SidebarProvider } from './ui/sidebar';
import { cn } from '@/lib/utils';
import { useApp } from '@/hooks/useApp';
import type { Project } from '@/shared/features/projects/project.types';

interface AppWorkspaceProps {
  userEmail: string;
  userName: string;
}

const WorkspaceInner: React.FC<AppWorkspaceProps> = ({ userEmail, userName }) => {
  const {
    isRTL,
    dir,
    t,
    currentView,
    setCurrentView,
    selectedProjectId,
    setSelectedProjectId,
    activeProjectTab,
    setActiveProjectTab,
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
    handleNavigateToProjectDetail,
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
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.assign('/login');
  };

  return (
    <SidebarProvider defaultOpen={true}>
      <div
        dir={dir}
        className={cn(
          'h-[100dvh] w-screen bg-background text-foreground font-sans antialiased flex flex-col overflow-hidden select-none',
          isRTL ? 'dir-rtl' : 'dir-ltr'
        )}
      >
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
          userEmail={userEmail}
          userName={userName}
          onLogout={handleLogout}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <div className="flex-1 flex overflow-hidden">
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

          <main className="flex-1 min-w-0 overflow-y-auto bg-background flex flex-col pb-[4.25rem] md:pb-0">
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

            {currentView === 'quick_notes' && (
              <QuickNotesView
                key={`quick-notes-${refreshKey}`}
                onNavigateToProject={(pId, tab, appId) =>
                  handleNavigateToProjectDetail(pId, tab || 'tasks', appId ?? null)
                }
                onRefreshTrigger={triggerRefresh}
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

            {currentView === 'tasks' && (
              <TasksView
                key={`tasks-${refreshKey}`}
                onOpenNewTaskModal={(projectId) =>
                  openModalWithContext(setIsNewTaskModalOpen, projectId)
                }
                onNavigateToProject={(id) => handleNavigateToProjectDetail(id, 'tasks')}
                onOpenEditNote={(note) => handleOpenEditNote(note, 'tasks')}
              />
            )}

            {currentView === 'issues' && (
              <IssuesView
                key={`issues-${refreshKey}`}
                onOpenNewIssueModal={(projectId) =>
                  openModalWithContext(setIsNewIssueModalOpen, projectId)
                }
                onNavigateToProject={(id) => handleNavigateToProjectDetail(id, 'issues')}
              />
            )}

            {currentView === 'notes' && (
              <NotesView
                key={`notes-${refreshKey}`}
                onOpenNewNoteModal={(projectId) => handleOpenNewNote(projectId ?? null, 'notes')}
                onOpenEditNoteModal={(note) => handleOpenEditNote(note, 'notes')}
                onNavigateToProject={(id) => handleNavigateToProjectDetail(id, 'notes')}
                onConvertNoteToTask={handleConvertNoteToTask}
              />
            )}

            {currentView === 'services' && (
              <ServicesView
                key={`services-${refreshKey}`}
                onOpenNewServiceModal={(projectId) =>
                  openModalWithContext(setIsNewServiceModalOpen, projectId)
                }
                onNavigateToProject={(id) => handleNavigateToProjectDetail(id, 'services')}
              />
            )}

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
                onOpenTaskModalForProject={(pId) =>
                  openModalWithContext(setIsNewTaskModalOpen, pId)
                }
                onOpenNoteModalForProject={(pId, appId, returnAppId) => {
                  setActiveProjectTab('notes');
                  handleOpenNewNote(pId, 'project_detail', appId, returnAppId);
                }}
                onOpenEditNoteModal={(note, returnAppId) =>
                  handleOpenEditNote(note, 'project_detail', returnAppId)
                }
                onOpenIssueModalForProject={(pId) =>
                  openModalWithContext(setIsNewIssueModalOpen, pId)
                }
                onOpenServiceModalForProject={(pId) =>
                  openModalWithContext(setIsNewServiceModalOpen, pId)
                }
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
                    setCurrentView(
                      editorReturnView === 'project_detail' ? 'projects' : editorReturnView
                    );
                  }
                }}
                onSuccess={() => triggerRefresh()}
                breadcrumbParentLabel={
                  editorReturnView === 'project_detail'
                    ? undefined
                    : editorReturnView === 'notes'
                      ? t.sidebar.notes
                      : editorReturnView === 'tasks'
                        ? t.tasks.title
                        : t.dashboard.title
                }
                backLabel={
                  editorReturnView === 'project_detail'
                    ? editorReturnAppId !== null
                      ? 'العودة لتفاصيل التطبيق'
                      : 'العودة لتفاصيل المشروع'
                    : editorReturnView === 'notes'
                      ? 'العودة للملاحظات'
                      : editorReturnView === 'tasks'
                        ? 'العودة للمهام'
                        : 'العودة للرئيسية'
                }
              />
            )}

            {currentView === 'settings' && <SettingsView key={`settings-${refreshKey}`} />}
          </main>
        </div>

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
              const categoryViews: Record<string, NavView> = {
                task: 'tasks',
                issue: 'issues',
                note: 'notes',
                service: 'services',
              };
              const view = categoryViews[item.category];
              if (view) {
                setSelectedProjectId(null);
                setCurrentView(view);
              }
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

        {deleteTarget && (
          <DeleteConfirmDialog
            isOpen={!!deleteTarget}
            onClose={() => setDeleteTarget(null)}
            onConfirm={handleDeleteProjectConfirm}
            title={
              isRTL ? `حذف المشروع "${deleteTarget.title}"` : `Delete Project "${deleteTarget.title}"`
            }
            description={
              isRTL
                ? 'هل أنت متأكد من رغبتك في حذف هذا المشروع؟ سيتم حذف جميع البيانات والمهام المرتبطة به نهائياً.'
                : 'Are you sure you want to delete this project? All associated tasks and services will be permanently removed.'
            }
          />
        )}
        <MobileBottomNav
          currentView={currentView}
          selectedProjectId={selectedProjectId}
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
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          theme={theme}
          onToggleTheme={toggleTheme}
          userEmail={userEmail}
          userName={userName}
          onLogout={handleLogout}
          refreshTrigger={refreshKey}
          isMenuOpen={mobileMenuOpen}
          onSetMenuOpen={setMobileMenuOpen}
        />
      </div>
    </SidebarProvider>
  );
};

export const AppWorkspace: React.FC<AppWorkspaceProps> = (props) => {
  return (
    <LanguageProvider>
      <WorkspaceInner {...props} />
    </LanguageProvider>
  );
};
