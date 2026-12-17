"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Zap,
  Send,
  Pin,
  Trash2,
  CheckCircle2,
  Circle,
  FolderKanban,
  Code,
  ArrowUpRight,
  ArrowUpLeft,
  ListPlus,
  Search,
  CheckSquare,
  Edit3,
  X,
  Check,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Flag,
  SlidersHorizontal,
  MoreVertical,
} from 'lucide-react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { quickNotesRepository } from './data/quick-notes.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { appsRepository } from '@/features/apps/data/apps.repository';
import { QuickNote, QuickNotePriority } from '@/shared/features/quick-notes/quick-note.types';
import { Project } from '@/shared/features/projects/project.types';
import { ProjectApp } from '@/shared/features/apps/app.types';
import { ProjectTab } from '@/components/layout/Sidebar';
import { PageHeader } from '@/components/common/PageLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { formatRelativeTime } from '@/lib/formatters';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface QuickNotesViewProps {
  onNavigateToProject: (projectId: number, tab?: ProjectTab, appId?: number | null) => void;
  onRefreshTrigger?: () => void;
}

type StatusFilter = 'open' | 'done' | 'all';
type SortMode = 'manual' | 'priority';

const PRIORITY_WEIGHT: Record<QuickNotePriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

const PRIORITY_META: Record<
  QuickNotePriority,
  { ar: string; en: string; badgeClass: string; dotClass: string }
> = {
  urgent: {
    ar: 'عاجل',
    en: 'Urgent',
    badgeClass: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30',
    dotClass: 'bg-red-500',
  },
  high: {
    ar: 'عالية',
    en: 'High',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    dotClass: 'bg-amber-500',
  },
  medium: {
    ar: 'متوسطة',
    en: 'Medium',
    badgeClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25',
    dotClass: 'bg-sky-500',
  },
  low: {
    ar: 'منخفضة',
    en: 'Low',
    badgeClass: 'bg-secondary text-muted-foreground border-border/60',
    dotClass: 'bg-muted-foreground/60',
  },
};

interface SortableNoteCardProps {
  note: QuickNote;
  index: number;
  totalCount: number;
  canReorder: boolean;
  isRTL: boolean;
  dir: 'rtl' | 'ltr';
  isEditing: boolean;
  editingText: string;
  convertingId: number | null;
  onSetEditingText: (val: string) => void;
  onStartEdit: (note: QuickNote) => void;
  onSaveEdit: (id: number) => void;
  onCancelEdit: () => void;
  onToggleDone: (note: QuickNote) => void;
  onTogglePin: (note: QuickNote) => void;
  onChangePriority: (note: QuickNote, priority: QuickNotePriority) => void;
  onMoveByOffset: (noteId: number, offset: -1 | 1) => void;
  onConvertToTask: (note: QuickNote) => void;
  onDelete: (id: number) => void;
  onNavigateToProject: (projectId: number, tab?: ProjectTab, appId?: number | null) => void;
}

