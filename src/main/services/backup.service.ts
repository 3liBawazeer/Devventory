import { ProjectRepository } from '../repositories/project.repo';
import { TaskRepository } from '../repositories/task.repo';
import { NoteRepository } from '../repositories/note.repo';
import { IssueRepository } from '../repositories/issue.repo';
import { ServiceRepository } from '../repositories/service.repo';
import { ActivityRepository } from '../repositories/activity.repo';
import { getDatabasePath } from '../database/client';
import fs from 'fs';

export class BackupService {
  static async exportJsonData() {
    const projects = await ProjectRepository.getAll();
    const tasks = await TaskRepository.getAll();
    const notes = await NoteRepository.getAll();
    const issues = await IssueRepository.getAll();
    const services = await ServiceRepository.getAll();
    const activities = await ActivityRepository.getRecent(500);

    return {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      data: {
        projects,
        tasks,
        notes,
        issues,
        services,
        activities,
      },
    };
  }

  static getDatabaseFilePath() {
    return getDatabasePath();
  }
}
