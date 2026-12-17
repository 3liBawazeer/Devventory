"use client";

import React, { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, FileText, GripVertical, Hash, Plus, Trash2, X } from 'lucide-react';
import { Task, TaskStatus } from '@/shared/features/tasks/task.types';
import { tasksRepository } from '../data/tasks.repository';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn, getPriorityLabel } from '@/lib/utils';
import { formatDate } from '@/lib/formatters';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { EditTaskModal } from './EditTaskModal';
import { TaskStatusHeader, taskStatuses } from './TaskStatusHeader';
import { DeleteConfirmDialog } from '@/components/common/DeleteConfirmDialog';

function sortTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => a.position - b.position || a.createdAt.localeCompare(b.createdAt) || a.id - b.id);
}

function taskId(id: number) { return `task-${id}`; }
function columnId(status: TaskStatus) { return `column-${status}`; }

interface TaskBoardProps {
  tasks: Task[];
  projectId?: number | null;
  appId?: number | null;
  appNames: Map<number, string>;
  projectNames?: Map<number, string>;
  noteNames?: Map<number, string>;
  onChanged: () => void | Promise<void>;
  onOpenTask?: (task: Task) => void;
  onOpenNote?: (noteId: number) => void;
}

export function TaskBoard({
  tasks,
  projectId = null,
  appId = null,
  appNames,
  projectNames,
  noteNames,
  onChanged,
  onOpenTask,
  onOpenNote,
}: TaskBoardProps) {
  const { isRTL } = useLanguage();
  const [orderedTasks, setOrderedTasks] = useState<Task[]>(tasks);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [error, setError] = useState('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  useEffect(() => { setOrderedTasks(tasks); }, [tasks]);
  const columns = useMemo(() => new Map(taskStatuses.map(status => [status, sortTasks(orderedTasks.filter(task => task.status === status))])), [orderedTasks]);

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    const dragged = orderedTasks.find(task => taskId(task.id) === active.id);
    setActiveTask(null);
    if (!dragged || !over) return;
    const overData = over.data.current as { type?: string; status?: TaskStatus; taskId?: number } | undefined;
    const toStatus = overData?.status;
    if (!toStatus) return;

    const previous = orderedTasks;
    const sourceColumn = sortTasks(previous.filter(task => task.status === dragged.status && task.id !== dragged.id));
    const targetColumn = dragged.status === toStatus
      ? sourceColumn
      : sortTasks(previous.filter(task => task.status === toStatus && task.id !== dragged.id));
    let insertionIndex = targetColumn.length;
    if (overData.type === 'task' && overData.taskId) {
      const overIndex = targetColumn.findIndex(task => task.id === overData.taskId);
      if (overIndex >= 0) {
        const translated = active.rect.current.translated;
        const placeAfter = translated ? translated.top + translated.height / 2 > over.rect.top + over.rect.height / 2 : false;
        insertionIndex = overIndex + (placeAfter ? 1 : 0);
      }
    }
    const moved = { ...dragged, status: toStatus };
    targetColumn.splice(insertionIndex, 0, moved);
    const positionedTarget = targetColumn.map((task, position) => ({ ...task, position }));
    const positionedSource = sourceColumn.map((task, position) => ({ ...task, position }));
    setOrderedTasks(previous.map(task => {
      if (task.id === dragged.id) return positionedTarget.find(item => item.id === task.id) || moved;
      return positionedTarget.find(item => item.id === task.id) || positionedSource.find(item => item.id === task.id) || task;
    }));
    setError('');

    const movedIndex = positionedTarget.findIndex(task => task.id === dragged.id);
    const beforeTaskId = positionedTarget[movedIndex + 1]?.id ?? null;
    const afterTaskId = beforeTaskId ? null : positionedTarget[movedIndex - 1]?.id ?? null;
    try {
      const response = await tasksRepository.move({ taskId: dragged.id, toStatus, beforeTaskId, afterTaskId });
      if (!response.success) throw new Error(response.error || (isRTL ? 'تعذر حفظ ترتيب المهمة' : 'Could not save task order'));
      await onChanged();
    } catch (reason) {
      setOrderedTasks(previous);
      setError(reason instanceof Error ? reason.message : (isRTL ? 'تعذر حفظ ترتيب المهمة' : 'Could not save task order'));
    }
  };

  return <div className="space-y-3">
    {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive">
      <span>{error}</span><button type="button" aria-label={isRTL ? 'إغلاق' : 'Dismiss'} onClick={() => setError('')}><X className="h-4 w-4" /></button>
    </div>}
    <DndContext
      sensors={sensors}
      onDragStart={({ active }) => setActiveTask(orderedTasks.find(task => taskId(task.id) === active.id) || null)}
      onDragCancel={() => setActiveTask(null)}
      onDragEnd={handleDragEnd}
    >
      <div className="flex min-w-0 gap-4 overflow-x-auto pb-3">
        {taskStatuses.map(status => <TaskBoardColumn
          key={status}
          status={status}
          tasks={columns.get(status) || []}
          appNames={appNames}
          projectNames={projectNames}
          noteNames={noteNames}
          projectId={projectId}
          appId={appId}
          onChanged={onChanged}
          onOpenTask={(task) => { setEditingTask(task); onOpenTask?.(task); }}
          onOpenNote={onOpenNote}
          onDeleteTask={setDeletingTask}
        />)}
      </div>
      <DragOverlay>{activeTask ? <TaskCardContent task={activeTask} appNames={appNames} projectNames={projectNames} overlay /> : null}</DragOverlay>
    </DndContext>
    <EditTaskModal task={editingTask} onClose={() => setEditingTask(null)} onSaved={onChanged} />
    <DeleteConfirmDialog
      isOpen={Boolean(deletingTask)}
      onClose={() => setDeletingTask(null)}
      onConfirm={() => { if (deletingTask) void tasksRepository.delete(deletingTask.id).then(response => { if (response.success) return onChanged(); throw new Error(response.error); }).catch(reason => setError(reason instanceof Error ? reason.message : (isRTL ? 'تعذر حذف المهمة' : 'Could not delete task'))); }}
      title={isRTL ? 'حذف المهمة؟' : 'Delete task?'}
      description={isRTL ? `سيتم حذف «${deletingTask?.title || ''}» نهائياً.` : `“${deletingTask?.title || ''}” will be permanently deleted.`}
    />
  </div>;
}

