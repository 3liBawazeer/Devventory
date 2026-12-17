import { eq } from 'drizzle-orm';
import { getDb } from '@/server/db/client';
import {
  activities,
  issues,
  notes,
  projectApps,
  projects,
  quickNotes,
  serviceApps,
  servicesList,
  tasks,
} from '@/server/db/schema';
import { ProjectRepository } from '@/server/features/projects/project.repository';
import { TaskRepository } from '@/server/features/tasks/task.repository';
import { NoteRepository } from '@/server/features/notes/note.repository';
import { IssueRepository } from '@/server/features/issues/issue.repository';
import { ServiceRepository } from '@/server/features/services/service.repository';
import { ActivityRepository } from '@/server/features/activity/activity.repository';
import { AppsRepository } from '@/server/features/apps/apps.repository';
import { QuickNoteRepository } from '@/server/features/quick-notes/quick-note.repository';
import { APP_VERSION } from '@/shared/constants/app';

export interface BackupDataPayload {
  version?: string;
  exportedAt?: string;
  data: {
    projects?: Array<Record<string, unknown>>;
    apps?: Array<Record<string, unknown>>;
    notes?: Array<Record<string, unknown>>;
    quickNotes?: Array<Record<string, unknown>>;
    issues?: Array<Record<string, unknown>>;
    tasks?: Array<Record<string, unknown>>;
    services?: Array<Record<string, unknown>>;
    activities?: Array<Record<string, unknown>>;
  };
}

export interface ImportSummary {
  projects: number;
  apps: number;
  notes: number;
  quickNotes: number;
  issues: number;
  tasks: number;
  services: number;
}

function asNullableString(val: unknown): string | null {
  return typeof val === 'string' && val.length > 0 ? val : null;
}

