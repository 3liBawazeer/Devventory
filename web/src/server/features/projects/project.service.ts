import { ProjectRepository } from './project.repository';
import { ActivityRepository } from '@/server/features/activity/activity.repository';
import type { CreateProjectInput, UpdateProjectInput } from '@/shared/features/projects/project.types';

export class ProjectService {
  static getAllProjects(userId: number) {
    return ProjectRepository.getAll(userId);
  }

  static getProjectDetails(userId: number, id: number) {
    return ProjectRepository.getById(userId, id);
  }

  static getActivities(userId: number, projectId: number, limit = 30) {
    const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
    return ActivityRepository.getRecent(userId, safeLimit, projectId);
  }

  static async createProject(userId: number, input: CreateProjectInput) {
    const project = await ProjectRepository.create(userId, input);
    await ActivityRepository.log(
      userId,
      'created_project',
      `تم إنشاء المشروع الجديد "${project.name}"`,
      project.id,
      'project',
      project.id
    );
    return project;
  }

  static async updateProject(userId: number, input: UpdateProjectInput) {
    const project = await ProjectRepository.update(userId, input);
    await ActivityRepository.log(
      userId,
      'updated_project',
      `تم تحديث تفاصيل المشروع "${project.name}"`,
      project.id,
      'project',
      project.id
    );
    return project;
  }

  static async deleteProject(userId: number, id: number) {
    const existing = await ProjectRepository.getById(userId, id);
    const deleted = await ProjectRepository.delete(userId, id);
    if (existing && deleted) {
      await ActivityRepository.log(
        userId,
        'deleted_project',
        `تم حذف المشروع "${existing.name}"`,
        null,
        'project',
        id
      );
    }
    return deleted;
  }
}
