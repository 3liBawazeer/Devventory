"use client";

import React from 'react';
import type { ServiceItem } from '@/shared/features/services/service.types';
import { needsRenewal, renewalDaysRemaining } from '@/shared/features/services/service-renewal';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function ServiceRenewalBadge({ service, now = new Date() }: { service: ServiceItem; now?: Date }) {
  const { t } = useLanguage();
  if (!needsRenewal(service, now)) return null;
  const days = renewalDaysRemaining(service.renewalDate, now)!;
  return <Badge variant="outline" className={days < 0 ? 'border-rose-500/40 text-rose-500' : 'border-amber-500/40 text-amber-600 dark:text-amber-400'}>
    {days < 0 ? t.common.daysOverdue.replace('{days}', String(-days)) : days === 0 ? t.common.today : t.common.daysRemaining.replace('{days}', String(days))}
  </Badge>;
}
