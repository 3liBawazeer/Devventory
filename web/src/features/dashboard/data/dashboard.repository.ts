import { apiRequest } from '@/lib/api-client';
import type { DashboardData } from '@/shared/features/dashboard/dashboard.types';

export const dashboardRepository = {
  getData: () => apiRequest<DashboardData>('/api/dashboard'),
};
