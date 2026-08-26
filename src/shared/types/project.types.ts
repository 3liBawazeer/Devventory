export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived';
export type ProjectPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Project {
  id: number;
  name: string;
  description?: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  folderPath?: string | null;
  repoFrontend?: string | null;
  repoBackend?: string | null;
  liveUrl?: string | null;
  stagingUrl?: string | null;
  documentationUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  lastActivityAt: string;
}

export interface CreateProjectInput {
  name: string;
  description?: string;
  status?: ProjectStatus;
  priority?: ProjectPriority;
  folderPath?: string;
  repoFrontend?: string;
  repoBackend?: string;
  liveUrl?: string;
  stagingUrl?: string;
  documentationUrl?: string;
  technologyIds?: number[];
}

export interface UpdateProjectInput extends Partial<CreateProjectInput> {
  id: number;
}
