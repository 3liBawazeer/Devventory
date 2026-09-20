import { CreateServiceInput, UpdateServiceInput } from '@shared/features/services/service.types';

export const servicesRepository = {
  getAll: (projectId?: number) => window.api.services.getAll(projectId),
  create: (input: CreateServiceInput) => window.api.services.create(input),
  update: (input: UpdateServiceInput) => window.api.services.update(input),
  delete: (id: number) => window.api.services.delete(id),
};
