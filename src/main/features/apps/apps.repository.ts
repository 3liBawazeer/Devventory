import { getDb } from '@main/database/client';
import { projectApps } from '@main/database/schema/apps';
import { servicesList, serviceApps } from '@main/database/schema/services';
import { eq, desc } from 'drizzle-orm';
import { ProjectApp, CreateAppInput, UpdateAppInput } from '@shared/features/apps/app.types';

export class AppsRepository {
  static async getAll(projectId: number): Promise<ProjectApp[]> {
    const db = getDb();
    const apps = await db
      .select()
      .from(projectApps)
      .where(eq(projectApps.projectId, projectId))
      .orderBy(desc(projectApps.createdAt));

    const services = await db
      .select()
      .from(servicesList)
      .where(eq(servicesList.projectId, projectId));

    const sApps = await db
      .select()
      .from(serviceApps);

    return apps.map((app) => {
      const linkedServices = services.filter((s) =>
        s.appId === app.id || sApps.some((sa) => sa.serviceId === s.id && sa.appId === app.id)
      );
      const totalMonthlyCost = linkedServices.reduce((sum, s) => {
        if (s.status !== 'active') return sum;
        if (s.billingCycle === 'daily') return sum + s.cost * 365 / 12;
        if (s.billingCycle === 'monthly') return sum + s.cost;
        if (s.billingCycle === 'yearly') return sum + s.cost / 12;
        return sum;
      }, 0);

      return {
        ...app,
        appType: app.appType as any,
        linkedServicesCount: linkedServices.length,
        totalMonthlyCost: Math.round(totalMonthlyCost * 100) / 100,
      };
    });
  }

  static async getById(id: number): Promise<ProjectApp | null> {
    const db = getDb();
    const res = await db.select().from(projectApps).where(eq(projectApps.id, id)).limit(1);
    if (!res.length) return null;
    return res[0] as unknown as ProjectApp;
  }

  static async create(input: CreateAppInput): Promise<ProjectApp> {
    const db = getDb();
    const now = new Date().toISOString();
    const [inserted] = await db
      .insert(projectApps)
      .values({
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

    return inserted as unknown as ProjectApp;
  }

  static async update(input: UpdateAppInput): Promise<ProjectApp | null> {
    const db = getDb();
    const updateData: Record<string, any> = {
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
      .where(eq(projectApps.id, input.id))
      .returning();

    return (updated as unknown as ProjectApp) || null;
  }

  static async delete(id: number): Promise<boolean> {
    const db = getDb();
    // Nullify appId in services and remove links in serviceApps
    await db.delete(serviceApps).where(eq(serviceApps.appId, id));
    await db
      .update(servicesList)
      .set({ appId: null })
      .where(eq(servicesList.appId, id));

    const result = await db.delete(projectApps).where(eq(projectApps.id, id)).returning();
    return result.length > 0;
  }
}
