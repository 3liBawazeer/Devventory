import { registerProjectsIpc } from '@main/features/projects/projects.ipc';
import { registerTasksIpc } from '@main/features/tasks/tasks.ipc';
import { registerNotesIpc } from '@main/features/notes/notes.ipc';
import { registerIssuesIpc } from '@main/features/issues/issues.ipc';
import { registerServicesIpc } from '@main/features/services/services.ipc';
import { registerDashboardIpc } from '@main/features/dashboard/dashboard.ipc';
import { registerSearchIpc } from '@main/features/search/search.ipc';
import { registerBackupIpc } from '@main/features/backup/backup.ipc';
import { registerSystemIpc } from '@main/features/system/system.ipc';
import { registerAiIpc } from '@main/features/ai/ai.ipc';
import { registerAppsIpc } from '@main/features/apps/apps.ipc';
import { registerQuickNotesIpc } from '@main/features/quick-notes/quick-notes.ipc';

export function registerAllIpcHandlers() {
  registerProjectsIpc();
  registerTasksIpc();
  registerNotesIpc();
  registerIssuesIpc();
  registerServicesIpc();
  registerAppsIpc();
  registerQuickNotesIpc();
  registerDashboardIpc();
  registerSearchIpc();
  registerBackupIpc();
  registerSystemIpc();
  registerAiIpc();
}
