import { CreateAppInput, UpdateAppInput } from '@shared/features/apps/app.types';
import { ActivityRepository } from '@main/features/activity/activity.repository';
import { ProjectRepository } from '@main/features/projects/project.repository';
import { AppsRepository } from './apps.repository';

export class AppsService {
  static getAll(projectId: number) { return AppsRepository.getAll(projectId); }
  static getById(id: number) { return AppsRepository.getById(id); }

  static async create(input: CreateAppInput) {
    const app = await AppsRepository.create(input);
    await ProjectRepository.updateLastActivity(app.projectId);
    await ActivityRepository.log('added_app', `تمت إضافة تطبيق جديد "${app.name}" للمشروع`, app.projectId, 'app', app.id);
    return app;
  }

  static async update(input: UpdateAppInput) {
    const app = await AppsRepository.update(input);
    if (app) {
      await ProjectRepository.updateLastActivity(app.projectId);
      await ActivityRepository.log('updated_app', `تم تعديل التطبيق "${app.name}"`, app.projectId, 'app', app.id);
    }
    return app;
  }

  static async delete(id: number) {
    const existing = await AppsRepository.getById(id);
    const deleted = await AppsRepository.delete(id);
    if (deleted && existing) {
      await ActivityRepository.log('deleted_app', `تم حذف التطبيق "${existing.name}"`, existing.projectId, 'app', existing.id);
    }
    return deleted;
  }
}
