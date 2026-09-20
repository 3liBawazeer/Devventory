export type ProjectStatus =
  | 'active'
  | 'waiting_client'
  | 'waiting_payment'
  | 'waiting_content'
  | 'paused'
  | 'completed'
  | 'archived';
export type ProjectPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Project {
  id: number;
  name: string;
  description?: string | null;
  status: ProjectStatus;
  priority: ProjectPriority;
  folderPath?: string | null;
  liveUrl?: string | null;
  stagingUrl?: string | null;
  documentationUrl?: string | null;
  clientName?: string | null;
  clientCompany?: string | null;
  clientPhone?: string | null;
  clientEmail?: string | null;
  agreedAmount: number;
  paidAmount: number;
  currency: string;
  deliveryDate?: string | null;
  credentialsReference?: string | null;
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
  liveUrl?: string;
  stagingUrl?: string;
  documentationUrl?: string;
  clientName?: string;
  clientCompany?: string;
  clientPhone?: string;
  clientEmail?: string;
  agreedAmount?: number;
  paidAmount?: number;
  currency?: string;
  deliveryDate?: string;
  credentialsReference?: string;
  technologyIds?: number[];
}

export interface UpdateProjectInput extends Partial<CreateProjectInput> {
  id: number;
}
