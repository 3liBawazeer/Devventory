import { and, eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import { projects, projectApps, notes, issues } from '@/server/db/schema';

export async function assertProjectOwned(userId: number, projectId: number | null | undefined) {
  if (projectId == null) return null;
  const db = getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
    .limit(1);
  if (!project) {
    throw new Error('المشروع غير موجود');
  }
  return project;
}

export async function assertAppBelongsToProject(
  userId: number,
  appId: number | null | undefined,
  projectId: number | null | undefined
) {
  if (appId == null) return null;
  if (projectId == null) {
    throw new Error('التطبيق يتطلب تحديد المشروع');
  }
  const db = getDb();
  const [app] = await db
    .select()
    .from(projectApps)
    .where(
      and(
        eq(projectApps.id, appId),
        eq(projectApps.projectId, projectId),
        eq(projectApps.userId, userId)
      )
    )
    .limit(1);
  if (!app) {
    throw new Error('التطبيق لا ينتمي إلى المشروع المحدد');
  }
  return app;
}

export async function validateNoteScope(
  userId: number,
  noteId: number | null | undefined,
  projectId: number | null
) {
  if (noteId == null) return null;
  const db = getDb();
  const [note] = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .limit(1);
  if (!note) throw new Error('الملاحظة غير موجودة');
  if (note.projectId !== projectId) throw new Error('الملاحظة لا تنتمي إلى المشروع');
  return note;
}

export async function validateIssueScope(
  userId: number,
  issueId: number | null | undefined,
  projectId: number | null
) {
  if (issueId == null) return null;
  const db = getDb();
  const [issue] = await db
    .select()
    .from(issues)
    .where(and(eq(issues.id, issueId), eq(issues.userId, userId)))
    .limit(1);
  if (!issue) throw new Error('المشكلة غير موجودة');
  if (issue.projectId !== projectId) throw new Error('المشكلة لا تنتمي إلى المشروع');
  return issue;
}
