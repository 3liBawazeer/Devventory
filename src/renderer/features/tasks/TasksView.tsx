import React, { useEffect, useState } from 'react';
import { CheckSquare, Plus, Search, Calendar, Trash2, Check, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Task, TaskStatus } from '@shared/types/task.types';
import { Note } from '@shared/types/note.types';
import { formatDate } from '../../lib/formatters';
import { EmptyState } from '../../components/common/EmptyState';
import { getPriorityLabel } from '../../lib/utils';
import { useLanguage } from '../../lib/i18n/LanguageContext';

interface TasksViewProps {
  onOpenNewTaskModal: () => void;
  onNavigateToProject: (projectId: number) => void;
  onOpenEditNote?: (note: Note) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  onOpenNewTaskModal,
  onNavigateToProject,
  onOpenEditNote,
}) => {
  const { isRTL } = useLanguage();
  const [tasksList, setTasksList] = useState<Task[]>([]);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  const fetchTasksData = async () => {
    setIsLoading(true);
    try {
      const [tasksRes, projRes] = await Promise.all([
        window.api.tasks.getAll(),
        window.api.projects.getAll(),
      ]);
      if (tasksRes.success && tasksRes.data) setTasksList(tasksRes.data);
      if (projRes.success && projRes.data) {
        setProjectsMap(new Map<number, string>(projRes.data.map((p: any) => [p.id, p.name] as [number, string])));
      }
    } catch (err) {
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
      await window.api.tasks.update({ id: task.id, status: nextStatus });
    } catch (err) {
      console.error('Failed to update task status:', err);
      fetchTasksData();
    }
  };

  const handleDeleteTask = async (id: number) => {
    try { await window.api.tasks.delete(id); fetchTasksData(); } catch (err) { console.error(err); }
  };

  const filteredTasks = tasksList.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'pending' ? t.status !== 'done' : t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const tabs = [
    { id: 'all', label: 'الكل' },
    { id: 'pending', label: 'المتبقية' },
    { id: 'todo', label: 'انتظار' },
    { id: 'in_progress', label: 'قيد التنفيذ' },
    { id: 'done', label: 'مكتملة' },
  ];

  return (
    <div className="p-6 space-y-5 w-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-foreground">المهام</h1>
        <Button onClick={onOpenNewTaskModal} size="sm" className="h-7 px-3 text-[11px] gap-1.5 bg-primary text-white rounded-md">
          <Plus className="h-3 w-3" />
          مهمة جديدة
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-64">
          <Search className="h-3.5 w-3.5 absolute right-2.5 top-[7px] text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="بحث..." className="pr-8 h-7 text-[11px]" />
        </div>
        <div className="flex items-center gap-px bg-secondary p-0.5 rounded-lg">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setStatusFilter(tab.id)}
              className={`px-2.5 py-1 text-[11px] rounded-md font-semibold transition-colors ${
                statusFilter === tab.id ? 'bg-card text-foreground border border-border/60' : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >{tab.label}</button>
          ))}
        </div>
      </div>

      {/* Tasks Card */}
      {filteredTasks.length === 0 ? (
        <EmptyState icon={CheckSquare} title="لا توجد مهام" description="أضف مهمة جديدة لتتبع تقدم عملك." actionLabel="إضافة مهمة" onAction={onOpenNewTaskModal} />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border/40">
              {filteredTasks.map((task) => {
                const isDone = task.status === 'done';
                const projectName = projectsMap.get(task.projectId) || 'عام';
                const hasNote = !!task.noteId;

                const handleTaskClick = async () => {
                  if (hasNote && onOpenEditNote) {
                    try {
                      const res = await window.api.notes.getAll(task.projectId);
                      if (res.success && res.data) {
                        const note = res.data.find((n: Note) => n.id === task.noteId);
                        if (note) onOpenEditNote(note);
                      }
                    } catch (err) {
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
                              onNavigateToProject(task.projectId);
                            }}
                            className="text-primary hover:underline cursor-pointer font-medium"
                          >
                            {projectName}
                          </span>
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
                        className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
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
