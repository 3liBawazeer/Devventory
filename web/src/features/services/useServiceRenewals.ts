"use client";

import { useEffect, useState } from 'react';
import type { ServiceItem } from '@/shared/features/services/service.types';
import { needsRenewal } from '@/shared/features/services/service-renewal';
import { servicesRepository, SERVICES_CHANGED_EVENT } from './data/services.repository';

export function useServiceRenewalCount(refreshTrigger = 0) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const result = await servicesRepository.getAll();
        if (active && result.success) setCount((result.data || []).filter((service: ServiceItem) => needsRenewal(service)).length);
      } catch (error) { console.error('Failed to load renewal count:', error); }
    };
    void refresh();
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener(SERVICES_CHANGED_EVENT, refresh);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener(SERVICES_CHANGED_EVENT, refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [refreshTrigger]);
  return count;
}

export function useRenewalClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return now;
}
