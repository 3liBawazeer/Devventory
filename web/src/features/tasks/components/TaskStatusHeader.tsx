"use client";

import React from 'react';
import { TaskStatus } from '@/shared/features/tasks/task.types';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export const taskStatuses: TaskStatus[] = ['todo', 'in_progress', 'done', 'cancelled'];

export function taskStatusLabel(status: TaskStatus, isRTL: boolean) {
  const labels: Record<TaskStatus, [string, string]> = {
    todo: ['قيد الانتظار', 'To do'],
    in_progress: ['قيد التنفيذ', 'In progress'],
    done: ['مكتملة', 'Done'],
    cancelled: ['ملغاة', 'Cancelled'],
  };
  return labels[status][isRTL ? 0 : 1];
}

export function taskStatusTone(status: TaskStatus) {
  return status === 'todo'
    ? 'border-slate-400/25 bg-slate-400/10 text-slate-700 dark:text-slate-200'
    : status === 'in_progress'
      ? 'border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300'
      : status === 'done'
        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
        : 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300';
}

export function TaskStatusHeader({ status, count, className }: { status: TaskStatus; count: number; className?: string }) {
  const { isRTL } = useLanguage();
  return <div className={cn('flex items-center justify-between border-b px-4 py-3', taskStatusTone(status), className)}>
    <div className="flex items-center gap-2.5">
      <span className={cn('h-2.5 w-2.5 rounded-full', status === 'todo' ? 'bg-slate-500' : status === 'in_progress' ? 'bg-blue-500' : status === 'done' ? 'bg-emerald-500' : 'bg-rose-500')} />
      <h3 className="text-sm font-bold">{taskStatusLabel(status, isRTL)}</h3>
    </div>
    <span className="min-w-6 rounded-full bg-background/70 px-2 py-0.5 text-center text-xs font-semibold text-foreground/70">{count}</span>
  </div>;
}
