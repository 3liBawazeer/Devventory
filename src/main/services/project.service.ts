import { ProjectRepository } from '../repositories/project.repo';
import { ActivityRepository } from '../repositories/activity.repo';
import { CreateProjectInput, UpdateProjectInput } from '@shared/types/project.types';

export class ProjectService {
  static async getAllProjects() {
    return await ProjectRepository.getAll();
  }

  static async getProjectDetails(id: number) {
    return await ProjectRepository.getById(id);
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
