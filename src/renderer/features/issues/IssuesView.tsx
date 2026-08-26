import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus, Search, Trash2, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Issue } from '@shared/types/issue.types';
import { formatRelativeTime } from '../../lib/formatters';
import { EmptyState } from '../../components/common/EmptyState';

interface IssuesViewProps {
  onOpenNewIssueModal: () => void;
  onNavigateToProject: (projectId: number) => void;
}

export const IssuesView: React.FC<IssuesViewProps> = ({ onOpenNewIssueModal, onNavigateToProject }) => {
  const [issuesList, setIssuesList] = useState<Issue[]>([]);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  const fetchIssuesData = async () => {
    setIsLoading(true);
    try {
      const [issuesRes, projRes] = await Promise.all([window.api.issues.getAll(), window.api.projects.getAll()]);
      if (issuesRes.success && issuesRes.data) setIssuesList(issuesRes.data);
      if (projRes.success && projRes.data) setProjectsMap(new Map<number, string>(projRes.data.map((p: any) => [p.id, p.name] as [number, string])));
    } catch (err) { console.error(err); } finally { setIsLoading(false); }
  };

  useEffect(() => { fetchIssuesData(); }, []);

  const handleResolveIssue = async (issue: Issue) => {
    try { await window.api.issues.update({ id: issue.id, status: issue.status === 'resolved' ? 'open' : 'resolved' }); fetchIssuesData(); } catch (err) { console.error(err); }
  };
  const handleDeleteIssue = async (id: number) => {
    try { await window.api.issues.delete(id); fetchIssuesData(); } catch (err) { console.error(err); }
  };

  const filteredIssues = issuesList.filter((i) => {
    const matchesSearch = i.title.toLowerCase().includes(searchQuery.toLowerCase()) || (i.description && i.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === 'all' ? true : statusFilter === 'open' ? i.status !== 'resolved' && i.status !== 'closed' : i.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const tabs = [
    { id: 'all', label: 'الكل' },
    { id: 'open', label: 'المفتوحة' },
    { id: 'in_progress', label: 'قيد المعالجة' },
    { id: 'resolved', label: 'المحلولة' },
  ];

  return (
    <div className="p-6 space-y-5 w-full">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-foreground">المشاكل</h1>
        <Button onClick={onOpenNewIssueModal} size="sm" className="h-7 px-3 text-[11px] gap-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md">
          <Plus className="h-3 w-3" />
          تسجيل مشكلة
        </Button>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-64">
          <Search className="h-3.5 w-3.5 absolute right-2.5 top-[7px] text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="بحث..." className="pr-8 h-7 text-[11px]" />
        </div>
        <div className="flex items-center gap-px bg-secondary p-0.5 rounded-lg">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setStatusFilter(tab.id)}
              className={`px-2.5 py-1 text-[11px] rounded-md font-semibold transition-colors ${
                statusFilter === tab.id ? 'bg-card text-foreground border border-border/60' : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >{tab.label}</button>
          ))}
        </div>
      </div>

      {filteredIssues.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="لا توجد مشاكل" description="تتبع الأخطاء البرمجية." actionLabel="تسجيل مشكلة" onAction={onOpenNewIssueModal} />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border/40">
              {filteredIssues.map((issue) => {
                const isResolved = issue.status === 'resolved' || issue.status === 'closed';
                const projectName = projectsMap.get(issue.projectId) || 'عام';
                return (
                  <div key={issue.id} className={`flex items-center justify-between py-2.5 px-4 transition-colors group ${isResolved ? 'opacity-45' : 'hover:bg-secondary/60'}`}>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${isResolved ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        <p className="text-xs font-semibold text-foreground">{issue.title}</p>
                        <Badge variant={isResolved ? 'success' : 'destructive'} className="text-[10px]">{issue.status}</Badge>
                        <span onClick={() => onNavigateToProject(issue.projectId)} className="text-[10px] text-primary hover:underline cursor-pointer font-medium">{projectName}</span>
                      </div>
                      {issue.description && <p className="text-[10px] text-muted-foreground mt-0.5 mr-4 line-clamp-1">{issue.description}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant="outline" className="text-[10px] font-mono">{issue.severity}</Badge>
                      <Button variant="ghost" size="sm" onClick={() => handleResolveIssue(issue)}
                        className="h-6 px-2 text-[10px] text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30">
                        <CheckCircle2 className="h-3 w-3 ml-1" />{isResolved ? 'فتح' : 'حل'}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteIssue(issue.id)}
                        className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
