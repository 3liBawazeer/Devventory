import { needsRenewal, renewalDaysRemaining, RENEWAL_WARNING_DAYS } from '@shared/features/services/service-renewal';
import { getDb } from '@main/database/client';
import { servicesList, projects, projectApps, serviceApps } from '@main/database/schema';
import { CreateServiceInput, UpdateServiceInput } from '@shared/features/services/service.types';
import { eq, desc, inArray } from 'drizzle-orm';

export class ServiceRepository {
  private static async validateApps(projectId: number | null, appIds: number[]) {
    for (const id of appIds) {
      const app = await getDb().select().from(projectApps).where(eq(projectApps.id, id)).get();
      if (!app || app.projectId !== projectId) throw new Error('التطبيق لا ينتمي إلى مشروع الخدمة');
    }
  }

  static async getAll(projectId?: number) {
    const db = getDb();
    const query = db
      .select({
        id: servicesList.id,
        projectId: servicesList.projectId,
        appId: servicesList.appId,
        appName: projectApps.name,
        serviceName: servicesList.serviceName,
        provider: servicesList.provider,
        emailAccount: servicesList.emailAccount,
        planName: servicesList.planName,
        cost: servicesList.cost,
        currency: servicesList.currency,
        billingCycle: servicesList.billingCycle,
        renewalDate: servicesList.renewalDate,
        dashboardUrl: servicesList.dashboardUrl,
        localFolderPath: servicesList.localFolderPath,
        notes: servicesList.notes,
        status: servicesList.status,
        createdAt: servicesList.createdAt,
        updatedAt: servicesList.updatedAt,
      })
      .from(servicesList)
      .leftJoin(projectApps, eq(servicesList.appId, projectApps.id))
      .orderBy(desc(servicesList.createdAt));

    const services = projectId
      ? await query.where(eq(servicesList.projectId, projectId))
      : await query;

    // Fetch all linked apps from service_apps
    const links = await db
      .select({
        serviceId: serviceApps.serviceId,
        appId: projectApps.id,
        appName: projectApps.name,
        appType: projectApps.appType,
      })
      .from(serviceApps)
      .innerJoin(projectApps, eq(serviceApps.appId, projectApps.id));

    return services.map((s) => {
      const sLinks = links.filter((l) => l.serviceId === s.id);
      const appIds = sLinks.map((l) => l.appId);
      if (s.appId && !appIds.includes(s.appId)) {
        appIds.push(s.appId);
      }
      const linkedApps = sLinks.map((l) => ({
        id: l.appId,
        name: l.appName,
        appType: l.appType,
      }));
      return {
        ...s,
        appIds,
        linkedApps,
      };
    });
  }

  static async getById(id: number) {
    const db = getDb();
    const [service] = await db
      .select({
        id: servicesList.id,
        projectId: servicesList.projectId,
        appId: servicesList.appId,
        appName: projectApps.name,
        serviceName: servicesList.serviceName,
        provider: servicesList.provider,
        emailAccount: servicesList.emailAccount,
        planName: servicesList.planName,
        cost: servicesList.cost,
        currency: servicesList.currency,
        billingCycle: servicesList.billingCycle,
        renewalDate: servicesList.renewalDate,
        dashboardUrl: servicesList.dashboardUrl,
        localFolderPath: servicesList.localFolderPath,
        notes: servicesList.notes,
        status: servicesList.status,
        createdAt: servicesList.createdAt,
        updatedAt: servicesList.updatedAt,
      })
      .from(servicesList)
      .leftJoin(projectApps, eq(servicesList.appId, projectApps.id))
      .where(eq(servicesList.id, id));

    if (!service) return null;

    const links = await db
      .select({
        serviceId: serviceApps.serviceId,
        appId: projectApps.id,
        appName: projectApps.name,
        appType: projectApps.appType,
      })
      .from(serviceApps)
      .innerJoin(projectApps, eq(serviceApps.appId, projectApps.id))
      .where(eq(serviceApps.serviceId, id));

    const appIds = links.map((l) => l.appId);
    if (service.appId && !appIds.includes(service.appId)) {
      appIds.push(service.appId);
    }
    const linkedApps = links.map((l) => ({
      id: l.appId,
      name: l.appName,
      appType: l.appType,
    }));

    return {
      ...service,
      appIds,
      linkedApps,
    };
  }

  static async create(input: CreateServiceInput) {
    const db = getDb();
    const now = new Date().toISOString();
    await this.validateApps(input.projectId, [...(input.appIds || []), ...(input.appId ? [input.appId] : [])]);

    const primaryAppId =
      input.appIds && input.appIds.length > 0
        ? input.appIds[0]
        : input.appId || null;

    const [inserted] = await db
      .insert(servicesList)
      .values({
        projectId: input.projectId,
        appId: primaryAppId,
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

    // Insert into service_apps
    const allAppIds = Array.from(
      new Set([...(input.appIds || []), ...(input.appId ? [input.appId] : [])])
    );
    for (const aId of allAppIds) {
      await db
        .insert(serviceApps)
        .values({ serviceId: inserted.id, appId: aId })
        .onConflictDoNothing();
    }

    return (await this.getById(inserted.id)) || inserted;
  }

  static async update(input: UpdateServiceInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const existing = await this.getById(input.id);
    if (!existing) throw new Error('الخدمة غير موجودة');
    await this.validateApps(input.projectId !== undefined ? input.projectId : existing.projectId, input.appIds ?? (input.appId !== undefined ? (input.appId ? [input.appId] : []) : existing.appIds || []));
    const updateData: any = {
      projectId: input.projectId,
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
    };

    if (input.appIds !== undefined) {
      updateData.appId = input.appIds.length > 0 ? input.appIds[0] : null;
    } else if (input.appId !== undefined) {
      updateData.appId = input.appId || null;
    }

    const [updated] = await db
      .update(servicesList)
      .set(updateData)
      .where(eq(servicesList.id, input.id))
      .returning();

    if (input.appIds !== undefined || input.appId !== undefined) {
      await db.delete(serviceApps).where(eq(serviceApps.serviceId, input.id));
      for (const aId of input.appIds ?? (input.appId ? [input.appId] : [])) {
        await db
          .insert(serviceApps)
          .values({ serviceId: input.id, appId: aId })
          .onConflictDoNothing();
      }
    }

    return (await this.getById(input.id)) || updated;
  }

  static async delete(id: number) {
    const db = getDb();
    await db.delete(serviceApps).where(eq(serviceApps.serviceId, id));
    const [deleted] = await db.delete(servicesList).where(eq(servicesList.id, id)).returning();
    return deleted;
  }

  static async getUpcomingRenewals(withinDays = RENEWAL_WARNING_DAYS) {
    const db = getDb();
    const services = await db.select().from(servicesList);
    const allProjects = await db.select().from(projects);
    const projectMap = new Map(allProjects.map((p) => [p.id, p.name]));

    const today = new Date();

    const upcoming = [];
    for (const service of services) {
      if (!service.renewalDate) continue;
      if (needsRenewal(service, today, withinDays)) {
        const daysRemaining = renewalDaysRemaining(service.renewalDate, today)!;

        upcoming.push({
          serviceId: service.id,
          projectId: service.projectId,
          projectName: service.projectId === null ? 'عام — بدون مشروع' : projectMap.get(service.projectId) || 'مشروع غير معروف',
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
      if (s.billingCycle === 'daily') {
        yearly += s.cost * 365;
        monthly += s.cost * 365 / 12;
      } else if (s.billingCycle === 'monthly') {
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
