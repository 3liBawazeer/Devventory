import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { projectApps, projects, serviceApps, servicesList } from '@/server/db/schema';
import type { CreateServiceInput, ServiceItem, UpdateServiceInput } from '@/shared/features/services/service.types';
import { needsRenewal, renewalDaysRemaining, RENEWAL_WARNING_DAYS } from '@/shared/features/services/service-renewal';
import { assertProjectOwned } from '@/server/features/shared/ownership';

export class ServiceRepository {
  private static async validateApps(userId: number, projectId: number | null, appIds: number[]) {
    if (appIds.length === 0) return;
    if (projectId == null) {
      throw new Error('التطبيق لا ينتمي إلى مشروع الخدمة');
    }
    const db = getDb();
    for (const id of appIds) {
      const [app] = await db
        .select()
        .from(projectApps)
        .where(and(eq(projectApps.id, id), eq(projectApps.userId, userId)))
        .limit(1);
      if (!app || app.projectId !== projectId) {
        throw new Error('التطبيق لا ينتمي إلى مشروع الخدمة');
      }
    }
  }

  static async getAll(userId: number, projectId?: number): Promise<ServiceItem[]> {
    const db = getDb();
    const baseQuery = db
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
      ? await baseQuery.where(and(eq(servicesList.userId, userId), eq(servicesList.projectId, projectId)))
      : await baseQuery.where(eq(servicesList.userId, userId));

    const links = await db
      .select({
        serviceId: serviceApps.serviceId,
        appId: projectApps.id,
        appName: projectApps.name,
        appType: projectApps.appType,
      })
      .from(serviceApps)
      .innerJoin(projectApps, eq(serviceApps.appId, projectApps.id))
      .where(eq(projectApps.userId, userId));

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
      } as ServiceItem;
    });
  }

  static async getById(userId: number, id: number): Promise<ServiceItem | null> {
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
      .where(and(eq(servicesList.id, id), eq(servicesList.userId, userId)))
      .limit(1);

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
    } as ServiceItem;
  }

  static async create(userId: number, input: CreateServiceInput): Promise<ServiceItem> {
    const db = getDb();
    const now = new Date().toISOString();
    await assertProjectOwned(userId, input.projectId);
    const requestedAppIds = [...(input.appIds || []), ...(input.appId ? [input.appId] : [])];
    await this.validateApps(userId, input.projectId, requestedAppIds);

    const primaryAppId =
      input.appIds && input.appIds.length > 0 ? input.appIds[0] : input.appId || null;

    const [inserted] = await db
      .insert(servicesList)
      .values({
        userId,
        projectId: input.projectId,
        appId: primaryAppId,
        serviceName: input.serviceName,
        provider: input.provider || null,
        emailAccount: input.emailAccount || null,
        planName: input.planName || null,
        cost: input.cost,
        currency: input.currency || 'USD',
        billingCycle: input.billingCycle || 'monthly',
        renewalDate: input.renewalDate || null,
        dashboardUrl: input.dashboardUrl || null,
        localFolderPath: input.localFolderPath || null,
        notes: input.notes || null,
        status: input.status || 'active',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const allAppIds = Array.from(new Set(requestedAppIds));
    for (const aId of allAppIds) {
      await db
        .insert(serviceApps)
        .values({ serviceId: inserted.id, appId: aId })
        .onConflictDoNothing();
    }

    return (await this.getById(userId, inserted.id))!;
  }

  static async update(userId: number, input: UpdateServiceInput): Promise<ServiceItem> {
    const db = getDb();
    const now = new Date().toISOString();
    const existing = await this.getById(userId, input.id);
    if (!existing) throw new Error('الخدمة غير موجودة');

    const targetProjectId = input.projectId !== undefined ? input.projectId : existing.projectId;
    if (input.projectId !== undefined) {
      await assertProjectOwned(userId, targetProjectId);
    }

    const nextAppIds =
      input.appIds ??
      (input.appId !== undefined ? (input.appId ? [input.appId] : []) : existing.appIds || []);
    await this.validateApps(userId, targetProjectId, nextAppIds);

    const updateData: Record<string, unknown> = {
      updatedAt: now,
    };
    if (input.projectId !== undefined) updateData.projectId = input.projectId;
    if (input.serviceName !== undefined) updateData.serviceName = input.serviceName;
    if (input.provider !== undefined) updateData.provider = input.provider || null;
    if (input.emailAccount !== undefined) updateData.emailAccount = input.emailAccount || null;
    if (input.planName !== undefined) updateData.planName = input.planName || null;
    if (input.cost !== undefined) updateData.cost = input.cost;
    if (input.currency !== undefined) updateData.currency = input.currency;
    if (input.billingCycle !== undefined) updateData.billingCycle = input.billingCycle;
    if (input.renewalDate !== undefined) updateData.renewalDate = input.renewalDate || null;
    if (input.dashboardUrl !== undefined) updateData.dashboardUrl = input.dashboardUrl || null;
    if (input.localFolderPath !== undefined) updateData.localFolderPath = input.localFolderPath || null;
    if (input.notes !== undefined) updateData.notes = input.notes || null;
    if (input.status !== undefined) updateData.status = input.status;

    if (input.appIds !== undefined) {
      updateData.appId = input.appIds.length > 0 ? input.appIds[0] : null;
    } else if (input.appId !== undefined) {
      updateData.appId = input.appId || null;
    }

    await db
      .update(servicesList)
      .set(updateData)
      .where(and(eq(servicesList.id, input.id), eq(servicesList.userId, userId)));

    if (input.appIds !== undefined || input.appId !== undefined) {
      await db.delete(serviceApps).where(eq(serviceApps.serviceId, input.id));
      for (const aId of nextAppIds) {
        await db
          .insert(serviceApps)
          .values({ serviceId: input.id, appId: aId })
          .onConflictDoNothing();
      }
    }

    return (await this.getById(userId, input.id))!;
  }

  static async delete(userId: number, id: number) {
    const db = getDb();
    const existing = await this.getById(userId, id);
    if (!existing) return null;
    await db.delete(serviceApps).where(eq(serviceApps.serviceId, id));
    const [deleted] = await db
      .delete(servicesList)
      .where(and(eq(servicesList.id, id), eq(servicesList.userId, userId)))
      .returning();
    return deleted || null;
  }

  static async getUpcomingRenewals(userId: number, withinDays = RENEWAL_WARNING_DAYS) {
    const db = getDb();
    const [services, allProjects] = await Promise.all([
      db.select().from(servicesList).where(eq(servicesList.userId, userId)),
      db.select().from(projects).where(eq(projects.userId, userId)),
    ]);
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
          projectName:
            service.projectId === null
              ? 'عام — بدون مشروع'
              : projectMap.get(service.projectId) || 'مشروع غير معروف',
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

  static async calculateExpenses(userId: number) {
    const db = getDb();
    const activeServices = await db
      .select()
      .from(servicesList)
      .where(and(eq(servicesList.userId, userId), eq(servicesList.status, 'active')));

    let monthly = 0;
    let yearly = 0;

    for (const s of activeServices) {
      if (s.billingCycle === 'daily') {
        yearly += s.cost * 365;
        monthly += (s.cost * 365) / 12;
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
