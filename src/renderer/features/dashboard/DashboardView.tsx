import React, { useEffect, useState } from 'react';
import {
  FolderKanban,
  CheckSquare,
  AlertTriangle,
  Server,
  Clock,
  RefreshCw,
  Activity,
  Plus,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { DashboardData } from '@shared/types/dashboard.types';
import { formatCurrency, formatRelativeTime, formatDate } from '../../lib/formatters';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import { getPriorityLabel, cn } from '../../lib/utils';

interface DashboardViewProps {
  onNavigateToProject: (projectId: number, tab?: 'tasks' | 'services' | 'issues' | 'notes') => void;
  onOpenNewTaskModal: () => void;
  onOpenNewProjectModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigateToProject,
  onOpenNewTaskModal,
  onOpenNewProjectModal,
}) => {
  const { isRTL, language, t } = useLanguage();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const res = await window.api.dashboard.getData();
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center gap-3 text-muted-foreground text-xs">
          <RefreshCw className="h-4 w-4 animate-spin text-primary" />
          <span>{t.common.loading}</span>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const {
    metrics,
    todaysTasks,
    overdueTasks,
    highPriorityIssues,
    upcomingRenewals,
    recentActivities,
    projectOverviews,
  } = data;

  return (
    <div className="p-6 space-y-5 w-full animate-in fade-in-0 duration-200">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-base font-bold text-foreground tracking-tight">{t.dashboard.title}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isRTL ? 'لوحة القيادة الموحدة لمتابعة الإنتاجية ومؤشرات المشاريع' : 'Unified command dashboard for project performance and metrics'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={fetchDashboardData}
            variant="outline"
            size="sm"
            className="h-7 gap-1.5 text-[11px] bg-secondary/60 hover:bg-secondary text-foreground border-border/70 rounded-md"
          >
            <RefreshCw className="h-3 w-3 text-muted-foreground" />
            {t.dashboard.refresh}
          </Button>
          <Button
            onClick={onOpenNewTaskModal}
            size="sm"
            className="h-7 gap-1.5 text-[11px] bg-foreground text-background hover:bg-foreground/90 font-medium rounded-md shadow-2xs"
          >
            <Plus className="h-3 w-3" />
            {t.dashboard.newTask}
          </Button>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { icon: FolderKanban, label: t.dashboard.metrics.projects, value: `${metrics.activeProjects}/${metrics.totalProjects}` },
          { icon: CheckSquare, label: t.dashboard.metrics.pendingTasks, value: metrics.pendingTasks },
          { icon: Clock, label: t.dashboard.metrics.overdueTasks, value: metrics.overdueTasks, highlight: metrics.overdueTasks > 0 ? 'text-rose-500' : '' },
          { icon: AlertTriangle, label: t.dashboard.metrics.openIssues, value: metrics.openIssues, highlight: metrics.openIssues > 0 ? 'text-rose-500' : '' },
          { icon: Server, label: t.dashboard.metrics.renewals, value: metrics.upcomingRenewalsCount },
          { icon: null, label: t.dashboard.metrics.monthlyCost, value: formatCurrency(metrics.monthlyExpenses, 'USD', language) },
        ].map((m, i) => (
          <div
            key={i}
            className="bg-card border border-border/70 rounded-xl p-3.5 shadow-card hover:shadow-elevated transition-all duration-300 ease-out"
          >
            <div className="flex items-center gap-2 mb-1.5">
              {m.icon && <m.icon className="h-3.5 w-3.5 text-muted-foreground" />}
              <span className="text-[11px] text-muted-foreground font-medium truncate">{m.label}</span>
            </div>
            <p className={cn("text-lg font-bold font-mono tracking-tight text-foreground", m.highlight)}>
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Left 3 cols */}
        <div className="lg:col-span-3 space-y-4">
          {/* My Focus */}
          {(overdueTasks.length > 0 || todaysTasks.length > 0) && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between py-3 px-4 border-b border-border/40">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-3.5 w-3.5 text-primary" />
                  <CardTitle className="text-xs">{t.dashboard.needsAttention}</CardTitle>
                </div>
                <Badge variant="secondary" className="text-[10px] font-mono">
                  {overdueTasks.length + todaysTasks.length}
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {overdueTasks.map((tItem) => (
                    <div
                      key={`o-${tItem.id}`}
                      onClick={() => onNavigateToProject(tItem.projectId, 'tasks')}
                      className="flex items-center justify-between py-2.5 px-4 hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                        <span className="text-xs font-semibold text-foreground truncate">{tItem.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] text-muted-foreground font-mono">{formatDate(tItem.dueDate, language)}</span>
                        <Badge variant="destructive" className="text-[10px]">{t.common.overdue}</Badge>
                      </div>
                    </div>
                  ))}
                  {todaysTasks.map((tItem) => (
                    <div
                      key={`t-${tItem.id}`}
                      onClick={() => onNavigateToProject(tItem.projectId, 'tasks')}
                      className="flex items-center justify-between py-2.5 px-4 hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                        <span className="text-xs font-semibold text-foreground truncate">{tItem.title}</span>
                      </div>
                      <Badge variant="warning" className="text-[10px] shrink-0">{t.common.today}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Critical Issues */}
          {highPriorityIssues.length > 0 && (
            <Card className="border-rose-500/20">
              <CardHeader className="flex flex-row items-center justify-between py-3 px-4 border-b border-border/40">
                <div className="flex items-center gap-2 text-rose-500">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <CardTitle className="text-xs text-rose-500">{t.dashboard.criticalIssues}</CardTitle>
                </div>
                <Badge variant="destructive" className="text-[10px]">{highPriorityIssues.length}</Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {highPriorityIssues.map((issue) => (
                    <div
                      key={issue.id}
                      onClick={() => onNavigateToProject(issue.projectId, 'issues')}
                      className="flex items-center justify-between py-2.5 px-4 hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{issue.title}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{issue.description || '—'}</p>
                      </div>
                      <Badge variant="destructive" className="text-[10px] font-sans font-semibold shrink-0">{getPriorityLabel(issue.priority, isRTL)}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Active Projects */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between py-3 px-4 border-b border-border/40">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-3.5 w-3.5 text-primary" />
                <CardTitle className="text-xs">{t.dashboard.activeProjects}</CardTitle>
              </div>
              <Button onClick={onOpenNewProjectModal} variant="ghost" size="sm" className="text-[11px] text-primary h-6 font-semibold">
                + {t.common.create}
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="text-muted-foreground border-b border-border/40">
                    <th className="py-2 px-4 font-medium text-[11px] text-start">{t.projects.table.name}</th>
                    <th className="py-2 px-4 font-medium text-[11px] text-start">{t.projects.table.priority}</th>
                    <th className="py-2 px-4 font-medium text-[11px] text-start">{t.tasks.title}</th>
                    <th className="py-2 px-4 font-medium text-[11px] text-start">{t.sidebar.issues}</th>
                    <th className="py-2 px-4 font-medium text-[11px] text-start">{t.services.modal.costTitle}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {projectOverviews.map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => onNavigateToProject(p.id)}
                      className="hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 font-semibold text-foreground">{p.name}</td>
                      <td className="py-2.5 px-4">
                        <Badge variant="outline" className="text-[10px] font-sans font-semibold">{getPriorityLabel(p.priority, isRTL)}</Badge>
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground">{p.pendingTasksCount}</td>
                      <td className="py-2.5 px-4 text-muted-foreground">{p.openIssuesCount}</td>
                      <td className="py-2.5 px-4 font-semibold text-emerald-500">{formatCurrency(p.monthlyCost, 'USD', language)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>

        {/* Right 2 cols */}
        <div className="lg:col-span-2 space-y-4">
          {/* Renewals */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between py-3 px-4 border-b border-border/40">
              <div className="flex items-center gap-2">
                <Server className="h-3.5 w-3.5 text-purple-500" />
                <CardTitle className="text-xs">{t.dashboard.upcomingRenewals}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {upcomingRenewals.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-muted-foreground">{t.dashboard.noRenewals}</p>
              ) : (
                <div className="divide-y divide-border/40">
                  {upcomingRenewals.map((item) => (
                    <div
                      key={item.serviceId}
                      onClick={() => onNavigateToProject(item.projectId, 'services')}
                      className="flex items-center justify-between py-2.5 px-4 hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground truncate">{item.serviceName}</p>
                        <p className="text-[11px] text-muted-foreground truncate">{item.projectName}</p>
                      </div>
                      <div className="text-end shrink-0">
                        <p className="text-xs font-bold text-emerald-500">{formatCurrency(item.cost, item.currency, language)}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {t.common.daysRemaining.replace('{days}', String(item.daysRemaining))}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activity */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between py-3 px-4 border-b border-border/40">
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                <CardTitle className="text-xs">{t.dashboard.recentActivity}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-3">
              {recentActivities.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-muted-foreground">{t.dashboard.noActivity}</p>
              ) : (
                <div className="space-y-2">
                  {recentActivities.slice(0, 10).map((act) => (
                    <div key={act.id} className="flex items-start gap-2 text-[11px]">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-foreground leading-snug truncate">{act.description}</p>
                        <span className="text-[10px] text-muted-foreground">{formatRelativeTime(act.createdAt, language)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
