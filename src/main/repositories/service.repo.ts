import { getDb } from '../database/client';
import { servicesList, projects } from '../database/schema';
import { CreateServiceInput, UpdateServiceInput } from '@shared/types/service.types';
import { eq, desc } from 'drizzle-orm';

export class ServiceRepository {
  static async getAll(projectId?: number) {
    const db = getDb();
    if (projectId) {
      return await db
        .select()
        .from(servicesList)
        .where(eq(servicesList.projectId, projectId))
        .orderBy(desc(servicesList.createdAt));
    }
    return await db.select().from(servicesList).orderBy(desc(servicesList.createdAt));
  }

  static async getById(id: number) {
    const db = getDb();
    const [service] = await db.select().from(servicesList).where(eq(servicesList.id, id));
    return service || null;
  }

  static async create(input: CreateServiceInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const [inserted] = await db
      .insert(servicesList)
      .values({
        projectId: input.projectId,
        serviceName: input.serviceName,
        provider: input.provider,
        emailAccount: input.emailAccount,
        planName: input.planName,
        cost: input.cost,
        currency: input.currency || 'USD',
        billingCycle: input.billingCycle || 'monthly',
        renewalDate: input.renewalDate,
        dashboardUrl: input.dashboardUrl,
        localFolderPath: input.localFolderPath,
        notes: input.notes,
        status: input.status || 'active',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return inserted;
  }

  static async update(input: UpdateServiceInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const [updated] = await db
      .update(servicesList)
      .set({
        serviceName: input.serviceName,
        provider: input.provider,
        emailAccount: input.emailAccount,
        planName: input.planName,
        cost: input.cost,
        currency: input.currency,
        billingCycle: input.billingCycle,
        renewalDate: input.renewalDate,
        dashboardUrl: input.dashboardUrl,
        localFolderPath: input.localFolderPath,
        notes: input.notes,
        status: input.status,
        updatedAt: now,
      })
      .where(eq(servicesList.id, input.id))
      .returning();

    return updated;
  }

  static async delete(id: number) {
    const db = getDb();
    const [deleted] = await db.delete(servicesList).where(eq(servicesList.id, id)).returning();
    return deleted;
  }

  static async getUpcomingRenewals(withinDays = 14) {
    const db = getDb();
    const services = await db.select().from(servicesList).where(eq(servicesList.status, 'active'));
    const allProjects = await db.select().from(projects);
    const projectMap = new Map(allProjects.map((p) => [p.id, p.name]));

    const today = new Date();
    const targetDate = new Date();
    targetDate.setDate(today.getDate() + withinDays);

    const upcoming = [];
    for (const service of services) {
      if (!service.renewalDate) continue;
      const renewal = new Date(service.renewalDate);
      if (renewal >= today && renewal <= targetDate) {
        const diffTime = renewal.getTime() - today.getTime();
        const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        upcoming.push({
          serviceId: service.id,
          projectId: service.projectId,
          projectName: projectMap.get(service.projectId) || 'مشروع غير معروف',
          serviceName: service.serviceName,
          provider: service.provider,
          cost: service.cost,
          currency: service.currency,
          renewalDate: service.renewalDate,
          daysRemaining,
        });
      }
    }

    return upcoming.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }

  static async calculateExpenses() {
    const db = getDb();
    const activeServices = await db
      .select()
      .from(servicesList)
      .where(eq(servicesList.status, 'active'));

    let monthly = 0;
    let yearly = 0;

    for (const s of activeServices) {
      if (s.billingCycle === 'monthly') {
        monthly += s.cost;
        yearly += s.cost * 12;
      } else if (s.billingCycle === 'yearly') {
        yearly += s.cost;
        monthly += s.cost / 12;
      }
    }

    return {
      monthly: Math.round(monthly * 100) / 100,
      yearly: Math.round(yearly * 100) / 100,
    };
  }
}
