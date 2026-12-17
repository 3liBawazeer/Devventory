"use client";

import { appsRepository } from '@/features/apps/data/apps.repository';
import { useEffect, useState } from 'react';

export function useAppNames(projectIds: number[]) {
  const [names, setNames] = useState<Map<number, string>>(new Map());
  const key = [...projectIds].sort((a, b) => a - b).join(',');
  useEffect(() => {
    let active = true;
    setNames(new Map());
    const ids = key ? key.split(',').map(Number) : [];
    Promise.allSettled(ids.map((id) => appsRepository.getAll(id))).then((results) => {
      const next = new Map<number, string>();
      for (const result of results) {
        if (result.status === 'fulfilled' && result.value.success) {
          for (const app of result.value.data || []) next.set(app.id, app.name);
        }
      }
      if (active) setNames(next);
    });
    return () => { active = false; };
  }, [key]);
  return names;
}
