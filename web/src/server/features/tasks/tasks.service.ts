import { TaskRepository } from './task.repository';
import { ActivityRepository } from '@/server/features/activity/activity.repository';
import { ProjectRepository } from '@/server/features/projects/project.repository';
import type { CreateTaskInput, MoveTaskInput, UpdateTaskInput } from '@/shared/features/tasks/task.types';

export class TasksService {
  static getAll(userId: number, projectId?: number, noteId?: number) {
    return TaskRepository.getAll(userId, projectId, noteId);
  }

  static getByNoteId(userId: number, noteId: number) {
    return TaskRepository.getByNoteId(userId, noteId);
  }

  static async create(userId: number, input: CreateTaskInput) {
    const task = await TaskRepository.create(userId, input);
    if (task.projectId !== null) await ProjectRepository.updateLastActivity(userId, task.projectId);
    await ActivityRepository.log(
      userId,
      'created_task',
      `تم إنشاء مهمة جديدة "${task.title}"`,
      task.projectId,
      'task',
      task.id
    );
    return task;
  }

  static async update(userId: number, input: UpdateTaskInput) {
    const task = await TaskRepository.update(userId, input);
    if (task.projectId !== null) await ProjectRepository.updateLastActivity(userId, task.projectId);
    const completed = task.status === 'done';
    await ActivityRepository.log(
      userId,
      completed ? 'completed_task' : 'updated_task',
      completed ? `تم إكمال المهمة "${task.title}"` : `تم تعديل المهمة "${task.title}"`,
      task.projectId,
      'task',
      task.id
    );
    return task;
  }

  static async delete(userId: number, id: number) {
    const task = await TaskRepository.delete(userId, id);
    if (task) {
      await ActivityRepository.log(
        userId,
        'deleted_task',
        `تم حذف المهمة "${task.title}"`,
        task.projectId,
        'task',
        task.id
      );
    }
    return task;
  }

  static async move(userId: number, input: MoveTaskInput) {
    const result = await TaskRepository.move(userId, input);
    if (result.statusChanged) {
      if (result.task.projectId !== null) {
        await ProjectRepository.updateLastActivity(userId, result.task.projectId);
      }
      const completed = result.task.status === 'done';
      await ActivityRepository.log(
        userId,
        completed ? 'completed_task' : 'updated_task',
        completed ? `تم إكمال المهمة "${result.task.title}"` : `تم تغيير حالة المهمة "${result.task.title}"`,
        result.task.projectId,
        'task',
        result.task.id
      );
    }
    return result.task;
  }
}
