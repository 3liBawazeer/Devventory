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

interface DashboardViewProps {
  onNavigateToProject: (projectId: number) => void;
  onOpenNewTaskModal: () => void;
  onOpenNewProjectModal: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigateToProject,
  onOpenNewTaskModal,
  onOpenNewProjectModal,
}) => {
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
          <span>جاري التحميل...</span>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { metrics, todaysTasks, overdueTasks, highPriorityIssues, upcomingRenewals, recentActivities, projectOverviews } = data;

  return (
    <div className="p-6 space-y-5 w-full">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-foreground">نظرة عامة</h1>
        <div className="flex items-center gap-2">
          <Button onClick={fetchDashboardData} variant="ghost" size="sm" className="h-7 gap-1.5 text-[11px] text-muted-foreground">
            <RefreshCw className="h-3 w-3" />
            تحديث
          </Button>
          <Button onClick={onOpenNewTaskModal} size="sm" className="h-7 gap-1.5 text-[11px] bg-primary text-white rounded-md">
            <Plus className="h-3 w-3" />
            مهمة جديدة
          </Button>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { icon: FolderKanban, label: 'المشاريع', value: `${metrics.activeProjects}/${metrics.totalProjects}`, color: 'text-primary' },
          { icon: CheckSquare, label: 'مهام متبقية', value: metrics.pendingTasks, color: 'text-amber-500' },
          { icon: Clock, label: 'متأخرة', value: metrics.overdueTasks, color: 'text-rose-500' },
          { icon: AlertTriangle, label: 'مشاكل مفتوحة', value: metrics.openIssues, color: 'text-rose-500' },
          { icon: Server, label: 'تجديدات', value: metrics.upcomingRenewalsCount, color: 'text-purple-500' },
          { icon: null, label: 'التكلفة/شهر', value: formatCurrency(metrics.monthlyExpenses), color: 'text-emerald-500' },
        ].map((m, i) => (
          <div key={i} className="bg-card border border-border/60 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1.5">
              {m.icon && <m.icon className={`h-3.5 w-3.5 ${m.color}`} />}
              <span className="text-[11px] text-muted-foreground">{m.label}</span>
            </div>
            <p className={`text-lg font-bold ${m.color}`}>{m.value}</p>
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
                  <CardTitle className="text-xs">تحتاج انتباهك</CardTitle>
                </div>
                <Badge variant="secondary" className="text-[10px] font-mono">
                  {overdueTasks.length + todaysTasks.length}
                </Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {overdueTasks.map((t) => (
                    <div
                      key={`o-${t.id}`}
                      onClick={() => onNavigateToProject(t.projectId)}
                      className="flex items-center justify-between py-2.5 px-4 hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" />
                        <span className="text-xs font-semibold text-foreground">{t.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground font-mono">{formatDate(t.dueDate)}</span>
                        <Badge variant="destructive" className="text-[10px]">متأخرة</Badge>
                      </div>
                    </div>
                  ))}
                  {todaysTasks.map((t) => (
                    <div
                      key={`t-${t.id}`}
                      onClick={() => onNavigateToProject(t.projectId)}
                      className="flex items-center justify-between py-2.5 px-4 hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                        <span className="text-xs font-semibold text-foreground">{t.title}</span>
                      </div>
                      <Badge variant="warning" className="text-[10px]">اليوم</Badge>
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
                  <CardTitle className="text-xs text-rose-500">مشاكل حرجة</CardTitle>
                </div>
                <Badge variant="destructive" className="text-[10px]">{highPriorityIssues.length}</Badge>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {highPriorityIssues.map((issue) => (
                    <div
                      key={issue.id}
                      onClick={() => onNavigateToProject(issue.projectId)}
                      className="flex items-center justify-between py-2.5 px-4 hover:bg-secondary/60 cursor-pointer transition-colors"
                    >
                      <div>
                        <p className="text-xs font-semibold text-foreground">{issue.title}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{issue.description || '—'}</p>
                      </div>
                      <Badge variant="destructive" className="text-[10px] uppercase font-mono">{issue.priority}</Badge>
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
                <CardTitle className="text-xs">المشاريع النشطة</CardTitle>
              </div>
              <Button onClick={onOpenNewProjectModal} variant="ghost" size="sm" className="text-[11px] text-primary h-6 font-semibold">
                + جديد
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="text-muted-foreground border-b border-border/40">
                    <th className="py-2 px-4 font-medium text-[11px]">المشروع</th>
                    <th className="py-2 px-4 font-medium text-[11px]">الأولوية</th>
                    <th className="py-2 px-4 font-medium text-[11px]">المهام</th>
                    <th className="py-2 px-4 font-medium text-[11px]">المشاكل</th>
                    <th className="py-2 px-4 font-medium text-[11px]">التكلفة</th>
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
                        <Badge variant="outline" className="text-[10px] font-mono">{p.priority}</Badge>
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground">{p.pendingTasksCount}</td>
                      <td className="py-2.5 px-4 text-muted-foreground">{p.openIssuesCount}</td>
                      <td className="py-2.5 px-4 font-semibold text-emerald-500">{formatCurrency(p.monthlyCost)}</td>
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
                <CardTitle className="text-xs">التجديدات القادمة</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {upcomingRenewals.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-muted-foreground">لا توجد تجديدات قريبة</p>
              ) : (
                <div className="divide-y divide-border/40">
                  {upcomingRenewals.map((item) => (
                    <div key={item.serviceId} className="flex items-center justify-between py-2.5 px-4">
                      <div>
                        <p className="text-xs font-semibold text-foreground">{item.serviceName}</p>
                        <p className="text-[11px] text-muted-foreground">{item.projectName}</p>
                      </div>
                      <div className="text-left">
                        <p className="text-xs font-bold text-emerald-500">{formatCurrency(item.cost, item.currency)}</p>
                        <p className="text-[10px] text-muted-foreground">خلال {item.daysRemaining} يوم</p>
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
                <CardTitle className="text-xs">آخر الأنشطة</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-3">
              {recentActivities.length === 0 ? (
                <p className="py-8 text-center text-[11px] text-muted-foreground">لا توجد أنشطة</p>
              ) : (
                <div className="space-y-2">
                  {recentActivities.slice(0, 10).map((act) => (
                    <div key={act.id} className="flex items-start gap-2 text-[11px]">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-foreground leading-snug truncate">{act.description}</p>
                        <span className="text-[10px] text-muted-foreground">{formatRelativeTime(act.createdAt)}</span>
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
