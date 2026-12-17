import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { notes } from '@/server/db/schema';
import type { CreateNoteInput, Note, UpdateNoteInput } from '@/shared/features/notes/note.types';
import { assertAppBelongsToProject, assertProjectOwned } from '@/server/features/shared/ownership';

function parseNoteImages(note: typeof notes.$inferSelect | undefined | null): Note | null {
  if (!note) return null;
  let images: string[] = [];
  if (note.imagesJson) {
    try {
      images = JSON.parse(note.imagesJson);
    } catch {
      images = [];
    }
  }
  return {
    ...note,
    images,
  } as Note;
}

export class NoteRepository {
  static async getAll(userId: number, projectId?: number): Promise<Note[]> {
    const db = getDb();
    const rows = projectId
      ? await db
          .select()
          .from(notes)
          .where(and(eq(notes.userId, userId), eq(notes.projectId, projectId)))
          .orderBy(desc(notes.isPinned), desc(notes.updatedAt))
      : await db
          .select()
          .from(notes)
          .where(eq(notes.userId, userId))
          .orderBy(desc(notes.isPinned), desc(notes.updatedAt));

    return rows.map((row) => parseNoteImages(row)!);
  }

  static async getById(userId: number, id: number): Promise<Note | null> {
    const db = getDb();
    const [note] = await db
      .select()
      .from(notes)
      .where(and(eq(notes.id, id), eq(notes.userId, userId)))
      .limit(1);
    return parseNoteImages(note);
  }

  static async create(userId: number, input: CreateNoteInput): Promise<Note> {
    await assertProjectOwned(userId, input.projectId);
    if (input.appId != null) {
      await assertAppBelongsToProject(userId, input.appId, input.projectId);
    }
    const db = getDb();
    const now = new Date().toISOString();
    const imagesJson = input.imagesJson || (input.images ? JSON.stringify(input.images) : null);

    const [inserted] = await db
      .insert(notes)
      .values({
        userId,
        projectId: input.projectId,
        appId: input.appId ?? null,
        title: input.title,
        content: input.content ?? null,
        contentHtml: input.contentHtml ?? null,
        imagesJson,
        noteType: input.noteType || 'general',
        isPinned: input.isPinned ?? false,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return parseNoteImages(inserted)!;
  }

  static async update(userId: number, input: UpdateNoteInput): Promise<Note> {
    const db = getDb();
    const existing = await this.getById(userId, input.id);
    if (!existing) throw new Error('الملاحظة غير موجودة');

    const nextProjectId = input.projectId !== undefined ? input.projectId : existing.projectId;
    if (input.projectId !== undefined) {
      await assertProjectOwned(userId, nextProjectId);
    }
    if (input.appId !== undefined && input.appId !== null) {
      await assertAppBelongsToProject(userId, input.appId, nextProjectId);
    }

    const now = new Date().toISOString();
    const updateValues: Record<string, unknown> = {
      updatedAt: now,
    };
    if (input.projectId !== undefined) updateValues.projectId = input.projectId;
    if (input.appId !== undefined) updateValues.appId = input.appId;
    if (input.title !== undefined) updateValues.title = input.title;
    if (input.content !== undefined) updateValues.content = input.content;
    if (input.contentHtml !== undefined) updateValues.contentHtml = input.contentHtml;
    if (input.noteType !== undefined) updateValues.noteType = input.noteType;
    if (input.isPinned !== undefined) updateValues.isPinned = input.isPinned;
    if (input.images !== undefined) {
      updateValues.imagesJson = JSON.stringify(input.images);
    } else if (input.imagesJson !== undefined) {
      updateValues.imagesJson = input.imagesJson;
    }

    const [updated] = await db
      .update(notes)
      .set(updateValues)
      .where(and(eq(notes.id, input.id), eq(notes.userId, userId)))
      .returning();

    return parseNoteImages(updated)!;
  }

  static async delete(userId: number, id: number) {
    const db = getDb();
    const [deleted] = await db
      .delete(notes)
      .where(and(eq(notes.id, id), eq(notes.userId, userId)))
      .returning();
    return deleted || null;
  }

  static async togglePin(userId: number, id: number): Promise<Note | null> {
    const db = getDb();
    const existing = await this.getById(userId, id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const [updated] = await db
      .update(notes)
      .set({
        isPinned: !existing.isPinned,
        updatedAt: now,
      })
      .where(and(eq(notes.id, id), eq(notes.userId, userId)))
      .returning();

    return parseNoteImages(updated);
  }
}
