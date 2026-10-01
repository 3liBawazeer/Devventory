import { CreateServiceInput, UpdateServiceInput } from '@shared/features/services/service.types';

export const SERVICES_CHANGED_EVENT = 'services-changed';

async function notifyChange<T extends { success: boolean }>(request: Promise<T>): Promise<T> {
  const result = await request;
  if (result.success) window.dispatchEvent(new Event(SERVICES_CHANGED_EVENT));
  return result;
}

export const servicesRepository = {
  getAll: (projectId?: number) => window.api.services.getAll(projectId),
  create: (input: CreateServiceInput) => notifyChange(window.api.services.create(input)),
  update: (input: UpdateServiceInput) => notifyChange(window.api.services.update(input)),
  delete: (id: number) => notifyChange(window.api.services.delete(id)),
};
