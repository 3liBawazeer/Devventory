"use client";

import { notesRepository } from '@/features/notes/data/notes.repository';
import { tasksRepository } from '@/features/tasks/data/tasks.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { ProjectFilter, ProjectFilterValue, matchesProjectFilter, projectIdForFilter } from '@/components/common/ProjectFilter';
import { EntityScopeBadge } from '@/components/common/EntityScopeBadge';
import { useAppNames } from '@/hooks/useAppNames';
import { PageHeader, SearchField, FilterTabs, LoadingState, NoResults, LoadError } from '@/components/common/PageLayout';
import React, { useEffect, useState } from 'react';
import { CheckSquare, Plus, Calendar, Trash2, FileText, List, Columns3, Clock3, Hash, SlidersHorizontal, X, Search } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Task, TaskStatus } from '@/shared/features/tasks/task.types';
import { Note } from '@/shared/features/notes/note.types';
import { formatDate, formatRelativeTime } from '@/lib/formatters';
import { EmptyState } from '@/components/common/EmptyState';
import { getPriorityLabel } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TaskBoard } from './components/TaskBoard';
import { TaskStatusHeader, taskStatuses } from './components/TaskStatusHeader';
import { TaskStatusSelect } from './components/TaskStatusSelect';
import { EditTaskModal } from './components/EditTaskModal';
import { DeleteConfirmDialog } from '@/components/common/DeleteConfirmDialog';

