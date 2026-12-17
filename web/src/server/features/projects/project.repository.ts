import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { projects, projectTechnologies, technologies } from '@/server/db/schema';
import type { CreateProjectInput, UpdateProjectInput } from '@/shared/features/projects/project.types';

export class ProjectRepository {
  static async getAll(userId: number) {
    const db = getDb();
    return db
      .select()
      .from(projects)
      .where(eq(projects.userId, userId))
      .orderBy(desc(projects.lastActivityAt));
  }

  static async getById(userId: number, id: number) {
    const db = getDb();
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, id), eq(projects.userId, userId)))
      .limit(1);
    if (!project) return null;

    const techRows = await db
      .select({
        id: technologies.id,
        name: technologies.name,
        category: technologies.category,
        iconName: technologies.iconName,
      })
      .from(projectTechnologies)
      .innerJoin(technologies, eq(projectTechnologies.technologyId, technologies.id))
      .where(eq(projectTechnologies.projectId, id));

    return {
      ...project,
      technologies: techRows,
    };
  }

  static async create(userId: number, input: CreateProjectInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const [inserted] = await db
      .insert(projects)
      .values({
        userId,
        name: input.name,
        description: input.description || null,
        status: input.status || 'active',
        priority: input.priority || 'medium',
        folderPath: input.folderPath || null,
        liveUrl: input.liveUrl || null,
        stagingUrl: input.stagingUrl || null,
        documentationUrl: input.documentationUrl || null,
        clientName: input.clientName || null,
        clientCompany: input.clientCompany || null,
        clientPhone: input.clientPhone || null,
        clientEmail: input.clientEmail || null,
        agreedAmount: input.agreedAmount ?? 0,
        paidAmount: input.paidAmount ?? 0,
        currency: input.currency || 'USD',
        deliveryDate: input.deliveryDate || null,
        credentialsReference: input.credentialsReference || null,
        createdAt: now,
        updatedAt: now,
        lastActivityAt: now,
      })
      .returning();

    if (input.technologyIds && input.technologyIds.length > 0) {
      await db.insert(projectTechnologies).values(
        input.technologyIds.map((techId) => ({
          projectId: inserted.id,
          technologyId: techId,
        }))
      );
    }

    return inserted;
  }

  static async update(userId: number, input: UpdateProjectInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const updateValues: Record<string, unknown> = {
      updatedAt: now,
      lastActivityAt: now,
    };
    if (input.name !== undefined) updateValues.name = input.name;
    if (input.description !== undefined) updateValues.description = input.description || null;
    if (input.status !== undefined) updateValues.status = input.status;
    if (input.priority !== undefined) updateValues.priority = input.priority;
    if (input.folderPath !== undefined) updateValues.folderPath = input.folderPath || null;
    if (input.liveUrl !== undefined) updateValues.liveUrl = input.liveUrl || null;
    if (input.stagingUrl !== undefined) updateValues.stagingUrl = input.stagingUrl || null;
    if (input.documentationUrl !== undefined) updateValues.documentationUrl = input.documentationUrl || null;
    if (input.clientName !== undefined) updateValues.clientName = input.clientName || null;
    if (input.clientCompany !== undefined) updateValues.clientCompany = input.clientCompany || null;
    if (input.clientPhone !== undefined) updateValues.clientPhone = input.clientPhone || null;
    if (input.clientEmail !== undefined) updateValues.clientEmail = input.clientEmail || null;
    if (input.agreedAmount !== undefined) updateValues.agreedAmount = input.agreedAmount;
    if (input.paidAmount !== undefined) updateValues.paidAmount = input.paidAmount;
    if (input.currency !== undefined) updateValues.currency = input.currency || 'USD';
    if (input.deliveryDate !== undefined) updateValues.deliveryDate = input.deliveryDate || null;
    if (input.credentialsReference !== undefined) {
      updateValues.credentialsReference = input.credentialsReference || null;
    }

    const [updated] = await db
      .update(projects)
      .set(updateValues)
      .where(and(eq(projects.id, input.id), eq(projects.userId, userId)))
      .returning();

    if (!updated) {
      throw new Error('المشروع غير موجود');
    }

    if (input.technologyIds !== undefined) {
      await db.delete(projectTechnologies).where(eq(projectTechnologies.projectId, input.id));
      if (input.technologyIds.length > 0) {
        await db.insert(projectTechnologies).values(
          input.technologyIds.map((techId) => ({
            projectId: input.id,
            technologyId: techId,
          }))
        );
      }
    }

    return updated;
  }

  static async delete(userId: number, id: number) {
    const db = getDb();
    const [deleted] = await db
      .delete(projects)
      .where(and(eq(projects.id, id), eq(projects.userId, userId)))
      .returning();
    return deleted || null;
  }

  static async updateLastActivity(userId: number, id: number) {
    const db = getDb();
    const now = new Date().toISOString();
    await db
      .update(projects)
      .set({ lastActivityAt: now })
      .where(and(eq(projects.id, id), eq(projects.userId, userId)));
  }
}
