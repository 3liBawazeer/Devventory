import { and, asc, desc, eq, inArray, min } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { projectApps, projects, quickNotes, tasks } from '@/server/db/schema';
import type {
  CreateQuickNoteInput,
  QuickNote,
  UpdateQuickNoteInput,
} from '@/shared/features/quick-notes/quick-note.types';
import { assertProjectOwned } from '@/server/features/shared/ownership';

export class QuickNoteRepository {
  private static async enrichRows(
    userId: number,
    rows: (typeof quickNotes.$inferSelect)[]
  ): Promise<QuickNote[]> {
    if (rows.length === 0) return [];
    const db = getDb();

    const [allProjects, allApps, openTasks] = await Promise.all([
      db.select({ id: projects.id, name: projects.name }).from(projects).where(eq(projects.userId, userId)),
      db
        .select({ id: projectApps.id, name: projectApps.name, projectId: projectApps.projectId })
        .from(projectApps)
        .where(eq(projectApps.userId, userId)),
      db
        .select({ projectId: tasks.projectId, appId: tasks.appId })
        .from(tasks)
        .where(and(eq(tasks.userId, userId), inArray(tasks.status, ['todo', 'in_progress']))),
    ]);

    const projectMap = new Map(allProjects.map((p) => [p.id, p.name]));
    const appMap = new Map(allApps.map((a) => [a.id, a]));

    const projectTaskCounts = new Map<number, number>();
    const appTaskCounts = new Map<number, number>();
    for (const task of openTasks) {
      if (task.projectId) {
        projectTaskCounts.set(task.projectId, (projectTaskCounts.get(task.projectId) || 0) + 1);
      }
      if (task.appId) {
        appTaskCounts.set(task.appId, (appTaskCounts.get(task.appId) || 0) + 1);
      }
    }

    return rows.map((row) => {
      const app = row.appId ? appMap.get(row.appId) : undefined;
      const pendingTasksCount = row.appId
        ? appTaskCounts.get(row.appId) || 0
        : row.projectId
          ? projectTaskCounts.get(row.projectId) || 0
          : 0;

      return {
        ...row,
        projectName: row.projectId ? projectMap.get(row.projectId) ?? null : null,
        appName: app ? app.name : null,
        pendingTasksCount,
      };
    });
  }

  static async getAll(userId: number, projectId?: number): Promise<QuickNote[]> {
    const db = getDb();
    const rows = projectId
      ? await db
          .select()
          .from(quickNotes)
          .where(and(eq(quickNotes.userId, userId), eq(quickNotes.projectId, projectId)))
          .orderBy(desc(quickNotes.isPinned), quickNotes.isDone, asc(quickNotes.position), desc(quickNotes.createdAt))
      : await db
          .select()
          .from(quickNotes)
          .where(eq(quickNotes.userId, userId))
          .orderBy(desc(quickNotes.isPinned), quickNotes.isDone, asc(quickNotes.position), desc(quickNotes.createdAt));

    return this.enrichRows(userId, rows);
  }

  static async getById(userId: number, id: number): Promise<QuickNote | null> {
    const db = getDb();
    const [row] = await db
      .select()
      .from(quickNotes)
      .where(and(eq(quickNotes.id, id), eq(quickNotes.userId, userId)))
      .limit(1);
    if (!row) return null;
    const enriched = await this.enrichRows(userId, [row]);
    return enriched[0] || null;
  }

  static async create(userId: number, input: CreateQuickNoteInput): Promise<QuickNote> {
    const db = getDb();
    const now = new Date().toISOString();
    const projectId = input.projectId ?? null;
    if (projectId !== null) {
      await assertProjectOwned(userId, projectId);
    }

    let appId = projectId ? (input.appId ?? null) : null;
    if (projectId && appId) {
      const [app] = await db
        .select({ id: projectApps.id })
        .from(projectApps)
        .where(
          and(
            eq(projectApps.id, appId),
            eq(projectApps.projectId, projectId),
            eq(projectApps.userId, userId)
          )
        );
      if (!app) {
        appId = null;
      }
    }

    const [{ minPos }] = await db
      .select({ minPos: min(quickNotes.position) })
      .from(quickNotes)
      .where(eq(quickNotes.userId, userId));
    const nextPosition = typeof minPos === 'number' ? minPos - 1 : 0;

    const [created] = await db
      .insert(quickNotes)
      .values({
        userId,
        content: input.content,
        projectId,
        appId,
        priority: input.priority ?? 'medium',
        position: nextPosition,
        isDone: false,
        isPinned: input.isPinned ?? false,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const [enriched] = await this.enrichRows(userId, [created]);
    return enriched;
  }

  static async update(userId: number, input: UpdateQuickNoteInput): Promise<QuickNote> {
    const db = getDb();
    const [existing] = await db
      .select()
      .from(quickNotes)
      .where(and(eq(quickNotes.id, input.id), eq(quickNotes.userId, userId)))
      .limit(1);
    if (!existing) {
      throw new Error('النقطة غير موجودة');
    }

    const nextProjectId = input.projectId !== undefined ? input.projectId : existing.projectId;
    if (nextProjectId !== null) {
      await assertProjectOwned(userId, nextProjectId);
    }
    let nextAppId = input.appId !== undefined ? input.appId : existing.appId;
    if (!nextProjectId) {
      nextAppId = null;
    } else if (nextAppId) {
      const [app] = await db
        .select({ id: projectApps.id })
        .from(projectApps)
        .where(
          and(
            eq(projectApps.id, nextAppId),
            eq(projectApps.projectId, nextProjectId),
            eq(projectApps.userId, userId)
          )
        );
      if (!app) {
        nextAppId = null;
      }
    }

    const [updated] = await db
      .update(quickNotes)
      .set({
        content: input.content !== undefined ? input.content : existing.content,
        projectId: nextProjectId,
        appId: nextAppId,
        priority: input.priority !== undefined ? input.priority : existing.priority,
        position: input.position !== undefined ? input.position : existing.position,
        isDone: input.isDone !== undefined ? input.isDone : existing.isDone,
        isPinned: input.isPinned !== undefined ? input.isPinned : existing.isPinned,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(quickNotes.id, input.id), eq(quickNotes.userId, userId)))
      .returning();

    const [enriched] = await this.enrichRows(userId, [updated]);
    return enriched;
  }

  static async reorder(userId: number, orderedIds: number[]): Promise<void> {
    const db = getDb();
    const now = new Date().toISOString();
    await db.transaction(async (tx) => {
      for (let index = 0; index < orderedIds.length; index += 1) {
        const id = orderedIds[index];
        await tx
          .update(quickNotes)
          .set({ position: index, updatedAt: now })
          .where(and(eq(quickNotes.id, id), eq(quickNotes.userId, userId)));
      }
    });
  }

  static async delete(userId: number, id: number): Promise<void> {
    const db = getDb();
    await db.delete(quickNotes).where(and(eq(quickNotes.id, id), eq(quickNotes.userId, userId)));
  }
}
