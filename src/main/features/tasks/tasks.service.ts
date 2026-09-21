import { CreateTaskInput, MoveTaskInput, UpdateTaskInput } from '@shared/features/tasks/task.types';
import { ActivityRepository } from '@main/features/activity/activity.repository';
import { ProjectRepository } from '@main/features/projects/project.repository';
import { TaskRepository } from './task.repository';

export class TasksService {
  static getAll(projectId?: number, noteId?: number) { return TaskRepository.getAll(projectId, noteId); }
  static getByNoteId(noteId: number) { return TaskRepository.getByNoteId(noteId); }

  static async create(input: CreateTaskInput) {
    const task = await TaskRepository.create(input);
    if (task.projectId !== null) await ProjectRepository.updateLastActivity(task.projectId);
    await ActivityRepository.log('created_task', `تم إنشاء مهمة جديدة "${task.title}"`, task.projectId, 'task', task.id);
    return task;
  }

  static async update(input: UpdateTaskInput) {
    const task = await TaskRepository.update(input);
    if (task.projectId !== null) await ProjectRepository.updateLastActivity(task.projectId);
    const completed = task.status === 'done';
    await ActivityRepository.log(
      completed ? 'completed_task' : 'updated_task',
      completed ? `تم إكمال المهمة "${task.title}"` : `تم تعديل المهمة "${task.title}"`,
      task.projectId,
      'task',
      task.id
    );
    return task;
  }

  static async delete(id: number) {
    const task = await TaskRepository.delete(id);
    if (task) await ActivityRepository.log('deleted_task', `تم حذف المهمة "${task.title}"`, task.projectId, 'task', task.id);
    return task;
  }

  static async move(input: MoveTaskInput) {
    const result = await TaskRepository.move(input);
    if (result.statusChanged) {
      if (result.task.projectId !== null) await ProjectRepository.updateLastActivity(result.task.projectId);
      const completed = result.task.status === 'done';
      await ActivityRepository.log(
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
