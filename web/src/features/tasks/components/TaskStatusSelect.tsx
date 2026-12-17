"use client";

import React from 'react';
import { TaskStatus } from '@/shared/features/tasks/task.types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { taskStatusLabel, taskStatuses, taskStatusTone } from './TaskStatusHeader';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn } from '@/lib/utils';

export function TaskStatusSelect({ value, onChange, disabled }: { value: TaskStatus; onChange: (status: TaskStatus) => void; disabled?: boolean }) {
  const { isRTL } = useLanguage();
  return <Select value={value} onValueChange={status => onChange(status as TaskStatus)} disabled={disabled}>
    <SelectTrigger className={cn('h-7 w-[130px] border text-[10px] font-semibold shadow-none', taskStatusTone(value))} onClick={event => event.stopPropagation()} aria-label={isRTL ? 'تغيير حالة المهمة' : 'Change task status'}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>{taskStatuses.map(status => <SelectItem key={status} value={status}>{taskStatusLabel(status, isRTL)}</SelectItem>)}</SelectContent>
  </Select>;
}
