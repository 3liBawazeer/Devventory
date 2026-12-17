import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { projectLinks } from '@/server/db/schema';
import type { CreateProjectLinkInput } from '@/shared/features/projects/link.types';
import { assertProjectOwned } from '@/server/features/shared/ownership';

export class LinkRepository {
  static async getByProjectId(userId: number, projectId: number) {
    const db = getDb();
    return db
      .select()
      .from(projectLinks)
      .where(and(eq(projectLinks.userId, userId), eq(projectLinks.projectId, projectId)))
      .orderBy(desc(projectLinks.createdAt));
  }

  static async create(userId: number, input: CreateProjectLinkInput) {
    await assertProjectOwned(userId, input.projectId);
    const db = getDb();
    const now = new Date().toISOString();

    const [inserted] = await db
      .insert(projectLinks)
      .values({
        userId,
        projectId: input.projectId,
        title: input.title,
        url: input.url,
        type: input.type || 'custom',
        createdAt: now,
      })
      .returning();

    return inserted;
  }

  static async delete(userId: number, id: number) {
    const db = getDb();
    const [deleted] = await db
      .delete(projectLinks)
      .where(and(eq(projectLinks.id, id), eq(projectLinks.userId, userId)))
      .returning();
    return deleted || null;
  }
}
