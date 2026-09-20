import { CreateIssueInput, UpdateIssueInput } from '@shared/features/issues/issue.types';

export const issuesRepository = {
  getAll: (projectId?: number) => window.api.issues.getAll(projectId),
  getByNoteId: (noteId: number) => window.api.issues.getByNoteId(noteId),
  create: (input: CreateIssueInput) => window.api.issues.create(input),
  update: (input: UpdateIssueInput) => window.api.issues.update(input),
  delete: (id: number) => window.api.issues.delete(id),
};
