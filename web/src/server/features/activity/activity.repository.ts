import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { activities } from '@/server/db/schema';

export class ActivityRepository {
  static async getRecent(userId: number, limit = 20, projectId?: number) {
    const db = getDb();
    if (projectId) {
      return db
        .select()
        .from(activities)
        .where(and(eq(activities.userId, userId), eq(activities.projectId, projectId)))
        .orderBy(desc(activities.createdAt))
        .limit(limit);
    }
    return db
      .select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(desc(activities.createdAt))
      .limit(limit);
  }

  static async log(
    userId: number,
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
        userId,
        projectId: projectId ?? null,
        actionType,
        entityType: entityType ?? null,
        entityId: entityId ?? null,
        description,
        createdAt: now,
      })
      .returning();

    return inserted;
  }
}
