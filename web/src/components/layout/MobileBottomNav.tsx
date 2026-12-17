'use client';

import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Zap,
  FolderKanban,
  CheckSquare,
  MoreHorizontal,
  Server,
  AlertTriangle,
  FileText,
  Settings,
  X,
  Plus,
  Search,
  Sun,
  Moon,
  Languages,
  LogOut,
  User as UserIcon,
  Download,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { Project } from '@/shared/features/projects/project.types';
import { projectStatusDot } from '@/lib/entity-labels';
import { NavView, ProjectTab } from './Sidebar';
import { PWA_INSTALL_EVENT } from '@/components/pwa/PwaSupport';

interface MobileBottomNavProps {
  currentView: NavView | 'project_detail' | 'note_editor';
  selectedProjectId: number | null;
  onNavigate: (view: NavView) => void;
  onSelectProject: (projectId: number, tab?: ProjectTab) => void;
  onOpenNewProjectModal: () => void;
  onOpenNewTaskModal: () => void;
  onOpenCommandPalette: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  userEmail?: string;
  userName?: string;
  onLogout?: () => void;
  refreshTrigger?: number;
  isMenuOpen: boolean;
  onSetMenuOpen: (open: boolean) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  selectedProjectId,
  onNavigate,
  onSelectProject,
  onOpenNewProjectModal,
  onOpenNewTaskModal,
  onOpenCommandPalette,
  theme,
  onToggleTheme,
  userEmail,
  userName,
  onLogout,
  refreshTrigger = 0,
  isMenuOpen,
  onSetMenuOpen,
}) => {
  const { isRTL, dir, t, toggleLanguage } = useLanguage();
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [canInstallPwa, setCanInstallPwa] = useState(false);

  useEffect(() => {
    projectsRepository.getAll().then((res) => {
      if (res.success && res.data) {
        setProjectsList(res.data);
      }
    });
  }, [refreshTrigger, selectedProjectId]);

  useEffect(() => {
    const syncInstall = () => setCanInstallPwa(Boolean(window.__pwaInstallPrompt));
    syncInstall();
    window.addEventListener(PWA_INSTALL_EVENT, syncInstall);
    return () => window.removeEventListener(PWA_INSTALL_EVENT, syncInstall);
  }, []);

  const handleInstallPwa = async () => {
    const promptEvent = window.__pwaInstallPrompt;
    if (!promptEvent) return;
    await promptEvent.prompt();
    await promptEvent.userChoice;
    window.__pwaInstallPrompt = null;
    setCanInstallPwa(false);
  };

  const primaryTabs: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: isRTL ? 'الرئيسية' : 'Home', icon: LayoutDashboard },
    { id: 'quick_notes', label: isRTL ? 'المفكرة' : 'Quick', icon: Zap },
    { id: 'projects', label: isRTL ? 'المشاريع' : 'Projects', icon: FolderKanban },
    { id: 'tasks', label: t.tasks.title, icon: CheckSquare },
  ];

  const isSecondaryActive =
    currentView === 'services' ||
    currentView === 'issues' ||
    currentView === 'notes' ||
    currentView === 'settings';

  const navigateAndClose = (view: NavView) => {
    onSetMenuOpen(false);
    onNavigate(view);
  };

  return (
    <>
      {/* More Bottom Sheet / Drawer */}
      {isMenuOpen && (
        <div
          dir={dir}
          className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-[2px] animate-in fade-in-0 duration-150"
          onClick={() => onSetMenuOpen(false)}
        >
          <div
            className="bg-card border-t border-border rounded-t-2xl max-h-[85dvh] flex flex-col overflow-hidden shadow-2xl pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet Handle & Header */}
            <div className="px-4 pt-2.5 pb-3 border-b border-border/60 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-slate-900/95 border border-border/80 p-1 flex items-center justify-center">
                  <img src="/devventory-logo-outline.png" alt="Devventory" className="h-full w-full object-contain" />
                </div>
                <span className="font-bold text-sm">{isRTL ? 'القائمة والأدوات' : 'Menu & Tools'}</span>
              </div>
              <button
                type="button"
                onClick={() => onSetMenuOpen(false)}
                className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label={isRTL ? 'إغلاق' : 'Close'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-5">
              {/* Quick Actions */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSetMenuOpen(false);
                    onOpenNewTaskModal();
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/40 hover:bg-secondary p-3 text-xs font-semibold"
                >
                  <Plus className="h-4 w-4 text-primary" />
                  <span>{t.header.quickTask}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetMenuOpen(false);
                    onOpenNewProjectModal();
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/40 hover:bg-secondary p-3 text-xs font-semibold"
                >
                  <FolderKanban className="h-4 w-4 text-primary" />
                  <span>{t.header.quickProject}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetMenuOpen(false);
                    onOpenCommandPalette();
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/40 hover:bg-secondary p-3 text-xs font-semibold"
                >
                  <Search className="h-4 w-4 text-primary" />
                  <span>{isRTL ? 'بحث شامل' : 'Search'}</span>
                </button>
              </div>

              {/* Secondary Sections */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-muted-foreground px-1">
                  {isRTL ? 'الأقسام' : 'Sections'}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'services' as const, label: t.services.title, icon: Server },
                    { id: 'issues' as const, label: t.sidebar.issues, icon: AlertTriangle },
                    { id: 'notes' as const, label: t.sidebar.notes, icon: FileText },
                    { id: 'settings' as const, label: t.header.settings, icon: Settings },
                  ].map(({ id, label, icon: Icon }) => {
                    const active = currentView === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => navigateAndClose(id)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-semibold text-start transition-colors',
                          active
                            ? 'bg-primary/10 border-primary/40 text-primary'
                            : 'border-border/70 bg-background/60 text-foreground hover:bg-secondary'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Projects Quick Switcher */}
              {projectsList.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-muted-foreground px-1">
                    {t.sidebar.projects} ({projectsList.length})
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {projectsList.map((project) => {
                      const active = currentView === 'project_detail' && selectedProjectId === project.id;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => {
                            onSetMenuOpen(false);
                            onSelectProject(project.id, 'apps');
                          }}
                          className={cn(
                            'w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-start transition-colors',
                            active
                              ? 'bg-primary/10 text-primary font-semibold'
                              : 'bg-background/50 text-foreground hover:bg-secondary'
                          )}
                        >
                          <span className={cn('h-2 w-2 rounded-full shrink-0', projectStatusDot(project.status))} />
                          <span className="truncate flex-1">{project.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Preferences & Account */}
              <div className="pt-3 border-t border-border/60 space-y-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleLanguage}
                    className="flex-1 h-9 rounded-xl border border-border bg-background/60 flex items-center justify-center gap-2 text-xs font-semibold"
                  >
                    <Languages className="h-3.5 w-3.5" />
                    <span>{isRTL ? 'English' : 'العربية'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="flex-1 h-9 rounded-xl border border-border bg-background/60 flex items-center justify-center gap-2 text-xs font-semibold"
                  >
                    {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                    <span>{theme === 'dark' ? (isRTL ? 'الوضع الفاتح' : 'Light') : isRTL ? 'الوضع الداكن' : 'Dark'}</span>
                  </button>
                  {canInstallPwa && (
                    <button
                      type="button"
                      onClick={handleInstallPwa}
                      className="h-9 px-3 rounded-xl border border-primary/40 bg-primary/10 text-primary flex items-center justify-center gap-1.5 text-xs font-semibold"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isRTL ? 'تثبيت' : 'Install'}</span>
                    </button>
                  )}
                </div>

                {(userEmail || onLogout) && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/50 px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <UserIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="text-xs text-muted-foreground truncate">{userName || userEmail}</span>
                    </div>
                    {onLogout && (
                      <button
                        type="button"
                        onClick={onLogout}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-destructive hover:underline shrink-0"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>{isRTL ? 'خروج' : 'Logout'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar */}
      <nav
        dir={dir}
        aria-label={isRTL ? 'التنقل السريع' : 'Mobile Navigation'}
        className="mobile-bottom-nav select-none"
      >
        <div className="mobile-bottom-nav-grid">
          {primaryTabs.map(({ id, label, icon: Icon }) => {
            const active =
              currentView === id || (id === 'projects' && currentView === 'project_detail');
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onSetMenuOpen(false);
                  onNavigate(id);
                }}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors text-[10px] font-semibold',
                  active ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <div
                  className={cn(
                    'flex items-center justify-center h-6 w-10 rounded-full transition-colors',
                    active && 'bg-primary/15'
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="truncate max-w-[60px]">{label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onSetMenuOpen(!isMenuOpen)}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors text-[10px] font-semibold',
              isMenuOpen || isSecondaryActive
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <div
              className={cn(
                'flex items-center justify-center h-6 w-10 rounded-full transition-colors',
                (isMenuOpen || isSecondaryActive) && 'bg-primary/15'
              )}
            >
              <MoreHorizontal className="h-4 w-4" />
            </div>
            <span>{isRTL ? 'المزيد' : 'More'}</span>
          </button>
        </div>
      </nav>
    </>
  );
};