const SortableNoteCard: React.FC<SortableNoteCardProps> = ({
  note,
  index,
  totalCount,
  canReorder,
  isRTL,
  dir,
  isEditing,
  editingText,
  convertingId,
  onSetEditingText,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onToggleDone,
  onTogglePin,
  onChangePriority,
  onMoveByOffset,
  onConvertToTask,
  onDelete,
  onNavigateToProject,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
    disabled: !canReorder || isEditing,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const priorityInfo = PRIORITY_META[note.priority || 'medium'];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group rounded-xl border bg-card/85 px-3 py-2.5 sm:px-4 sm:py-3 transition-all hover:border-border',
        note.isPinned ? 'border-amber-500/40 bg-amber-500/[0.03]' : 'border-border/60',
        note.isDone && 'opacity-65',
        isDragging && 'opacity-80 shadow-lg ring-1 ring-primary/40 z-20 relative'
      )}
    >
      <div className="flex items-start gap-2 sm:gap-2.5">
        {/* Drag Handle (Desktop only; mobile uses ⋮ menu Move Up/Down) */}
        {canReorder && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            title={isRTL ? 'اسحب لإعادة الترتيب' : 'Drag to reorder'}
            className="hidden md:inline-flex mt-1 text-muted-foreground/40 hover:text-muted-foreground cursor-grab active:cursor-grabbing shrink-0 touch-none"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}

        {/* Done Toggle */}
        <button
          type="button"
          onClick={() => onToggleDone(note)}
          title={note.isDone ? (isRTL ? 'إعادة فتح' : 'Reopen') : isRTL ? 'تحديد كمنجزة' : 'Mark done'}
          className="mt-0.5 text-muted-foreground hover:text-primary transition-colors cursor-pointer shrink-0"
        >
          {note.isDone ? (
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-500" />
          ) : (
            <Circle className="h-4.5 w-4.5" />
          )}
        </button>

        {/* Body */}
        <div className="flex-1 min-w-0 space-y-2">
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                dir="auto"
                value={editingText}
                onChange={(e) => onSetEditingText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    onSaveEdit(note.id);
                  } else if (e.key === 'Escape') {
                    onCancelEdit();
                  }
                }}
                rows={2}
                autoFocus
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-start focus:outline-none focus:ring-1 focus:ring-primary resize-none"
              />
              <div className="flex items-center gap-1.5">
                <Button size="sm" className="h-7 text-xs gap-1" onClick={() => onSaveEdit(note.id)}>
                  <Check className="h-3.5 w-3.5" />
                  {isRTL ? 'حفظ' : 'Save'}
                </Button>
                <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={onCancelEdit}>
                  <X className="h-3.5 w-3.5" />
                  {isRTL ? 'إلغاء' : 'Cancel'}
                </Button>
              </div>
            </div>
          ) : (
            <p
              dir="auto"
              onDoubleClick={() => onStartEdit(note)}
              className={cn(
                'text-[13.5px] sm:text-sm font-medium leading-relaxed whitespace-pre-wrap break-words select-text text-start',
                note.isDone && 'line-through text-muted-foreground font-normal'
              )}
            >
              {note.content}
            </p>
          )}

          {/* Meta, Priority & Project Link */}
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] leading-tight">
            {/* Priority Picker */}
            <DropdownMenu dir={dir}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  title={isRTL ? 'تغيير الأولوية' : 'Change priority'}
                  className={cn(
                    'inline-flex items-center gap-1 rounded border px-1.5 py-[1px] text-[10px] font-medium transition-opacity hover:opacity-85 cursor-pointer shrink-0',
                    priorityInfo.badgeClass
                  )}
                >
                  <span className={cn('h-1 w-1 rounded-full shrink-0', priorityInfo.dotClass)} />
                  <span>{isRTL ? priorityInfo.ar : priorityInfo.en}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-32">
                {(['urgent', 'high', 'medium', 'low'] as QuickNotePriority[]).map((p) => {
                  const meta = PRIORITY_META[p];
                  return (
                    <DropdownMenuItem
                      key={p}
                      onClick={() => onChangePriority(note, p)}
                      className="text-xs gap-2 cursor-pointer"
                    >
                      <span className={cn('h-2 w-2 rounded-full shrink-0', meta.dotClass)} />
                      <span>{isRTL ? meta.ar : meta.en}</span>
                      {note.priority === p && <Check className="h-3 w-3 ms-auto text-primary" />}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Project / App Link */}
            {note.projectId && note.projectName ? (
              <button
                type="button"
                onClick={() => onNavigateToProject(note.projectId!, 'tasks', note.appId ?? null)}
                className="inline-flex items-center gap-1 rounded bg-primary/10 hover:bg-primary/20 text-primary px-1.5 py-[1px] text-[10px] font-medium transition-colors cursor-pointer max-w-[200px] sm:max-w-[280px]"
                title={isRTL ? 'اضغط للانتقال إلى المشروع والمهام المرتبطة' : 'Click to open project & linked tasks'}
              >
                <FolderKanban className="h-2.5 w-2.5 shrink-0" />
                <span className="truncate">{note.projectName}</span>
                {note.appName && (
                  <>
                    <span className="opacity-50 shrink-0">/</span>
                    <Code className="h-2.5 w-2.5 shrink-0" />
                    <span className="truncate max-w-[80px]">{note.appName}</span>
                  </>
                )}
                {typeof note.pendingTasksCount === 'number' && note.pendingTasksCount > 0 && (
                  <span className="ms-0.5 inline-flex items-center gap-0.5 rounded bg-background/70 px-1 py-0 text-[9px] font-semibold shrink-0">
                    <CheckSquare className="h-2 w-2" />
                    {note.pendingTasksCount}
                  </span>
                )}
                {isRTL ? (
                  <ArrowUpLeft className="h-2.5 w-2.5 shrink-0 opacity-75" />
                ) : (
                  <ArrowUpRight className="h-2.5 w-2.5 shrink-0 opacity-75" />
                )}
              </button>
            ) : (
              <span className="inline-flex items-center rounded bg-secondary/80 text-muted-foreground px-1.5 py-[1px] text-[10px]">
                {isRTL ? 'نقطة عامة' : 'General'}
              </span>
            )}

            <span className="text-[10px] text-muted-foreground/70 shrink-0">
              {formatRelativeTime(note.createdAt, isRTL ? 'ar' : 'en')}
            </span>
          </div>
        </div>

        {/* Quick Actions: compact ⋮ menu on mobile, hover buttons on desktop */}
        <div className="shrink-0">
          {/* Mobile: single ⋮ DropdownMenu so text gets full width */}
          <div className="md:hidden">
            <DropdownMenu dir={dir}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label={isRTL ? 'خيارات النقطة' : 'Note actions'}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                {!note.isDone && (
                  <DropdownMenuItem onClick={() => onConvertToTask(note)} className="text-xs gap-2 cursor-pointer">
                    <ListPlus className="h-3.5 w-3.5 text-primary" />
                    <span>{isRTL ? 'تحويل إلى مهمة' : 'Convert to task'}</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => onStartEdit(note)} className="text-xs gap-2 cursor-pointer">
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>{isRTL ? 'تعديل' : 'Edit'}</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onTogglePin(note)} className="text-xs gap-2 cursor-pointer">
                  <Pin className={cn('h-3.5 w-3.5', note.isPinned && 'text-amber-500')} />
                  <span>{note.isPinned ? (isRTL ? 'إلغاء التثبيت' : 'Unpin') : isRTL ? 'تثبيت' : 'Pin'}</span>
                </DropdownMenuItem>
                {canReorder && (
                  <>
                    <DropdownMenuItem
                      disabled={index === 0}
                      onClick={() => onMoveByOffset(note.id, -1)}
                      className="text-xs gap-2 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                      <span>{isRTL ? 'تحريك للأعلى' : 'Move up'}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={index === totalCount - 1}
                      onClick={() => onMoveByOffset(note.id, 1)}
                      className="text-xs gap-2 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                      <span>{isRTL ? 'تحريك للأسفل' : 'Move down'}</span>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuItem
                  onClick={() => onDelete(note.id)}
                  className="text-xs gap-2 text-destructive focus:text-destructive cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isRTL ? 'حذف' : 'Delete'}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Desktop: hover actions */}
          <div className="hidden md:flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            {canReorder && (
              <>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMoveByOffset(note.id, -1)}
                  className="h-7 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-30 cursor-pointer disabled:cursor-default"
                  title={isRTL ? 'تحريك للأعلى' : 'Move up'}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={index === totalCount - 1}
                  onClick={() => onMoveByOffset(note.id, 1)}
                  className="h-7 w-6 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary disabled:opacity-30 cursor-pointer disabled:cursor-default"
                  title={isRTL ? 'تحريك للأسفل' : 'Move down'}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            {!note.isDone && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs text-muted-foreground hover:text-primary gap-1"
                disabled={convertingId === note.id}
                onClick={() => onConvertToTask(note)}
                title={isRTL ? 'تحويل إلى مهمة في المشروع' : 'Convert to task'}
              >
                <ListPlus className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isRTL ? 'مهمة' : 'Task'}</span>
              </Button>
            )}
            <button
              type="button"
              onClick={() => onStartEdit(note)}
              className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
              title={isRTL ? 'تعديل' : 'Edit'}
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onTogglePin(note)}
              className={cn(
                'h-7 w-7 rounded-md flex items-center justify-center hover:bg-secondary cursor-pointer',
                note.isPinned ? 'text-amber-500' : 'text-muted-foreground hover:text-foreground'
              )}
              title={note.isPinned ? (isRTL ? 'إلغاء التثبيت' : 'Unpin') : isRTL ? 'تثبيت' : 'Pin'}
            >
              <Pin className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(note.id)}
              className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer"
              title={isRTL ? 'حذف' : 'Delete'}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const QuickNotesView: React.FC<QuickNotesViewProps> = ({
  onNavigateToProject,
  onRefreshTrigger,
}) => {
  const { isRTL, dir } = useLanguage();
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [composerApps, setComposerApps] = useState<ProjectApp[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & sorting
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('open');
  const [filterProjectId, setFilterProjectId] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('manual');
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Composer state
  const [content, setContent] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string>('none');
  const [selectedAppId, setSelectedAppId] = useState<string>('none');
  const [selectedPriority, setSelectedPriority] = useState<QuickNotePriority>('medium');
  const [submitting, setSubmitting] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [convertingId, setConvertingId] = useState<number | null>(null);

  const inputRef = useRef<HTMLTextAreaElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const loadData = async () => {
    setLoading(true);
    try {
      const [notesRes, projectsRes] = await Promise.all([
        quickNotesRepository.getAll(),
        projectsRepository.getAll(),
      ]);
      if (notesRes.success && notesRes.data) {
        setNotes(notesRes.data);
      }
      if (projectsRes.success && projectsRes.data) {
        setProjects(projectsRes.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedProjectId === 'none') {
      setComposerApps([]);
      setSelectedAppId('none');
      return;
    }
    const pId = Number(selectedProjectId);
    appsRepository.getAll(pId).then((res) => {
      if (res.success && res.data) {
        setComposerApps(res.data);
      } else {
        setComposerApps([]);
      }
      setSelectedAppId('none');
    });
  }, [selectedProjectId]);

  const handleCreate = async () => {
    const trimmed = content.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    try {
      const res = await quickNotesRepository.create({
        content: trimmed,
        projectId: selectedProjectId === 'none' ? null : Number(selectedProjectId),
        appId: selectedProjectId !== 'none' && selectedAppId !== 'none' ? Number(selectedAppId) : null,
        priority: selectedPriority,
      });
      if (res.success && res.data) {
        setNotes((prev) => [res.data!, ...prev]);
        setContent('');
        inputRef.current?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleDone = async (note: QuickNote) => {
    const res = await quickNotesRepository.update({
      id: note.id,
      isDone: !note.isDone,
    });
    if (res.success && res.data) {
      setNotes((prev) => prev.map((n) => (n.id === note.id ? res.data! : n)));
    }
  };

  const handleTogglePin = async (note: QuickNote) => {
    const res = await quickNotesRepository.update({
      id: note.id,
      isPinned: !note.isPinned,
    });
    if (res.success && res.data) {
      setNotes((prev) =>
        prev
          .map((n) => (n.id === note.id ? res.data! : n))
          .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || Number(a.isDone) - Number(b.isDone))
      );
    }
  };

  const handleChangePriority = async (note: QuickNote, priority: QuickNotePriority) => {
    if (note.priority === priority) return;
    const res = await quickNotesRepository.update({ id: note.id, priority });
    if (res.success && res.data) {
      setNotes((prev) => prev.map((n) => (n.id === note.id ? res.data! : n)));
    }
  };

  const handleSaveEdit = async (noteId: number) => {
    const trimmed = editingText.trim();
    if (!trimmed) return;
    const res = await quickNotesRepository.update({
      id: noteId,
      content: trimmed,
    });
    if (res.success && res.data) {
      setNotes((prev) => prev.map((n) => (n.id === noteId ? res.data! : n)));
      setEditingId(null);
      setEditingText('');
    }
  };

  const handleDelete = async (noteId: number) => {
    const res = await quickNotesRepository.delete(noteId);
    if (res.success) {
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    }
  };

  const handleConvertToTask = async (note: QuickNote) => {
    if (convertingId === note.id) return;
    setConvertingId(note.id);
    try {
      const res = await quickNotesRepository.convertToTask(note.id);
      if (res.success && res.data) {
        setNotes((prev) => prev.map((n) => (n.id === note.id ? res.data!.note : n)));
        onRefreshTrigger?.();
      }
    } finally {
      setConvertingId(null);
    }
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = notes.filter((n) => {
      if (statusFilter === 'open' && n.isDone) return false;
      if (statusFilter === 'done' && !n.isDone) return false;
      if (filterProjectId === 'general' && n.projectId !== null) return false;
      if (filterProjectId !== 'all' && filterProjectId !== 'general' && n.projectId !== Number(filterProjectId)) {
        return false;
      }
      if (filterPriority !== 'all' && n.priority !== filterPriority) return false;
      if (q) {
        const hay = `${n.content} ${n.projectName || ''} ${n.appName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortMode === 'priority') {
      return [...list].sort((a, b) => {
        if (a.isPinned !== b.isPinned) return Number(b.isPinned) - Number(a.isPinned);
        if (a.isDone !== b.isDone) return Number(a.isDone) - Number(b.isDone);
        return (PRIORITY_WEIGHT[b.priority] || 2) - (PRIORITY_WEIGHT[a.priority] || 2);
      });
    }

    return list;
  }, [notes, statusFilter, filterProjectId, filterPriority, sortMode, searchQuery]);

  // Manual reordering works cleanly when viewing manual sort without search narrowing
  const canReorder = sortMode === 'manual' && !searchQuery.trim() && filterProjectId === 'all' && filterPriority === 'all';

  const persistOrder = async (reorderedSubset: QuickNote[]) => {
    const subsetIds = new Set(reorderedSubset.map((n) => n.id));
    const merged: QuickNote[] = [];
    let idx = 0;
    for (const item of notes) {
      if (subsetIds.has(item.id)) {
        merged.push(reorderedSubset[idx++]);
      } else {
        merged.push(item);
      }
    }
    setNotes(merged);
    await quickNotesRepository.reorder({ orderedIds: merged.map((n) => n.id) });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = filteredNotes.findIndex((n) => n.id === active.id);
    const newIndex = filteredNotes.findIndex((n) => n.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(filteredNotes, oldIndex, newIndex);
    await persistOrder(reordered);
  };

  const handleMoveByOffset = async (noteId: number, offset: -1 | 1) => {
    const index = filteredNotes.findIndex((n) => n.id === noteId);
    const target = index + offset;
    if (index === -1 || target < 0 || target >= filteredNotes.length) return;
    const reordered = arrayMove(filteredNotes, index, target);
    await persistOrder(reordered);
  };

  const openCount = useMemo(() => notes.filter((n) => !n.isDone).length, [notes]);

  return (
    <div dir={dir} className="flex-1 flex flex-col h-full min-h-0 bg-background text-start">
      {/* Header */}
      <div className="px-3.5 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-border/60 shrink-0 space-y-3">
        <PageHeader
          title={isRTL ? 'المفكرة السريعة' : 'Quick Notes'}
          description={
            isRTL
              ? 'اكتب نقاطك وأفكارك في مكان واحد، رتبها حسب الأولوية، واربطها بالمشروع أو التطبيق للانتقال المباشر.'
              : 'Capture quick points in one stream, prioritize and reorder them, and link them to any project or app.'
          }
          count={openCount}
        >
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground bg-secondary/60 px-3 py-1.5 rounded-full">
            <Zap className="h-3.5 w-3.5 text-amber-500" />
            <span>{isRTL ? `${openCount} نقطة مفتوحة` : `${openCount} open`}</span>
          </div>
        </PageHeader>

        {/* Mobile Compact Bar: Status Tabs + Filter Bottom Sheet Trigger */}
        <div className="flex md:hidden items-center justify-between gap-2">
          <div className="inline-flex rounded-lg bg-secondary/60 p-0.5 border border-border/50">
            {([
              { id: 'open' as const, label: isRTL ? 'مفتوحة' : 'Open' },
              { id: 'done' as const, label: isRTL ? 'منجزة' : 'Done' },
              { id: 'all' as const, label: isRTL ? 'الكل' : 'All' },
            ]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
                  statusFilter === tab.id
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setMobileFiltersOpen(true)}
            className="h-8 px-2.5 text-xs gap-1.5"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{isRTL ? 'تصفية وبحث' : 'Filter'}</span>
            {(filterProjectId !== 'all' || filterPriority !== 'all' || sortMode !== 'manual' || searchQuery.trim()) && (
              <span className="h-2 w-2 rounded-full bg-primary" />
            )}
          </Button>
        </div>

        {/* Desktop Filters & Sort */}
        <div className="hidden md:flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-secondary/60 p-0.5 border border-border/50">
            {([
              { id: 'open' as const, label: isRTL ? 'مفتوحة' : 'Open' },
              { id: 'done' as const, label: isRTL ? 'منجزة' : 'Done' },
              { id: 'all' as const, label: isRTL ? 'الكل' : 'All' },
            ]).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  'px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer',
                  statusFilter === tab.id
                    ? 'bg-background text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <Select dir={dir} value={filterProjectId} onValueChange={setFilterProjectId}>
            <SelectTrigger className="h-8 w-full sm:w-40 text-xs">
              <SelectValue placeholder={isRTL ? 'كل المشاريع' : 'All Projects'} />
            </SelectTrigger>
            <SelectContent dir={dir}>
              <SelectItem value="all">{isRTL ? 'كل المشاريع' : 'All Projects'}</SelectItem>
              <SelectItem value="general">{isRTL ? 'عام (بدون مشروع)' : 'General (No Project)'}</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select dir={dir} value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="h-8 w-[calc(50%-0.25rem)] sm:w-32 text-xs">
              <SelectValue placeholder={isRTL ? 'كل الأولويات' : 'All Priorities'} />
            </SelectTrigger>
            <SelectContent dir={dir}>
              <SelectItem value="all">{isRTL ? 'كل الأولويات' : 'All Priorities'}</SelectItem>
              {(['urgent', 'high', 'medium', 'low'] as QuickNotePriority[]).map((p) => (
                <SelectItem key={p} value={p}>
                  {isRTL ? PRIORITY_META[p].ar : PRIORITY_META[p].en}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select dir={dir} value={sortMode} onValueChange={(v) => setSortMode(v as SortMode)}>
            <SelectTrigger className="h-8 w-[calc(50%-0.25rem)] sm:w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent dir={dir}>
              <SelectItem value="manual">{isRTL ? 'الترتيب اليدوي' : 'Manual Order'}</SelectItem>
              <SelectItem value="priority">{isRTL ? 'حسب الأولوية' : 'By Priority'}</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative w-full sm:flex-1 sm:min-w-[160px] sm:max-w-xs">
            <Search className="h-3.5 w-3.5 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
            <Input
              dir="auto"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isRTL ? 'بحث في النقاط...' : 'Search quick notes...'}
              className="h-8 ps-8 text-xs text-start"
            />
          </div>
        </div>
      </div>

      {/* Stream / Feed */}
      <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 py-3 sm:py-4 space-y-2.5">
        {loading ? (
          <div className="text-xs text-muted-foreground py-12 text-center">
            {isRTL ? 'جاري التحميل...' : 'Loading...'}
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <Zap className="h-8 w-8 text-muted-foreground/40 mx-auto" />
            <p className="text-sm font-medium text-muted-foreground">
              {isRTL ? 'لا توجد نقاط هنا بعد' : 'No quick notes here yet'}
            </p>
            <p className="text-xs text-muted-foreground/75">
              {isRTL
                ? 'اكتب أي نقطة أو تعديل في الصندوق بالأسفل واربطها بالمشروع أو التطبيق للرجوع لها لاحقاً.'
                : 'Type a quick note below and optionally link it to a project or app.'}
            </p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={filteredNotes.map((n) => n.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2.5">
                {filteredNotes.map((note, idx) => (
                  <SortableNoteCard
                    key={note.id}
                    note={note}
                    index={idx}
                    totalCount={filteredNotes.length}
                    canReorder={canReorder}
                    isRTL={isRTL}
                    dir={dir}
                    isEditing={editingId === note.id}
                    editingText={editingText}
                    convertingId={convertingId}
                    onSetEditingText={setEditingText}
                    onStartEdit={(n) => {
                      setEditingId(n.id);
                      setEditingText(n.content);
                    }}
                    onSaveEdit={handleSaveEdit}
                    onCancelEdit={() => setEditingId(null)}
                    onToggleDone={handleToggleDone}
                    onTogglePin={handleTogglePin}
                    onChangePriority={handleChangePriority}
                    onMoveByOffset={handleMoveByOffset}
                    onConvertToTask={handleConvertToTask}
                    onDelete={handleDelete}
                    onNavigateToProject={onNavigateToProject}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* WhatsApp-like Compact Bottom Composer */}
      <div className="px-3 sm:px-6 py-2 sm:py-3 border-t border-border/70 bg-card/90 backdrop-blur-xs shrink-0 space-y-1.5 sm:space-y-2">
        {/* Compact Single-Row Link & Priority Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Select dir={dir} value={selectedProjectId} onValueChange={setSelectedProjectId}>
            <SelectTrigger className="h-6 w-auto max-w-[135px] sm:max-w-[190px] px-2 rounded-full text-[11px] bg-background border-border/70 gap-1 shrink-0">
              <FolderKanban className="h-3 w-3 text-muted-foreground shrink-0" />
              <SelectValue placeholder={isRTL ? 'عام' : 'General'} />
            </SelectTrigger>
            <SelectContent dir={dir}>
              <SelectItem value="none">{isRTL ? 'عام' : 'General'}</SelectItem>
              {projects.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {selectedProjectId !== 'none' && composerApps.length > 0 && (
            <Select dir={dir} value={selectedAppId} onValueChange={setSelectedAppId}>
              <SelectTrigger className="h-6 w-auto max-w-[120px] sm:max-w-[165px] px-2 rounded-full text-[11px] bg-background border-border/70 gap-1 shrink-0">
                <Code className="h-3 w-3 text-muted-foreground shrink-0" />
                <SelectValue placeholder={isRTL ? 'التطبيق' : 'App'} />
              </SelectTrigger>
              <SelectContent dir={dir}>
                <SelectItem value="none">{isRTL ? 'كل المشروع' : 'All Project'}</SelectItem>
                {composerApps.map((app) => (
                  <SelectItem key={app.id} value={String(app.id)}>
                    {app.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select
            dir={dir}
            value={selectedPriority}
            onValueChange={(v) => setSelectedPriority(v as QuickNotePriority)}
          >
            <SelectTrigger className="h-6 w-auto px-2 rounded-full text-[11px] bg-background border-border/70 gap-1 ms-auto shrink-0">
              <Flag className="h-2.5 w-2.5 text-muted-foreground shrink-0" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent dir={dir}>
              {(['urgent', 'high', 'medium', 'low'] as QuickNotePriority[]).map((p) => (
                <SelectItem key={p} value={p}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className={cn('h-1.5 w-1.5 rounded-full', PRIORITY_META[p].dotClass)} />
                    {isRTL ? PRIORITY_META[p].ar : PRIORITY_META[p].en}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Chat Input + Compact Send Button */}
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            dir="auto"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleCreate();
              }
            }}
            rows={1}
            placeholder={
              isRTL
                ? 'اكتب نقطة سريعة...'
                : 'Write a quick note...'
            }
            className="flex-1 min-h-[38px] max-h-24 rounded-2xl border border-border bg-background px-3.5 py-2 text-[13px] sm:text-sm text-start placeholder:text-muted-foreground/70 focus:outline-none focus:ring-1 focus:ring-primary resize-none leading-snug"
          />
          <Button
            type="button"
            onClick={handleCreate}
            disabled={!content.trim() || submitting}
            title={isRTL ? 'إرسال' : 'Send'}
            className="h-9 w-9 p-0 rounded-full md:h-9 md:w-auto md:px-4 md:rounded-xl gap-1.5 shrink-0"
          >
            <Send className={cn('h-4 w-4', isRTL && '-scale-x-100')} />
            <span className="hidden md:inline text-xs">{isRTL ? 'إضافة' : 'Add'}</span>
          </Button>
        </div>
      </div>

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
                <span>{isRTL ? 'تصفية وبحث وترتيب' : 'Filter, Search & Sort'}</span>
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
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-muted-foreground absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <Input
                  dir="auto"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isRTL ? 'بحث في النقاط...' : 'Search quick notes...'}
                  className="h-9 ps-9 text-xs text-start"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold text-muted-foreground">
                  {isRTL ? 'المشروع' : 'Project'}
                </label>
                <Select dir={dir} value={filterProjectId} onValueChange={setFilterProjectId}>
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue placeholder={isRTL ? 'كل المشاريع' : 'All Projects'} />
                  </SelectTrigger>
                  <SelectContent dir={dir}>
                    <SelectItem value="all">{isRTL ? 'كل المشاريع' : 'All Projects'}</SelectItem>
                    <SelectItem value="general">{isRTL ? 'عام (بدون مشروع)' : 'General (No Project)'}</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    {isRTL ? 'الأولوية' : 'Priority'}
                  </label>
                  <Select dir={dir} value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="h-9 w-full text-xs">
                      <SelectValue placeholder={isRTL ? 'كل الأولويات' : 'All Priorities'} />
                    </SelectTrigger>
                    <SelectContent dir={dir}>
                      <SelectItem value="all">{isRTL ? 'كل الأولويات' : 'All Priorities'}</SelectItem>
                      {(['urgent', 'high', 'medium', 'low'] as QuickNotePriority[]).map((p) => (
                        <SelectItem key={p} value={p}>
                          {isRTL ? PRIORITY_META[p].ar : PRIORITY_META[p].en}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-muted-foreground">
                    {isRTL ? 'الترتيب' : 'Sort'}
                  </label>
                  <Select dir={dir} value={sortMode} onValueChange={(v) => setSortMode(v as SortMode)}>
                    <SelectTrigger className="h-9 w-full text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent dir={dir}>
                      <SelectItem value="manual">{isRTL ? 'الترتيب اليدوي' : 'Manual Order'}</SelectItem>
                      <SelectItem value="priority">{isRTL ? 'حسب الأولوية' : 'By Priority'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1 h-9 text-xs"
                onClick={() => {
                  setFilterProjectId('all');
                  setFilterPriority('all');
                  setSortMode('manual');
                  setSearchQuery('');
                }}
              >
                {isRTL ? 'إعادة ضبط' : 'Reset'}
              </Button>
              <Button
                type="button"
                className="flex-1 h-9 text-xs"
                onClick={() => setMobileFiltersOpen(false)}
              >
                {isRTL ? 'تطبيق' : 'Apply'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
