import { and, asc, desc, eq, max, ne } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { tasks } from '@/server/db/schema';
import type { CreateTaskInput, MoveTaskInput, TaskStatus, UpdateTaskInput } from '@/shared/features/tasks/task.types';
import {
  assertAppBelongsToProject,
  assertProjectOwned,
  validateIssueScope,
  validateNoteScope,
} from '@/server/features/shared/ownership';

export class TaskRepository {
  static async getAll(userId: number, projectId?: number, noteId?: number) {
    const db = getDb();
    if (noteId) {
      return db
        .select()
        .from(tasks)
        .where(and(eq(tasks.userId, userId), eq(tasks.noteId, noteId)))
        .orderBy(desc(tasks.createdAt));
    }
    if (projectId) {
      return db
        .select()
        .from(tasks)
        .where(and(eq(tasks.userId, userId), eq(tasks.projectId, projectId)))
        .orderBy(desc(tasks.createdAt));
    }
    return db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(desc(tasks.createdAt));
  }

  static async getById(userId: number, id: number) {
    const db = getDb();
    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .limit(1);
    return task || null;
  }

  static async getByNoteId(userId: number, noteId: number) {
    const db = getDb();
    return db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.noteId, noteId)))
      .orderBy(tasks.lineNumber, desc(tasks.createdAt));
  }

  static async create(userId: number, input: CreateTaskInput) {
    const db = getDb();
    const now = new Date().toISOString();
    await assertProjectOwned(userId, input.projectId);
    const noteSource = await validateNoteScope(userId, input.noteId, input.projectId);
    const issueSource = await validateIssueScope(userId, input.issueId, input.projectId);
    const source = noteSource ?? issueSource;

    const appId = input.appId === undefined ? source?.appId ?? null : input.appId;
    if (appId != null) {
      await assertAppBelongsToProject(userId, appId, input.projectId);
    }

    const status: TaskStatus = input.status || 'todo';
    const [{ lastPosition }] = await db
      .select({ lastPosition: max(tasks.position) })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.status, status)));

    const [inserted] = await db
      .insert(tasks)
      .values({
        userId,
        projectId: input.projectId,
        appId,
        noteId: input.noteId ?? null,
        issueId: input.issueId ?? null,
        title: input.title,
        description: input.description ?? null,
        lineNumber: input.lineNumber ?? null,
        status,
        priority: input.priority || 'medium',
        dueDate: input.dueDate ?? null,
        completedAt: status === 'done' ? now : null,
        position: (lastPosition ?? -1) + 1,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return inserted;
  }

  static async update(userId: number, input: UpdateTaskInput) {
    const db = getDb();
    const now = new Date().toISOString();
    const current = await this.getById(userId, input.id);
    if (!current) throw new Error('المهمة غير موجودة');

    const nextProjectId = input.projectId !== undefined ? input.projectId : current.projectId;
    if (input.projectId !== undefined) {
      await assertProjectOwned(userId, nextProjectId);
    }
    if (input.appId !== undefined && input.appId !== null) {
      await assertAppBelongsToProject(userId, input.appId, nextProjectId);
    }

    const completedAt = input.status === 'done' ? now : input.status ? null : undefined;

    const updateValues: Record<string, unknown> = {
      updatedAt: now,
    };
    if (input.projectId !== undefined) updateValues.projectId = input.projectId;
    if (input.noteId !== undefined) updateValues.noteId = input.noteId;
    if (input.issueId !== undefined) updateValues.issueId = input.issueId;
    if (input.appId !== undefined) updateValues.appId = input.appId;
    if (input.title !== undefined) updateValues.title = input.title;
    if (input.description !== undefined) updateValues.description = input.description;
    if (input.lineNumber !== undefined) updateValues.lineNumber = input.lineNumber;
    if (input.status !== undefined) updateValues.status = input.status;
    if (input.status !== undefined && current.status !== input.status) {
      const [{ lastPosition }] = await db
        .select({ lastPosition: max(tasks.position) })
        .from(tasks)
        .where(and(eq(tasks.userId, userId), eq(tasks.status, input.status)));
      updateValues.position = (lastPosition ?? -1) + 1;
    }
    if (input.priority !== undefined) updateValues.priority = input.priority;
    if (input.dueDate !== undefined) updateValues.dueDate = input.dueDate;
    if (completedAt !== undefined) updateValues.completedAt = completedAt;

    const [updated] = await db
      .update(tasks)
      .set(updateValues)
      .where(and(eq(tasks.id, input.id), eq(tasks.userId, userId)))
      .returning();

    return updated;
  }

  static async delete(userId: number, id: number) {
    const db = getDb();
    const [deleted] = await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
      .returning();
    return deleted || null;
  }

  static async move(userId: number, input: MoveTaskInput) {
    const db = getDb();
    return db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, input.taskId), eq(tasks.userId, userId)))
        .limit(1);
      if (!current) throw new Error('المهمة غير موجودة');

      const statuses =
        current.status === input.toStatus ? [input.toStatus] : [current.status, input.toStatus];
      const columns = new Map<string, (typeof current)[]>();

      for (const status of statuses) {
        const rows = await tx
          .select()
          .from(tasks)
          .where(and(eq(tasks.userId, userId), eq(tasks.status, status as TaskStatus)))
          .orderBy(asc(tasks.position), asc(tasks.createdAt), asc(tasks.id));
        columns.set(
          status,
          rows.filter((task) => task.id !== input.taskId)
        );
      }

      const target = columns.get(input.toStatus) || [];
      let insertionIndex = target.length;
      if (input.beforeTaskId) {
        const index = target.findIndex((task) => task.id === input.beforeTaskId);
        if (index >= 0) insertionIndex = index;
      } else if (input.afterTaskId) {
        const index = target.findIndex((task) => task.id === input.afterTaskId);
        if (index >= 0) insertionIndex = index + 1;
      }
      target.splice(insertionIndex, 0, { ...current, status: input.toStatus });
      columns.set(input.toStatus, target);

      const now = new Date().toISOString();
      for (const [, column] of columns) {
        for (let position = 0; position < column.length; position += 1) {
          const task = column[position];
          const values: Record<string, unknown> = { position };
          if (task.id === input.taskId) {
            values.status = input.toStatus;
            values.updatedAt = now;
            if (current.status !== input.toStatus) {
              values.completedAt = input.toStatus === 'done' ? now : null;
            }
          }
          await tx
            .update(tasks)
            .set(values)
            .where(and(eq(tasks.id, task.id), eq(tasks.userId, userId)));
        }
      }

      const [updated] = await tx
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, input.taskId), eq(tasks.userId, userId)))
        .limit(1);
      return { task: updated, statusChanged: current.status !== input.toStatus };
    });
  }

  static async getPendingAndOverdue(userId: number) {
    const db = getDb();
    const all = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), ne(tasks.status, 'done')));
    const today = new Date().toISOString().split('T')[0];

    const overdue = all.filter((t) => t.dueDate && t.dueDate < today);
    const todayTasks = all.filter((t) => t.dueDate === today);

    return {
      pending: all,
      overdue,
      todayTasks,
    };
  }
}
