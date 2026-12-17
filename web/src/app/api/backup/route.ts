import { z } from 'zod';
import { parseBody, withAuth } from '@/server/http/route-handler';
import { BackupService, type BackupDataPayload } from '@/server/features/backup/backup.service';

const importBackupSchema = z.object({
  mode: z.enum(['merge', 'replace']).default('merge'),
  payload: z.object({
    version: z.string().optional(),
    exportedAt: z.string().optional(),
    data: z.object({
      projects: z.array(z.record(z.string(), z.unknown())).optional(),
      apps: z.array(z.record(z.string(), z.unknown())).optional(),
      notes: z.array(z.record(z.string(), z.unknown())).optional(),
      quickNotes: z.array(z.record(z.string(), z.unknown())).optional(),
      issues: z.array(z.record(z.string(), z.unknown())).optional(),
      tasks: z.array(z.record(z.string(), z.unknown())).optional(),
      services: z.array(z.record(z.string(), z.unknown())).optional(),
      activities: z.array(z.record(z.string(), z.unknown())).optional(),
    }),
  }),
});

export const GET = withAuth(async ({ userId }) => {
  return BackupService.exportJsonData(userId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const { payload, mode } = await parseBody(request, importBackupSchema);
  return BackupService.importJsonData(userId, payload as BackupDataPayload, mode);
});
