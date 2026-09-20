import { getDb } from '@main/database/client';
import { notes } from '@main/database/schema';
import { CreateNoteInput, UpdateNoteInput } from '@shared/features/notes/note.types';
import { eq, desc } from 'drizzle-orm';

function parseNoteImages(note: any) {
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
  };
}

export class NoteRepository {
  static async getAll(projectId?: number) {
    const db = getDb();
    let rows;
    if (projectId) {
      rows = await db
        .select()
        .from(notes)
        .where(eq(notes.projectId, projectId))
        .orderBy(desc(notes.isPinned), desc(notes.updatedAt));
    } else {
      rows = await db.select().from(notes).orderBy(desc(notes.isPinned), desc(notes.updatedAt));
    }
    return rows.map(parseNoteImages);
  }

  static async getById(id: number) {
    const db = getDb();
    const [note] = await db.select().from(notes).where(eq(notes.id, id));
    return parseNoteImages(note);
  }

  static async create(input: CreateNoteInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const imagesJson = input.imagesJson || (input.images ? JSON.stringify(input.images) : null);

    const [inserted] = await db
      .insert(notes)
      .values({
        projectId: input.projectId,
        appId: input.appId,
        title: input.title,
        content: input.content,
        contentHtml: input.contentHtml,
        imagesJson,
        noteType: input.noteType || 'general',
        isPinned: input.isPinned ?? false,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    return parseNoteImages(inserted);
  }

  static async update(input: UpdateNoteInput) {
    const db = getDb();
    const now = new Date().toISOString();

    const updateValues: any = {
      updatedAt: now,
    };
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
      .where(eq(notes.id, input.id))
      .returning();

    return parseNoteImages(updated);
  }

  static async delete(id: number) {
    const db = getDb();
    const [deleted] = await db.delete(notes).where(eq(notes.id, id)).returning();
    return deleted;
  }

  static async togglePin(id: number) {
    const db = getDb();
    const existing = await this.getById(id);
    if (!existing) return null;

    const now = new Date().toISOString();
    const [updated] = await db
      .update(notes)
      .set({
        isPinned: !existing.isPinned,
        updatedAt: now,
      })
      .where(eq(notes.id, id))
      .returning();

    return parseNoteImages(updated);
  }
}
