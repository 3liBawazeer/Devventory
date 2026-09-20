import { ProjectRepository } from './project.repository';
import { ActivityRepository } from '@main/features/activity/activity.repository';
import { CreateProjectInput, UpdateProjectInput } from '@shared/features/projects/project.types';

export class ProjectService {
  static async getAllProjects() {
    return await ProjectRepository.getAll();
  }

  static async getProjectDetails(id: number) {
    return await ProjectRepository.getById(id);
  }

  static async getActivities(projectId: number, limit = 30) {
    const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
    return ActivityRepository.getRecent(safeLimit, projectId);
  }

  static async createProject(input: CreateProjectInput) {
    const project = await ProjectRepository.create(input);
    await ActivityRepository.log(
      'created_project',
      `تم إنشاء المشروع الجديد "${project.name}"`,
      project.id,
      'project',
      project.id
    );
    return project;
  }

  static async updateProject(input: UpdateProjectInput) {
    const project = await ProjectRepository.update(input);
    await ActivityRepository.log(
      'updated_project',
      `تم تحديث تفاصيل المشروع "${project.name}"`,
      project.id,
      'project',
      project.id
    );
    return project;
  }

  static async deleteProject(id: number) {
    const existing = await ProjectRepository.getById(id);
    const deleted = await ProjectRepository.delete(id);
    if (existing) {
      await ActivityRepository.log(
        'deleted_project',
        `تم حذف المشروع "${existing.name}"`,
        id,
        'project',
        id
      );
    }
    return deleted;
  }
}
