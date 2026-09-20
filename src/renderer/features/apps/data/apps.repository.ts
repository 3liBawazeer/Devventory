import { CreateAppInput, UpdateAppInput } from '@shared/features/apps/app.types';

export const appsRepository = {
  getAll: (projectId: number) => window.api.apps.getAll(projectId),
  getById: (id: number) => window.api.apps.getById(id),
  create: (input: CreateAppInput) => window.api.apps.create(input),
  update: (input: UpdateAppInput) => window.api.apps.update(input),
  delete: (id: number) => window.api.apps.delete(id),
};
