import { CreateProjectInput, UpdateProjectInput } from '@shared/features/projects/project.types';

export const projectsRepository = {
  getAll: () => window.api.projects.getAll(),
  getById: (id: number) => window.api.projects.getById(id),
  getActivities: (projectId: number, limit = 30) => window.api.projects.getActivities(projectId, limit),
  create: (input: CreateProjectInput) => window.api.projects.create(input),
  update: (input: UpdateProjectInput) => window.api.projects.update(input),
  delete: (id: number) => window.api.projects.delete(id),
};
