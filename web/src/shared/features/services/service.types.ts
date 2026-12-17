export type BillingCycle = 'daily' | 'monthly' | 'yearly' | 'other' | 'one_time' | 'free';
export type ServiceStatus = 'active' | 'cancelled' | 'expired';

export interface ServiceItem {
  id: number;
  projectId: number | null;
  appId?: number | null;
  appName?: string | null;
  appIds?: number[];
  linkedApps?: { id: number; name: string; appType: string }[];
  serviceName: string;
  provider?: string | null;
  emailAccount?: string | null;
  planName?: string | null;
  cost: number;
  currency: string;
  billingCycle: BillingCycle;
  renewalDate?: string | null;
  dashboardUrl?: string | null;
  localFolderPath?: string | null;
  notes?: string | null;
  status: ServiceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateServiceInput {
  projectId: number | null;
  appId?: number | null;
  appIds?: number[];
  serviceName: string;
  provider?: string;
  emailAccount?: string;
  planName?: string;
  cost: number;
  currency?: string;
  billingCycle: BillingCycle;
  renewalDate?: string;
  dashboardUrl?: string;
  localFolderPath?: string;
  notes?: string;
  status?: ServiceStatus;
}

export interface UpdateServiceInput extends Partial<CreateServiceInput> {
  id: number;
}
