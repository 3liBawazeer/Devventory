import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Github,
  Globe,
  Plus,
  Server,
  CheckSquare,
  FileText,
  AlertTriangle,
  ExternalLink,
  Pin,
  Trash2,
  Check,
  Calendar,
  CheckCircle2,
  Folder,
  FolderOpen,
  Copy,
  ChevronDown,
  Edit,
  Eye,
  CreditCard,
  Layers,
  Sparkles,
  Smartphone,
  LayoutDashboard,
  Package,
  Code,
  Terminal,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Project, ProjectStatus } from '@shared/types/project.types';
import { Task, TaskStatus } from '@shared/types/task.types';
import { Note } from '@shared/types/note.types';
import { Issue } from '@shared/types/issue.types';
import { ServiceItem } from '@shared/types/service.types';
import { ProjectApp, AppType } from '@shared/types/app.types';
import { formatCurrency, formatDate, formatRelativeTime } from '../../lib/formatters';
import { EmptyState } from '../../components/common/EmptyState';
import { OpenInAppMenu } from '../../components/projects/OpenInAppMenu';
import { ServiceDetailsModal } from '../../components/modals/ServiceDetailsModal';
import { NewServiceModal } from '../../components/modals/NewServiceModal';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu';
import { NewAppModal } from '@/components/modals/NewAppModal';
import { getPriorityLabel } from '../../lib/utils';

export type TabType = 'apps' | 'tasks' | 'services' | 'issues' | 'notes';

