"use client";

import { projectsRepository } from '@/features/projects/data/projects.repository';
import { PageHeader, SearchField, FilterTabs, LoadingState, NoResults, LoadError } from '@/components/common/PageLayout';
import React, { useEffect, useState } from 'react';
import { FolderKanban, Plus, Search, Globe, Trash2, Edit, MoreVertical, ArrowUpLeft, ArrowUpRight, User } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Project, ProjectStatus } from '@/shared/features/projects/project.types';
import { formatRelativeTime } from '@/lib/formatters';
import { formatDate } from '@/lib/formatters';
import { EmptyState } from '@/components/common/EmptyState';
import { OpenInAppMenu } from '@/components/common/OpenInAppMenu';
import { getPriorityLabel } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { projectStatusDot, projectStatusLabel } from '@/lib/entity-labels';

interface ProjectsViewProps {
  onSelectProject: (projectId: number) => void;
  onOpenNewProjectModal: () => void;
  onOpenEditProjectModal: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  onSelectProject,
  onOpenNewProjectModal,
  onOpenEditProjectModal,
  onDeleteProject,
}) => {
  const { isRTL, dir, language, t } = useLanguage();
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchProjects = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const res = await projectsRepository.getAll();
      if (!res.success) throw new Error(res.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (res.success && res.data) setProjectsList(res.data);
    } catch (err: any) {
      setLoadError(err.message || (isRTL ? 'تعذر الاتصال بقاعدة البيانات' : 'Unable to load data'));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const filteredProjects = projectsList.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.folderPath && p.folderPath.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.clientName && p.clientName.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'waiting' ? p.status.startsWith('waiting_') : p.status === statusFilter);
    return matchesSearch && matchesStatus;
  });

  const statusLabel = (s: ProjectStatus) => projectStatusLabel(s, isRTL);
  const statusColor = (s: ProjectStatus) => projectStatusDot(s);

  const tabs = [
    { id: 'all', label: t.projects.filterAll },
    { id: 'active', label: t.projects.filterActive },
    { id: 'waiting', label: isRTL ? 'بانتظار' : 'Waiting' },
    { id: 'paused', label: t.projects.filterPaused },
    { id: 'completed', label: t.projects.filterCompleted },
    { id: 'archived', label: t.projects.filterArchived },
  ];

  return (
    <div className="page-shell">
      <PageHeader title={t.projects.title} description={isRTL ? 'إدارة المشاريع وتطبيقاتها ومتابعة تقدم العمل.' : 'Manage projects, their applications and progress.'} count={projectsList.length}>
        <Button size="sm" className="h-8 px-2.5 sm:h-9 sm:px-3.5 text-xs gap-1.5" onClick={onOpenNewProjectModal}><Plus className="h-3.5 w-3.5" />{t.projects.newProject}</Button>
      </PageHeader>
      <div className="page-toolbar">
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder={isRTL ? 'بحث...' : 'Search...'} />
        <FilterTabs tabs={tabs} value={statusFilter} onChange={setStatusFilter} />
      </div>

      {isLoading ? <LoadingState /> : loadError ? <LoadError message={loadError} onRetry={fetchProjects} /> : filteredProjects.length === 0 && (searchQuery || statusFilter !== 'all') ? <NoResults onReset={() => { setSearchQuery(''); setStatusFilter('all'); }} /> : filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={t.projects.emptyTitle}
          description={t.projects.emptyDesc}
          actionLabel={t.projects.newProject}
          onAction={onOpenNewProjectModal}
        />
      ) : (
        <>
          {/* Mobile Cards View */}
          <div className="grid grid-cols-1 gap-2.5 md:hidden">
            {filteredProjects.map((project) => (
              <Card
                key={project.id}
                onClick={() => onSelectProject(project.id)}
                className="cursor-pointer transition-colors hover:border-primary/40 active:scale-[0.995]"
              >
                <CardContent className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${statusColor(project.status)}`} />
                        <h3 className="text-sm font-bold text-foreground truncate">{project.name}</h3>
                      </div>
                      {project.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {project.description}
                        </p>
                      )}
                    </div>

                    <div onClick={(e) => e.stopPropagation()} className="shrink-0">
                      <DropdownMenu dir={dir}>
                        <DropdownMenuTrigger asChild>
                          <button
                            type="button"
                            aria-label={isRTL ? 'خيارات المشروع' : 'Project actions'}
                            className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-36">
                          <DropdownMenuItem
                            onClick={() => onSelectProject(project.id)}
                            className="text-xs gap-2 cursor-pointer"
                          >
                            {isRTL ? <ArrowUpLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                            <span>{isRTL ? 'فتح المشروع' : 'Open project'}</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onOpenEditProjectModal(project)}
                            className="text-xs gap-2 cursor-pointer"
                          >
                            <Edit className="h-3.5 w-3.5" />
                            <span>{t.common.edit}</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onDeleteProject(project)}
                            className="text-xs gap-2 text-destructive focus:text-destructive cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{t.common.delete}</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-[1px] text-secondary-foreground font-medium">
                      {statusLabel(project.status)}
                    </span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono uppercase">
                      {getPriorityLabel(project.priority, isRTL)}
                    </Badge>
                    {project.clientName && (
                      <span className="inline-flex items-center gap-1 rounded bg-secondary/70 px-1.5 py-[1px] text-muted-foreground">
                        <User className="h-2.5 w-2.5" />
                        <span className="truncate max-w-[110px]">{project.clientName}</span>
                      </span>
                    )}
                    {project.liveUrl && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/10 px-1.5 py-[1px] text-emerald-500 font-mono">
                        <Globe className="h-2.5 w-2.5" />
                        Live
                      </span>
                    )}
                    <span className="ms-auto text-muted-foreground/75 font-mono">
                      {formatRelativeTime(project.lastActivityAt, language)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table View */}
          <Card className="hidden md:block">
            <CardContent className="p-0 overflow-x-auto">
              <table className="data-table w-full text-start text-xs">
                <thead>
                  <tr className="text-muted-foreground border-b border-border/40">
                    <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.projects.table.name}</th>
                    <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.projects.table.status}</th>
                    <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.projects.table.priority}</th>
                    <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.projects.table.folderAndApps}</th>
                    <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.projects.table.links}</th>
                    <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.projects.table.lastActivity}</th>
                    <th className="py-2.5 px-4 font-medium text-[11px] w-20"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {filteredProjects.map((project) => (
                    <tr
                      key={project.id}
                      className="hover:bg-secondary/60 cursor-pointer transition-colors group"
                      onClick={() => onSelectProject(project.id)}
                    >
                      <td className="py-2.5 px-4">
                        <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {project.name}
                        </p>
                        {project.description && (
                          <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                            {project.description}
                          </p>
                        )}
                        {project.clientName && <p className="text-[10px] text-muted-foreground mt-0.5">{isRTL ? 'العميل:' : 'Client:'} {project.clientName}</p>}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-[11px]">
                          <span className={`h-2 w-2 rounded-full ${statusColor(project.status)}`} />
                          {statusLabel(project.status)}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge variant="outline" className="text-[10px] font-mono uppercase">
                          {project.priority}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4" onClick={(e) => e.stopPropagation()}>
                        {project.folderPath ? (
                          <OpenInAppMenu folderPath={project.folderPath} variant="compact" />
                        ) : (
                          <span className="text-[10px] text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {project.liveUrl && (
                            <span className="text-[10px] text-emerald-500 flex items-center gap-0.5 font-mono">
                              <Globe className="h-3 w-3" /> Live
                            </span>
                          )}
                          {!project.liveUrl && (
                            <span className="text-[10px] text-muted-foreground">—</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-[10px] text-muted-foreground font-mono">
                        {formatRelativeTime(project.lastActivityAt, language)}
                      </td>
                      <td className="py-2.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenEditProjectModal(project)}
                            aria-label={isRTL ? `تعديل المشروع ${project.name}` : `Edit project ${project.name}`}
                          >
                            <Edit className="h-3.5 w-3.5" />
                            {t.common.edit}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => onDeleteProject(project)}
                            title={t.common.delete}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
