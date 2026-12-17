import { ProjectRepository } from '@/server/features/projects/project.repository';
import { TaskRepository } from '@/server/features/tasks/task.repository';
import { IssueRepository } from '@/server/features/issues/issue.repository';
import { ServiceRepository } from '@/server/features/services/service.repository';
import { ActivityRepository } from '@/server/features/activity/activity.repository';
import type { DashboardData } from '@/shared/features/dashboard/dashboard.types';

export class DashboardService {
  static async getDashboardData(userId: number): Promise<DashboardData> {
    const [allProjects, taskStats, issueStats, upcomingRenewals, expenses, recentActivities] =
      await Promise.all([
        ProjectRepository.getAll(userId),
        TaskRepository.getPendingAndOverdue(userId),
        IssueRepository.getOpenAndHighPriority(userId),
        ServiceRepository.getUpcomingRenewals(userId),
        ServiceRepository.calculateExpenses(userId),
        ActivityRepository.getRecent(userId, 15),
      ]);

    const activeProjects = allProjects.filter((p) =>
      ['active', 'waiting_client', 'waiting_payment', 'waiting_content'].includes(p.status)
    );

    const projectOverviews = await Promise.all(
      activeProjects.slice(0, 6).map(async (project) => {
        const [pTasks, pIssues, pServices] = await Promise.all([
          TaskRepository.getAll(userId, project.id),
          IssueRepository.getAll(userId, project.id),
          ServiceRepository.getAll(userId, project.id),
        ]);

        const pPendingTasks = pTasks.filter((t) => t.status !== 'done').length;
        const pOpenIssues = pIssues.filter((i) => i.status !== 'closed').length;

        let pMonthlyCost = 0;
        for (const s of pServices) {
          if (s.status === 'active') {
            if (s.billingCycle === 'daily') pMonthlyCost += (s.cost * 365) / 12;
            else if (s.billingCycle === 'monthly') pMonthlyCost += s.cost;
            else if (s.billingCycle === 'yearly') pMonthlyCost += s.cost / 12;
          }
        }

        return {
          ...project,
          pendingTasksCount: pPendingTasks,
          openIssuesCount: pOpenIssues,
          monthlyCost: Math.round(pMonthlyCost * 100) / 100,
        };
      })
    );

    return {
      metrics: {
        totalProjects: allProjects.length,
        activeProjects: activeProjects.length,
        openIssues: issueStats.open.length,
        pendingTasks: taskStats.pending.length,
        overdueTasks: taskStats.overdue.length,
        upcomingRenewalsCount: upcomingRenewals.length,
        monthlyExpenses: expenses.monthly,
        yearlyExpenses: expenses.yearly,
      },
      todaysTasks: taskStats.todayTasks,
      overdueTasks: taskStats.overdue,
      highPriorityIssues: issueStats.highPriority,
      recentlyUpdatedProjects: allProjects.slice(0, 5),
      upcomingRenewals,
      recentActivities,
      projectOverviews,
    };
  }
}
