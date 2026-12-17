import { apiRequest } from '@/lib/api-client';
import type { CreateServiceInput, ServiceItem, UpdateServiceInput } from '@/shared/features/services/service.types';

export const SERVICES_CHANGED_EVENT = 'services-changed';

async function notifyChange<T extends { success: boolean }>(request: Promise<T>): Promise<T> {
  const result = await request;
  if (result.success && typeof window !== 'undefined') {
    window.dispatchEvent(new Event(SERVICES_CHANGED_EVENT));
  }
  return result;
}

export const servicesRepository = {
  getAll: (projectId?: number) =>
    apiRequest<ServiceItem[]>(`/api/services${projectId ? `?projectId=${projectId}` : ''}`),
  create: (input: CreateServiceInput) =>
    notifyChange(
      apiRequest<ServiceItem>('/api/services', {
        method: 'POST',
        body: JSON.stringify(input),
      })
    ),
  update: (input: UpdateServiceInput) =>
    notifyChange(
      apiRequest<ServiceItem>(`/api/services/${input.id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      })
    ),
  delete: (id: number) =>
    notifyChange(
      apiRequest<ServiceItem>(`/api/services/${id}`, {
        method: 'DELETE',
      })
    ),
};
