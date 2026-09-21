import { getDb } from '@main/database/client';
import { tasks, notes, issues } from '@main/database/schema';
import { CreateTaskInput, MoveTaskInput, UpdateTaskInput } from '@shared/features/tasks/task.types';
import { eq, desc, ne, asc, max } from 'drizzle-orm';

export class TaskRepository {
  static async getAll(projectId?: number, noteId?: number) {
    const db = getDb();
    if (noteId) {
      return await db
        .select()
        .from(tasks)
        .where(eq(tasks.noteId, noteId))
        .orderBy(desc(tasks.createdAt));
    }
    if (projectId) {
      return await db
        .select()
        .from(tasks)
        .where(eq(tasks.projectId, projectId))
        .orderBy(desc(tasks.createdAt));
    }
    return await db.select().from(tasks).orderBy(desc(tasks.createdAt));
  }

  static async getById(id: number) {
    const db = getDb();
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task || null;
  }

  static async getByNoteId(noteId: number) {
    const db = getDb();
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.noteId, noteId))
      .orderBy(tasks.lineNumber, desc(tasks.createdAt));
  }

  static async create(input: CreateTaskInput) {
    const db = getDb();
    const now = new Date().toISOString();
    const source = input.noteId
      ? await db.select().from(notes).where(eq(notes.id, input.noteId)).get()
      : input.issueId ? await db.select().from(issues).where(eq(issues.id, input.issueId)).get() : null;
    if (source && source.projectId !== input.projectId) throw new Error('المصدر لا ينتمي إلى المشروع');

    const status = input.status || 'todo';
    const [{ lastPosition }] = await db.select({ lastPosition: max(tasks.position) }).from(tasks).where(eq(tasks.status, status));
    const [inserted] = await db
      .insert(tasks)
      .values({
        projectId: input.projectId,
        appId: input.appId === undefined ? source?.appId : input.appId,
        noteId: input.noteId,
        issueId: input.issueId,
        title: input.title,
        description: input.description,
        lineNumber: input.lineNumber,
        status,
        priority: input.priority || 'medium',
        dueDate: input.dueDate,
        completedAt: status === 'done' ? now : null,
        position: (lastPosition ?? -1) + 1,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return inserted;
  }

  static async update(input: UpdateTaskInput) {
    const db = getDb();
    const now = new Date().toISOString();
    const completedAt = input.status === 'done' ? now : input.status ? null : undefined;
    const current = input.status ? await TaskRepository.getById(input.id) : null;

    const updateValues: any = {
      updatedAt: now,
    };
    if (input.noteId !== undefined) updateValues.noteId = input.noteId;
    if (input.issueId !== undefined) updateValues.issueId = input.issueId;
    if (input.appId !== undefined) updateValues.appId = input.appId;
    if (input.title !== undefined) updateValues.title = input.title;
    if (input.description !== undefined) updateValues.description = input.description;
    if (input.lineNumber !== undefined) updateValues.lineNumber = input.lineNumber;
    if (input.status !== undefined) updateValues.status = input.status;
    if (input.status !== undefined && current && current.status !== input.status) {
      const [{ lastPosition }] = await db.select({ lastPosition: max(tasks.position) }).from(tasks).where(eq(tasks.status, input.status));
      updateValues.position = (lastPosition ?? -1) + 1;
    }
    if (input.priority !== undefined) updateValues.priority = input.priority;
    if (input.dueDate !== undefined) updateValues.dueDate = input.dueDate;
    if (completedAt !== undefined) updateValues.completedAt = completedAt;

    const [updated] = await db
      .update(tasks)
      .set(updateValues)
      .where(eq(tasks.id, input.id))
      .returning();

    return updated;
  }

  static async delete(id: number) {
    const db = getDb();
    const [deleted] = await db.delete(tasks).where(eq(tasks.id, id)).returning();
    return deleted;
  }

  static async move(input: MoveTaskInput) {
    const db = getDb();
    return db.transaction((tx) => {
      const [current] = tx.select().from(tasks).where(eq(tasks.id, input.taskId)).limit(1).all();
      if (!current) throw new Error('المهمة غير موجودة');

      const statuses = current.status === input.toStatus ? [input.toStatus] : [current.status, input.toStatus];
      const columns = new Map<string, typeof current[]>();
      for (const status of statuses) {
        const rows = tx.select().from(tasks).where(eq(tasks.status, status as any))
          .orderBy(asc(tasks.position), asc(tasks.createdAt), asc(tasks.id)).all();
        columns.set(status, rows.filter((task) => task.id !== input.taskId));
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
      for (const [status, column] of columns) {
        for (let position = 0; position < column.length; position += 1) {
          const task = column[position];
          const values: Record<string, unknown> = { position };
          if (task.id === input.taskId) {
            values.status = input.toStatus;
            values.updatedAt = now;
            if (current.status !== input.toStatus) values.completedAt = input.toStatus === 'done' ? now : null;
          }
          tx.update(tasks).set(values).where(eq(tasks.id, task.id)).run();
        }
      }

      const [updated] = tx.select().from(tasks).where(eq(tasks.id, input.taskId)).limit(1).all();
      return { task: updated, statusChanged: current.status !== input.toStatus };
    });
  }

  static async getPendingAndOverdue() {
    const db = getDb();
    const all = await db.select().from(tasks).where(ne(tasks.status, 'done'));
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
