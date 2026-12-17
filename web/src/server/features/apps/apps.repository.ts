import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { projectApps, servicesList, serviceApps } from '@/server/db/schema';
import type { AppType, CreateAppInput, ProjectApp, UpdateAppInput } from '@/shared/features/apps/app.types';
import { assertProjectOwned } from '@/server/features/shared/ownership';

export class AppsRepository {
  static async getAll(userId: number, projectId: number): Promise<ProjectApp[]> {
    const db = getDb();
    const [apps, services, sApps] = await Promise.all([
      db
        .select()
        .from(projectApps)
        .where(and(eq(projectApps.userId, userId), eq(projectApps.projectId, projectId)))
        .orderBy(desc(projectApps.createdAt)),
      db
        .select()
        .from(servicesList)
        .where(and(eq(servicesList.userId, userId), eq(servicesList.projectId, projectId))),
      db.select().from(serviceApps),
    ]);

    return apps.map((app) => {
      const linkedServices = services.filter(
        (s) => s.appId === app.id || sApps.some((sa) => sa.serviceId === s.id && sa.appId === app.id)
      );
      const totalMonthlyCost = linkedServices.reduce((sum, s) => {
        if (s.status !== 'active') return sum;
        if (s.billingCycle === 'daily') return sum + (s.cost * 365) / 12;
        if (s.billingCycle === 'monthly') return sum + s.cost;
        if (s.billingCycle === 'yearly') return sum + s.cost / 12;
        return sum;
      }, 0);

      return {
        ...app,
        appType: app.appType as AppType,
        linkedServicesCount: linkedServices.length,
        totalMonthlyCost: Math.round(totalMonthlyCost * 100) / 100,
      };
    });
  }

  static async getById(userId: number, id: number): Promise<ProjectApp | null> {
    const db = getDb();
    const [app] = await db
      .select()
      .from(projectApps)
      .where(and(eq(projectApps.id, id), eq(projectApps.userId, userId)))
      .limit(1);
    return (app as ProjectApp) || null;
  }

  static async create(userId: number, input: CreateAppInput): Promise<ProjectApp> {
    await assertProjectOwned(userId, input.projectId);
    const db = getDb();
    const now = new Date().toISOString();
    const [inserted] = await db
      .insert(projectApps)
      .values({
        userId,
        projectId: input.projectId,
        name: input.name,
        appType: input.appType || 'web',
        folderPath: input.folderPath || null,
        port: input.port !== undefined ? input.port : null,
        devUrl: input.devUrl || null,
        liveUrl: input.liveUrl || null,
        repoUrl: input.repoUrl || null,
        runCommand: input.runCommand || null,
        techStack: input.techStack || null,
        notes: input.notes || null,
        currentBranch: input.currentBranch || null,
        productionBranch: input.productionBranch || null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return inserted as ProjectApp;
  }

  static async update(userId: number, input: UpdateAppInput): Promise<ProjectApp | null> {
    const db = getDb();
    const updateData: Record<string, unknown> = {
      updatedAt: new Date().toISOString(),
    };

    if (input.name !== undefined) updateData.name = input.name;
    if (input.appType !== undefined) updateData.appType = input.appType;
    if (input.folderPath !== undefined) updateData.folderPath = input.folderPath || null;
    if (input.port !== undefined) updateData.port = input.port;
    if (input.devUrl !== undefined) updateData.devUrl = input.devUrl || null;
    if (input.liveUrl !== undefined) updateData.liveUrl = input.liveUrl || null;
    if (input.repoUrl !== undefined) updateData.repoUrl = input.repoUrl || null;
    if (input.runCommand !== undefined) updateData.runCommand = input.runCommand || null;
    if (input.techStack !== undefined) updateData.techStack = input.techStack || null;
    if (input.notes !== undefined) updateData.notes = input.notes || null;
    if (input.currentBranch !== undefined) updateData.currentBranch = input.currentBranch || null;
    if (input.productionBranch !== undefined) updateData.productionBranch = input.productionBranch || null;

    const [updated] = await db
      .update(projectApps)
      .set(updateData)
      .where(and(eq(projectApps.id, input.id), eq(projectApps.userId, userId)))
      .returning();

    return (updated as ProjectApp) || null;
  }

  static async delete(userId: number, id: number): Promise<boolean> {
    const db = getDb();
    const existing = await this.getById(userId, id);
    if (!existing) return false;

    await db.delete(serviceApps).where(eq(serviceApps.appId, id));
    await db
      .update(servicesList)
      .set({ appId: null })
      .where(and(eq(servicesList.appId, id), eq(servicesList.userId, userId)));

    const result = await db
      .delete(projectApps)
      .where(and(eq(projectApps.id, id), eq(projectApps.userId, userId)))
      .returning();
    return result.length > 0;
  }
}
