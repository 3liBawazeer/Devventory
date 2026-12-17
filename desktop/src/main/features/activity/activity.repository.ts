import { getDb } from '@main/database/client';
import { activities } from '@main/database/schema';
import { eq, desc } from 'drizzle-orm';

export class ActivityRepository {
  static async getRecent(limit = 20, projectId?: number) {
    const db = getDb();
    if (projectId) {
      return await db
        .select()
        .from(activities)
        .where(eq(activities.projectId, projectId))
        .orderBy(desc(activities.createdAt))
        .limit(limit);
    }
    return await db.select().from(activities).orderBy(desc(activities.createdAt)).limit(limit);
  }

  static async log(
    actionType: string,
    description: string,
    projectId?: number | null,
    entityType?: string,
    entityId?: number
  ) {
    const db = getDb();
    const now = new Date().toISOString();

    const [inserted] = await db
      .insert(activities)
      .values({
        projectId,
        actionType,
        entityType,
        entityId,
        description,
        createdAt: now,
      })
      .returning();

    return inserted;
  }
}