function TaskBoardColumn({ status, tasks, appNames, projectNames, noteNames, projectId, appId, onChanged, onOpenTask, onOpenNote, onDeleteTask }: {
  status: TaskStatus; tasks: Task[]; appNames: Map<number, string>; projectNames?: Map<number, string>; noteNames?: Map<number, string>;
  projectId: number | null; appId: number | null; onChanged: () => void | Promise<void>; onOpenTask?: (task: Task) => void;
  onOpenNote?: (noteId: number) => void; onDeleteTask: (task: Task) => void;
}) {
  const { isRTL } = useLanguage();
  const { setNodeRef, isOver } = useDroppable({ id: columnId(status), data: { type: 'column', status } });
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const addTask = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const response = await tasksRepository.create({ projectId, appId, title: title.trim(), status, priority: 'medium' });
      if (!response.success) throw new Error(response.error);
      setTitle(''); setAdding(false); await onChanged();
    } catch (error) { alert(error instanceof Error ? error.message : (isRTL ? 'تعذر إضافة المهمة' : 'Could not add task')); }
    finally { setSaving(false); }
  };
  return <section ref={setNodeRef} className={cn(
    'flex max-h-[calc(100vh-260px)] min-h-[360px] w-[300px] min-w-[280px] max-w-[340px] flex-1 flex-col overflow-hidden rounded-xl border bg-card/40 transition-colors',
    isOver && 'border-primary/60 bg-primary/5'
  )}>
    <TaskStatusHeader status={status} count={tasks.length} className="px-3.5" />
    <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
      <SortableContext items={tasks.map(task => taskId(task.id))} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {tasks.map(task => <SortableTaskCard key={task.id} task={task} status={status} appNames={appNames} projectNames={projectNames} noteNames={noteNames} onOpenTask={onOpenTask} onOpenNote={onOpenNote} onDeleteTask={onDeleteTask} />)}
          {!tasks.length && <div className="flex min-h-24 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">{isRTL ? 'لا توجد مهام' : 'No tasks'}</div>}
        </div>
      </SortableContext>
    </div>
    <div className="border-t border-border/70 p-2.5">
      {adding ? <form onSubmit={addTask} className="space-y-2">
        <Input autoFocus value={title} onChange={event => setTitle(event.target.value)} onKeyDown={event => { if (event.key === 'Escape') { setAdding(false); setTitle(''); } }} placeholder={isRTL ? 'عنوان المهمة...' : 'Task title...'} className="h-8 text-xs" />
        <div className="flex gap-2"><Button size="sm" type="submit" disabled={!title.trim() || saving}>{isRTL ? 'إضافة' : 'Add'}</Button><Button size="sm" variant="ghost" type="button" onClick={() => { setAdding(false); setTitle(''); }}>{isRTL ? 'إلغاء' : 'Cancel'}</Button></div>
      </form> : <button type="button" onClick={() => setAdding(true)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground"><Plus className="h-3.5 w-3.5" />{isRTL ? 'إضافة مهمة' : 'Add task'}</button>}
    </div>
  </section>;
}

function SortableTaskCard({ task, status, appNames, projectNames, noteNames, onOpenTask, onOpenNote, onDeleteTask }: { task: Task; status: TaskStatus; appNames: Map<number, string>; projectNames?: Map<number, string>; noteNames?: Map<number, string>; onOpenTask?: (task: Task) => void; onOpenNote?: (noteId: number) => void; onDeleteTask: (task: Task) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: taskId(task.id), data: { type: 'task', taskId: task.id, status } });
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn(isDragging && 'opacity-35')}>
    <TaskCardContent task={task} appNames={appNames} projectNames={projectNames} noteNames={noteNames} onOpenNote={onOpenNote} onDelete={() => onDeleteTask(task)} onClick={() => onOpenTask?.(task)} dragHandle={<button type="button" {...attributes} {...listeners} onClick={event => event.stopPropagation()} className="cursor-grab touch-none rounded p-1 text-muted-foreground opacity-60 hover:bg-accent hover:opacity-100 active:cursor-grabbing" aria-label="Drag task"><GripVertical className="h-3.5 w-3.5" /></button>} />
  </div>;
}

