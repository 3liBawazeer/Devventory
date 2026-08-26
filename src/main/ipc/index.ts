import { registerProjectsIpc } from './projects.ipc';
import { registerTasksIpc } from './tasks.ipc';
import { registerNotesIpc } from './notes.ipc';
import { registerIssuesIpc } from './issues.ipc';
import { registerServicesIpc } from './services.ipc';
import { registerDashboardIpc } from './dashboard.ipc';
import { registerSearchIpc } from './search.ipc';
import { registerBackupIpc } from './backup.ipc';
import { registerSystemIpc } from './system.ipc';

export function registerAllIpcHandlers() {
  registerProjectsIpc();
  registerTasksIpc();
  registerNotesIpc();
  registerIssuesIpc();
  registerServicesIpc();
  registerDashboardIpc();
  registerSearchIpc();
  registerBackupIpc();
  registerSystemIpc();
}
