export interface ActivityLog {
  id: number;
  projectId?: number | null;
  actionType: string;
  entityType?: string | null;
  entityId?: number | null;
  description: string;
  createdAt: string;
}
