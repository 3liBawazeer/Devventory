import { ServiceRenewalService } from './service-renewal.service';
import { CreateServiceInput, UpdateServiceInput } from '@shared/features/services/service.types';
import { ActivityRepository } from '@main/features/activity/activity.repository';
import { ProjectRepository } from '@main/features/projects/project.repository';
import { ServiceRepository } from './service.repository';

export class ServicesService {
  static getAll(projectId?: number) { return ServiceRepository.getAll(projectId); }

  static async create(input: CreateServiceInput) {
    const service = await ServiceRepository.create(input);
    if (service.projectId !== null) await ProjectRepository.updateLastActivity(service.projectId);
    await ActivityRepository.log(
      'added_service',
      `تمت إضافة خدمة جديدة "${service.serviceName}" ($${service.cost}/${service.billingCycle})`,
      service.projectId,
      'service',
      service.id
    );
    ServiceRenewalService.requestCheck();
    return service;
  }

  static async update(input: UpdateServiceInput) {
    const service = await ServiceRepository.update(input);
    if (service.projectId !== null) await ProjectRepository.updateLastActivity(service.projectId);
    await ActivityRepository.log('updated_service', `تم تعديل الخدمة "${service.serviceName}"`, service.projectId, 'service', service.id);
    ServiceRenewalService.requestCheck();
    return service;
  }

  static async delete(id: number) {
    const service = await ServiceRepository.delete(id);
    if (service) await ActivityRepository.log('deleted_service', `تم حذف الخدمة "${service.serviceName}"`, service.projectId, 'service', service.id);
    ServiceRenewalService.requestCheck();
    return service;
  }
}
