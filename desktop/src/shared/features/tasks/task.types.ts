export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: number;
  projectId: number | null;
  appId?: number | null;
  noteId?: number | null;
  issueId?: number | null;
  title: string;
  description?: string | null;
  lineNumber?: number | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string | null;
  completedAt?: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  projectId: number | null;
  appId?: number | null;
  noteId?: number;
  issueId?: number;
  title: string;
  description?: string;
  lineNumber?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {
  id: number;
}

export interface MoveTaskInput {
  taskId: number;
  toStatus: TaskStatus;
  beforeTaskId?: number | null;
  afterTaskId?: number | null;
}