interface ProjectDetailViewProps {
  projectId: number;
  initialTab?: TabType;
  refreshTrigger?: number;
  onBack: () => void;
  onOpenTaskModalForProject: (projectId: number) => void;
  onOpenNoteModalForProject: (projectId: number) => void;
  onOpenEditNoteModal?: (note: Note) => void;
  onOpenIssueModalForProject: (projectId: number) => void;
  onOpenServiceModalForProject: (projectId: number) => void;
  onOpenLinkModalForProject?: (projectId: number) => void;
  onConvertNoteToTask: (note: Note) => void;
  onSwitchProject?: (newProjectId: number) => void;
  onTabChange?: (tab: TabType) => void;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  projectId,
  initialTab = 'apps',
  refreshTrigger,
  onBack,
  onOpenTaskModalForProject,
  onOpenNoteModalForProject,
  onOpenEditNoteModal,
  onOpenIssueModalForProject,
  onOpenServiceModalForProject,
  onConvertNoteToTask,
  onSwitchProject,
  onTabChange,
}) => {
  const { isRTL, language, t } = useLanguage();
  const [project, setProject] = useState<any>(null);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [apps, setApps] = useState<ProjectApp[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedPath, setCopiedPath] = useState(false);
  const [copiedAppCommand, setCopiedAppCommand] = useState<number | null>(null);

  // App modal states
  const [isNewAppModalOpen, setIsNewAppModalOpen] = useState(false);
  const [appToEdit, setAppToEdit] = useState<ProjectApp | null>(null);

  // Quick Task inline creation state
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'done'>('all');

  // Service details & edit modal states
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<ServiceItem | null>(null);
  const [isEditServiceModalOpen, setIsEditServiceModalOpen] = useState(false);

  // Targeted, silent background fetchers
  const refreshTasks = async () => {
    try {
      const res = await window.api.tasks.getAll(projectId);
      if (res.success) setTasks(res.data || []);
    } catch (err) {
      console.error('Failed to refresh tasks:', err);
    }
  };

  const refreshNotes = async () => {
    try {
      const res = await window.api.notes.getAll(projectId);
      if (res.success) setNotes(res.data || []);
    } catch (err) {
      console.error('Failed to refresh notes:', err);
    }
  };

  const refreshIssues = async () => {
    try {
      const res = await window.api.issues.getAll(projectId);
      if (res.success) setIssues(res.data || []);
    } catch (err) {
      console.error('Failed to refresh issues:', err);
    }
  };

  const refreshServices = async () => {
    try {
      const res = await window.api.services.getAll(projectId);
      if (res.success) setServices(res.data || []);
    } catch (err) {
      console.error('Failed to refresh services:', err);
    }
  };

  const refreshApps = async () => {
    try {
      const res = await window.api.apps.getAll(projectId);
      if (res.success) setApps(res.data || []);
    } catch (err) {
      console.error('Failed to refresh apps:', err);
    }
  };

  const refreshProject = async () => {
    try {
      const res = await window.api.projects.getById(projectId);
      if (res.success) setProject(res.data);
    } catch (err) {
      console.error('Failed to refresh project:', err);
    }
  };

  const loadData = async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    try {
      const [projRes, allProjRes, appsRes, tasksRes, notesRes, issuesRes, servRes] = await Promise.all([
        window.api.projects.getById(projectId),
        window.api.projects.getAll(),
        window.api.apps.getAll(projectId),
        window.api.tasks.getAll(projectId),
        window.api.notes.getAll(projectId),
        window.api.issues.getAll(projectId),
        window.api.services.getAll(projectId),
      ]);

      if (projRes.success) setProject(projRes.data);
      if (allProjRes.success) setAllProjects(allProjRes.data || []);
      if (appsRes.success) setApps(appsRes.data || []);
      if (tasksRes.success) setTasks(tasksRes.data || []);
      if (notesRes.success) setNotes(notesRes.data || []);
      if (issuesRes.success) setIssues(issuesRes.data || []);
      if (servRes.success) setServices(servRes.data || []);
    } catch (err) {
      console.error('Failed to load project details:', err);
    } finally {
      if (showLoading) setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData(true);
  }, [projectId]);

  useEffect(() => {
    if (refreshTrigger && project) {
      loadData(false);
    }
  }, [refreshTrigger]);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    if (onTabChange) onTabChange(tab);
  };

  const handleLinkOrChangeFolder = async () => {
    try {
      if (!window.api?.system?.selectFolder) {
        alert('يرجى إعادة تشغيل التطبيق لتحديث إعدادات النظام.');
        return;
      }
      const res = await window.api.system.selectFolder();
      if (res && res.success && res.folderPath && project) {
        setProject((prev: any) => (prev ? { ...prev, folderPath: res.folderPath } : prev));
        await window.api.projects.update({
          id: project.id,
          folderPath: res.folderPath,
        });
        refreshProject();
      } else if (res && !res.success && res.error) {
        alert(res.error);
      }
    } catch (err) {
      console.error('Failed to link folder:', err);
    }
  };

  const handleCopyPath = () => {
    if (project?.folderPath) {
      navigator.clipboard.writeText(project.folderPath);
      setCopiedPath(true);
      setTimeout(() => setCopiedPath(false), 2000);
    }
  };

  const handleToggleTaskStatus = async (task: Task) => {
    const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';

    setTasks((prevTasks) =>
      prevTasks.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );

    try {
      await window.api.tasks.update({ id: task.id, status: nextStatus });
    } catch (err) {
      console.error('Failed to toggle task:', err);
      refreshTasks();
    }
  };

  const handleQuickAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTaskTitle.trim();
    if (!title || isCreatingTask) return;

    setIsCreatingTask(true);
    try {
      const res = await window.api.tasks.create({
        projectId,
        title,
        priority: 'medium',
        status: 'todo',
      });
      if (res.success && res.data) {
        setQuickTaskTitle('');
        setTasks((prev) => [res.data, ...prev]);
        refreshTasks();
      } else if (res.success) {
        setQuickTaskTitle('');
        refreshTasks();
      } else {
        alert(res.error || 'تعذر إضافة المهمة');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleToggleNotePin = async (noteId: number) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, isPinned: !n.isPinned } : n))
    );
    try {
      await window.api.notes.togglePin(noteId);
      refreshNotes();
    } catch (err) {
      console.error('Failed to toggle note pin:', err);
      refreshNotes();
    }
  };

  const handleDeleteTask = async (id: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await window.api.tasks.delete(id);
      refreshTasks();
    } catch (err) {
      console.error('Failed to delete task:', err);
      refreshTasks();
    }
  };

  const handleDeleteNote = async (id: number) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    try {
      await window.api.notes.delete(id);
      refreshNotes();
    } catch (err) {
      console.error('Failed to delete note:', err);
      refreshNotes();
    }
  };

  const handleResolveIssue = async (issue: Issue) => {
    const nextStatus = issue.status === 'resolved' ? 'open' : 'resolved';
    setIssues((prev) =>
      prev.map((i) => (i.id === issue.id ? { ...i, status: nextStatus } : i))
    );
    try {
      await window.api.issues.update({
        id: issue.id,
        status: nextStatus,
      });
      refreshIssues();
    } catch (err) {
      console.error('Failed to resolve issue:', err);
      refreshIssues();
    }
  };

  const handleDeleteIssue = async (id: number) => {
    setIssues((prev) => prev.filter((i) => i.id !== id));
    try {
      await window.api.issues.delete(id);
      refreshIssues();
    } catch (err) {
      console.error('Failed to delete issue:', err);
      refreshIssues();
    }
  };

  const handleDeleteService = async (id: number) => {
    if (!confirm('هل أنت متأكد من رغبتك في حذف هذه الخدمة؟')) return;
    setServices((prev) => prev.filter((s) => s.id !== id));
    if (selectedService?.id === id) {
      setIsDetailsModalOpen(false);
      setSelectedService(null);
    }
    try {
      await window.api.services.delete(id);
      refreshServices();
    } catch (err) {
      console.error('Failed to delete service:', err);
      refreshServices();
    }
  };

  const openExternal = (url?: string | null) => {
    if (url) {
      window.api.system.openExternal(url);
    }
  };

  if (isLoading && !project) {
    return (
      <div className="p-8 text-center text-xs text-muted-foreground py-20">
        {t.common.loading}
      </div>
    );
  }

  if (!project) return null;

  // Calculate costs for this project
  let monthlyTotal = 0;
  let yearlyTotal = 0;
  for (const s of services) {
    if (s.status === 'active') {
      if (s.billingCycle === 'monthly') {
        monthlyTotal += s.cost;
        yearlyTotal += s.cost * 12;
      } else if (s.billingCycle === 'yearly') {
        yearlyTotal += s.cost;
        monthlyTotal += s.cost / 12;
      }
    }
  }

  const statusLabel = (s: ProjectStatus) =>
  ({
    active: t.common.active,
    paused: t.common.paused,
    completed: t.common.completed,
    archived: t.common.archived,
  }[s] || s);

  const statusColor = (s: ProjectStatus) =>
  ({
    active: 'bg-emerald-500',
    paused: 'bg-amber-500',
    completed: 'bg-primary',
    archived: 'bg-muted-foreground',
  }[s] || 'bg-muted-foreground');

  const pendingTasksCount = tasks.filter((t) => t.status !== 'done').length;
  const openIssuesCount = issues.filter((i) => i.status !== 'resolved' && i.status !== 'closed').length;

  const handleDeleteApp = async (id: number) => {
    if (!confirm(t.apps.actions.deleteConfirm)) return;
    try {
      await window.api.apps.delete(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete app:', err);
    }
  };

  const tabs: { id: TabType; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'apps', label: t.apps.title, count: apps.length, icon: Code },
    { id: 'tasks', label: t.tasks.title, count: pendingTasksCount, icon: CheckSquare },
    { id: 'services', label: t.services.title, count: services.length, icon: Server },
    { id: 'issues', label: t.sidebar.issues, count: openIssuesCount, icon: AlertTriangle },
    { id: 'notes', label: t.sidebar.notes, count: notes.length, icon: FileText },
  ];

  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === 'pending') return t.status !== 'done';
    if (taskFilter === 'done') return t.status === 'done';
    return true;
  });

  return (
    <div className="p-6 space-y-5 w-full animate-in fade-in-0 duration-200">
      {/* Top Breadcrumb & Switcher Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Button
            onClick={onBack}
            variant="ghost"
            size="sm"
            className="h-7 px-2 gap-1 text-xs text-muted-foreground hover:text-foreground font-medium"
          >
            {isRTL ? <ArrowRight className="h-3.5 w-3.5" /> : <ArrowLeft className="h-3.5 w-3.5" />}
            <span>{t.projects.title}</span>
          </Button>

          <span className="text-muted-foreground/50">/</span>

          {/* Project Switcher Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-secondary text-xs font-bold text-foreground transition-colors group"
              >
                <span className={`h-2 w-2 rounded-full ${statusColor(project.status)}`} />
                <span>{project.name}</span>
                <ChevronDown className="h-3 w-3 text-muted-foreground group-hover:text-foreground transition-colors" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider font-mono">
                {t.projects.switchProject}
              </div>
              {allProjects.map((p) => (
                <DropdownMenuItem
                  key={p.id}
                  onClick={() => onSwitchProject && onSwitchProject(p.id)}
                  className={`flex items-center justify-between text-xs cursor-pointer ${p.id === projectId ? 'bg-secondary font-bold text-primary' : ''
                    }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className={`h-2 w-2 rounded-full shrink-0 ${statusColor(p.status)}`} />
                    <span className="truncate">{p.name}</span>
                  </div>
                  {p.id === projectId && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Project Priority & Status */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-secondary px-2 py-0.5 rounded-full border border-border/50">
            <span className={`h-2 w-2 rounded-full ${statusColor(project.status)}`} />
            {statusLabel(project.status)}
          </span>
          <Badge variant="outline" className="text-[10px] font-mono uppercase">
            أولوية {project.priority}
          </Badge>
        </div>
      </div>

      {/* Project Overview Card Header */}
      <Card className="border-border/70 shadow-xs">
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <h1 className="text-xl font-black text-foreground tracking-tight">{project.name}</h1>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-3xl">
                {project.description || 'لا يوجد وصف مضاف لهذا المشروع.'}
              </p>
            </div>

            {/* External Links & Folder Actions */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <OpenInAppMenu
                folderPath={project.folderPath}
                onLinkFolder={handleLinkOrChangeFolder}
              />

              {project.repoFrontend && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openExternal(project.repoFrontend)}
                  className="h-7 gap-1.5 text-[11px] border-border/60"
                >
                  <Github className="h-3 w-3" />
                  <span>GitHub</span>
                  <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                </Button>
              )}
              {project.liveUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openExternal(project.liveUrl)}
                  className="h-7 gap-1.5 text-[11px] border-border/70 hover:bg-secondary text-foreground/80 hover:text-foreground transition-colors"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <Globe className="h-3 w-3 text-muted-foreground" />
                  <span>الإنتاج</span>
                  <ExternalLink className="h-2.5 w-2.5 opacity-50" />
                </Button>
              )}
              {project.stagingUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openExternal(project.stagingUrl)}
                  className="h-7 gap-1.5 text-[11px] border-border/70 hover:bg-secondary text-foreground/80 hover:text-foreground transition-colors"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                  <Server className="h-3 w-3 text-muted-foreground" />
                  <span>تجريبي</span>
                  <ExternalLink className="h-2.5 w-2.5 opacity-50" />
                </Button>
              )}
            </div>
          </div>

          {/* Project Root Folder Bar */}
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-secondary/40 border border-border/60 text-[11px]">
            <div className="flex items-center gap-2 min-w-0">
              <Folder className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] text-muted-foreground ml-1">{t.projects.projectRootFolder}:</span>
                <span className="font-mono text-foreground font-medium truncate text-start">
                  {project.folderPath || t.projects.noRootFolder}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {project.folderPath && (
                <button
                  type="button"
                  onClick={handleCopyPath}
                  className="h-6 px-2 rounded hover:bg-card text-muted-foreground hover:text-foreground text-[10px] flex items-center gap-1 font-mono transition-colors"
                  title={t.common.copyPath}
                >
                  {copiedPath ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedPath ? t.common.copied : t.common.copyPath}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLinkOrChangeFolder}
                className="h-6 px-2 rounded hover:bg-card text-muted-foreground hover:text-foreground text-[10px] font-medium transition-colors"
              >
                {project.folderPath ? t.projects.changeFolder : t.projects.linkFolder}
              </button>
            </div>
          </div>

          {/* Tech Stack */}
          {project.technologies && project.technologies.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-[11px] text-muted-foreground ml-1 font-medium">التقنيات:</span>
              {project.technologies.map((t: any) => (
                <span
                  key={t.id}
                  className="text-[10px] bg-secondary text-foreground px-2 py-0.5 rounded font-mono border border-border/40"
                >
                  {t.name}
                </span>
              ))}
            </div>
          )}

          {/* Action Row & Cost Summary */}
          <div className="pt-3 border-t border-border/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={() => onOpenTaskModalForProject(projectId)}
                size="sm"
                className="h-7 px-3 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 rounded-md shadow-2xs transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>إضافة مهمة</span>
              </Button>
              <Button
                onClick={() => {
                  setAppToEdit(null);
                  setIsNewAppModalOpen(true);
                }}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary text-foreground/80 hover:text-foreground gap-1.5 rounded-md transition-colors"
              >
                <Code className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{t.apps.newApp}</span>
              </Button>
              <Button
                onClick={() => onOpenServiceModalForProject(projectId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary text-foreground/80 hover:text-foreground gap-1.5 rounded-md transition-colors"
              >
                <Server className="h-3.5 w-3.5 text-muted-foreground" />
                <span>إضافة خدمة</span>
              </Button>
              <Button
                onClick={() => onOpenIssueModalForProject(projectId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary text-foreground/80 hover:text-foreground gap-1.5 rounded-md transition-colors"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" />
                <span>تسجيل مشكلة</span>
              </Button>
              <Button
                onClick={() => onOpenNoteModalForProject(projectId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary text-foreground/80 hover:text-foreground gap-1.5 rounded-md transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                <span>إضافة ملاحظة</span>
              </Button>
            </div>

            <div className="text-xs text-muted-foreground flex items-center gap-2 bg-secondary/40 px-3 py-1.5 rounded-lg border border-border/50 font-mono">
              <CreditCard className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
              <span className="text-muted-foreground">المصاريف:</span>
              <span className="font-semibold text-foreground font-mono">{formatCurrency(monthlyTotal)}</span>
              <span className="text-muted-foreground/60 text-[10px]">/شهر</span>
              <span className="text-border mx-0.5">•</span>
              <span className="font-semibold text-foreground/80 font-mono">{formatCurrency(yearlyTotal)}</span>
              <span className="text-muted-foreground/60 text-[10px]">/سنة</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Segmented Tabs Navigation */}
      <div className="flex items-center justify-between gap-4 border-b border-border/60 pb-2">
        <div className="flex items-center gap-1 bg-secondary/60 p-1 rounded-lg border border-border/40">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`px-3 py-1.5 text-xs rounded-md font-semibold flex items-center gap-2 transition-all ${isActive
                  ? 'bg-card text-foreground shadow-2xs border border-border/60'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                  }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${isActive ? 'bg-primary/10 text-primary' : 'bg-secondary text-muted-foreground'
                    }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================== APPS & REPOSITORIES TAB ===================== */}
      {activeTab === 'apps' && (
        <div className="space-y-4 animate-in fade-in-0 duration-150">
          {/* Top Info Banner */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-secondary/30 border border-border/70 text-xs">
            <div className="flex items-center gap-2.5 text-foreground">
              <Code className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="text-muted-foreground">
                تطبيقات ومستودعات ومساحات عمل <strong>{project.name}</strong> (الويب، تطبيقات الجوال، خوادم الباك إند) مع إمكانية ربط اشتراكات وخدمات كل تطبيق بشكل مستقل.
              </span>
            </div>
            <Button
              onClick={() => {
                setAppToEdit(null);
                setIsNewAppModalOpen(true);
              }}
              size="sm"
              className="h-7 px-3 text-[11px] gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-lg shrink-0 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.apps.newApp}</span>
            </Button>
          </div>

          {apps.length === 0 ? (
            <EmptyState
              icon={Code}
              title={t.apps.emptyTitle}
              description={t.apps.emptyDesc}
              actionLabel={t.apps.newApp}
              onAction={() => {
                setAppToEdit(null);
                setIsNewAppModalOpen(true);
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {apps.map((app) => {
                const getAppIcon = () => {
                  switch (app.appType) {
                    case 'mobile':
                      return <Smartphone className="h-4 w-4 text-muted-foreground" />;
                    case 'web':
                      return <Globe className="h-4 w-4 text-muted-foreground" />;
                    case 'backend':
                      return <Server className="h-4 w-4 text-muted-foreground" />;
                    case 'admin':
                      return <LayoutDashboard className="h-4 w-4 text-muted-foreground" />;
                    case 'package':
                      return <Package className="h-4 w-4 text-muted-foreground" />;
                    default:
                      return <Code className="h-4 w-4 text-muted-foreground" />;
                  }
                };

                const appTypeLabel = (t.apps.types as any)[app.appType] || app.appType;
                const linkedAppServices = services.filter(
                  (s) => s.appId === app.id || s.appIds?.includes(app.id)
                );

                return (
                  <Card
                    key={app.id}
                    className="p-4 rounded-xl border border-border/70 bg-card hover:border-border transition-all duration-200 shadow-subtle flex flex-col justify-between space-y-3.5"
                  >
                    {/* Header */}
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="p-1.5 rounded-lg bg-secondary/80 border border-border/60 shrink-0">
                            {getAppIcon()}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-sm text-foreground truncate">
                              {app.name}
                            </h3>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              <Badge variant="outline" className="text-[10px] font-medium py-0">
                                {appTypeLabel}
                              </Badge>
                              {app.port && (
                                <Badge variant="secondary" className="text-[10px] font-mono py-0">
                                  Port: {app.port}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => {
                              setAppToEdit(app);
                              setIsNewAppModalOpen(true);
                            }}
                            title={t.apps.editApp}
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => handleDeleteApp(app.id)}
                            title={t.common.delete}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Tech Stack */}
                      {app.techStack && (
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {app.techStack}
                        </p>
                      )}

                      {/* Folder Path & Openers */}
                      {app.folderPath ? (
                        <div className="p-2 rounded-lg bg-secondary/40 border border-border/50 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5 min-w-0 text-muted-foreground font-mono text-[11px]">
                            <Folder className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span className="truncate" title={app.folderPath}>
                              {app.folderPath}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <OpenInAppMenu folderPath={app.folderPath} />
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 text-muted-foreground hover:text-foreground"
                              onClick={() => {
                                navigator.clipboard.writeText(app.folderPath!);
                              }}
                              title={t.common.copyPath}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-2 rounded-lg bg-secondary/20 border border-dashed border-border/60 text-muted-foreground text-[11px] flex items-center justify-between">
                          <span>{t.apps.fields.folderPlaceholder}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-[10px]"
                            onClick={() => {
                              setAppToEdit(app);
                              setIsNewAppModalOpen(true);
                            }}
                          >
                            {isRTL ? 'تحديد مجلد' : 'Set folder'}
                          </Button>
                        </div>
                      )}

                      {/* URLs & Repos */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {(app.devUrl || app.port) && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 px-2 text-[10px] font-mono gap-1 bg-secondary/50 hover:bg-secondary"
                            onClick={() => openExternal(app.devUrl || `http://localhost:${app.port}`)}
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>{app.devUrl || `http://localhost:${app.port}`}</span>
                          </Button>
                        )}
                        {app.liveUrl && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 px-2 text-[10px] gap-1 bg-secondary/50 hover:bg-secondary"
                            onClick={() => openExternal(app.liveUrl)}
                          >
                            <Globe className="h-3 w-3" />
                            <span>{t.apps.actions.openLiveUrl}</span>
                          </Button>
                        )}
                        {app.repoUrl && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 px-2 text-[10px] gap-1 bg-secondary/50 hover:bg-secondary"
                            onClick={() => openExternal(app.repoUrl)}
                          >
                            <Github className="h-3 w-3" />
                            <span>{t.apps.actions.openRepo}</span>
                          </Button>
                        )}
                      </div>

                      {/* Run Command */}
                      {app.runCommand && (
                        <div className="flex items-center justify-between gap-2 p-1.5 px-2 rounded-md bg-secondary/50 border border-border/50 text-[11px] font-mono">
                          <div className="flex items-center gap-1.5 text-muted-foreground truncate">
                            <Terminal className="h-3 w-3 text-muted-foreground shrink-0" />
                            <span className="truncate text-foreground">{app.runCommand}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(app.runCommand!);
                              setCopiedAppCommand(app.id);
                              setTimeout(() => setCopiedAppCommand(null), 1500);
                            }}
                            className="text-[10px] text-muted-foreground hover:text-foreground shrink-0 flex items-center gap-1"
                          >
                            {copiedAppCommand === app.id ? (
                              <span className="text-emerald-500 font-sans font-medium text-[10px]">
                                {t.apps.actions.commandCopied}
                              </span>
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Footer: Linked Services & Cost */}
                    <div className="pt-2 border-t border-border/50 text-[11px] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-muted-foreground font-medium">
                          {t.apps.actions.linkedServices}:
                        </span>
                        {linkedAppServices.length > 0 ? (
                          linkedAppServices.map((s) => (
                            <Badge
                              key={s.id}
                              variant="outline"
                              className="text-[9px] py-0 font-mono bg-secondary/60 cursor-pointer hover:border-foreground/40"
                              onClick={() => {
                                setSelectedService(s);
                                setIsDetailsModalOpen(true);
                              }}
                            >
                              {s.serviceName} ({formatCurrency(s.cost, s.currency, language)})
                            </Badge>
                          ))
                        ) : (
                          <span className="text-[10px] text-muted-foreground/70">
                            {t.apps.actions.noServicesLinked}
                          </span>
                        )}
                      </div>

                      {app.totalMonthlyCost && app.totalMonthlyCost > 0 ? (
                        <span className="font-mono font-bold text-foreground text-xs shrink-0">
                          {formatCurrency(app.totalMonthlyCost, 'USD', language)}/mo
                        </span>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== SERVICES TAB ===================== */}
      {activeTab === 'services' && (
        <div className="space-y-4 animate-in fade-in-0 duration-150">
          {/* Top Info Banner */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-secondary/30 border border-border/60 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Server className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span>
                خدمات واشتراكات <strong className="text-foreground">{project.name}</strong> (استضافات، قواعد بيانات، دومينات، APIs) مع إمكانية ربط كل خدمة بمجلدها أو لوحتها.
              </span>
            </div>
            <Button
              onClick={() => onOpenServiceModalForProject(projectId)}
              size="sm"
              className="h-7 px-3 text-[11px] gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-md shrink-0 transition-colors"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة خدمة جديدة</span>
            </Button>
          </div>

          {services.length === 0 ? (
            <EmptyState
              icon={Server}
              title={t.services.emptyTitle}
              description={t.services.emptyDesc}
              actionLabel={t.services.newService}
              onAction={() => onOpenServiceModalForProject(projectId)}
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr className="text-muted-foreground border-b border-border/40">
                      <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.services.table.serviceAndProvider}</th>
                      <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.services.table.planAndAccount}</th>
                      <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.services.table.cost}</th>
                      <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.services.table.renewal}</th>
                      <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.services.fields.dashboardUrl}</th>
                      <th className="py-2.5 px-4 font-medium text-[11px] text-start">{t.services.table.status}</th>
                      <th className="py-2.5 px-4 font-medium text-[11px] text-center w-36">{t.services.table.actions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {services.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => {
                          setSelectedService(s);
                          setIsDetailsModalOpen(true);
                        }}
                        className="hover:bg-secondary/60 transition-colors group cursor-pointer"
                      >
                        {/* Service & Provider */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className={`h-2 w-2 rounded-full shrink-0 ${s.status === 'active' ? 'bg-primary' : 'bg-muted-foreground'}`} />
                            <div>
                              <p className="font-bold text-foreground group-hover:text-primary transition-colors">
                                {s.serviceName}
                              </p>
                              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                {s.provider && (
                                  <span className="text-[10px] text-muted-foreground font-mono">
                                    {s.provider}
                                  </span>
                                )}
                                {s.linkedApps && s.linkedApps.length > 0 ? (
                                  s.linkedApps.map((a) => (
                                    <span
                                      key={a.id}
                                      className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-medium"
                                    >
                                      {a.name}
                                    </span>
                                  ))
                                ) : s.appName ? (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-medium">
                                    {s.appName}
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Plan / Account */}
                        <td className="py-3 px-4">
                          <p className="text-foreground">{s.planName || '—'}</p>
                          {s.emailAccount && (
                            <p className="text-[10px] text-muted-foreground font-mono truncate max-w-[150px]">
                              {s.emailAccount}
                            </p>
                          )}
                        </td>

                        {/* Cost */}
                        <td className="py-3 px-4 font-bold text-foreground font-mono">
                          {formatCurrency(s.cost, s.currency)}
                          <span className="text-muted-foreground font-normal text-[10px]">
                            /{s.billingCycle === 'monthly' ? 'شهر' : s.billingCycle === 'yearly' ? 'سنة' : s.billingCycle}
                          </span>
                        </td>

                        {/* Renewal */}
                        <td className="py-3 px-4 text-muted-foreground font-mono text-[10px]">
                          {formatDate(s.renewalDate)}
                        </td>

                        {/* Dashboard button */}
                        <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-1.5">
                            {s.dashboardUrl ? (
                              <button
                                type="button"
                                onClick={() => window.api.system.openExternal(s.dashboardUrl!)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary/60 hover:bg-secondary text-foreground text-[10px] border border-border/50 transition-colors font-medium cursor-pointer"
                                title={`فتح لوحة التحكم: ${s.dashboardUrl}`}
                              >
                                <ExternalLink className="h-3 w-3" />
                                <span>لوحة التحكم</span>
                              </button>
                            ) : (
                              <span className="text-muted-foreground text-[10px]">—</span>
                            )}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4">
                          <span className="inline-flex items-center gap-1.5 text-[10px]">
                            <span
                              className={`h-2 w-2 rounded-full ${s.status === 'active'
                                ? 'bg-emerald-500'
                                : s.status === 'expired'
                                  ? 'bg-rose-500'
                                  : 'bg-muted-foreground'
                                }`}
                            />
                            {s.status === 'active' ? 'نشطة' : s.status === 'expired' ? 'منتهية' : 'ملغاة'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedService(s);
                                setIsDetailsModalOpen(true);
                              }}
                              className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground"
                              title="عرض التفاصيل الكاملة"
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              <span>تفاصيل</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setServiceToEdit(s);
                                setIsEditServiceModalOpen(true);
                              }}
                              className="h-6 w-6 text-muted-foreground hover:text-foreground"
                              title="تعديل الخدمة"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteService(s.id)}
                              className="h-6 w-6 text-muted-foreground hover:text-destructive"
                              title="حذف الخدمة"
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
      )}

      {/* ===================== TASKS TAB ===================== */}
      {activeTab === 'tasks' && (
        <div className="space-y-4 animate-in fade-in-0 duration-150">
          {/* Quick Add Task Input & Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <form onSubmit={handleQuickAddTask} className="flex-1 flex items-center gap-2">
              <Input
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder="+ إضافة مهمة سريعة للمشروع... (اضغط Enter للحفظ)"
                className="h-8 text-xs bg-secondary/40 border-border/60 placeholder:text-muted-foreground"
                disabled={isCreatingTask}
              />
              <Button
                type="submit"
                size="sm"
                disabled={!quickTaskTitle.trim() || isCreatingTask}
                className="h-8 px-3 text-xs bg-primary text-white font-semibold shrink-0"
              >
                إضافة
              </Button>
            </form>

            <div className="flex items-center gap-1 bg-secondary/60 p-0.5 rounded-lg border border-border/40 shrink-0">
              <button
                type="button"
                onClick={() => setTaskFilter('all')}
                className={`px-2.5 py-1 text-[11px] rounded font-medium transition-colors ${taskFilter === 'all' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground'
                  }`}
              >
                الكل ({tasks.length})
              </button>
              <button
                type="button"
                onClick={() => setTaskFilter('pending')}
                className={`px-2.5 py-1 text-[11px] rounded font-medium transition-colors ${taskFilter === 'pending' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground'
                  }`}
              >
                المتبقية ({pendingTasksCount})
              </button>
              <button
                type="button"
                onClick={() => setTaskFilter('done')}
                className={`px-2.5 py-1 text-[11px] rounded font-medium transition-colors ${taskFilter === 'done' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground'
                  }`}
              >
                المكتملة ({tasks.length - pendingTasksCount})
              </button>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="لا توجد مهام مطابقة"
              description="أضف مهامًا لهذا المشروع لتنظيم العمل والخطوات القادمة."
              actionLabel="إضافة مهمة مفصلة"
              onAction={() => onOpenTaskModalForProject(projectId)}
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {filteredTasks.map((task) => {
                    const isDone = task.status === 'done';
                    const linkedNote = task.noteId ? notes.find((n) => n.id === task.noteId) : null;
                    const hasNote = !!task.noteId;

                    return (
                      <div
                        key={task.id}
                        onClick={() => {
                          if (hasNote && onOpenEditNoteModal) {
                            if (linkedNote) {
                              onOpenEditNoteModal(linkedNote);
                            }
                          }
                        }}
                        className={`flex items-center justify-between py-2.5 px-4 transition-colors group ${isDone ? 'opacity-50' : 'hover:bg-secondary/60'
                          } ${hasNote ? 'cursor-pointer' : ''}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleToggleTaskStatus(task);
                            }}
                            className={`h-[18px] w-[18px] shrink-0 rounded-[5px] border flex items-center justify-center transition-colors ${isDone
                              ? 'bg-primary border-primary text-white'
                              : 'border-border hover:border-primary'
                              }`}
                          >
                            {isDone && <Check className="h-3 w-3" />}
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p
                                className={`text-xs font-semibold truncate ${isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                                  } ${hasNote ? 'group-hover:text-primary transition-colors' : ''}`}
                              >
                                {task.title}
                              </p>
                              {hasNote && (
                                <span
                                  className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded font-mono shrink-0 border border-border/50"
                                  title="مهمة مرتبطة بملاحظة (انقر لفتح الملاحظة)"
                                >
                                  <FileText className="h-2.5 w-2.5" />
                                  <span>{linkedNote ? linkedNote.title : 'ملاحظة'}</span>
                                </span>
                              )}
                            </div>
                            {task.description && (
                              <p className="text-[10px] text-muted-foreground mt-0.5 truncate max-w-md">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          {task.dueDate && (
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-mono">
                              <Calendar className="h-3 w-3" />
                              {formatDate(task.dueDate)}
                            </span>
                          )}
                          <Badge
                            variant={
                              task.priority === 'urgent'
                                ? 'destructive'
                                : task.priority === 'high'
                                  ? 'warning'
                                  : 'outline'
                            }
                            className="text-[10px] font-semibold font-sans"
                          >
                            {getPriorityLabel(task.priority, isRTL)}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteTask(task.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                            title="حذف المهمة"
                          >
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
      )}

      {/* ===================== ISSUES TAB ===================== */}
      {activeTab === 'issues' && (
        <div className="space-y-4 animate-in fade-in-0 duration-150">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-foreground">
              سجل المشاكل والأخطاء لهذا المشروع ({issues.length})
            </h3>
            <Button
              onClick={() => onOpenIssueModalForProject(projectId)}
              size="sm"
              className="h-7 px-3 text-[11px] gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-md transition-colors"
            >
              <Plus className="h-3 w-3" />
              <span>تسجيل مشكلة</span>
            </Button>
          </div>

          {issues.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="لا توجد مشاكل مسجلة"
              description="سجل الأخطاء والمشاكل التقنية لتتبعها وحلها بشكل منظم."
              actionLabel="تسجيل أول مشكلة"
              onAction={() => onOpenIssueModalForProject(projectId)}
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {issues.map((issue) => {
                    const isResolved = issue.status === 'resolved';
                    return (
                      <div
                        key={issue.id}
                        className={`flex items-center justify-between py-3 px-4 transition-colors group ${isResolved ? 'opacity-50' : 'hover:bg-secondary/60'
                          }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => handleResolveIssue(issue)}
                            className={`h-5 w-5 mt-0.5 rounded-[5px] border flex items-center justify-center transition-colors shrink-0 ${isResolved
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-border hover:border-emerald-500'
                              }`}
                            title={isResolved ? 'إعادة فتح المشكلة' : 'تم حل المشكلة'}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className={`text-xs font-semibold ${isResolved ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                {issue.title}
                              </p>
                              <Badge
                                variant={issue.severity === 'critical' ? 'destructive' : 'outline'}
                                className="text-[10px] uppercase font-mono"
                              >
                                {issue.severity}
                              </Badge>
                            </div>
                            {issue.description && (
                              <p className="text-[11px] text-muted-foreground mt-0.5 whitespace-pre-wrap">
                                {issue.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {formatRelativeTime(issue.createdAt)}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteIssue(issue.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                          >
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
      )}

      {/* ===================== NOTES TAB ===================== */}
      {activeTab === 'notes' && (
        <div className="space-y-4 animate-in fade-in-0 duration-150">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-foreground">
              ملاحظات وتوثيق هذا المشروع ({notes.length})
            </h3>
            <Button
              onClick={() => onOpenNoteModalForProject(projectId)}
              size="sm"
              className="h-7 px-3 text-[11px] gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-md transition-colors"
            >
              <Plus className="h-3 w-3" />
              <span>إضافة ملاحظة</span>
            </Button>
          </div>

          {notes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="لا توجد ملاحظات مضافة"
              description="دوّن الملاحظات والأفكار والتوثيق البرمجي المخصص لهذا المشروع."
              actionLabel="إضافة أول ملاحظة"
              onAction={() => onOpenNoteModalForProject(projectId)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {notes.map((note) => (
                <div
                  key={note.id}
                  onClick={() => onOpenEditNoteModal && onOpenEditNoteModal(note)}
                  className="bg-card border border-border/70 hover:border-primary/50 rounded-lg p-4 cursor-pointer transition-all hover:shadow-xs group flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                        {note.title}
                      </h4>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleNotePin(note.id);
                        }}
                        className={`p-1 rounded hover:bg-secondary transition-colors ${note.isPinned ? 'text-amber-500' : 'text-muted-foreground opacity-0 group-hover:opacity-100'
                          }`}
                        title={note.isPinned ? 'إلغاء التثبيت' : 'تثبيت'}
                      >
                        <Pin className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-3 leading-relaxed">
                      {note.content ? note.content.replace(/<[^>]*>?/gm, '') : 'ملاحظة فارغة...'}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span className="font-mono">{formatRelativeTime(note.updatedAt)}</span>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteNote(note.id)}
                        className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Service Details Modal */}
      <ServiceDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={() => {
          setIsDetailsModalOpen(false);
          setSelectedService(null);
        }}
        service={selectedService}
        projectName={project.name}
        onEdit={(serv: ServiceItem) => {
          setServiceToEdit(serv);
          setIsEditServiceModalOpen(true);
        }}
        onDelete={handleDeleteService}
        onRefresh={refreshServices}
      />

      {/* Edit Service Modal */}
      <NewServiceModal
        isOpen={isEditServiceModalOpen}
        onClose={() => {
          setIsEditServiceModalOpen(false);
          setServiceToEdit(null);
        }}
        defaultProjectId={projectId}
        serviceToEdit={serviceToEdit}
        onSuccess={() => {
          refreshServices();
          setIsEditServiceModalOpen(false);
          setServiceToEdit(null);
        }}
      />

      {/* App Create/Edit Modal */}
      <NewAppModal
        isOpen={isNewAppModalOpen}
        onClose={() => {
          setIsNewAppModalOpen(false);
          setAppToEdit(null);
        }}
        projectId={projectId}
        appToEdit={appToEdit}
        onSuccess={refreshApps}
      />
    </div>
  );
};
