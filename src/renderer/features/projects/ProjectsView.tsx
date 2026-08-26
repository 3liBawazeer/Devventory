import React, { useEffect, useState } from 'react';
import { FolderKanban, Plus, Search, Globe, Code, Trash2, Edit, FolderOpen } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Project, ProjectStatus } from '@shared/types/project.types';
import { formatRelativeTime } from '../../lib/formatters';
import { EmptyState } from '../../components/common/EmptyState';
import { OpenInAppMenu } from '../../components/projects/OpenInAppMenu';

interface ProjectsViewProps {
  onSelectProject: (projectId: number) => void;
  onOpenNewProjectModal: () => void;
  onOpenEditProjectModal: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  onSelectProject,
  onOpenNewProjectModal,
  onOpenEditProjectModal,
  onDeleteProject,
}) => {
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  const fetchProjects = async () => {
    setIsLoading(true);
    try {
      const res = await window.api.projects.getAll();
      if (res.success && res.data) setProjectsList(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const filteredProjects = projectsList.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (p.folderPath && p.folderPath.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesSearch && (statusFilter === 'all' || p.status === statusFilter);
  });

  const statusLabel = (s: ProjectStatus) =>
    ({ active: 'نشط', paused: 'متوقف', completed: 'مكتمل', archived: 'مؤرشف' }[s] || s);
  const statusColor = (s: ProjectStatus) =>
    ({
      active: 'bg-emerald-500',
      paused: 'bg-amber-500',
      completed: 'bg-primary',
      archived: 'bg-muted-foreground',
    }[s] || 'bg-muted-foreground');

  const tabs = [
    { id: 'all', label: 'الكل' },
    { id: 'active', label: 'النشطة' },
    { id: 'paused', label: 'المتوقفة' },
    { id: 'completed', label: 'المكتملة' },
    { id: 'archived', label: 'المؤرشفة' },
  ];

  return (
    <div className="p-6 space-y-5 w-full animate-in fade-in-0 duration-200">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-foreground">المشاريع</h1>
        <Button
          onClick={onOpenNewProjectModal}
          size="sm"
          className="h-7 px-3 text-[11px] gap-1.5 bg-primary text-white rounded-md"
        >
          <Plus className="h-3 w-3" />
          مشروع جديد
        </Button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative w-64">
          <Search className="h-3.5 w-3.5 absolute right-2.5 top-[7px] text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث في المشاريع أو المسارات..."
            className="pr-8 h-7 text-[11px]"
          />
        </div>
        <div className="flex items-center gap-px bg-secondary p-0.5 rounded-lg">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-2.5 py-1 text-[11px] rounded-md font-semibold transition-colors ${
                statusFilter === tab.id
                  ? 'bg-card text-foreground border border-border/60'
                  : 'text-muted-foreground hover:text-foreground border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="لا توجد مشاريع"
          description="أضف أول مشروع برمجي."
          actionLabel="إضافة مشروع"
          onAction={onOpenNewProjectModal}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="text-muted-foreground border-b border-border/40">
                  <th className="py-2.5 px-4 font-medium text-[11px]">المشروع</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">الحالة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">الأولوية</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">المجلد والتطبيقات</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">الروابط</th>
                  <th className="py-2.5 px-4 font-medium text-[11px]">آخر نشاط</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] w-20"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredProjects.map((project) => (
                  <tr
                    key={project.id}
                    className="hover:bg-secondary/60 cursor-pointer transition-colors group"
                    onClick={() => onSelectProject(project.id)}
                  >
                    <td className="py-2.5 px-4">
                      <p className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {project.name}
                      </p>
                      {project.description && (
                        <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1">
                          {project.description}
                        </p>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="inline-flex items-center gap-1.5 text-[11px]">
                        <span className={`h-2 w-2 rounded-full ${statusColor(project.status)}`} />
                        {statusLabel(project.status)}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <Badge variant="outline" className="text-[10px] font-mono">
                        {project.priority}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-4" onClick={(e) => e.stopPropagation()}>
                      {project.folderPath ? (
                        <OpenInAppMenu folderPath={project.folderPath} variant="compact" />
                      ) : (
                        <span className="text-[10px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-1.5">
                        {project.repoFrontend && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 font-mono">
                            <Code className="h-3 w-3" /> FE
                          </span>
                        )}
                        {project.liveUrl && (
                          <span className="text-[10px] text-emerald-500 flex items-center gap-0.5 font-mono">
                            <Globe className="h-3 w-3" /> Live
                          </span>
                        )}
                        {!project.repoFrontend && !project.liveUrl && (
                          <span className="text-[10px] text-muted-foreground">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-[10px] text-muted-foreground font-mono">
                      {formatRelativeTime(project.lastActivityAt)}
                    </td>
                    <td className="py-2.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-foreground"
                          onClick={() => onOpenEditProjectModal(project)}
                          title="تعديل المشروع"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-muted-foreground hover:text-destructive"
                          onClick={() => onDeleteProject(project)}
                          title="حذف المشروع"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
