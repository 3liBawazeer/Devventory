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
  const label = value === 'all' ? (isRTL ? 'الكل — جميع العناصر' : 'All — every item') : value === 'general'
    ? (isRTL ? 'عام — بدون مشروع' : 'General — no project')
    : projects.get(Number(value.slice(8))) || (isRTL ? 'مشروع' : 'Project');
  return <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
    <span className="text-xs font-semibold text-foreground">{isRTL ? 'عرض حسب المشروع' : 'Show by project'}</span>
    <div className="w-full sm:w-64">
      <Select value={value} onValueChange={(next) => onChange(next as ProjectFilterValue)}>
        <SelectTrigger className="border-primary/40 bg-primary/5 font-semibold" aria-label={isRTL ? 'عرض حسب المشروع' : 'Show by project'}><SelectValue>{label}</SelectValue></SelectTrigger>
        <SelectContent>
          <SelectItem value="all"><span className="flex items-center gap-2"><Layers className="h-4 w-4" />{isRTL ? 'الكل — جميع العناصر' : 'All — every item'}</span></SelectItem>
          <SelectItem value="general"><span className="flex items-center gap-2"><Inbox className="h-4 w-4" />{isRTL ? 'عام — بدون مشروع' : 'General — no project'}</span></SelectItem>
          {projects.size > 0 && <SelectGroup><SelectLabel>{isRTL ? 'المشاريع' : 'Projects'}</SelectLabel>
            {[...projects].map(([id, name]) => <SelectItem key={id} value={`project:${id}`}><span className="flex items-center gap-2"><FolderKanban className="h-4 w-4 shrink-0" />{name}</span></SelectItem>)}
          </SelectGroup>}
        </SelectContent>
      </Select>
    </div>
  </div>;
}
