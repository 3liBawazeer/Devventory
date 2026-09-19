export type IssueStatus = 'open' | 'in_progress' | 'blocked' | 'resolved' | 'closed';
export type IssuePriority = 'low' | 'medium' | 'high' | 'critical';
export type IssueSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface Issue {
  id: number;
  projectId: number | null;
  appId?: number | null;
  noteId?: number | null;
  title: string;
  description?: string | null;
  status: IssueStatus;
  priority: IssuePriority;
  severity: IssueSeverity;
  resolution?: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
}

export interface CreateIssueInput {
  projectId: number | null;
  appId?: number | null;
  noteId?: number | null;
  title: string;
  description?: string;
  status?: IssueStatus;
  priority?: IssuePriority;
  severity?: IssueSeverity;
}

export interface UpdateIssueInput extends Partial<CreateIssueInput> {
  id: number;
  resolution?: string;
}
