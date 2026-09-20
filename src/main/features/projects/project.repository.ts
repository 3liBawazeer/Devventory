import { getDb } from '@main/database/client';
import { projects, projectTechnologies, technologies } from '@main/database/schema';
import { CreateProjectInput, UpdateProjectInput } from '@shared/features/projects/project.types';
import { eq, desc, inArray } from 'drizzle-orm';

export class ProjectRepository {
  static async getAll() {
    const db = getDb();
    const result = await db.select().from(projects).orderBy(desc(projects.lastActivityAt));
    return result;
  }

  static async getById(id: number) {
    const db = getDb();
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    if (!project) return null;

    // Get linked technologies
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

  static async create(input: CreateProjectInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const [inserted] = await db
      .insert(projects)
      .values({
        name: input.name,
        description: input.description,
        status: input.status || 'active',
        priority: input.priority || 'medium',
        folderPath: input.folderPath,
        liveUrl: input.liveUrl,
        stagingUrl: input.stagingUrl,
        documentationUrl: input.documentationUrl,
        clientName: input.clientName,
        clientCompany: input.clientCompany,
        clientPhone: input.clientPhone,
        clientEmail: input.clientEmail,
        agreedAmount: input.agreedAmount || 0,
        paidAmount: input.paidAmount || 0,
        currency: input.currency || 'USD',
        deliveryDate: input.deliveryDate,
        credentialsReference: input.credentialsReference,
        createdAt: now,
        updatedAt: now,
        lastActivityAt: now,
      })
      .returning();

    if (input.technologyIds && input.technologyIds.length > 0) {
      for (const techId of input.technologyIds) {
        await db.insert(projectTechnologies).values({
          projectId: inserted.id,
          technologyId: techId,
        });
      }
    }

    return inserted;
  }

  static async update(input: UpdateProjectInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const updateValues: any = {
      updatedAt: now,
      lastActivityAt: now,
    };
    if (input.name !== undefined) updateValues.name = input.name;
    if (input.description !== undefined) updateValues.description = input.description;
    if (input.status !== undefined) updateValues.status = input.status;
    if (input.priority !== undefined) updateValues.priority = input.priority;
    if (input.folderPath !== undefined) updateValues.folderPath = input.folderPath;
    if (input.liveUrl !== undefined) updateValues.liveUrl = input.liveUrl;
    if (input.stagingUrl !== undefined) updateValues.stagingUrl = input.stagingUrl;
    if (input.documentationUrl !== undefined) updateValues.documentationUrl = input.documentationUrl;
    if (input.clientName !== undefined) updateValues.clientName = input.clientName || null;
    if (input.clientCompany !== undefined) updateValues.clientCompany = input.clientCompany || null;
    if (input.clientPhone !== undefined) updateValues.clientPhone = input.clientPhone || null;
    if (input.clientEmail !== undefined) updateValues.clientEmail = input.clientEmail || null;
    if (input.agreedAmount !== undefined) updateValues.agreedAmount = input.agreedAmount;
    if (input.paidAmount !== undefined) updateValues.paidAmount = input.paidAmount;
    if (input.currency !== undefined) updateValues.currency = input.currency || 'USD';
    if (input.deliveryDate !== undefined) updateValues.deliveryDate = input.deliveryDate || null;
    if (input.credentialsReference !== undefined) updateValues.credentialsReference = input.credentialsReference || null;

    const [updated] = await db
      .update(projects)
      .set(updateValues)
      .where(eq(projects.id, input.id))
      .returning();

    if (input.technologyIds !== undefined) {
      // Remove previous linked technologies and re-insert
      await db.delete(projectTechnologies).where(eq(projectTechnologies.projectId, input.id));
      for (const techId of input.technologyIds) {
        await db.insert(projectTechnologies).values({
          projectId: input.id,
          technologyId: techId,
        });
      }
    }

    return updated;
  }

  static async delete(id: number) {
    const db = getDb();
    const [deleted] = await db.delete(projects).where(eq(projects.id, id)).returning();
    return deleted;
  }

  static async updateLastActivity(id: number) {
    const db = getDb();
    const now = new Date().toISOString();
    await db.update(projects).set({ lastActivityAt: now }).where(eq(projects.id, id));
  }
}
