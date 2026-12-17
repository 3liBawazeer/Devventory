import { AppsRepository } from './apps.repository';
import { ActivityRepository } from '@/server/features/activity/activity.repository';
import { ProjectRepository } from '@/server/features/projects/project.repository';
import type { CreateAppInput, UpdateAppInput } from '@/shared/features/apps/app.types';

export class AppsService {
  static getAll(userId: number, projectId: number) {
    return AppsRepository.getAll(userId, projectId);
  }

  static getById(userId: number, id: number) {
    return AppsRepository.getById(userId, id);
  }

  static async create(userId: number, input: CreateAppInput) {
    const app = await AppsRepository.create(userId, input);
    await ProjectRepository.updateLastActivity(userId, app.projectId);
    await ActivityRepository.log(
      userId,
      'added_app',
      `تمت إضافة تطبيق جديد "${app.name}" للمشروع`,
      app.projectId,
      'app',
      app.id
    );
    return app;
  }

  static async update(userId: number, input: UpdateAppInput) {
    const app = await AppsRepository.update(userId, input);
    if (app) {
      await ProjectRepository.updateLastActivity(userId, app.projectId);
      await ActivityRepository.log(
        userId,
        'updated_app',
        `تم تعديل التطبيق "${app.name}"`,
        app.projectId,
        'app',
        app.id
      );
    }
    return app;
  }

  static async delete(userId: number, id: number) {
    const existing = await AppsRepository.getById(userId, id);
    const deleted = await AppsRepository.delete(userId, id);
    if (deleted && existing) {
      await ActivityRepository.log(
        userId,
        'deleted_app',
        `تم حذف التطبيق "${existing.name}"`,
        existing.projectId,
        'app',
        existing.id
      );
    }
    return deleted;
  }
}
