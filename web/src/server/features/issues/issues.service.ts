import { IssueRepository } from './issue.repository';
import { ActivityRepository } from '@/server/features/activity/activity.repository';
import { ProjectRepository } from '@/server/features/projects/project.repository';
import type { CreateIssueInput, UpdateIssueInput } from '@/shared/features/issues/issue.types';

export class IssuesService {
  static getAll(userId: number, projectId?: number) {
    return IssueRepository.getAll(userId, projectId);
  }

  static getByNoteId(userId: number, noteId: number) {
    return IssueRepository.getByNoteId(userId, noteId);
  }

  static async create(userId: number, input: CreateIssueInput) {
    const issue = await IssueRepository.create(userId, input);
    if (issue.projectId !== null) await ProjectRepository.updateLastActivity(userId, issue.projectId);
    await ActivityRepository.log(
      userId,
      'created_issue',
      `تم تسجيل مشكلة جديدة "${issue.title}"`,
      issue.projectId,
      'issue',
      issue.id
    );
    return issue;
  }

  static async update(userId: number, input: UpdateIssueInput) {
    const issue = await IssueRepository.update(userId, input);
    if (issue.projectId !== null) await ProjectRepository.updateLastActivity(userId, issue.projectId);
    const resolved = issue.status === 'resolved' || issue.status === 'closed';
    await ActivityRepository.log(
      userId,
      resolved ? 'resolved_issue' : 'updated_issue',
      resolved ? `تم حل وإغلاق المشكلة "${issue.title}"` : `تم تعديل المشكلة "${issue.title}"`,
      issue.projectId,
      'issue',
      issue.id
    );
    return issue;
  }

  static async delete(userId: number, id: number) {
    const issue = await IssueRepository.delete(userId, id);
    if (issue) {
      await ActivityRepository.log(
        userId,
        'deleted_issue',
        `تم حذف المشكلة "${issue.title}"`,
        issue.projectId,
        'issue',
        issue.id
      );
    }
    return issue;
  }
}