function TaskCardContent({ task, appNames, projectNames, noteNames, dragHandle, onClick, onOpenNote, onDelete, overlay = false }: { task: Task; appNames: Map<number, string>; projectNames?: Map<number, string>; noteNames?: Map<number, string>; dragHandle?: React.ReactNode; onClick?: () => void; onOpenNote?: (noteId: number) => void; onDelete?: () => void; overlay?: boolean }) {
  const { isRTL } = useLanguage();
  const overdue = Boolean(task.dueDate && task.status !== 'done' && task.dueDate < new Date().toISOString().slice(0, 10));
  return <article onClick={onClick} className={cn('rounded-lg border border-border bg-card p-3 shadow-sm', onClick && 'cursor-pointer hover:border-primary/35', overlay && 'w-[300px] rotate-1 shadow-xl')}>
    <div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold leading-5 text-foreground">{task.title}</p><div className="flex items-center gap-0.5">{onDelete && <button type="button" onClick={event => { event.stopPropagation(); onDelete(); }} className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={isRTL ? 'حذف المهمة' : 'Delete task'}><Trash2 className="h-3.5 w-3.5" /></button>}{dragHandle}</div></div>
    {(task.appId || (projectNames && task.projectId)) && <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-muted-foreground">
      {task.appId && <span className="rounded bg-secondary px-1.5 py-0.5">{appNames.get(task.appId) || (isRTL ? 'تطبيق' : 'App')}</span>}
      {projectNames && task.projectId && <span className="truncate rounded bg-secondary px-1.5 py-0.5">{projectNames.get(task.projectId) || (isRTL ? 'مشروع' : 'Project')}</span>}
    </div>}
    {(task.noteId || task.lineNumber != null) && <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
      {task.noteId && <button type="button" onClick={event => { event.stopPropagation(); onOpenNote?.(task.noteId!); }} className="inline-flex items-center gap-1 rounded border border-amber-500/20 bg-amber-500/10 px-1.5 py-0.5 text-amber-600 hover:bg-amber-500/20"><FileText className="h-3 w-3" />{noteNames?.get(task.noteId) || (isRTL ? 'فتح الملاحظة' : 'Open note')}</button>}
      {task.lineNumber != null && <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-muted-foreground"><Hash className="h-3 w-3" />{isRTL ? `السطر ${task.lineNumber}` : `Line ${task.lineNumber}`}</span>}
    </div>}
    <div className="mt-3 flex items-center justify-between gap-2">
      <Badge variant={task.priority === 'urgent' ? 'destructive' : task.priority === 'high' ? 'warning' : 'outline'} className="text-[9px]">{getPriorityLabel(task.priority, isRTL)}</Badge>
      {task.dueDate && <span className={cn('flex items-center gap-1 text-[10px] font-mono text-muted-foreground', overdue && 'font-semibold text-destructive')}><Calendar className="h-3 w-3" />{formatDate(task.dueDate)}</span>}
    </div>
  </article>;
}
