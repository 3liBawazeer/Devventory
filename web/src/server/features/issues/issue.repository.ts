import { and, desc, eq, ne } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { issues } from '@/server/db/schema';
import type { CreateIssueInput, UpdateIssueInput } from '@/shared/features/issues/issue.types';
import {
  assertAppBelongsToProject,
  assertProjectOwned,
  validateNoteScope,
} from '@/server/features/shared/ownership';

export class IssueRepository {
  static async getByNoteId(userId: number, noteId: number) {
    const db = getDb();
    return db
      .select()
      .from(issues)
      .where(and(eq(issues.userId, userId), eq(issues.noteId, noteId)))
      .orderBy(desc(issues.createdAt));
  }

  static async getAll(userId: number, projectId?: number) {
    const db = getDb();
    if (projectId) {
      return db
        .select()
        .from(issues)
        .where(and(eq(issues.userId, userId), eq(issues.projectId, projectId)))
        .orderBy(desc(issues.createdAt));
    }
    return db.select().from(issues).where(eq(issues.userId, userId)).orderBy(desc(issues.createdAt));
  }

  static async getById(userId: number, id: number) {
    const db = getDb();
    const [issue] = await db
      .select()
      .from(issues)
      .where(and(eq(issues.id, id), eq(issues.userId, userId)))
      .limit(1);
    return issue || null;
  }

  static async create(userId: number, input: CreateIssueInput) {
    const db = getDb();
    const now = new Date().toISOString();
    await assertProjectOwned(userId, input.projectId);
    const note = await validateNoteScope(userId, input.noteId, input.projectId);
    const appId = input.appId === undefined ? note?.appId ?? null : input.appId;
    if (appId != null) {
      await assertAppBelongsToProject(userId, appId, input.projectId);
    }

    const [inserted] = await db
      .insert(issues)
      .values({
        userId,
        projectId: input.projectId,
        appId,
        noteId: input.noteId ?? null,
        title: input.title,
        description: input.description ?? null,
        status: input.status || 'open',
        priority: input.priority || 'high',
        severity: input.severity || 'medium',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return inserted;
  }

  static async update(userId: number, input: UpdateIssueInput) {
    const db = getDb();
    const now = new Date().toISOString();
    const existing = await this.getById(userId, input.id);
    if (!existing) throw new Error('المشكلة غير موجودة');

    const note =
      input.noteId !== undefined
        ? await validateNoteScope(userId, input.noteId, existing.projectId)
        : null;

    if (input.appId !== undefined && input.appId !== null) {
      await assertAppBelongsToProject(userId, input.appId, existing.projectId);
    }

    const resolvedAt =
      input.status === 'resolved' || input.status === 'closed'
        ? now
        : input.status
          ? null
          : undefined;

    const updateValues: Record<string, unknown> = {
      updatedAt: now,
    };
    if (input.appId !== undefined) updateValues.appId = input.appId;
    else if (note) updateValues.appId = note.appId;
    if (input.noteId !== undefined) updateValues.noteId = input.noteId;
    if (input.title !== undefined) updateValues.title = input.title;
    if (input.description !== undefined) updateValues.description = input.description;
    if (input.status !== undefined) updateValues.status = input.status;
    if (input.priority !== undefined) updateValues.priority = input.priority;
    if (input.severity !== undefined) updateValues.severity = input.severity;
    if (input.resolution !== undefined) updateValues.resolution = input.resolution;
    if (resolvedAt !== undefined) updateValues.resolvedAt = resolvedAt;

    const [updated] = await db
      .update(issues)
      .set(updateValues)
      .where(and(eq(issues.id, input.id), eq(issues.userId, userId)))
      .returning();

    return updated;
  }

  static async delete(userId: number, id: number) {
    const db = getDb();
    const [deleted] = await db
      .delete(issues)
      .where(and(eq(issues.id, id), eq(issues.userId, userId)))
      .returning();
    return deleted || null;
  }

  static async getOpenAndHighPriority(userId: number) {
    const db = getDb();
    const openList = await db
      .select()
      .from(issues)
      .where(and(eq(issues.userId, userId), ne(issues.status, 'closed')));

    const highPriority = openList.filter(
      (i) => i.priority === 'critical' || i.priority === 'high'
    );

    return {
      open: openList,
      highPriority,
    };
  }
}
