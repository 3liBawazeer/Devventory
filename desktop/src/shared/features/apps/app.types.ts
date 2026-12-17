export type AppType = 'mobile' | 'web' | 'backend' | 'admin' | 'package' | 'other';

export interface ProjectApp {
  id: number;
  projectId: number;
  name: string;
  appType: AppType;
  folderPath?: string | null;
  port?: number | null;
  devUrl?: string | null;
  liveUrl?: string | null;
  repoUrl?: string | null;
  runCommand?: string | null;
  techStack?: string | null;
  notes?: string | null;
  currentBranch?: string | null;
  productionBranch?: string | null;
  totalMonthlyCost?: number;
  linkedServicesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAppInput {
  projectId: number;
  name: string;
  appType?: AppType;
  folderPath?: string;
  port?: number | null;
  devUrl?: string;
  liveUrl?: string;
  repoUrl?: string;
  runCommand?: string;
  techStack?: string;
  notes?: string;
  currentBranch?: string;
  productionBranch?: string;
}

export interface UpdateAppInput extends Partial<CreateAppInput> {
  id: number;
}
