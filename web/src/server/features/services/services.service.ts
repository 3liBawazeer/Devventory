import { ServiceRepository } from './service.repository';
import { ActivityRepository } from '@/server/features/activity/activity.repository';
import { ProjectRepository } from '@/server/features/projects/project.repository';
import type { CreateServiceInput, UpdateServiceInput } from '@/shared/features/services/service.types';

export class ServicesService {
  static getAll(userId: number, projectId?: number) {
    return ServiceRepository.getAll(userId, projectId);
  }

  static async create(userId: number, input: CreateServiceInput) {
    const service = await ServiceRepository.create(userId, input);
    if (service.projectId !== null) await ProjectRepository.updateLastActivity(userId, service.projectId);
    await ActivityRepository.log(
      userId,
      'added_service',
      `تمت إضافة خدمة جديدة "${service.serviceName}" ($${service.cost}/${service.billingCycle})`,
      service.projectId,
      'service',
      service.id
    );
    return service;
  }

  static async update(userId: number, input: UpdateServiceInput) {
    const service = await ServiceRepository.update(userId, input);
    if (service.projectId !== null) await ProjectRepository.updateLastActivity(userId, service.projectId);
    await ActivityRepository.log(
      userId,
      'updated_service',
      `تم تعديل الخدمة "${service.serviceName}"`,
      service.projectId,
      'service',
      service.id
    );
    return service;
  }

  static async delete(userId: number, id: number) {
    const service = await ServiceRepository.delete(userId, id);
    if (service) {
      await ActivityRepository.log(
        userId,
        'deleted_service',
        `تم حذف الخدمة "${service.serviceName}"`,
        service.projectId,
        'service',
        service.id
      );
    }
    return service;
  }
}