interface TasksViewProps {
  onOpenNewTaskModal: (projectId?: number | null) => void;
  onNavigateToProject: (projectId: number) => void;
  onOpenEditNote?: (note: Note) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  onOpenNewTaskModal,
  onNavigateToProject,
  onOpenEditNote,
}) => {
  const { isRTL, dir, t } = useLanguage();
  const [tasksList, setTasksList] = useState<Task[]>([]);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const [notesMap, setNotesMap] = useState<Map<number, Note>>(new Map());
  const appNames = useAppNames([...projectsMap.keys()]);
  const [projectFilter, setProjectFilter] = useState<ProjectFilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<'list' | 'board'>(() => localStorage.getItem('devventory_tasks_view') === 'board' ? 'board' : 'list');
  const [appFilter, setAppFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  useEffect(() => { setAppFilter('all'); }, [projectFilter]);

  const fetchTasksData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [tasksRes, projRes, notesRes] = await Promise.all([
        tasksRepository.getAll(),
        projectsRepository.getAll(),
        notesRepository.getAll(),
      ]);
      if (!tasksRes.success) throw new Error(tasksRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (!projRes.success) throw new Error(projRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (!notesRes.success) throw new Error(notesRes.error || (isRTL ? 'تعذر جلب الملاحظات' : 'Unable to fetch notes'));
      if (tasksRes.success && tasksRes.data) setTasksList(tasksRes.data);
      if (projRes.success && projRes.data) {
        setProjectsMap(new Map<number, string>(projRes.data.map((p: any) => [p.id, p.name] as [number, string])));
      }
      if (notesRes.data) setNotesMap(new Map(notesRes.data.map((note: Note) => [note.id, note])));
    } catch (err: any) {
      setLoadError(err.message || (isRTL ? 'تعذر الاتصال بقاعدة البيانات' : 'Unable to load data'));
      console.error('Failed to fetch tasks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchTasksData(); }, []);

  const handleChangeTaskStatus = async (task: Task, nextStatus: TaskStatus) => {
    if (nextStatus === task.status) return;
    setTasksList((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    try {
      const response = await tasksRepository.update({ id: task.id, status: nextStatus });
      if (!response.success) throw new Error(response.error);
      await fetchTasksData();
    } catch (err: any) {
      console.error('Failed to update task status:', err);
      fetchTasksData();
    }
  };

  const handleDeleteTask = async (id: number) => {
    try { await tasksRepository.delete(id); fetchTasksData(); } catch (err: any) { console.error(err); }
  };

  const filteredTasks = tasksList.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'pending' ? t.status === 'todo' || t.status === 'in_progress' : t.status === statusFilter;
    const matchesApp = appFilter === 'all' || (appFilter === 'none' ? !t.appId : t.appId === Number(appFilter));
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;
    return matchesProjectFilter(t.projectId, projectFilter) && matchesSearch && matchesStatus && matchesApp && matchesPriority;
  });

  const boardTasks = tasksList.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || Boolean(task.description?.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesApp = appFilter === 'all' || (appFilter === 'none' ? !task.appId : task.appId === Number(appFilter));
    const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;
    return matchesProjectFilter(task.projectId, projectFilter) && matchesSearch && matchesApp && matchesPriority;
  });
  const availableAppIds = [...new Set(tasksList.filter(task => matchesProjectFilter(task.projectId, projectFilter) && task.appId).map(task => task.appId as number))];
  const selectedAppId = appFilter !== 'all' && appFilter !== 'none' ? Number(appFilter) : null;
  const boardProjectId = projectIdForFilter(projectFilter) ?? (selectedAppId ? tasksList.find(task => task.appId === selectedAppId)?.projectId ?? null : null);
  const changeView = (next: 'list' | 'board') => { setView(next); localStorage.setItem('devventory_tasks_view', next); };

  const tabs = [
    { id: 'all', label: isRTL ? 'الكل' : 'All' },
    { id: 'pending', label: isRTL ? 'المتبقية' : 'Pending' },
    { id: 'todo', label: isRTL ? 'انتظار' : 'To do' },
    { id: 'in_progress', label: isRTL ? 'قيد التنفيذ' : 'In progress' },
    { id: 'done', label: isRTL ? 'مكتملة' : 'Done' },
    { id: 'cancelled', label: isRTL ? 'ملغاة' : 'Cancelled' },
  ];

  return (
    <div className="page-shell">
      <PageHeader title={isRTL ? 'المهام' : 'Tasks'} description={isRTL ? 'كل المهام عبر المشاريع والتطبيقات، مع توضيح ارتباط كل مهمة.' : 'Tasks across projects and applications, with their scope shown.'} count={tasksList.length}>
        <div className="flex rounded-lg border border-border bg-card p-0.5">
          <Button variant={view === 'list' ? 'secondary' : 'ghost'} size="sm" className="h-8 px-2.5 text-xs" onClick={() => changeView('list')}><List className="h-3.5 w-3.5" /><span className="hidden sm:inline">{isRTL ? 'قائمة' : 'List'}</span></Button>
          <Button variant={view === 'board' ? 'secondary' : 'ghost'} size="sm" className="h-8 px-2.5 text-xs" onClick={() => changeView('board')}><Columns3 className="h-3.5 w-3.5" /><span className="hidden sm:inline">{isRTL ? 'لوحة' : 'Board'}</span></Button>
        </div>
        <Button size="sm" className="h-8 px-2.5 sm:h-9 sm:px-3 text-xs gap-1" onClick={() => onOpenNewTaskModal(projectIdForFilter(projectFilter))}><Plus className="h-3.5 w-3.5" /><span>{isRTL ? 'مهمة' : 'Task'}</span></Button>
      </PageHeader>

      {/* Mobile Compact Bar: Search + Filter Bottom Sheet Trigger */}
      <div className="flex md:hidden items-center gap-2 border-b border-border pb-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
          <Input
            dir="auto"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isRTL ? 'بحث في المهام...' : 'Search tasks...'}
            className="h-8 ps-8 text-xs text-start"
          />
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setMobileFiltersOpen(true)}
          className="h-8 px-2.5 text-xs gap-1.5 shrink-0"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>{isRTL ? 'تصفية' : 'Filter'}</span>
          {(projectFilter !== 'all' || appFilter !== 'all' || priorityFilter !== 'all' || statusFilter !== 'all') && (
            <span className="h-2 w-2 rounded-full bg-primary" />
          )}
        </Button>
      </div>

      {/* Desktop Toolbar */}
      <div className="page-toolbar hidden md:flex">
        <ProjectFilter value={projectFilter} onChange={setProjectFilter} projects={projectsMap} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder={isRTL ? 'بحث...' : 'Search...'} />
        <Select value={appFilter} onValueChange={setAppFilter}><SelectTrigger className="w-[150px] shrink-0"><SelectValue placeholder={isRTL ? 'كل التطبيقات' : 'All apps'} /></SelectTrigger><SelectContent><SelectItem value="all">{isRTL ? 'كل التطبيقات' : 'All apps'}</SelectItem><SelectItem value="none">{isRTL ? 'بدون تطبيق' : 'No app'}</SelectItem>{availableAppIds.map(id => <SelectItem key={id} value={String(id)}>{appNames.get(id) || (isRTL ? 'تطبيق' : 'App')}</SelectItem>)}</SelectContent></Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}><SelectTrigger className="w-[135px] shrink-0"><SelectValue placeholder={isRTL ? 'كل الأولويات' : 'All priorities'} /></SelectTrigger><SelectContent><SelectItem value="all">{isRTL ? 'كل الأولويات' : 'All priorities'}</SelectItem><SelectItem value="low">{getPriorityLabel('low', isRTL)}</SelectItem><SelectItem value="medium">{getPriorityLabel('medium', isRTL)}</SelectItem><SelectItem value="high">{getPriorityLabel('high', isRTL)}</SelectItem><SelectItem value="urgent">{getPriorityLabel('urgent', isRTL)}</SelectItem></SelectContent></Select>
        {view === 'list' && <FilterTabs tabs={tabs} value={statusFilter} onChange={setStatusFilter} />}
      </div>

      {isLoading ? <LoadingState /> : loadError ? <LoadError message={loadError} onRetry={fetchTasksData} /> : view === 'board' ? (
        <TaskBoard tasks={boardTasks} projectId={boardProjectId} appId={boardProjectId !== null ? selectedAppId : null} appNames={appNames} projectNames={projectsMap} noteNames={new Map([...notesMap].map(([id, note]) => [id, note.title]))} onOpenNote={id => { const note = notesMap.get(id); if (note) onOpenEditNote?.(note); }} onChanged={fetchTasksData} />
      ) : filteredTasks.length === 0 && (projectFilter !== 'all' || searchQuery || statusFilter !== 'all' || appFilter !== 'all' || priorityFilter !== 'all') ? <NoResults onReset={() => { setSearchQuery(''); setProjectFilter('all'); setStatusFilter('all'); setAppFilter('all'); setPriorityFilter('all'); }} /> : filteredTasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title={isRTL ? 'لا توجد مهام' : 'No tasks yet'} description={isRTL ? 'أضف مهمة جديدة لتتبع تقدم عملك.' : 'Add a task to track your progress.'} actionLabel={isRTL ? 'إضافة مهمة' : 'Add task'} onAction={() => onOpenNewTaskModal(projectIdForFilter(projectFilter))} />
      ) : (
        <div className="space-y-4">
          {taskStatuses.map(status => {
            const groupTasks = filteredTasks.filter(task => task.status === status);
            if (!groupTasks.length) return null;
            return <Card key={status} className="overflow-hidden">
              <TaskStatusHeader status={status} count={groupTasks.length} />
              <CardContent className="p-0 overflow-x-auto">
                <div className="divide-y divide-border/40">
              {groupTasks.map((task) => {
                const isDone = task.status === 'done';
                const projectName = (task.projectId === null ? (isRTL ? 'عام' : 'General') : projectsMap.get(task.projectId)) || (isRTL ? 'مشروع غير معروف' : 'Unknown project');
                const hasNote = !!task.noteId;
                const linkedNote = task.noteId ? notesMap.get(task.noteId) : null;

                return (
                  <div
                    key={task.id}
                    onClick={() => setEditingTask(task)}
                    className={`flex items-start sm:items-center justify-between gap-2 py-2.5 px-3 sm:px-4 transition-colors group ${
                      isDone ? 'opacity-45' : 'hover:bg-secondary/60'
                    } cursor-pointer`}
                  >
                    <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <TaskStatusSelect value={task.status} onChange={status => void handleChangeTaskStatus(task, status)} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p
                            className={`text-xs font-semibold break-words ${
                              isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                            } ${hasNote ? 'group-hover:text-primary transition-colors' : ''}`}
                          >
                            {task.title}
                          </p>
                          {hasNote && (
                            <button
                              type="button"
                              onClick={event => { event.stopPropagation(); if (linkedNote) onOpenEditNote?.(linkedNote); }}
                              className="inline-flex items-center gap-1 text-[10px] text-amber-500 bg-amber-500/10 px-1.5 py-0.2 rounded font-mono shrink-0"
                              title={isRTL ? 'فتح الملاحظة المرتبطة' : 'Open linked note'}
                            >
                              <FileText className="h-2.5 w-2.5" />
                              <span>{linkedNote?.title || (isRTL ? 'ملاحظة' : 'Note')}</span>
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              task.projectId !== null && onNavigateToProject(task.projectId);
                            }}
                            className={task.projectId === null ? 'text-muted-foreground' : 'text-primary hover:underline cursor-pointer font-medium'}
                          >
                            {projectName}
                          </span>
                          <EntityScopeBadge projectId={task.projectId} appId={task.appId} names={appNames} />
                          {task.description && <span className="truncate max-w-[180px]">• {task.description}</span>}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                          {task.noteId && <span className="inline-flex items-center gap-1"><FileText className="h-3 w-3" />{isRTL ? 'مرتبطة بملاحظة' : 'Linked to note'}</span>}
                          {task.lineNumber != null && <span className="inline-flex items-center gap-1"><Hash className="h-3 w-3" />{isRTL ? `السطر ${task.lineNumber}` : `Line ${task.lineNumber}`}</span>}
                          <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{isRTL ? 'أُنشئت ' : 'Created '}{formatRelativeTime(task.createdAt, isRTL ? 'ar' : 'en')}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {task.dueDate && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-mono">
                          <Calendar className="h-3 w-3" />
                          {formatDate(task.dueDate)}
                        </span>
                      )}
                      <Badge
                        variant={
                          task.priority === 'urgent'
                            ? 'destructive'
                            : task.priority === 'high'
                            ? 'warning'
                            : 'outline'
                        }
                        className="text-[10px] font-sans font-semibold"
                      >
                        {getPriorityLabel(task.priority, isRTL)}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingTask(task);
                        }}
                        className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                );
              })}
                </div>
              </CardContent>
            </Card>;
          })}
        </div>
      )}
      <EditTaskModal task={editingTask} onClose={() => setEditingTask(null)} onSaved={fetchTasksData} />
      <DeleteConfirmDialog
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => { if (deletingTask) void handleDeleteTask(deletingTask.id); }}
        title={isRTL ? 'حذف المهمة؟' : 'Delete task?'}
        description={isRTL ? `سيتم حذف «${deletingTask?.title || ''}» نهائياً.` : `“${deletingTask?.title || ''}” will be permanently deleted.`}
      />

      {/* Mobile Filters Bottom Sheet */}
      {mobileFiltersOpen && (
        <div
          dir={dir}
          className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-[2px]"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="bg-card border-t border-border rounded-t-2xl p-4 space-y-4 shadow-2xl pb-[calc(1rem+env(safe-area-inset-bottom))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
              <span className="text-sm font-bold flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                <span>{isRTL ? 'تصفية المهام' : 'Filter Tasks'}</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <ProjectFilter value={projectFilter} onChange={setProjectFilter} projects={projectsMap} />

              <div className="grid grid-cols-2 gap-2.5">
                <Select dir={dir} value={appFilter} onValueChange={setAppFilter}>
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue placeholder={isRTL ? 'كل التطبيقات' : 'All apps'} />
                  </SelectTrigger>
                  <SelectContent dir={dir}>
                    <SelectItem value="all">{isRTL ? 'كل التطبيقات' : 'All apps'}</SelectItem>
                    <SelectItem value="none">{isRTL ? 'بدون تطبيق' : 'No app'}</SelectItem>
                    {availableAppIds.map((id) => (
                      <SelectItem key={id} value={String(id)}>
                        {appNames.get(id) || (isRTL ? 'تطبيق' : 'App')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select dir={dir} value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue placeholder={isRTL ? 'كل الأولويات' : 'All priorities'} />
                  </SelectTrigger>
                  <SelectContent dir={dir}>
                    <SelectItem value="all">{isRTL ? 'كل الأولويات' : 'All priorities'}</SelectItem>
                    <SelectItem value="low">{getPriorityLabel('low', isRTL)}</SelectItem>
                    <SelectItem value="medium">{getPriorityLabel('medium', isRTL)}</SelectItem>
                    <SelectItem value="high">{getPriorityLabel('high', isRTL)}</SelectItem>
                    <SelectItem value="urgent">{getPriorityLabel('urgent', isRTL)}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {view === 'list' && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    {isRTL ? 'الحالة' : 'Status'}
                  </span>
                  <FilterTabs tabs={tabs} value={statusFilter} onChange={setStatusFilter} />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 h-9 text-xs"
                onClick={() => {
                  setProjectFilter('all');
                  setAppFilter('all');
                  setPriorityFilter('all');
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
              >
                {isRTL ? 'إعادة ضبط' : 'Reset'}
              </Button>
              <Button type="button" className="flex-1 h-9 text-xs" onClick={() => setMobileFiltersOpen(false)}>
                {isRTL ? 'تطبيق' : 'Apply'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
