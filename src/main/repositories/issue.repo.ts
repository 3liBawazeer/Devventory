import { getDb } from '../database/client';
import { issues } from '../database/schema';
import { CreateIssueInput, UpdateIssueInput } from '@shared/types/issue.types';
import { eq, desc, ne } from 'drizzle-orm';

export class IssueRepository {
  static async getAll(projectId?: number) {
    const db = getDb();
    if (projectId) {
      return await db
        .select()
        .from(issues)
        .where(eq(issues.projectId, projectId))
        .orderBy(desc(issues.createdAt));
    }
    return await db.select().from(issues).orderBy(desc(issues.createdAt));
  }

  static async getById(id: number) {
    const db = getDb();
    const [issue] = await db.select().from(issues).where(eq(issues.id, id));
    return issue || null;
  }

  static async create(input: CreateIssueInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const [inserted] = await db
      .insert(issues)
      .values({
        projectId: input.projectId,
        title: input.title,
        description: input.description,
        status: input.status || 'open',
        priority: input.priority || 'high',
        severity: input.severity || 'medium',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return inserted;
  }

  static async update(input: UpdateIssueInput) {
    const db = getDb();
    const now = new Date().toISOString();
    const resolvedAt =
      input.status === 'resolved' || input.status === 'closed' ? now : undefined;

    const [updated] = await db
      .update(issues)
      .set({
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        severity: input.severity,
        resolution: input.resolution,
        resolvedAt,
        updatedAt: now,
      })
      .where(eq(issues.id, input.id))
      .returning();

    return updated;
  }

  static async delete(id: number) {
    const db = getDb();
    const [deleted] = await db.delete(issues).where(eq(issues.id, id)).returning();
    return deleted;
  }

  static async getOpenAndHighPriority() {
    const db = getDb();
    const openList = await db
      .select()
      .from(issues)
      .where(ne(issues.status, 'closed'));

    const highPriority = openList.filter(
      (i) => i.priority === 'critical' || i.priority === 'high'
    );

    return {
      open: openList,
      highPriority,
    };
  }
}
