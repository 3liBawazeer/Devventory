"use client";

import { appsRepository } from '@/features/apps/data/apps.repository';
import React, { useEffect, useState } from 'react';
import { ProjectApp } from '@/shared/features/apps/app.types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useLanguage } from '../../lib/i18n/LanguageContext';

export function AppScopeSelect({ projectId, value, onChange }: {
  projectId?: number | null; value?: number | null; onChange: (value: number | null) => void;
}) {
  const { isRTL } = useLanguage();
  const [apps, setApps] = useState<ProjectApp[]>([]);
  useEffect(() => {
    let active = true;
    setApps([]);
    if (projectId) appsRepository.getAll(projectId).then((res) => {
      if (active && res.success) setApps(res.data || []);
    });
    return () => { active = false; };
  }, [projectId]);
  return <Select value={value ? String(value) : 'general'} onValueChange={(next) => onChange(next === 'general' ? null : Number(next))}>
    <SelectTrigger aria-label={isRTL ? 'نوع الارتباط' : 'Association'}><SelectValue placeholder={isRTL ? 'اختر نوع الارتباط' : 'Choose scope'} /></SelectTrigger>
    <SelectContent>
      <SelectItem value="general">{isRTL ? 'عامة للمشروع' : 'Project-wide'}</SelectItem>
      {value && !apps.some((app) => app.id === value) && <SelectItem value={String(value)}>{isRTL ? 'التطبيق المرتبط' : 'Linked application'}</SelectItem>}
      {apps.map((app) => <SelectItem key={app.id} value={String(app.id)}>{app.name}</SelectItem>)}
    </SelectContent>
  </Select>;
}
