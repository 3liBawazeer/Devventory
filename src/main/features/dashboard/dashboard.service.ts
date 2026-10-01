import { ProjectRepository } from '@main/features/projects/project.repository';
import { TaskRepository } from '@main/features/tasks/task.repository';
import { IssueRepository } from '@main/features/issues/issue.repository';
import { ServiceRepository } from '@main/features/services/service.repository';
import { ActivityRepository } from '@main/features/activity/activity.repository';
import { DashboardData } from '@shared/features/dashboard/dashboard.types';

export class DashboardService {
  static async getDashboardData(): Promise<DashboardData> {
    const allProjects = await ProjectRepository.getAll();
    const activeProjects = allProjects.filter((p) =>
      ['active', 'waiting_client', 'waiting_payment', 'waiting_content'].includes(p.status)
    );

    const { pending, overdue, todayTasks } = await TaskRepository.getPendingAndOverdue();
    const { open, highPriority } = await IssueRepository.getOpenAndHighPriority();

    const upcomingRenewals = await ServiceRepository.getUpcomingRenewals();
    const expenses = await ServiceRepository.calculateExpenses();
    const recentActivities = await ActivityRepository.getRecent(15);

    // Build project overviews with pending tasks, open issues & monthly cost
    const projectOverviews = [];
    for (const project of activeProjects.slice(0, 6)) {
      const pTasks = await TaskRepository.getAll(project.id);
      const pIssues = await IssueRepository.getAll(project.id);
      const pServices = await ServiceRepository.getAll(project.id);

      const pPendingTasks = pTasks.filter((t) => t.status !== 'done').length;
      const pOpenIssues = pIssues.filter((i) => i.status !== 'closed').length;

      let pMonthlyCost = 0;
      for (const s of pServices) {
        if (s.status === 'active') {
          if (s.billingCycle === 'daily') pMonthlyCost += s.cost * 365 / 12;
          else if (s.billingCycle === 'monthly') pMonthlyCost += s.cost;
          else if (s.billingCycle === 'yearly') pMonthlyCost += s.cost / 12;
        }
      }

      projectOverviews.push({
        ...project,
        pendingTasksCount: pPendingTasks,
        openIssuesCount: pOpenIssues,
        monthlyCost: Math.round(pMonthlyCost * 100) / 100,
      });
    }

    return {
      metrics: {
        totalProjects: allProjects.length,
        activeProjects: activeProjects.length,
        openIssues: open.length,
        pendingTasks: pending.length,
        overdueTasks: overdue.length,
        upcomingRenewalsCount: upcomingRenewals.length,
        monthlyExpenses: expenses.monthly,
        yearlyExpenses: expenses.yearly,
      },
      todaysTasks: todayTasks,
      overdueTasks: overdue,
      highPriorityIssues: highPriority,
      recentlyUpdatedProjects: allProjects.slice(0, 5),
      upcomingRenewals,
      recentActivities,
      projectOverviews,
    };
  }
}
