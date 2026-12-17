"use client";

import React from 'react';
import { Code, FolderKanban } from 'lucide-react';
import { Badge } from '../ui/badge';
import { useLanguage } from '../../lib/i18n/LanguageContext';

export function EntityScopeBadge({ projectId, appId, appIds, names }: { projectId?: number | null; appId?: number | null; appIds?: number[]; names: Map<number, string> }) {
  const { isRTL } = useLanguage();
  const ids = [...new Set([...(appIds || []), ...(appId ? [appId] : [])])];
  const label = ids.length ? ids.map((id) => names.get(id) || (isRTL ? 'تطبيق' : 'Application')).join('، ') : (projectId === null ? (isRTL ? 'عام' : 'General') : (isRTL ? 'للمشروع' : 'Project'));
  const Icon = ids.length ? Code : FolderKanban;
  return <Badge variant={ids.length ? 'default' : 'secondary'} className="gap-1.5 max-w-full text-[11px]" title={label}><Icon className="h-3 w-3 shrink-0" /><span className="truncate">{label}</span></Badge>;
}
