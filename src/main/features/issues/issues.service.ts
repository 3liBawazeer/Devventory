import { CreateIssueInput, UpdateIssueInput } from '@shared/features/issues/issue.types';
import { ActivityRepository } from '@main/features/activity/activity.repository';
import { ProjectRepository } from '@main/features/projects/project.repository';
import { IssueRepository } from './issue.repository';

export class IssuesService {
  static getAll(projectId?: number) { return IssueRepository.getAll(projectId); }
  static getByNoteId(noteId: number) { return IssueRepository.getByNoteId(noteId); }

  static async create(input: CreateIssueInput) {
    const issue = await IssueRepository.create(input);
    if (issue.projectId !== null) await ProjectRepository.updateLastActivity(issue.projectId);
    await ActivityRepository.log('created_issue', `تم تسجيل مشكلة جديدة "${issue.title}"`, issue.projectId, 'issue', issue.id);
    return issue;
  }

  static async update(input: UpdateIssueInput) {
    const issue = await IssueRepository.update(input);
    if (issue.projectId !== null) await ProjectRepository.updateLastActivity(issue.projectId);
    const resolved = issue.status === 'resolved' || issue.status === 'closed';
    await ActivityRepository.log(
      resolved ? 'resolved_issue' : 'updated_issue',
      resolved ? `تم حل وإغلاق المشكلة "${issue.title}"` : `تم تعديل المشكلة "${issue.title}"`,
      issue.projectId,
      'issue',
      issue.id
    );
    return issue;
  }

  static async delete(id: number) {
    const issue = await IssueRepository.delete(id);
    if (issue) await ActivityRepository.log('deleted_issue', `تم حذف المشكلة "${issue.title}"`, issue.projectId, 'issue', issue.id);
    return issue;
  }
}
