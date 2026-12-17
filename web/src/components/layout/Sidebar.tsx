"use client";

import { useServiceRenewalCount } from '@/features/services/useServiceRenewals';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  FileText,
  AlertTriangle,
  Server,
  Plus,
  Settings,
  ChevronLeft,
  ChevronRight,
  Code,
  Zap,
} from 'lucide-react';
import { cn, modKey } from '../../lib/utils';
import { useSidebar } from '../ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { Project, ProjectStatus } from '@/shared/features/projects/project.types';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import { projectStatusDot } from '../../lib/entity-labels';

export type NavView =
  | 'dashboard'
  | 'quick_notes'
  | 'projects'
  | 'tasks'
  | 'notes'
  | 'issues'
  | 'services'
  | 'settings';

export type ProjectTab = 'apps' | 'tasks' | 'services' | 'issues' | 'notes';

interface SidebarProps {
  currentView: NavView | 'project_detail' | 'note_editor';
  selectedProjectId: number | null;
  activeProjectTab?: ProjectTab;
  onNavigate: (view: NavView) => void;
  onSelectProject: (projectId: number, tab?: ProjectTab) => void;
  onOpenNewProjectModal: () => void;
  onOpenNewTaskModal?: () => void;
  refreshTrigger?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  selectedProjectId,
  activeProjectTab = 'tasks',
  onNavigate,
  onSelectProject,
  onOpenNewProjectModal,
  refreshTrigger = 0,
}) => {
  const { open, toggleSidebar } = useSidebar();
  const { isRTL, t } = useLanguage();
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const renewalCount = useServiceRenewalCount(refreshTrigger);
  const renewalLabel = isRTL ? `${renewalCount} خدمات تحتاج تجديدًا خلال ١٥ يومًا أو متأخرة` : `${renewalCount} services due within 15 days or overdue`;

  useEffect(() => {
    projectsRepository.getAll().then((res) => {
      if (res.success && res.data) {
        setProjectsList(res.data);
      }
    });
  }, [refreshTrigger, selectedProjectId]);

  const statusDotColor = (s: ProjectStatus) => {
    return projectStatusDot(s);
  };

  const isProjectDetailActive = currentView === 'project_detail';

  return (
    <aside
      className={cn(
        'workspace-sidebar hidden md:flex relative flex-col justify-between h-full select-none shrink-0 transition-all duration-200 ease-out',
        isRTL ? 'border-l border-border' : 'border-r border-border',
        open ? 'w-60' : 'w-14'
      )}
    >
      {/* Floating Border Toggle Button */}
      <button
        type="button"
        onClick={toggleSidebar}
        title={
          open
            ? isRTL
              ? `إخفاء الشريط الجانبي (${modKey}B)`
              : `Collapse Sidebar (${modKey}B)`
            : isRTL
            ? `إظهار الشريط الجانبي (${modKey}B)`
            : `Expand Sidebar (${modKey}B)`
        }
        className={cn(
          'absolute top-3.5 z-40 h-5 w-5 rounded-full bg-card border border-border/80 text-muted-foreground hover:text-foreground hover:bg-secondary shadow-xs flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95 group',
          isRTL ? '-left-2.5' : '-right-2.5'
        )}
      >
        {isRTL ? (
          open ? (
            <ChevronRight className="h-3 w-3 transition-transform group-hover:scale-110" />
          ) : (
            <ChevronLeft className="h-3 w-3 transition-transform group-hover:scale-110" />
          )
        ) : open ? (
          <ChevronLeft className="h-3 w-3 transition-transform group-hover:scale-110" />
        ) : (
          <ChevronRight className="h-3 w-3 transition-transform group-hover:scale-110" />
        )}
      </button>

      <div className="p-3 space-y-4 overflow-hidden flex-1 flex flex-col min-h-0">
        {/* Sidebar Header */}
        <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider font-mono shrink-0">
          {open && <span className="truncate">{t.sidebar.commandCenter}</span>}
        </div>

        {/* Primary Navigation Items */}
        <nav className="space-y-0.5 shrink-0">
          {/* Dashboard */}
          {(() => {
            const isActive = currentView === 'dashboard';
            const btn = (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'w-full h-8 rounded-md text-xs font-semibold flex items-center transition-colors text-start',
                  open ? 'px-2.5 gap-2.5' : 'justify-center px-0',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <LayoutDashboard className={cn('h-4 w-4 shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')} />
                {open && <span className="truncate">{t.sidebar.overview}</span>}
              </button>
            );

            if (!open) {
              return (
                <Tooltip key="dashboard">
                  <TooltipTrigger asChild>{btn}</TooltipTrigger>
                  <TooltipContent side={isRTL ? 'left' : 'right'} className="font-semibold text-xs">
                    {t.sidebar.overview}
                  </TooltipContent>
                </Tooltip>
              );
            }
            return btn;
          })()}

          {/* All Projects */}
          {(() => {
            const isActive = currentView === 'projects';
            const btn = (
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'w-full h-8 rounded-md text-xs font-semibold flex items-center transition-colors text-start',
                  open ? 'px-2.5 gap-2.5' : 'justify-center px-0',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <FolderKanban className={cn('h-4 w-4 shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')} />
                {open && (
                  <div className="flex items-center justify-between flex-1 truncate">
                    <span className="truncate">{t.sidebar.allProjects}</span>
                    <span className="text-[10px] font-mono text-muted-foreground bg-secondary px-1.5 py-0.2 rounded">
                      {projectsList.length}
                    </span>
                  </div>
                )}
              </button>
            );

            if (!open) {
              return (
                <Tooltip key="projects">
                  <TooltipTrigger asChild>{btn}</TooltipTrigger>
                  <TooltipContent side={isRTL ? 'left' : 'right'} className="font-semibold text-xs">
                    {t.sidebar.allProjects} ({projectsList.length})
                  </TooltipContent>
                </Tooltip>
              );
            }
            return btn;
          })()}
          {([
            { id: 'quick_notes' as const, label: isRTL ? 'المفكرة السريعة' : 'Quick Notes', icon: Zap },
            { id: 'tasks' as const, label: t.tasks.title, icon: CheckSquare },
            { id: 'services' as const, label: t.services.title, icon: Server },
            { id: 'issues' as const, label: t.sidebar.issues, icon: AlertTriangle },
            { id: 'notes' as const, label: t.sidebar.notes, icon: FileText },
          ]).map(({ id, label, icon: Icon }) => {
            const active = currentView === id;
            const button = <button type="button" aria-current={active ? 'page' : undefined} aria-label={id === 'services' && renewalCount > 0 ? `${label}: ${renewalLabel}` : label} onClick={() => onNavigate(id)}
              className={cn('relative w-full h-8 rounded-md text-xs font-semibold flex items-center transition-colors text-start', open ? 'px-2.5 gap-2.5' : 'justify-center px-0', active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}>
              <Icon className="h-4 w-4 shrink-0" />{open && <span className="truncate">{label}</span>}
              {id === 'services' && renewalCount > 0 && <span title={renewalLabel} className={cn('rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 px-1.5 text-[10px] font-bold', open ? 'ms-auto' : 'absolute -top-1 -end-1')}>{renewalCount}</span>}
            </button>;
            return open ? <React.Fragment key={id}>{button}</React.Fragment> : <Tooltip key={id}><TooltipTrigger asChild>{button}</TooltipTrigger><TooltipContent side={isRTL ? 'left' : 'right'}>{label}</TooltipContent></Tooltip>;
          })}
        </nav>

        {/* Workspace Projects List (When expanded) */}
        {open && (
          <div className="flex-1 flex flex-col min-h-0 pt-2 border-t border-border/40">
            <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span>{t.sidebar.projects}</span>
                <span className="text-[10px] font-mono opacity-60">({projectsList.length})</span>
              </span>
              <button
                type="button"
                onClick={onOpenNewProjectModal}
                className="h-5 w-5 rounded flex items-center justify-center hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                title={t.sidebar.newProject}
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
              {projectsList.length === 0 ? (
                <div className="p-3 text-center text-[11px] text-muted-foreground">
                  {t.sidebar.noProjects}
                </div>
              ) : (
                projectsList.map((p) => {
                  const isSelected = isProjectDetailActive && selectedProjectId === p.id;
                  const ChevronIcon = isRTL ? ChevronLeft : ChevronRight;
                  return (
                    <div key={p.id} className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => onSelectProject(p.id)}
                        className={cn(
                          'w-full h-8 px-2 rounded-md text-xs font-medium flex items-center justify-between transition-colors text-start group',
                          isSelected
                            ? 'bg-secondary font-bold text-foreground border border-border/60'
                            : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn(
                              'h-2 w-2 rounded-full shrink-0',
                              statusDotColor(p.status)
                            )}
                          />
                          <span className="truncate">{p.name}</span>
                        </div>
                        <ChevronIcon
                          className={cn(
                            'h-3 w-3 transition-transform text-muted-foreground shrink-0',
                            isSelected
                              ? isRTL
                                ? '-rotate-90 text-foreground'
                                : 'rotate-90 text-foreground'
                              : 'opacity-0 group-hover:opacity-100'
                          )}
                        />
                      </button>

                      {/* Sub-navigation for the selected active project */}
                      {isSelected && (
                        <div
                          className={cn(
                            'space-y-0.5 py-1 animate-in fade-in-0 slide-in-from-top-1 duration-150',
                            isRTL
                              ? 'mr-3.5 pr-2 border-r border-border/60'
                              : 'ml-3.5 pl-2 border-l border-border/60'
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectProject(p.id, 'apps')}
                            className={cn(
                              'w-full h-6 px-2 rounded text-[11px] flex items-center gap-2 transition-colors text-start',
                              activeProjectTab === 'apps'
                                ? 'bg-primary/10 text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                            )}
                          >
                            <Code className="h-3 w-3 shrink-0" />
                            <span className="truncate">{t.sidebar.apps}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectProject(p.id, 'tasks')}
                            className={cn(
                              'w-full h-6 px-2 rounded text-[11px] flex items-center gap-2 transition-colors text-start',
                              activeProjectTab === 'tasks'
                                ? 'bg-primary/10 text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                            )}
                          >
                            <CheckSquare className="h-3 w-3 shrink-0" />
                            <span className="truncate">{t.sidebar.tasks}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectProject(p.id, 'services')}
                            className={cn(
                              'w-full h-6 px-2 rounded text-[11px] flex items-center gap-2 transition-colors text-start',
                              activeProjectTab === 'services'
                                ? 'bg-primary/10 text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                            )}
                          >
                            <Server className="h-3 w-3 shrink-0" />
                            <span className="truncate">{t.sidebar.services}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectProject(p.id, 'issues')}
                            className={cn(
                              'w-full h-6 px-2 rounded text-[11px] flex items-center gap-2 transition-colors text-start',
                              activeProjectTab === 'issues'
                                ? 'bg-primary/10 text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                            )}
                          >
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span className="truncate">{t.sidebar.issues}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onSelectProject(p.id, 'notes')}
                            className={cn(
                              'w-full h-6 px-2 rounded text-[11px] flex items-center gap-2 transition-colors text-start',
                              activeProjectTab === 'notes'
                                ? 'bg-primary/10 text-primary font-bold'
                                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
                            )}
                          >
                            <FileText className="h-3 w-3 shrink-0" />
                            <span className="truncate">{t.sidebar.notes}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sidebar Bottom: Settings */}
      <div className="border-t border-border/60 shrink-0 p-2">
        {(() => {
          const isActive = currentView === 'settings';
          const btn = (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className={cn(
                'w-full h-8 rounded-lg text-xs font-semibold flex items-center transition-all duration-300 ease-out text-start',
                open ? 'px-2.5 gap-2.5' : 'justify-center px-0',
                isActive
                  ? 'bg-card text-foreground shadow-subtle border border-border/70'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground border border-transparent'
              )}
            >
              <Settings className={cn('h-4 w-4 shrink-0', isActive ? 'text-foreground' : 'text-muted-foreground')} />
              {open && <span className="truncate">{t.sidebar.settings}</span>}
            </button>
          );

          if (!open) {
            return (
              <Tooltip key="settings">
                <TooltipTrigger asChild>{btn}</TooltipTrigger>
                <TooltipContent side={isRTL ? 'left' : 'right'} className="font-semibold text-xs">
                  {t.sidebar.settings}
                </TooltipContent>
              </Tooltip>
            );
          }
          return btn;
        })()}
      </div>
    </aside>
  );
};
