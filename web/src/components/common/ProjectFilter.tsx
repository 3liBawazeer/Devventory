"use client";

import React from 'react';
import { FolderKanban, Layers, Inbox } from 'lucide-react';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, SelectLabel } from '../ui/select';
import { useLanguage } from '../../lib/i18n/LanguageContext';

export type ProjectFilterValue = 'all' | 'general' | `project:${number}`;
export function matchesProjectFilter(projectId: number | null, filter: ProjectFilterValue) {
  if (filter === 'all') return true;
  if (filter === 'general') return projectId === null;
  return projectId === Number(filter.slice('project:'.length));
}

export function projectIdForFilter(filter: ProjectFilterValue): number | null {
  return filter.startsWith('project:') ? Number(filter.slice(8)) : null;
}

export function ProjectFilter({ value, onChange, projects }: {
  value: ProjectFilterValue; onChange: (value: ProjectFilterValue) => void; projects: Map<number, string>;
}) {
  const { isRTL } = useLanguage();
  const label = value === 'all' ? (isRTL ? 'الكل' : 'All') : value === 'general'
    ? (isRTL ? 'عام' : 'General')
    : projects.get(Number(value.slice(8))) || (isRTL ? 'مشروع' : 'Project');
  return <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
    <span className="hidden sm:inline text-xs font-semibold text-foreground shrink-0">{isRTL ? 'عرض حسب المشروع' : 'Show by project'}</span>
    <div className="w-full sm:w-56">
      <Select value={value} onValueChange={(next) => onChange(next as ProjectFilterValue)}>
        <SelectTrigger className="h-8 sm:h-9 text-xs border-primary/40 bg-primary/5 font-semibold" aria-label={isRTL ? 'عرض حسب المشروع' : 'Show by project'}><SelectValue>{label}</SelectValue></SelectTrigger>
        <SelectContent>
          <SelectItem value="all"><span className="flex items-center gap-2"><Layers className="h-4 w-4" />{isRTL ? 'الكل' : 'All'}</span></SelectItem>
          <SelectItem value="general"><span className="flex items-center gap-2"><Inbox className="h-4 w-4" />{isRTL ? 'عام' : 'General'}</span></SelectItem>
          {projects.size > 0 && <SelectGroup><SelectLabel>{isRTL ? 'المشاريع' : 'Projects'}</SelectLabel>
            {[...projects].map(([id, name]) => <SelectItem key={id} value={`project:${id}`}><span className="flex items-center gap-2"><FolderKanban className="h-4 w-4 shrink-0" />{name}</span></SelectItem>)}
          </SelectGroup>}
        </SelectContent>
      </Select>
    </div>
  </div>;
}
