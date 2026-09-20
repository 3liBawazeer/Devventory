import { notesRepository } from '@/features/notes/data/notes.repository';
import { tasksRepository } from '@/features/tasks/data/tasks.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { ProjectFilter, ProjectFilterValue, matchesProjectFilter, projectIdForFilter } from '@/components/common/ProjectFilter';
import { EntityScopeBadge } from '@/components/common/EntityScopeBadge';
import { useAppNames } from '../../hooks/useAppNames';
import { PageHeader, SearchField, FilterTabs, LoadingState, NoResults, LoadError } from '../../components/common/PageLayout';
import React, { useEffect, useState } from 'react';
import { CheckSquare, Plus, Search, Calendar, Trash2, Check, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Task, TaskStatus } from '@shared/features/tasks/task.types';
import { Note } from '@shared/features/notes/note.types';
import { formatDate } from '../../lib/formatters';
import { EmptyState } from '../../components/common/EmptyState';
import { getPriorityLabel } from '../../lib/utils';
import { useLanguage } from '../../lib/i18n/LanguageContext';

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
  const { isRTL, t } = useLanguage();
  const [tasksList, setTasksList] = useState<Task[]>([]);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const appNames = useAppNames([...projectsMap.keys()]);
  const [projectFilter, setProjectFilter] = useState<ProjectFilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchTasksData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [tasksRes, projRes] = await Promise.all([
        tasksRepository.getAll(),
        projectsRepository.getAll(),
      ]);
      if (!tasksRes.success) throw new Error(tasksRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (!projRes.success) throw new Error(projRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (tasksRes.success && tasksRes.data) setTasksList(tasksRes.data);
      if (projRes.success && projRes.data) {
        setProjectsMap(new Map<number, string>(projRes.data.map((p: any) => [p.id, p.name] as [number, string])));
      }
    } catch (err: any) {
      setLoadError(err.message || (isRTL ? 'تعذر الاتصال بقاعدة البيانات' : 'Unable to load data'));
      console.error('Failed to fetch tasks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchTasksData(); }, []);

  const handleToggleTaskStatus = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';
    setTasksList((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    try {
      await tasksRepository.update({ id: task.id, status: nextStatus });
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
    const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'pending' ? t.status !== 'done' : t.status === statusFilter;
    return matchesProjectFilter(t.projectId, projectFilter) && matchesSearch && matchesStatus;
  });

  const tabs = [
    { id: 'all', label: isRTL ? 'الكل' : 'All' },
    { id: 'pending', label: isRTL ? 'المتبقية' : 'Pending' },
    { id: 'todo', label: isRTL ? 'انتظار' : 'To do' },
    { id: 'in_progress', label: isRTL ? 'قيد التنفيذ' : 'In progress' },
    { id: 'done', label: isRTL ? 'مكتملة' : 'Done' },
  ];

  return (
    <div className="page-shell">
      <PageHeader title={isRTL ? 'المهام' : 'Tasks'} description={isRTL ? 'كل المهام عبر المشاريع والتطبيقات، مع توضيح ارتباط كل مهمة.' : 'Tasks across projects and applications, with their scope shown.'} count={tasksList.length}>
        <Button onClick={() => onOpenNewTaskModal(projectIdForFilter(projectFilter))}><Plus className="h-4 w-4" />{isRTL ? 'مهمة جديدة' : 'New task'}</Button>
      </PageHeader>
      <div className="page-toolbar">
        <ProjectFilter value={projectFilter} onChange={setProjectFilter} projects={projectsMap} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder={isRTL ? 'بحث...' : 'Search...'} />
        <FilterTabs tabs={tabs} value={statusFilter} onChange={setStatusFilter} />
      </div>

      {isLoading ? <LoadingState /> : loadError ? <LoadError message={loadError} onRetry={fetchTasksData} /> : filteredTasks.length === 0 && (projectFilter !== 'all' || searchQuery || statusFilter !== 'all') ? <NoResults onReset={() => { setSearchQuery(''); setProjectFilter('all'); setStatusFilter('all'); }} /> : filteredTasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title={isRTL ? 'لا توجد مهام' : 'No tasks yet'} description={isRTL ? 'أضف مهمة جديدة لتتبع تقدم عملك.' : 'Add a task to track your progress.'} actionLabel={isRTL ? 'إضافة مهمة' : 'Add task'} onAction={() => onOpenNewTaskModal(projectIdForFilter(projectFilter))} />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <div className="divide-y divide-border/40">
              {filteredTasks.map((task) => {
                const isDone = task.status === 'done';
                const projectName = (task.projectId === null ? (isRTL ? 'عام' : 'General') : projectsMap.get(task.projectId)) || (isRTL ? 'مشروع غير معروف' : 'Unknown project');
                const hasNote = !!task.noteId;

                const handleTaskClick = async () => {
                  if (hasNote && onOpenEditNote) {
                    try {
                      const res = await notesRepository.getAll(task.projectId ?? undefined);
                      if (res.success && res.data) {
                        const note = res.data.find((n: Note) => n.id === task.noteId);
                        if (note) onOpenEditNote(note);
                      }
                    } catch (err: any) {
                      console.error(err);
                    }
                  }
                };

                return (
                  <div
                    key={task.id}
                    onClick={handleTaskClick}
                    className={`flex items-center justify-between py-2.5 px-4 transition-colors group ${
                      isDone ? 'opacity-45' : 'hover:bg-secondary/60'
                    } ${hasNote ? 'cursor-pointer' : ''}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleToggleTaskStatus(task);
                        }}
                        className={`h-[18px] w-[18px] shrink-0 rounded-[5px] border flex items-center justify-center transition-colors ${
                          isDone ? 'bg-primary border-primary text-white' : 'border-border hover:border-primary'
                        }`}
                      >
                        {isDone && <Check className="h-3 w-3" />}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p
                            className={`text-xs font-semibold truncate ${
                              isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                            } ${hasNote ? 'group-hover:text-primary transition-colors' : ''}`}
                          >
                            {task.title}
                          </p>
                          {hasNote && (
                            <span
                              className="inline-flex items-center gap-1 text-[10px] text-amber-500 bg-amber-500/10 px-1.5 py-0.2 rounded font-mono shrink-0"
                              title="مهمة مرتبطة بملاحظة (انقر لفتح الملاحظة)"
                            >
                              <FileText className="h-2.5 w-2.5" />
                              <span>ملاحظة</span>
                            </span>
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
                          handleDeleteTask(task.id);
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
        </Card>
      )}
    </div>
  );
};
