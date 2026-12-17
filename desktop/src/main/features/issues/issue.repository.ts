import { getDb } from '@main/database/client';
import { issues, notes } from '@main/database/schema';
import { CreateIssueInput, UpdateIssueInput } from '@shared/features/issues/issue.types';
import { eq, desc, ne } from 'drizzle-orm';

export class IssueRepository {
  static async getByNoteId(noteId: number) {
    return await getDb().select().from(issues).where(eq(issues.noteId, noteId)).orderBy(desc(issues.createdAt));
  }

  private static async validateNote(noteId: number | null | undefined, projectId: number | null) {
    if (noteId == null) return null;
    const note = await getDb().select().from(notes).where(eq(notes.id, noteId)).get();
    if (!note) throw new Error('الملاحظة غير موجودة');
    if (note.projectId !== projectId) throw new Error('الملاحظة لا تنتمي إلى المشروع');
    return note;
  }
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
    const note = await this.validateNote(input.noteId, input.projectId);

    const [inserted] = await db
      .insert(issues)
      .values({
        projectId: input.projectId,
        appId: input.appId === undefined ? note?.appId : input.appId,
        noteId: input.noteId,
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
    const existing = await this.getById(input.id);
    if (!existing) throw new Error('المشكلة غير موجودة');
    const note = input.noteId !== undefined ? await this.validateNote(input.noteId, existing.projectId) : null;
    const resolvedAt =
      input.status === 'resolved' || input.status === 'closed' ? now : input.status ? null : undefined;

    const [updated] = await db
      .update(issues)
      .set({
        appId: input.appId === undefined ? note?.appId : input.appId,
        noteId: input.noteId,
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
