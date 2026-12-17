"use client";

import { issuesRepository } from '@/features/issues/data/issues.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { ProjectFilter, ProjectFilterValue, matchesProjectFilter, projectIdForFilter } from '@/components/common/ProjectFilter';
import { IssueNoteLinkModal } from '@/features/issues/components/IssueNoteLinkModal';
import { issueStatusLabel, noteTypeLabel, billingCycleLabel, serviceStatusLabel } from '@/lib/entity-labels';
import { EntityScopeBadge } from '@/components/common/EntityScopeBadge';
import { useAppNames } from '@/hooks/useAppNames';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { PageHeader, SearchField, FilterTabs, LoadingState, NoResults, LoadError } from '@/components/common/PageLayout';
import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Search, Trash2, CheckCircle2, FileText, MoreVertical } from 'lucide-react';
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
import { Issue } from '@/shared/features/issues/issue.types';
import { formatRelativeTime } from '@/lib/formatters';
import { EmptyState } from '@/components/common/EmptyState';

interface IssuesViewProps {
  onOpenNewIssueModal: (projectId?: number | null) => void;
  onNavigateToProject: (projectId: number) => void;
}

export const IssuesView: React.FC<IssuesViewProps> = ({ onOpenNewIssueModal, onNavigateToProject }) => {
  const { isRTL, dir, t } = useLanguage();
  const [issuesList, setIssuesList] = useState<Issue[]>([]);
  const [linkingIssue, setLinkingIssue] = useState<Issue | null>(null);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const appNames = useAppNames([...projectsMap.keys()]);
  const [projectFilter, setProjectFilter] = useState<ProjectFilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchIssuesData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [issuesRes, projRes] = await Promise.all([issuesRepository.getAll(), projectsRepository.getAll()]);
      if (!issuesRes.success) throw new Error(issuesRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (!projRes.success) throw new Error(projRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (issuesRes.success && issuesRes.data) setIssuesList(issuesRes.data);
      if (projRes.success && projRes.data) setProjectsMap(new Map<number, string>(projRes.data.map((p: any) => [p.id, p.name] as [number, string])));
    } catch (err: any) {
      setLoadError(err.message || (isRTL ? 'تعذر الاتصال بقاعدة البيانات' : 'Unable to load data')); console.error(err); } finally { setIsLoading(false); }
  };

  useEffect(() => { fetchIssuesData(); }, []);

  const handleResolveIssue = async (issue: Issue) => {
    try { await issuesRepository.update({ id: issue.id, status: issue.status === 'resolved' ? 'open' : 'resolved' }); fetchIssuesData(); } catch (err: any) { console.error(err); }
  };
  const handleDeleteIssue = async (id: number) => {
    try { await issuesRepository.delete(id); fetchIssuesData(); } catch (err: any) { console.error(err); }
  };

  const filteredIssues = issuesList.filter((i) => {
    const matchesSearch = i.title.toLowerCase().includes(searchQuery.toLowerCase()) || (i.description && i.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'open' ? i.status !== 'resolved' && i.status !== 'closed' : i.status === statusFilter;
    return matchesProjectFilter(i.projectId, projectFilter) && matchesSearch && matchesStatus;
  });

  const tabs = [
    { id: 'all', label: isRTL ? 'الكل' : 'All' },
    { id: 'open', label: isRTL ? 'المفتوحة' : 'Open' },
    { id: 'in_progress', label: isRTL ? 'قيد المعالجة' : 'In progress' },
    { id: 'resolved', label: isRTL ? 'المحلولة' : 'Resolved' },
  ];

  return (
    <div className="page-shell">
      <PageHeader title={isRTL ? 'المشاكل' : 'Issues'} description={isRTL ? 'تتبع المشاكل العامة والمشاكل الخاصة بكل تطبيق.' : 'Track project-wide and application issues.'} count={issuesList.length}>
        <Button size="sm" className="h-8 px-2.5 sm:h-9 sm:px-3.5 text-xs gap-1.5" onClick={() => onOpenNewIssueModal(projectIdForFilter(projectFilter))}><Plus className="h-3.5 w-3.5" />{isRTL ? 'تسجيل مشكلة' : 'Report issue'}</Button>
      </PageHeader>
      <div className="page-toolbar">
        <ProjectFilter value={projectFilter} onChange={setProjectFilter} projects={projectsMap} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder={isRTL ? 'بحث...' : 'Search...'} />
        <FilterTabs tabs={tabs} value={statusFilter} onChange={setStatusFilter} />
      </div>

      {isLoading ? <LoadingState /> : loadError ? <LoadError message={loadError} onRetry={fetchIssuesData} /> : filteredIssues.length === 0 && (projectFilter !== 'all' || searchQuery || statusFilter !== 'all') ? <NoResults onReset={() => { setSearchQuery(''); setProjectFilter('all'); setStatusFilter('all'); }} /> : filteredIssues.length === 0 ? (
        <EmptyState icon={AlertTriangle} title={isRTL ? 'لا توجد مشاكل' : 'No issues yet'} description={isRTL ? 'تتبع الأخطاء البرمجية.' : 'Track and resolve technical issues.'} actionLabel={isRTL ? 'تسجيل مشكلة' : 'Report issue'} onAction={() => onOpenNewIssueModal(projectIdForFilter(projectFilter))} />
      ) : (
        <div className="grid grid-cols-1 gap-2.5">
          {filteredIssues.map((issue) => {
            const isResolved = issue.status === 'resolved' || issue.status === 'closed';
            const projectName = (issue.projectId === null ? (isRTL ? 'عام' : 'General') : projectsMap.get(issue.projectId)) || (isRTL ? 'مشروع غير معروف' : 'Unknown project');
            return (
              <Card key={issue.id} className={`transition-colors group ${isResolved ? 'opacity-55' : 'hover:border-primary/40'}`}>
                <CardContent className="p-3 sm:p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 flex items-start gap-2">
                      <span className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${isResolved ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <p className={`text-[13px] sm:text-sm font-semibold break-words leading-snug ${isResolved ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                        {issue.title}
                      </p>
                    </div>

                    <div className="shrink-0">
                      {/* Mobile: single ⋮ Menu */}
                      <div className="md:hidden">
                        <DropdownMenu dir={dir}>
                          <DropdownMenuTrigger asChild>
                            <button
                              type="button"
                              aria-label={isRTL ? 'خيارات المشكلة' : 'Issue actions'}
                              className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-40">
                            <DropdownMenuItem onClick={() => handleResolveIssue(issue)} className="text-xs gap-2 cursor-pointer">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              <span>{isResolved ? (isRTL ? 'إعادة فتح' : 'Reopen') : (isRTL ? 'تحديد كمحلولة' : 'Resolve')}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => setLinkingIssue(issue)} className="text-xs gap-2 cursor-pointer">
                              <FileText className="h-3.5 w-3.5" />
                              <span>{isRTL ? 'ربط بملاحظة' : 'Link to note'}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleDeleteIssue(issue.id)}
                              className="text-xs gap-2 text-destructive focus:text-destructive cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>{isRTL ? 'حذف' : 'Delete'}</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* Desktop: inline actions */}
                      <div className="hidden md:flex items-center gap-1.5">
                        <Button variant="ghost" size="icon" className={`h-7 w-7 ${issue.noteId ? 'text-primary' : 'text-muted-foreground'}`} onClick={() => setLinkingIssue(issue)} title={isRTL ? 'ربط بملاحظة' : 'Link to note'} aria-label={isRTL ? 'ربط بملاحظة' : 'Link to note'}><FileText className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="sm" onClick={() => handleResolveIssue(issue)}
                          className="h-6 px-2 text-[10px] text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30">
                          <CheckCircle2 className="h-3 w-3 me-1" />{isResolved ? 'فتح' : 'حل'}
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteIssue(issue.id)}
                          className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {issue.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {issue.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] leading-tight">
                    <Badge variant={isResolved ? 'success' : 'destructive'} className="text-[10px] px-1.5 py-0">
                      {issueStatusLabel(issue.status, isRTL)}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono">
                      {t.issues.severities[issue.severity]}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => issue.projectId !== null && onNavigateToProject(issue.projectId)}
                      className={issue.projectId === null ? 'text-muted-foreground truncate max-w-[140px]' : 'text-primary hover:underline cursor-pointer font-medium truncate max-w-[140px] sm:max-w-[240px]'}
                    >
                      {projectName}
                    </button>
                    <EntityScopeBadge projectId={issue.projectId} appId={issue.appId} names={appNames} />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      <IssueNoteLinkModal issue={linkingIssue} onClose={() => setLinkingIssue(null)} onSuccess={fetchIssuesData} />
    </div>
  );
};
