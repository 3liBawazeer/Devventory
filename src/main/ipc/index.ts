import { registerProjectsIpc } from './projects.ipc';
import { registerTasksIpc } from './tasks.ipc';
import { registerNotesIpc } from './notes.ipc';
import { registerIssuesIpc } from './issues.ipc';
import { registerServicesIpc } from './services.ipc';
import { registerDashboardIpc } from './dashboard.ipc';
import { registerSearchIpc } from './search.ipc';
import { registerBackupIpc } from './backup.ipc';
import { registerSystemIpc } from './system.ipc';
import { registerAiIpc } from './ai.ipc';
import { registerAppsIpc } from './apps.ipc';

export function registerAllIpcHandlers() {
  registerProjectsIpc();
  registerTasksIpc();
  registerNotesIpc();
  registerIssuesIpc();
  registerServicesIpc();
  registerAppsIpc();
  registerDashboardIpc();
  registerSearchIpc();
  registerBackupIpc();
  registerSystemIpc();
  registerAiIpc();
}
