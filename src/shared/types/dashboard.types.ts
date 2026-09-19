import { Project } from './project.types';
import { Task } from './task.types';
import { Issue } from './issue.types';
import { ServiceItem } from './service.types';
import { ActivityLog } from './activity.types';

export interface DashboardMetrics {
  totalProjects: number;
  activeProjects: number;
  openIssues: number;
  pendingTasks: number;
  overdueTasks: number;
  upcomingRenewalsCount: number;
  monthlyExpenses: number;
  yearlyExpenses: number;
}

export interface UpcomingRenewal {
  serviceId: number;
  projectId: number | null;
  projectName: string;
  serviceName: string;
  provider?: string | null;
  cost: number;
  currency: string;
  renewalDate: string;
  daysRemaining: number;
}

export interface ProjectOverviewItem extends Project {
  pendingTasksCount: number;
  openIssuesCount: number;
  monthlyCost: number;
}

export interface DashboardData {
  metrics: DashboardMetrics;
  todaysTasks: Task[];
  overdueTasks: Task[];
  highPriorityIssues: Issue[];
  recentlyUpdatedProjects: Project[];
  upcomingRenewals: UpcomingRenewal[];
  recentActivities: ActivityLog[];
  projectOverviews: ProjectOverviewItem[];
}