function asNumber(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function asOptionalId(val: unknown): number | null {
  return typeof val === 'number' && Number.isInteger(val) && val > 0 ? val : null;
}

function remapId(map: Map<number, number>, oldId: unknown): number | null {
  const id = asOptionalId(oldId);
  return id ? (map.get(id) ?? null) : null;
}

export class BackupService {
  static async exportJsonData(userId: number) {
    const [allProjects, allTasks, allNotes, allQuickNotes, allIssues, allServices, allActivities] =
      await Promise.all([
        ProjectRepository.getAll(userId),
        TaskRepository.getAll(userId),
        NoteRepository.getAll(userId),
        QuickNoteRepository.getAll(userId),
        IssueRepository.getAll(userId),
        ServiceRepository.getAll(userId),
        ActivityRepository.getRecent(userId, 500),
      ]);
    const allApps = (
      await Promise.all(allProjects.map((project) => AppsRepository.getAll(userId, project.id)))
    ).flat();

    return {
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        projects: allProjects,
        tasks: allTasks,
        notes: allNotes,
        quickNotes: allQuickNotes,
        issues: allIssues,
        services: allServices,
        activities: allActivities,
        apps: allApps,
      },
    };
  }

  static async importJsonData(
    userId: number,
    payload: BackupDataPayload,
    mode: 'merge' | 'replace' = 'merge'
  ): Promise<ImportSummary> {
    const rawData = payload?.data;
    if (!rawData || typeof rawData !== 'object') {
      throw new Error('صيغة ملف النسخة الاحتياطية غير صالحة (حقل data مفقود)');
    }

    const db = getDb();
    const now = new Date().toISOString();

    return db.transaction(async (tx) => {
      if (mode === 'replace') {
        await tx.delete(activities).where(eq(activities.userId, userId));
        await tx.delete(quickNotes).where(eq(quickNotes.userId, userId));
        await tx.delete(tasks).where(eq(tasks.userId, userId));
        await tx.delete(issues).where(eq(issues.userId, userId));
        await tx.delete(notes).where(eq(notes.userId, userId));
        await tx.delete(servicesList).where(eq(servicesList.userId, userId));
        await tx.delete(projectApps).where(eq(projectApps.userId, userId));
        await tx.delete(projects).where(eq(projects.userId, userId));
      }

      const projectIdMap = new Map<number, number>();
      const appIdMap = new Map<number, number>();
      const noteIdMap = new Map<number, number>();
      const issueIdMap = new Map<number, number>();

      const summary: ImportSummary = {
        projects: 0,
        apps: 0,
        notes: 0,
        quickNotes: 0,
        issues: 0,
        tasks: 0,
        services: 0,
      };

      // 1. Projects
      for (const p of rawData.projects ?? []) {
        if (typeof p.name !== 'string' || !p.name.trim()) continue;
        const [inserted] = await tx
          .insert(projects)
          .values({
            userId,
            name: p.name.trim(),
            description: asNullableString(p.description),
            status: (asNullableString(p.status) as typeof projects.$inferInsert.status) || 'active',
            priority:
              (asNullableString(p.priority) as typeof projects.$inferInsert.priority) || 'medium',
            folderPath: asNullableString(p.folderPath),
            liveUrl: asNullableString(p.liveUrl),
            stagingUrl: asNullableString(p.stagingUrl),
            documentationUrl: asNullableString(p.documentationUrl),
            clientName: asNullableString(p.clientName),
            clientCompany: asNullableString(p.clientCompany),
            clientPhone: asNullableString(p.clientPhone),
            clientEmail: asNullableString(p.clientEmail),
            agreedAmount: asNumber(p.agreedAmount, 0),
            paidAmount: asNumber(p.paidAmount, 0),
            currency: asNullableString(p.currency) || 'USD',
            deliveryDate: asNullableString(p.deliveryDate),
            credentialsReference: asNullableString(p.credentialsReference),
            createdAt: asNullableString(p.createdAt) || now,
            updatedAt: asNullableString(p.updatedAt) || now,
            lastActivityAt: asNullableString(p.lastActivityAt) || now,
          })
          .returning({ id: projects.id });
        const oldId = asOptionalId(p.id);
        if (oldId) projectIdMap.set(oldId, inserted.id);
        summary.projects += 1;
      }

      // 2. Project Apps
      for (const a of rawData.apps ?? []) {
        const newProjectId = remapId(projectIdMap, a.projectId);
        if (!newProjectId || typeof a.name !== 'string' || !a.name.trim()) continue;
        const [inserted] = await tx
          .insert(projectApps)
          .values({
            userId,
            projectId: newProjectId,
            name: a.name.trim(),
            appType:
              (asNullableString(a.appType) as typeof projectApps.$inferInsert.appType) || 'web',
            folderPath: asNullableString(a.folderPath),
            port: typeof a.port === 'number' ? a.port : null,
            devUrl: asNullableString(a.devUrl),
            liveUrl: asNullableString(a.liveUrl),
            repoUrl: asNullableString(a.repoUrl),
            runCommand: asNullableString(a.runCommand),
            techStack: asNullableString(a.techStack),
            notes: asNullableString(a.notes),
            currentBranch: asNullableString(a.currentBranch),
            productionBranch: asNullableString(a.productionBranch),
            createdAt: asNullableString(a.createdAt) || now,
            updatedAt: asNullableString(a.updatedAt) || now,
          })
          .returning({ id: projectApps.id });
        const oldId = asOptionalId(a.id);
        if (oldId) appIdMap.set(oldId, inserted.id);
        summary.apps += 1;
      }

      // 3. Notes
      for (const n of rawData.notes ?? []) {
        if (typeof n.title !== 'string' || !n.title.trim()) continue;
        const imagesJson =
          asNullableString(n.imagesJson) ||
          (Array.isArray(n.images) ? JSON.stringify(n.images) : null);
        const [inserted] = await tx
          .insert(notes)
          .values({
            userId,
            projectId: remapId(projectIdMap, n.projectId),
            appId: remapId(appIdMap, n.appId),
            title: n.title.trim(),
            content: asNullableString(n.content),
            contentHtml: asNullableString(n.contentHtml),
            imagesJson,
            noteType:
              (asNullableString(n.noteType) as typeof notes.$inferInsert.noteType) || 'general',
            isPinned: Boolean(n.isPinned),
            createdAt: asNullableString(n.createdAt) || now,
            updatedAt: asNullableString(n.updatedAt) || now,
          })
          .returning({ id: notes.id });
        const oldId = asOptionalId(n.id);
        if (oldId) noteIdMap.set(oldId, inserted.id);
        summary.notes += 1;
      }

      // 4. Issues
      for (const i of rawData.issues ?? []) {
        if (typeof i.title !== 'string' || !i.title.trim()) continue;
        const [inserted] = await tx
          .insert(issues)
          .values({
            userId,
            projectId: remapId(projectIdMap, i.projectId),
            appId: remapId(appIdMap, i.appId),
            noteId: remapId(noteIdMap, i.noteId),
            title: i.title.trim(),
            description: asNullableString(i.description),
            status: (asNullableString(i.status) as typeof issues.$inferInsert.status) || 'open',
            priority:
              (asNullableString(i.priority) as typeof issues.$inferInsert.priority) || 'high',
            severity:
              (asNullableString(i.severity) as typeof issues.$inferInsert.severity) || 'medium',
            resolution: asNullableString(i.resolution),
            createdAt: asNullableString(i.createdAt) || now,
            updatedAt: asNullableString(i.updatedAt) || now,
            resolvedAt: asNullableString(i.resolvedAt),
          })
          .returning({ id: issues.id });
        const oldId = asOptionalId(i.id);
        if (oldId) issueIdMap.set(oldId, inserted.id);
        summary.issues += 1;
      }

      // 5. Tasks
      for (const t of rawData.tasks ?? []) {
        if (typeof t.title !== 'string' || !t.title.trim()) continue;
        await tx.insert(tasks).values({
          userId,
          projectId: remapId(projectIdMap, t.projectId),
          appId: remapId(appIdMap, t.appId),
          noteId: remapId(noteIdMap, t.noteId),
          issueId: remapId(issueIdMap, t.issueId),
          title: t.title.trim(),
          description: asNullableString(t.description),
          lineNumber: typeof t.lineNumber === 'number' ? t.lineNumber : null,
          status: (asNullableString(t.status) as typeof tasks.$inferInsert.status) || 'todo',
          priority:
            (asNullableString(t.priority) as typeof tasks.$inferInsert.priority) || 'medium',
          dueDate: asNullableString(t.dueDate),
          completedAt: asNullableString(t.completedAt),
          position: asNumber(t.position, 0),
          createdAt: asNullableString(t.createdAt) || now,
          updatedAt: asNullableString(t.updatedAt) || now,
        });
        summary.tasks += 1;
      }

      // 6. Quick Notes
      for (const qn of rawData.quickNotes ?? []) {
        if (typeof qn.content !== 'string' || !qn.content.trim()) continue;
        await tx.insert(quickNotes).values({
          userId,
          content: qn.content.trim(),
          projectId: remapId(projectIdMap, qn.projectId),
          appId: remapId(appIdMap, qn.appId),
          priority:
            (asNullableString(qn.priority) as typeof quickNotes.$inferInsert.priority) || 'medium',
          position: asNumber(qn.position, 0),
          isDone: Boolean(qn.isDone),
          isPinned: Boolean(qn.isPinned),
          createdAt: asNullableString(qn.createdAt) || now,
          updatedAt: asNullableString(qn.updatedAt) || now,
        });
        summary.quickNotes += 1;
      }

      // 7. Services
      for (const s of rawData.services ?? []) {
        if (typeof s.serviceName !== 'string' || !s.serviceName.trim()) continue;
        const primaryAppId = remapId(appIdMap, s.appId);
        const [inserted] = await tx
          .insert(servicesList)
          .values({
            userId,
            projectId: remapId(projectIdMap, s.projectId),
            appId: primaryAppId,
            serviceName: s.serviceName.trim(),
            provider: asNullableString(s.provider),
            emailAccount: asNullableString(s.emailAccount),
            planName: asNullableString(s.planName),
            cost: asNumber(s.cost, 0),
            currency: asNullableString(s.currency) || 'USD',
            billingCycle:
              (asNullableString(s.billingCycle) as typeof servicesList.$inferInsert.billingCycle) ||
              'monthly',
            renewalDate: asNullableString(s.renewalDate),
            dashboardUrl: asNullableString(s.dashboardUrl),
            localFolderPath: asNullableString(s.localFolderPath),
            notes: asNullableString(s.notes),
            status:
              (asNullableString(s.status) as typeof servicesList.$inferInsert.status) || 'active',
            createdAt: asNullableString(s.createdAt) || now,
            updatedAt: asNullableString(s.updatedAt) || now,
          })
          .returning({ id: servicesList.id });

        const linkedAppIds = new Set<number>();
        if (primaryAppId) linkedAppIds.add(primaryAppId);
        if (Array.isArray(s.appIds)) {
          for (const oldAId of s.appIds) {
            const mapped = remapId(appIdMap, oldAId);
            if (mapped) linkedAppIds.add(mapped);
          }
        }
        for (const newAppId of linkedAppIds) {
          await tx
            .insert(serviceApps)
            .values({ serviceId: inserted.id, appId: newAppId })
            .onConflictDoNothing();
        }
        summary.services += 1;
      }

      // 8. Activities
      for (const act of rawData.activities ?? []) {
        if (typeof act.actionType !== 'string' || typeof act.description !== 'string') continue;
        await tx.insert(activities).values({
          userId,
          projectId: remapId(projectIdMap, act.projectId),
          actionType: act.actionType,
          entityType: asNullableString(act.entityType),
          entityId: asOptionalId(act.entityId),
          description: act.description,
          createdAt: asNullableString(act.createdAt) || now,
        });
      }

      return summary;
    });
  }
}
