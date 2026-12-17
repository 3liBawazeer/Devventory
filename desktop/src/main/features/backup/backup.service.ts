import { ProjectRepository } from '@main/features/projects/project.repository';
import { TaskRepository } from '@main/features/tasks/task.repository';
import { NoteRepository } from '@main/features/notes/note.repository';
import { IssueRepository } from '@main/features/issues/issue.repository';
import { ServiceRepository } from '@main/features/services/service.repository';
import { ActivityRepository } from '@main/features/activity/activity.repository';
import { getDatabasePath } from '@main/database/client';
import { AppsRepository } from '@main/features/apps/apps.repository';
import { QuickNoteRepository } from '@main/features/quick-notes/quick-note.repository';
import { APP_VERSION } from '@shared/constants/app';
import fs from 'fs';

export class BackupService {
  static async exportJsonData() {
    const projects = await ProjectRepository.getAll();
    const tasks = await TaskRepository.getAll();
    const notes = await NoteRepository.getAll();
    const issues = await IssueRepository.getAll();
    const services = await ServiceRepository.getAll();
    const activities = await ActivityRepository.getRecent(500);
    const apps = (await Promise.all(projects.map((project) => AppsRepository.getAll(project.id)))).flat();
    const quickNotes = await QuickNoteRepository.getAll();

    return {
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        projects,
        tasks,
        notes,
        issues,
        services,
        activities,
        apps,
        quickNotes,
      },
    };
  }

  static getDatabaseFilePath() {
    return getDatabasePath();
  }
}
