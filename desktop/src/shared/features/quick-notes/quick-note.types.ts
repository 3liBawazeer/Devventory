export type QuickNotePriority = 'low' | 'medium' | 'high' | 'urgent';

export interface QuickNote {
  id: number;
  content: string;
  projectId: number | null;
  appId: number | null;
  priority: QuickNotePriority;
  position: number;
  isDone: boolean;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  projectName?: string | null;
  appName?: string | null;
  pendingTasksCount?: number;
}

export interface CreateQuickNoteInput {
  content: string;
  projectId?: number | null;
  appId?: number | null;
  priority?: QuickNotePriority;
  isPinned?: boolean;
}

export interface UpdateQuickNoteInput {
  id: number;
  content?: string;
  projectId?: number | null;
  appId?: number | null;
  priority?: QuickNotePriority;
  position?: number;
  isDone?: boolean;
  isPinned?: boolean;
}

export interface ReorderQuickNotesInput {
  orderedIds: number[];
}
