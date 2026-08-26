import { getDb } from '../database/client';
import { projectLinks } from '../database/schema';
import { CreateProjectLinkInput } from '@shared/types/link.types';
import { eq, desc } from 'drizzle-orm';

export class LinkRepository {
  static async getByProjectId(projectId: number) {
    const db = getDb();
    return await db
      .select()
      .from(projectLinks)
      .where(eq(projectLinks.projectId, projectId))
      .orderBy(desc(projectLinks.createdAt));
  }

  static async create(input: CreateProjectLinkInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const [inserted] = await db
      .insert(projectLinks)
      .values({
        projectId: input.projectId,
        title: input.title,
        url: input.url,
        type: input.type || 'custom',
        createdAt: now,
      })
      .returning();

    return inserted;
  }

  static async delete(id: number) {
    const db = getDb();
    const [deleted] = await db.delete(projectLinks).where(eq(projectLinks.id, id)).returning();
    return deleted;
  }
}
