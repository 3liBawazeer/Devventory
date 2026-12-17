"use client";

import { needsRenewal } from '@/shared/features/services/service-renewal';
import { useRenewalClock } from '@/features/services/useServiceRenewals';
import { ServiceRenewalBadge } from '@/features/services/components/ServiceRenewalBadge';
import { systemGateway } from '@/core/system.gateway';
import { appsRepository } from '@/features/apps/data/apps.repository';
import { servicesRepository } from '@/features/services/data/services.repository';
import { issuesRepository } from '@/features/issues/data/issues.repository';
import { notesRepository } from '@/features/notes/data/notes.repository';
import { tasksRepository } from '@/features/tasks/data/tasks.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, SelectLabel, SelectSeparator } from '@/components/ui/select';
import { PageHeader } from '@/components/common/PageLayout';
import { IssueNoteLinkModal } from '@/features/issues/components/IssueNoteLinkModal';
import { AppScopeFilter, appIdForScope, matchesAppScope } from '@/lib/app-scope';
import { billingCycleLabel, projectStatusDot, projectStatusLabel, serviceStatusLabel } from '@/lib/entity-labels';
import { AppDetailView } from '../apps/AppDetailView';
import { NewIssueModal } from '@/features/issues/components/NewIssueModal';
import { NewTaskModal } from '@/features/tasks/components/NewTaskModal';
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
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
  Filter,
  User,
  WalletCards,
  Mail,
  Phone,
  Activity,
  RefreshCw,
  List,
  Columns3,
  Clock3,
  Hash,
  MoreVertical,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Project, ProjectStatus } from '@/shared/features/projects/project.types';
import { Task, TaskStatus } from '@/shared/features/tasks/task.types';
import { Note } from '@/shared/features/notes/note.types';
import { Issue } from '@/shared/features/issues/issue.types';
import { ServiceItem } from '@/shared/features/services/service.types';
import { ProjectApp, AppType } from '@/shared/features/apps/app.types';
import { formatCurrency, formatDate, formatRelativeTime } from '@/lib/formatters';
import { EmptyState } from '@/components/common/EmptyState';
import { OpenInAppMenu } from '@/components/common/OpenInAppMenu';
import { ServiceDetailsModal } from '@/features/services/components/ServiceDetailsModal';
import { NewServiceModal } from '@/features/services/components/NewServiceModal';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NewAppModal } from '@/features/apps/components/NewAppModal';
import { getPriorityLabel } from '@/lib/utils';
import { ActivityLog } from '@/shared/features/activity/activity.types';
import { TaskBoard } from '@/features/tasks/components/TaskBoard';
import { TaskStatusHeader, taskStatuses } from '@/features/tasks/components/TaskStatusHeader';
import { TaskStatusSelect } from '@/features/tasks/components/TaskStatusSelect';
import { EditTaskModal } from '@/features/tasks/components/EditTaskModal';
import { DeleteConfirmDialog } from '@/components/common/DeleteConfirmDialog';

export type TabType = 'activity' | 'apps' | 'tasks' | 'services' | 'issues' | 'notes';

interface ProjectDetailViewProps {
  projectId: number;
  initialAppId?: number | null;
  initialTab?: TabType;
  refreshTrigger?: number;
  onBack: () => void;
  onOpenEditProjectModal: (project: Project) => void;
  onOpenTaskModalForProject: (projectId: number) => void;
  onOpenNoteModalForProject: (projectId: number, appId?: number | null, returnAppId?: number | null) => void;
  onOpenEditNoteModal?: (note: Note, returnAppId?: number | null) => void;
  onOpenIssueModalForProject: (projectId: number) => void;
  onOpenServiceModalForProject: (projectId: number) => void;
  onOpenLinkModalForProject?: (projectId: number) => void;
  onConvertNoteToTask: (note: Note) => void;
  onSwitchProject?: (newProjectId: number) => void;
  onTabChange?: (tab: Exclude<TabType, 'activity'>) => void;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  projectId,
  initialAppId = null,
  initialTab = 'apps',
  refreshTrigger,
  onBack,
  onOpenEditProjectModal,
  onOpenTaskModalForProject,
  onOpenNoteModalForProject,
  onOpenEditNoteModal,
  onOpenIssueModalForProject,
  onOpenServiceModalForProject,
  onConvertNoteToTask,
  onSwitchProject,
  onTabChange,
}) => {
  const { isRTL, dir, language, t } = useLanguage();
  const renewalNow = useRenewalClock();
  const [project, setProject] = useState<any>(null);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [apps, setApps] = useState<ProjectApp[]>([]);
  const [allTasks, setTasks] = useState<Task[]>([]);
  const [allNotes, setNotes] = useState<Note[]>([]);
  const [allIssues, setIssues] = useState<Issue[]>([]);
  const [linkingIssue, setLinkingIssue] = useState<Issue | null>(null);
  const [allServices, setServices] = useState<ServiceItem[]>([]);
  const [projectActivities, setProjectActivities] = useState<ActivityLog[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedPath, setCopiedPath] = useState(false);
  const [showMobileDetails, setShowMobileDetails] = useState(false);

  const [selectedAppId, setSelectedAppId] = useState<number | null>(initialAppId);
  const [itemScope, setItemScope] = useState<AppScopeFilter>('all');
  const scopeFilterId = React.useId();
  const [createForApp, setCreateForApp] = useState<TabType | null>(null);
  const selectedApp = apps.find((app) => app.id === selectedAppId);
  const effectiveScope: AppScopeFilter = selectedAppId !== null ? `app:${selectedAppId}` : itemScope;
  const creationAppId = appIdForScope(effectiveScope);
  const inScope = (item: { appId?: number | null; appIds?: number[] }) => matchesAppScope(item, effectiveScope);
  const tasks = allTasks.filter(inScope);
  const notes = allNotes.filter(inScope);
  const issues = allIssues.filter(inScope);
  const services = allServices.filter(inScope);
  useEffect(() => { setItemScope('all'); }, [projectId]);
  useEffect(() => { setSelectedAppId(initialAppId); }, [initialAppId]);
  useEffect(() => {
    if (isLoading) return;
    if (selectedAppId && !apps.some((app) => app.id === selectedAppId)) setSelectedAppId(null);
    const filteredAppId = appIdForScope(itemScope);
    if (filteredAppId !== null && !apps.some((app) => app.id === filteredAppId)) setItemScope('all');
  }, [apps, selectedAppId, itemScope, isLoading]);

  // App modal states
  const [isNewAppModalOpen, setIsNewAppModalOpen] = useState(false);
  const [appToEdit, setAppToEdit] = useState<ProjectApp | null>(null);

  // Quick Task inline creation state
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [taskView, setTaskView] = useState<'list' | 'board'>(() => localStorage.getItem('devventory_project_tasks_view') === 'board' ? 'board' : 'list');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  // Service details & edit modal states
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [serviceToEdit, setServiceToEdit] = useState<ServiceItem | null>(null);
  const [isEditServiceModalOpen, setIsEditServiceModalOpen] = useState(false);

  // Targeted, silent background fetchers
  const refreshTasks = async () => {
    try {
      const res = await tasksRepository.getAll(projectId);
      if (res.success) setTasks(res.data || []);
      void refreshActivities();
    } catch (err) {
      console.error('Failed to refresh tasks:', err);
    }
  };

  const refreshNotes = async () => {
    try {
      const res = await notesRepository.getAll(projectId);
      if (res.success) setNotes(res.data || []);
      void refreshActivities();
    } catch (err) {
      console.error('Failed to refresh notes:', err);
    }
  };

  const refreshIssues = async () => {
    try {
      const res = await issuesRepository.getAll(projectId);
      if (res.success) setIssues(res.data || []);
      void refreshActivities();
    } catch (err) {
      console.error('Failed to refresh issues:', err);
    }
  };

  const refreshServices = async () => {
    try {
      const res = await servicesRepository.getAll(projectId);
      if (res.success) setServices(res.data || []);
      void refreshActivities();
    } catch (err) {
      console.error('Failed to refresh services:', err);
    }
  };

  const refreshApps = async () => {
    try {
      const res = await appsRepository.getAll(projectId);
      if (res.success) setApps(res.data || []);
      void refreshActivities();
    } catch (err) {
      console.error('Failed to refresh apps:', err);
    }
  };

  const refreshActivities = async () => {
    try {
      const res = await projectsRepository.getActivities(projectId, 30);
      if (res.success) setProjectActivities(res.data || []);
    } catch (err) {
      console.error('Failed to refresh project activity:', err);
    }
  };

  const refreshProject = async () => {
    try {
      const res = await projectsRepository.getById(projectId);
      if (res.success) setProject(res.data);
    } catch (err) {
      console.error('Failed to refresh project:', err);
    }
  };

  const loadData = async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    try {
      const [projRes, allProjRes, appsRes, tasksRes, notesRes, issuesRes, servRes, activitiesRes] = await Promise.all([
        projectsRepository.getById(projectId),
        projectsRepository.getAll(),
        appsRepository.getAll(projectId),
        tasksRepository.getAll(projectId),
        notesRepository.getAll(projectId),
        issuesRepository.getAll(projectId),
        servicesRepository.getAll(projectId),
        projectsRepository.getActivities(projectId, 30),
      ]);

      if (projRes.success) setProject(projRes.data);
      if (allProjRes.success) setAllProjects(allProjRes.data || []);
      if (appsRes.success) setApps(appsRes.data || []);
      if (tasksRes.success) setTasks(tasksRes.data || []);
      if (notesRes.success) setNotes(notesRes.data || []);
      if (issuesRes.success) setIssues(issuesRes.data || []);
      if (servRes.success) setServices(servRes.data || []);
      if (activitiesRes.success) setProjectActivities(activitiesRes.data || []);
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
    if (tab !== 'activity') onTabChange?.(tab);
  };

  const handleLinkOrChangeFolder = async () => {
    try {
      if (!systemGateway.canSelectFolder()) {
        alert('يرجى إعادة تشغيل التطبيق لتحديث إعدادات النظام.');
        return;
      }
      const res = await systemGateway.selectFolder();
      if (res && res.success && res.folderPath && project) {
        setProject((prev: any) => (prev ? { ...prev, folderPath: res.folderPath } : prev));
        await projectsRepository.update({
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

  const handleChangeTaskStatus = async (task: Task, nextStatus: TaskStatus) => {
    if (nextStatus === task.status) return;

    setTasks((prevTasks) =>
      prevTasks.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
    );

    try {
      const response = await tasksRepository.update({ id: task.id, status: nextStatus });
      if (!response.success) throw new Error(response.error);
      void refreshActivities();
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
      const res = await tasksRepository.create({
        projectId,
        appId: creationAppId,
        title,
        priority: 'medium',
        status: 'todo',
      });
      if (res.success && res.data) {
        const createdTask = res.data;
        setQuickTaskTitle('');
        setTasks((prev) => [createdTask, ...prev]);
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
      await notesRepository.togglePin(noteId);
      refreshNotes();
    } catch (err) {
      console.error('Failed to toggle note pin:', err);
      refreshNotes();
    }
  };

  const handleDeleteTask = async (id: number) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await tasksRepository.delete(id);
      refreshTasks();
    } catch (err) {
      console.error('Failed to delete task:', err);
      refreshTasks();
    }
  };

  const handleDeleteNote = async (id: number) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    try {
      await notesRepository.delete(id);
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
      await issuesRepository.update({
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
      await issuesRepository.delete(id);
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
      await servicesRepository.delete(id);
      refreshServices();
    } catch (err) {
      console.error('Failed to delete service:', err);
      refreshServices();
    }
  };

  const openExternal = (url?: string | null) => {
    if (url) {
      systemGateway.openExternal(url);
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
  for (const s of allServices) {
    if (s.status === 'active') {
      if (s.billingCycle === 'daily') {
        yearlyTotal += s.cost * 365;
        monthlyTotal += s.cost * 365 / 12;
      } else if (s.billingCycle === 'monthly') {
        monthlyTotal += s.cost;
        yearlyTotal += s.cost * 12;
      } else if (s.billingCycle === 'yearly') {
        yearlyTotal += s.cost;
        monthlyTotal += s.cost / 12;
      }
    }
  }

  const statusLabel = (s: ProjectStatus) => projectStatusLabel(s, isRTL);
  const statusColor = (s: ProjectStatus) => projectStatusDot(s);
  const activityDotColor = (actionType: string) => {
    if (actionType.startsWith('deleted_')) return 'bg-rose-500';
    if (actionType.startsWith('created_') || actionType.startsWith('added_')) return 'bg-emerald-500';
    if (actionType.startsWith('completed_') || actionType.startsWith('resolved_')) return 'bg-primary';
    return 'bg-sky-500';
  };

  const pendingTasksCount = tasks.filter((t) => t.status !== 'done').length;
  const openIssuesCount = issues.filter((i) => i.status !== 'resolved' && i.status !== 'closed').length;

  const handleDeleteApp = async (id: number) => {
    if (!confirm(t.apps.actions.deleteConfirm)) return;
    try {
      await appsRepository.delete(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete app:', err);
    }
  };

  const tabs: { id: TabType; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'activity', label: isRTL ? 'سجل المشروع' : 'Activity', count: projectActivities.length, icon: Activity },
    { id: 'apps', label: t.apps.title, count: apps.length, icon: Code },
    { id: 'tasks', label: t.tasks.title, count: pendingTasksCount, icon: CheckSquare },
    { id: 'services', label: t.services.title, count: services.length, icon: Server },
    { id: 'issues', label: t.sidebar.issues, count: openIssuesCount, icon: AlertTriangle },
    { id: 'notes', label: t.sidebar.notes, count: notes.length, icon: FileText },
  ];

  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === 'pending') return t.status === 'todo' || t.status === 'in_progress';
    if (taskFilter === 'done') return t.status === 'done';
    return true;
  });

  return (
    <div className="page-shell">
      {!selectedApp && <>
      {/* Mobile Compact Project Header */}
      <div className="md:hidden space-y-2.5">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <h1 className="text-base font-bold text-foreground leading-snug break-words flex-1 min-w-0">
              {project.name}
            </h1>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0 text-muted-foreground"
              onClick={() => onOpenEditProjectModal(project)}
              title={t.projects.editProject}
            >
              <Edit className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-0.5 text-[10px] font-medium whitespace-nowrap">
              <span className={`h-1.5 w-1.5 rounded-full ${statusColor(project.status)}`} />
              {statusLabel(project.status)}
            </span>
            <span className="inline-flex items-center rounded-md border border-border px-2 py-0.5 text-[10px] text-muted-foreground whitespace-nowrap">
              {t.common.priority}: {getPriorityLabel(project.priority, isRTL)}
            </span>
            <DropdownMenu dir={dir}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-[10px] font-medium text-foreground ms-auto"
                >
                  <span className="truncate max-w-[100px]">{t.projects.switchProject}</span>
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {allProjects.map((p) => (
                  <DropdownMenuItem
                    key={p.id}
                    onClick={() => onSwitchProject && onSwitchProject(p.id)}
                    className={`flex items-center justify-between text-xs cursor-pointer ${p.id === projectId ? 'bg-secondary font-bold text-primary' : ''}`}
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
        </div>

        {/* Mobile Quick Actions + Collapsible Project Details */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            onClick={() => creationAppId !== null ? setCreateForApp('tasks') : onOpenTaskModalForProject(projectId)}
            size="sm"
            className="h-8 px-2.5 text-xs font-semibold gap-1 rounded-lg"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.projects.addTask}</span>
          </Button>

          <DropdownMenu dir={dir}>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs gap-1 rounded-lg">
                <Plus className="h-3.5 w-3.5" />
                <span>{isRTL ? 'إضافة أخرى' : 'Add'}</span>
                <ChevronDown className="h-3 w-3 opacity-70" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              <DropdownMenuItem onClick={() => { setAppToEdit(null); setIsNewAppModalOpen(true); }} className="text-xs gap-2 cursor-pointer">
                <Code className="h-3.5 w-3.5" />
                <span>{t.projects.addApp}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => creationAppId !== null ? setCreateForApp('services') : onOpenServiceModalForProject(projectId)} className="text-xs gap-2 cursor-pointer">
                <Server className="h-3.5 w-3.5" />
                <span>{t.projects.addService}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => creationAppId !== null ? setCreateForApp('issues') : onOpenIssueModalForProject(projectId)} className="text-xs gap-2 cursor-pointer">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>{t.projects.reportIssue}</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onOpenNoteModalForProject(projectId, creationAppId, selectedAppId)} className="text-xs gap-2 cursor-pointer">
                <FileText className="h-3.5 w-3.5" />
                <span>{t.projects.addNote}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowMobileDetails((v) => !v)}
            className="h-8 px-2 text-[11px] text-muted-foreground ms-auto gap-1"
          >
            <span>{isRTL ? 'التفاصيل' : 'Details'}</span>
            <ChevronDown className={`h-3 w-3 transition-transform ${showMobileDetails ? 'rotate-180' : ''}`} />
          </Button>
        </div>

        {/* Collapsible Mobile Project Info Card */}
        {showMobileDetails && (
          <Card className="border-border/70">
            <CardContent className="p-3 space-y-2.5 text-xs">
              {(project.liveUrl || project.stagingUrl) && (
                <div className="flex flex-wrap gap-1.5">
                  {project.liveUrl && (
                    <Button variant="outline" size="sm" onClick={() => openExternal(project.liveUrl)} className="h-7 gap-1 text-[11px]">
                      <Globe className="h-3 w-3 text-emerald-500" />
                      <span>{t.apps.actions.openLiveUrl}</span>
                    </Button>
                  )}
                  {project.stagingUrl && (
                    <Button variant="outline" size="sm" onClick={() => openExternal(project.stagingUrl)} className="h-7 gap-1 text-[11px]">
                      <Server className="h-3 w-3 text-amber-500" />
                      <span>{t.apps.actions.openStagingUrl}</span>
                    </Button>
                  )}
                </div>
              )}

              <div className="p-2 rounded-lg bg-secondary/40 border border-border/60 space-y-1.5">
                <div className="text-[10px] text-muted-foreground">{t.projects.projectRootFolder}</div>
                <div dir="ltr" className="font-mono text-[11px] text-foreground break-all text-start">
                  {project.folderPath || t.projects.noRootFolder}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {project.folderPath && (
                    <button type="button" onClick={handleCopyPath} className="h-6 px-2 rounded bg-background/70 text-[10px] flex items-center gap-1">
                      {copiedPath ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                      <span>{copiedPath ? t.common.copied : t.common.copyPath}</span>
                    </button>
                  )}
                  <button type="button" onClick={handleLinkOrChangeFolder} className="h-6 px-2 rounded bg-background/70 text-[10px]">
                    {project.folderPath ? t.projects.changeFolder : t.projects.linkFolder}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-secondary/40 border border-border/50 px-2.5 py-2 text-[11px]">
                <CreditCard className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground">{t.projects.allServicesTotal}</span>
                <span className="font-bold font-mono text-foreground">{formatCurrency(monthlyTotal)} {t.projects.monthShort}</span>
                <span className="text-border">•</span>
                <span className="font-semibold font-mono text-foreground/80">{formatCurrency(yearlyTotal)} {t.projects.yearShort}</span>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Desktop Project Header */}
      <div className="hidden md:block space-y-4">
      <PageHeader title={project.name}
        description={project.description || (isRTL ? 'تطبيقات المشروع ومهامه ومشاكله وملاحظاته وخدماته.' : 'Manage this project and its application items.')}
        breadcrumbs={[
          { label: t.projects.title, onClick: onBack },
          { label: project.name, onClick: () => handleTabChange('apps') },
          { label: tabs.find((tab) => tab.id === activeTab)?.label || t.apps.title },
        ]}
        metadata={
          <>
            <Badge variant="secondary" className="text-[10px]">{statusLabel(project.status)}</Badge>
            <Badge variant="outline" className="text-[10px]">{t.common.priority}: {getPriorityLabel(project.priority, isRTL)}</Badge>
          </>
        }>
          <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs" onClick={() => onOpenEditProjectModal(project)}>
            <Edit className="h-3.5 w-3.5" />
            <span>{isRTL ? 'تعديل' : t.projects.editProject}</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                type="button"
                className="h-8 px-2.5 text-xs"
              >
                <span className={`h-2 w-2 rounded-full ${statusColor(project.status)}`} />
                <span className="truncate max-w-[110px] sm:max-w-none">{t.projects.switchProject}</span>
                <ChevronDown className="h-3 w-3 text-muted-foreground group-hover:text-foreground transition-colors" />
              </Button>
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
      </PageHeader>

      {/* Project Overview Card Header */}
      <Card className="border-border/70 shadow-xs">
        <CardContent className="p-3 sm:p-5 space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* External Links & Folder Actions */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <OpenInAppMenu
                folderPath={project.folderPath}
                onLinkFolder={handleLinkOrChangeFolder}
              />

              {project.liveUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openExternal(project.liveUrl)}
                  className="h-7 gap-1.5 text-[11px] border-border/70 hover:bg-secondary text-foreground/80 hover:text-foreground transition-colors"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <Globe className="h-3 w-3 text-muted-foreground" />
                  <span>{t.apps.actions.openLiveUrl}</span>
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
                  <span>{t.apps.actions.openStagingUrl}</span>
                  <ExternalLink className="h-2.5 w-2.5 opacity-50" />
                </Button>
              )}
            </div>
          </div>

          {(project.clientName || project.deliveryDate || project.agreedAmount > 0) && (
            <div className="rounded-lg border border-border/60 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-bold"><User className="h-3.5 w-3.5 text-muted-foreground" />{project.clientName || (isRTL ? 'بيانات العميل' : 'Client details')}</div>
                  {project.deliveryDate && <span className="text-[10px] text-muted-foreground font-mono">{formatDate(project.deliveryDate, language)}</span>}
                </div>
                {(project.clientCompany || project.clientPhone || project.clientEmail) && <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                  {project.clientCompany && <span>{project.clientCompany}</span>}
                  {project.clientPhone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{project.clientPhone}</span>}
                  {project.clientEmail && <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" />{project.clientEmail}</span>}
                </div>}
                {project.agreedAmount > 0 && <div className="flex items-center gap-2 text-[11px] pt-1 border-t border-border/40"><WalletCards className="h-3.5 w-3.5 text-muted-foreground" /><span>{isRTL ? 'المتبقي:' : 'Remaining:'}</span><strong className="font-mono">{formatCurrency(Math.max(0, project.agreedAmount - project.paidAmount), project.currency, language)}</strong></div>}
                {project.credentialsReference && <p className="text-[10px] text-muted-foreground pt-1 border-t border-border/40">{isRTL ? 'بيانات الدخول:' : 'Credentials:'} {project.credentialsReference}</p>}
            </div>
          )}

          {/* Project Root Folder Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-secondary/40 border border-border/60 text-[11px]">
            <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
              <Folder className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 sm:mt-0" />
              <div className="min-w-0 flex-1">
                <span className="text-[10px] text-muted-foreground me-1">{t.projects.projectRootFolder}:</span>
                <span dir="ltr" className="font-mono text-foreground font-medium break-all text-start inline-block max-w-full">
                  {project.folderPath || t.projects.noRootFolder}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
              {project.folderPath && (
                <button
                  type="button"
                  onClick={handleCopyPath}
                  className="h-6 px-2 rounded bg-background/60 hover:bg-card text-muted-foreground hover:text-foreground text-[10px] flex items-center gap-1 transition-colors"
                  title={t.common.copyPath}
                >
                  {copiedPath ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedPath ? t.common.copied : t.common.copyPath}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLinkOrChangeFolder}
                className="h-6 px-2 rounded bg-background/60 hover:bg-card text-muted-foreground hover:text-foreground text-[10px] font-medium transition-colors"
              >
                {project.folderPath ? t.projects.changeFolder : t.projects.linkFolder}
              </button>
            </div>
          </div>

          {/* Tech Stack */}
          {project.technologies && project.technologies.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-[11px] text-muted-foreground ml-1 font-medium">{t.projects.technologies}</span>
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
          <div className="pt-2.5 sm:pt-3 border-t border-border/40 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            {/* Mobile Compact Actions: Primary Task + Single "+ إضافة" Menu */}
            <div className="flex md:hidden items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button
                  onClick={() => creationAppId !== null ? setCreateForApp('tasks') : onOpenTaskModalForProject(projectId)}
                  size="sm"
                  className="h-8 px-3 text-xs font-semibold gap-1 rounded-lg"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{t.projects.addTask}</span>
                </Button>

                <DropdownMenu dir={dir}>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs gap-1 rounded-lg">
                      <Plus className="h-3.5 w-3.5" />
                      <span>{isRTL ? 'إضافة أخرى' : 'More'}</span>
                      <ChevronDown className="h-3 w-3 opacity-70" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-44">
                    <DropdownMenuItem
                      onClick={() => { setAppToEdit(null); setIsNewAppModalOpen(true); }}
                      className="text-xs gap-2 cursor-pointer"
                    >
                      <Code className="h-3.5 w-3.5" />
                      <span>{t.projects.addApp}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => creationAppId !== null ? setCreateForApp('services') : onOpenServiceModalForProject(projectId)}
                      className="text-xs gap-2 cursor-pointer"
                    >
                      <Server className="h-3.5 w-3.5" />
                      <span>{t.projects.addService}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => creationAppId !== null ? setCreateForApp('issues') : onOpenIssueModalForProject(projectId)}
                      className="text-xs gap-2 cursor-pointer"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>{t.projects.reportIssue}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onOpenNoteModalForProject(projectId, creationAppId, selectedAppId)}
                      className="text-xs gap-2 cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>{t.projects.addNote}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Desktop Full Actions */}
            <div className="hidden md:flex flex-wrap items-center gap-2">
              <Button
                onClick={() => creationAppId !== null ? setCreateForApp('tasks') : onOpenTaskModalForProject(projectId)}
                size="sm"
                className="h-7 px-3 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 rounded-md shadow-2xs transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t.projects.addTask}</span>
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
                <span>{t.projects.addApp}</span>
              </Button>
              <Button
                onClick={() => creationAppId !== null ? setCreateForApp('services') : onOpenServiceModalForProject(projectId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary text-foreground/80 hover:text-foreground gap-1.5 rounded-md transition-colors"
              >
                <Server className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{t.projects.addService}</span>
              </Button>
              <Button
                onClick={() => creationAppId !== null ? setCreateForApp('issues') : onOpenIssueModalForProject(projectId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary text-foreground/80 hover:text-foreground gap-1.5 rounded-md transition-colors"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{t.projects.reportIssue}</span>
              </Button>
              <Button
                onClick={() => onOpenNoteModalForProject(projectId, creationAppId, selectedAppId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-xs font-medium border-border/70 bg-card hover:bg-secondary text-foreground/80 hover:text-foreground gap-1.5 rounded-md transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                <span>{t.projects.addNote}</span>
              </Button>
            </div>

            <div className="text-[11px] sm:text-xs text-muted-foreground flex flex-wrap items-center gap-1.5 sm:gap-2 bg-secondary/40 px-2.5 sm:px-3 py-1.5 rounded-lg border border-border/50">
              <CreditCard className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
              <span className="text-muted-foreground whitespace-nowrap">{t.projects.allServicesTotal}</span>
              <span className="font-semibold text-foreground font-mono whitespace-nowrap">{formatCurrency(monthlyTotal)} {t.projects.monthShort}</span>
              <span className="text-border">•</span>
              <span className="font-semibold text-foreground/80 font-mono whitespace-nowrap">{formatCurrency(yearlyTotal)} {t.projects.yearShort}</span>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>

      {/* Segmented Tabs Navigation & Scope Filter */}
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-5 border-b border-border/60 pb-3">
        <div className="flex min-w-0 items-center gap-1 bg-secondary/60 p-1 rounded-lg border border-border/40 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`px-3 py-1.5 text-xs rounded-md font-semibold flex items-center gap-2 transition-all shrink-0 ${isActive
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

      {activeTab !== 'apps' && activeTab !== 'activity' && <div className="w-full md:w-64 shrink-0 space-y-1.5">
          <label htmlFor={scopeFilterId} className="sr-only">{isRTL ? 'عرض العناصر' : 'Show items'}</label>
            <Select value={itemScope} onValueChange={(value) => setItemScope(value as AppScopeFilter)}>
              <SelectTrigger id={scopeFilterId} className="h-10 gap-2 font-semibold [&>span]:flex-1 [&>span]:min-w-0" aria-describedby={`${scopeFilterId}-description`}>
                <Filter className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{isRTL ? 'الكل' : 'All'}</SelectItem>
                <SelectItem value="project">{isRTL ? 'عامة للمشروع' : 'Project-wide'}</SelectItem>
                {apps.length > 0 && <>
                  <SelectSeparator />
                  <SelectGroup>
                    <SelectLabel>{t.apps.title}</SelectLabel>
                    {apps.map((app) => <SelectItem key={app.id} value={`app:${app.id}`}>{app.name}</SelectItem>)}
                  </SelectGroup>
                </>}
              </SelectContent>
            </Select>
            <p id={`${scopeFilterId}-description`} className="text-[11px] leading-relaxed text-muted-foreground">
              {itemScope === 'project'
                ? (isRTL ? 'يعرض عناصر هذا المشروع غير المرتبطة بأي تطبيق.' : 'Shows this project’s items that are not linked to any application.')
                : itemScope === 'all'
                  ? (isRTL ? 'يعرض عناصر المشروع العامة وعناصر جميع تطبيقاته.' : 'Shows project-wide items and items from every application.')
                  : (isRTL ? 'يعرض العناصر المرتبطة بالتطبيق المحدد فقط.' : 'Shows only items linked to the selected application.')}
            </p>
      </div>}
      </div>
      </>}

      <AppDetailView initialOverview={initialAppId === null} app={selectedApp} projectName={project.name} activeTab={activeTab}
        counts={{ tasks: tasks.length, issues: issues.length, notes: notes.length, services: services.length }}
        onTabChange={handleTabChange} onBackToProjects={onBack} onBack={() => { setSelectedAppId(null); setActiveTab('apps'); onTabChange?.('apps'); }}
        onEdit={() => { if (selectedApp) { setAppToEdit(selectedApp); setIsNewAppModalOpen(true); } }}
        onAdd={(tab) => tab === 'notes' ? onOpenNoteModalForProject(projectId, creationAppId, selectedAppId) : setCreateForApp(tab)}>
      {/* ===================== PROJECT ACTIVITY TAB ===================== */}
      {activeTab === 'activity' && !selectedApp && (
        <Card className="border-border/70 shadow-xs animate-in fade-in-0 duration-150">
          <CardContent className="p-0">
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border/50">
              <div>
                <h2 className="text-xs font-bold flex items-center gap-2"><Activity className="h-4 w-4 text-primary" />{isRTL ? 'سجل المشروع' : 'Project activity'}</h2>
                <p className="text-[10px] text-muted-foreground mt-0.5">{isRTL ? 'آخر الإضافات والتعديلات والحذف داخل المشروع.' : 'Latest additions, edits, and deletions in this project.'}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={refreshActivities} className="h-7 text-[11px] text-muted-foreground"><RefreshCw className="h-3 w-3" />{isRTL ? 'تحديث' : 'Refresh'}</Button>
            </div>
            {projectActivities.length === 0 ? (
              <p className="py-10 text-center text-[11px] text-muted-foreground">{isRTL ? 'لا توجد عمليات مسجلة بعد.' : 'No activity recorded yet.'}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:[&>*:nth-child(n+3)]:border-t divide-border/40 max-h-[32rem] overflow-y-auto">
                {projectActivities.map((activity) => (
                  <div key={activity.id} className="flex items-start gap-2.5 px-4 py-3 md:odd:border-e border-border/40">
                    <span className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${activityDotColor(activity.actionType)}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-foreground leading-relaxed" title={activity.description}>{activity.description}</p>
                      <span className="text-[10px] text-muted-foreground font-mono">{formatRelativeTime(activity.createdAt, language)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ===================== APPS & REPOSITORIES TAB ===================== */}
      {activeTab === 'apps' && (
        <div className="space-y-4 animate-in fade-in-0 duration-150">
          {/* Top Info Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-secondary/30 border border-border/70 text-xs">
            <div className="flex items-center gap-2.5 text-foreground">
              <Code className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="text-muted-foreground">
                {isRTL ? (
                  <>تطبيقات مشروع <strong>{project.name}</strong>. افتح تفاصيل التطبيق لإدارة مهامه ومشاكله وملاحظاته وخدماته.</>
                ) : (
                  <>Applications for <strong>{project.name}</strong>. Open app details to manage tasks, issues, notes, and services.</>
                )}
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
                const linkedAppServices = allServices.filter(
                  (s) => s.appId === app.id || s.appIds?.includes(app.id)
                );

                return (
                  <Card
                    key={app.id}
                    className="p-4 rounded-xl border border-border/70 bg-card hover:border-border transition-all duration-200 shadow-subtle flex flex-col justify-between space-y-3.5"
                  >
                    {/* Header */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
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
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 shrink-0">
                          <Button variant="outline" size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => { setSelectedAppId(app.id); setActiveTab('tasks'); }}>
                            {t.apps.actions.appDetails}
                          </Button>
                          <div className="md:hidden">
                            <DropdownMenu dir={dir}>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                                  aria-label={isRTL ? 'خيارات التطبيق' : 'App actions'}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-36">
                                <DropdownMenuItem
                                  onClick={() => { setAppToEdit(app); setIsNewAppModalOpen(true); }}
                                  className="text-xs gap-2 cursor-pointer"
                                >
                                  <Edit className="h-3.5 w-3.5" />
                                  <span>{t.apps.editApp}</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDeleteApp(app.id)}
                                  className="text-xs gap-2 text-destructive focus:text-destructive cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>{t.common.delete}</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                          <div className="hidden md:flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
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
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              onClick={() => handleDeleteApp(app.id)}
                              title={t.common.delete}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Tech Stack */}
                      {app.techStack && (
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {app.techStack}
                        </p>
                      )}

                    </div>

                    <div className="pt-3 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-muted-foreground">
                      <span>{allTasks.filter((item) => item.appId === app.id).length} {t.tasks.title}</span>
                      <span>{allIssues.filter((item) => item.appId === app.id).length} {t.sidebar.issues}</span>
                      <span>{allNotes.filter((item) => item.appId === app.id).length} {t.sidebar.notes}</span>
                      <span>{linkedAppServices.length} {t.services.title}</span>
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
          {!selectedApp && <>
          {/* Top Info Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg bg-secondary/30 border border-border/60 text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Server className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span>
                {isRTL ? (
                  <>خدمات واشتراكات <strong className="text-foreground">{project.name}</strong> (استضافات، قواعد بيانات، دومينات، APIs) مع إمكانية ربط كل خدمة بمجلدها أو لوحتها.</>
                ) : (
                  <>Services & subscriptions for <strong className="text-foreground">{project.name}</strong> (hosting, databases, domains, APIs) with option to link each to its folder or dashboard.</>
                )}
              </span>
            </div>
            <Button
              onClick={() => creationAppId !== null ? setCreateForApp('services') : onOpenServiceModalForProject(projectId)}
              size="sm"
              className="h-7 px-3 text-[11px] gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-md shrink-0 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.services.newService}</span>
            </Button>
          </div>

          </>}
          {services.some((s) => needsRenewal(s, renewalNow)) && <Badge variant="warning">
            {isRTL ? 'تجديد خلال ١٥ يومًا أو متأخر' : 'Due within 15 days or overdue'}: {services.filter((s) => needsRenewal(s, renewalNow)).length}
          </Badge>}
          {services.length === 0 ? (
            <EmptyState
              icon={Server}
              title={t.services.emptyTitle}
              description={t.services.emptyDesc}
              actionLabel={t.services.newService}
              onAction={() => creationAppId !== null ? setCreateForApp('services') : onOpenServiceModalForProject(projectId)}
            />
          ) : (
            <>
              {/* Mobile Service Cards */}
              <div className="grid grid-cols-1 gap-2.5 md:hidden">
                {services.map((s) => (
                  <Card
                    key={s.id}
                    onClick={() => {
                      setSelectedService(s);
                      setIsDetailsModalOpen(true);
                    }}
                    className="cursor-pointer transition-colors hover:border-primary/40"
                  >
                    <CardContent className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full shrink-0 ${s.status === 'active'
                              ? 'bg-emerald-500'
                              : s.status === 'expired'
                                ? 'bg-rose-500'
                                : 'bg-muted-foreground'
                              }`}
                          />
                          <h4 className="text-[13px] font-bold text-foreground truncate">{s.serviceName}</h4>
                        </div>
                        <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu dir={dir}>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary cursor-pointer"
                                aria-label={isRTL ? 'خيارات الخدمة' : 'Service actions'}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem
                                onClick={() => { setSelectedService(s); setIsDetailsModalOpen(true); }}
                                className="text-xs gap-2 cursor-pointer"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>{t.common.details}</span>
                              </DropdownMenuItem>
                              {s.dashboardUrl && (
                                <DropdownMenuItem
                                  onClick={() => systemGateway.openExternal(s.dashboardUrl!)}
                                  className="text-xs gap-2 cursor-pointer"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>{isRTL ? 'لوحة التحكم' : 'Dashboard'}</span>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() => { setServiceToEdit(s); setIsEditServiceModalOpen(true); }}
                                className="text-xs gap-2 cursor-pointer"
                              >
                                <Edit className="h-3.5 w-3.5" />
                                <span>{t.services.editService}</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDeleteService(s.id)}
                                className="text-xs gap-2 text-destructive focus:text-destructive cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>{t.common.delete}</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="font-bold text-foreground font-mono bg-secondary px-1.5 py-[1px] rounded">
                          {formatCurrency(s.cost, s.currency)}/{billingCycleLabel(s.billingCycle, isRTL)}
                        </span>
                        {s.provider && (
                          <span className="rounded bg-secondary/70 px-1.5 py-[1px] text-muted-foreground font-mono">
                            {s.provider}
                          </span>
                        )}
                        {s.linkedApps && s.linkedApps.length > 0 ? (
                          s.linkedApps.map((a) => (
                            <span key={a.id} className="px-1.5 py-[1px] rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-medium">
                              {a.name}
                            </span>
                          ))
                        ) : s.appName ? (
                          <span className="px-1.5 py-[1px] rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 font-medium">
                            {s.appName}
                          </span>
                        ) : null}
                        <ServiceRenewalBadge service={s} now={renewalNow} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Desktop Service Table */}
              <Card className="hidden md:block">
                <CardContent className="p-0 overflow-x-auto">
                  <table className="data-table w-full text-start text-xs">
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
                            /{billingCycleLabel(s.billingCycle, isRTL)}
                          </span>
                        </td>

                        {/* Renewal */}
                        <td className="py-3 px-4 text-muted-foreground font-mono text-[10px]">
                          {formatDate(s.renewalDate, language)}
                          <div className="mt-1"><ServiceRenewalBadge service={s} now={renewalNow} /></div>
                        </td>

                        {/* Dashboard button */}
                        <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-1.5">
                            {s.dashboardUrl ? (
                              <button
                                type="button"
                                onClick={() => systemGateway.openExternal(s.dashboardUrl!)}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary/60 hover:bg-secondary text-foreground text-[10px] border border-border/50 transition-colors font-medium cursor-pointer"
                                title={`${isRTL ? 'فتح لوحة التحكم' : 'Open Dashboard'}: ${s.dashboardUrl}`}
                              >
                                <ExternalLink className="h-3 w-3" />
                                <span>{isRTL ? 'لوحة التحكم' : 'Dashboard'}</span>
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
                            {serviceStatusLabel(s.status, isRTL)}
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
                              title={isRTL ? 'عرض التفاصيل الكاملة' : 'View full details'}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              <span>{t.common.details}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setServiceToEdit(s);
                                setIsEditServiceModalOpen(true);
                              }}
                              className="h-6 w-6 text-muted-foreground hover:text-foreground"
                              title={t.services.editService}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteService(s.id)}
                              className="h-6 w-6 text-muted-foreground hover:text-destructive"
                              title={isRTL ? 'حذف الخدمة' : 'Delete service'}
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
            </>
          )}
        </div>
      )}

      {/* ===================== TASKS TAB ===================== */}
        {activeTab === 'tasks' && (
          <div className="space-y-4 animate-in fade-in-0 duration-150">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex rounded-lg border border-border bg-card p-0.5">
                <Button variant={taskView === 'list' ? 'secondary' : 'ghost'} size="sm" onClick={() => { setTaskView('list'); localStorage.setItem('devventory_project_tasks_view', 'list'); }}><List className="h-4 w-4" />{isRTL ? 'قائمة' : 'List'}</Button>
                <Button variant={taskView === 'board' ? 'secondary' : 'ghost'} size="sm" onClick={() => { setTaskView('board'); localStorage.setItem('devventory_project_tasks_view', 'board'); }}><Columns3 className="h-4 w-4" />{isRTL ? 'لوحة' : 'Board'}</Button>
              </div>
            </div>
            {taskView === 'board' ? (
              <TaskBoard
                tasks={tasks}
                projectId={projectId}
                appId={creationAppId}
                appNames={new Map(apps.map(app => [app.id, app.name]))}
                noteNames={new Map(notes.map(note => [note.id, note.title]))}
                onOpenNote={id => { const note = notes.find(item => item.id === id); if (note) onOpenEditNoteModal?.(note, selectedAppId); }}
                onChanged={refreshTasks}
              />
            ) : <>
            {/* Quick Add Task Input & Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <form onSubmit={handleQuickAddTask} className="flex-1 flex items-center gap-2">
              <Input
                value={quickTaskTitle}
                onChange={(e) => setQuickTaskTitle(e.target.value)}
                placeholder={creationAppId !== null ? (isRTL ? '+ إضافة مهمة سريعة للتطبيق المحدد...' : '+ Quick task for selected application...') : (isRTL ? '+ إضافة مهمة عامة للمشروع...' : '+ Quick project-wide task...')}
                className="h-8 text-xs bg-secondary/40 border-border/60 placeholder:text-muted-foreground"
                disabled={isCreatingTask}
              />
              <Button
                type="submit"
                size="sm"
                disabled={!quickTaskTitle.trim() || isCreatingTask}
                className="h-8 px-3 text-xs bg-primary text-white font-semibold shrink-0"
              >
                {t.common.add}
              </Button>
            </form>

            <div className="flex items-center gap-1 bg-secondary/60 p-0.5 rounded-lg border border-border/40 shrink-0">
              <button
                type="button"
                onClick={() => setTaskFilter('all')}
                className={`px-2.5 py-1 text-[11px] rounded font-medium transition-colors ${taskFilter === 'all' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground'
                  }`}
              >
                {t.tasks.filterAll} ({tasks.length})
              </button>
              <button
                type="button"
                onClick={() => setTaskFilter('pending')}
                className={`px-2.5 py-1 text-[11px] rounded font-medium transition-colors ${taskFilter === 'pending' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground'
                  }`}
              >
                {t.tasks.filterPending} ({pendingTasksCount})
              </button>
              <button
                type="button"
                onClick={() => setTaskFilter('done')}
                className={`px-2.5 py-1 text-[11px] rounded font-medium transition-colors ${taskFilter === 'done' ? 'bg-card text-foreground shadow-2xs' : 'text-muted-foreground'
                  }`}
              >
                {t.tasks.filterDone} ({tasks.length - pendingTasksCount})
              </button>
            </div>
          </div>

          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title={t.tasks.emptyTitle}
              description={selectedApp ? (isRTL ? "أضف أول مهمة لهذا التطبيق لتنظيم خطوات العمل فيه." : "Add the first task for this app.") : t.tasks.emptyDesc}
              actionLabel={t.tasks.addDetailedTask}
              onAction={() => creationAppId !== null ? setCreateForApp('tasks') : onOpenTaskModalForProject(projectId)}
            />
          ) : (
            <div className="space-y-4">
              {taskStatuses.map(status => {
                const groupTasks = filteredTasks.filter(task => task.status === status);
                if (!groupTasks.length) return null;
                return <Card key={status} className="overflow-hidden">
                  <TaskStatusHeader status={status} count={groupTasks.length} />
                  <CardContent className="p-0">
                    <div className="divide-y divide-border/40">
                  {groupTasks.map((task) => {
                    const isDone = task.status === 'done';
                    const linkedNote = task.noteId ? notes.find((n) => n.id === task.noteId) : null;
                    const hasNote = !!task.noteId;

                    return (
                      <div
                        key={task.id}
                        onClick={() => setEditingTask(task)}
                        className={`flex items-center justify-between py-2.5 px-4 transition-colors group ${isDone ? 'opacity-50' : 'hover:bg-secondary/60'
                          } cursor-pointer`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <TaskStatusSelect value={task.status} onChange={status => void handleChangeTaskStatus(task, status)} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p
                                className={`text-xs font-semibold truncate ${isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                                  } ${hasNote ? 'group-hover:text-primary transition-colors' : ''}`}
                              >
                                {task.title}
                              </p>
                              {hasNote && (
                                <button
                                  type="button"
                                  onClick={event => { event.stopPropagation(); if (linkedNote) onOpenEditNoteModal?.(linkedNote, selectedAppId); }}
                                  className="inline-flex items-center gap-1 text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded font-mono shrink-0 border border-border/50"
                                  title={isRTL ? 'فتح الملاحظة المرتبطة' : 'Open linked note'}
                                >
                                  <FileText className="h-2.5 w-2.5" />
                                  <span>{linkedNote ? linkedNote.title : (isRTL ? 'ملاحظة' : 'Note')}</span>
                                </button>
                              )}
                              {task.appId && (() => {
                                const linkedApp = apps.find((a) => a.id === task.appId);
                                if (!linkedApp) return null;
                                return (
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded font-medium border border-primary/20 shrink-0"
                                    title={`${isRTL ? 'مرتبط بتطبيق' : 'Linked to app'}: ${linkedApp.name}`}
                                  >
                                    <Smartphone className="h-2.5 w-2.5" />
                                    <span>{linkedApp.name}</span>
                                  </span>
                                );
                              })()}
                            </div>
                            {task.description && (
                              <p className="text-[10px] text-muted-foreground mt-0.5 truncate max-w-md">
                                {task.description}
                              </p>
                            )}
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                              {task.noteId && <span className="inline-flex items-center gap-1"><FileText className="h-3 w-3" />{isRTL ? 'مرتبطة بملاحظة' : 'Linked to note'}</span>}
                              {task.lineNumber != null && <span className="inline-flex items-center gap-1"><Hash className="h-3 w-3" />{isRTL ? `السطر ${task.lineNumber}` : `Line ${task.lineNumber}`}</span>}
                              <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{isRTL ? 'أُنشئت ' : 'Created '}{formatRelativeTime(task.createdAt, language)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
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
                          {apps.length > 0 && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                                  title={isRTL ? 'تغيير ارتباط التطبيق' : 'Reassign app'}
                                >
                                  <Layers className="h-3 w-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align={isRTL ? 'start' : 'end'} className="min-w-[170px]">
                                <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase font-mono">
                                  {isRTL ? 'ارتباط المهمة' : 'Task Scope'}
                                </div>
                                <DropdownMenuItem
                                  onClick={async () => {
                                    const res = await tasksRepository.update({ id: task.id, appId: null });
                                    if (res.success) refreshTasks(); else alert(res.error);
                                  }}
                                  className={`flex items-center justify-between text-xs cursor-pointer ${
                                    !task.appId ? 'bg-secondary font-bold text-primary' : ''
                                  }`}
                                >
                                  <span>{isRTL ? 'عام على مستوى المشروع' : 'Project-wide'}</span>
                                  {!task.appId && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                                </DropdownMenuItem>
                                {apps.map((a) => (
                                  <DropdownMenuItem
                                    key={a.id}
                                    onClick={async () => {
                                      const res = await tasksRepository.update({ id: task.id, appId: a.id });
                                      if (res.success) refreshTasks(); else alert(res.error);
                                    }}
                                    className={`flex items-center justify-between text-xs cursor-pointer ${
                                      task.appId === a.id ? 'bg-secondary font-bold text-primary' : ''
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 truncate">
                                      <Smartphone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                      <span className="truncate">{a.name}</span>
                                    </div>
                                    {task.appId === a.id && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeletingTask(task)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                            title={isRTL ? 'حذف المهمة' : 'Delete task'}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                    </div>
                  </CardContent>
                </Card>;
              })}
            </div>
            )}
            </>}
          </div>
        )}

      {/* ===================== ISSUES TAB ===================== */}
      {activeTab === 'issues' && (
        <div className="space-y-4 animate-in fade-in-0 duration-150">
          {!selectedApp && (
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-foreground">
              {isRTL ? `سجل المشاكل والأخطاء: ${project.name}` : `Issues & Bugs: ${project.name}`} ({issues.length})
            </h3>
            <Button
              onClick={() => creationAppId !== null ? setCreateForApp('issues') : onOpenIssueModalForProject(projectId)}
              size="sm"
              className="h-7 px-3 text-[11px] gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-md transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t.issues.reportIssue}</span>
            </Button>
          </div>
          )}

          {issues.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title={t.issues.emptyTitle}
              description={selectedApp ? (isRTL ? "سجل المشاكل الخاصة بهذا التطبيق لتتبعها وحلها." : "Report issues for this app to track and resolve them.") : t.issues.emptyDesc}
              actionLabel={t.issues.reportIssue}
              onAction={() => creationAppId !== null ? setCreateForApp('issues') : onOpenIssueModalForProject(projectId)}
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
                                {t.issues.severities[issue.severity]}
                              </Badge>
                              {issue.appId && (() => {
                                const linkedApp = apps.find((a) => a.id === issue.appId);
                                if (!linkedApp) return null;
                                return (
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded font-medium border border-primary/20 shrink-0"
                                    title={`مرتبط بتطبيق: ${linkedApp.name}`}
                                  >
                                    <Smartphone className="h-2.5 w-2.5" />
                                    <span>{linkedApp.name}</span>
                                  </span>
                                );
                              })()}
                            </div>
                            {issue.description && (
                              <p className="text-[11px] text-muted-foreground mt-0.5 whitespace-pre-wrap">
                                {issue.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
                          <span className="hidden sm:inline text-[10px] text-muted-foreground font-mono">
                            {formatRelativeTime(issue.createdAt, isRTL ? 'ar' : 'en')}
                          </span>
                          <Button variant="ghost" size="icon" className={`h-7 w-7 ${issue.noteId ? 'text-primary' : 'text-muted-foreground'}`} onClick={() => setLinkingIssue(issue)} title={isRTL ? 'ربط بملاحظة' : 'Link to note'} aria-label={isRTL ? 'ربط بملاحظة' : 'Link to note'}><FileText className="h-3.5 w-3.5" /></Button>
                          {apps.length > 0 && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                                  title={isRTL ? 'تغيير ارتباط التطبيق' : 'Reassign app'}
                                >
                                  <Layers className="h-3 w-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align={isRTL ? 'start' : 'end'} className="min-w-[170px]">
                                <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase font-mono">
                                  {isRTL ? 'ارتباط المشكلة' : 'Issue Scope'}
                                </div>
                                <DropdownMenuItem
                                  onClick={async () => {
                                    const res = await issuesRepository.update({ id: issue.id, appId: null });
                                    if (res.success) refreshIssues(); else alert(res.error);
                                  }}
                                  className={`flex items-center justify-between text-xs cursor-pointer ${
                                    !issue.appId ? 'bg-secondary font-bold text-primary' : ''
                                  }`}
                                >
                                  <span>{isRTL ? 'عام على مستوى المشروع' : 'Project-wide'}</span>
                                  {!issue.appId && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                                </DropdownMenuItem>
                                {apps.map((a) => (
                                  <DropdownMenuItem
                                    key={a.id}
                                    onClick={async () => {
                                      const res = await issuesRepository.update({ id: issue.id, appId: a.id });
                                      if (res.success) refreshIssues(); else alert(res.error);
                                    }}
                                    className={`flex items-center justify-between text-xs cursor-pointer ${
                                      issue.appId === a.id ? 'bg-secondary font-bold text-primary' : ''
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 truncate">
                                      <Smartphone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                      <span className="truncate">{a.name}</span>
                                    </div>
                                    {issue.appId === a.id && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteIssue(issue.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                            title={isRTL ? 'حذف المشكلة' : 'Delete issue'}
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
          {!selectedApp && (
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-foreground">
              {isRTL ? `ملاحظات وتوثيق: ${project.name}` : `Notes & Documentation: ${project.name}`} ({notes.length})
            </h3>
            <Button
              onClick={() => onOpenNoteModalForProject(projectId, creationAppId, selectedAppId)}
              size="sm"
              className="h-7 px-3 text-[11px] gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-md transition-colors"
            >
              <Plus className="h-3 w-3" />
              <span>{t.notes.addNote}</span>
            </Button>
          </div>
          )}

          {notes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={t.notes.emptyTitle}
              description={selectedApp ? (isRTL ? "دوّن ملاحظات وأفكار وتوثيق هذا التطبيق." : "Document notes and ideas for this app.") : t.notes.emptyDesc}
              actionLabel={t.notes.addNote}
              onAction={() => onOpenNoteModalForProject(projectId, creationAppId, selectedAppId)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {notes.map((note) => (
                <div
                  key={note.id}
                  onClick={() => onOpenEditNoteModal && onOpenEditNoteModal(note, selectedAppId)}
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
                        className={`p-1 rounded hover:bg-secondary transition-colors ${note.isPinned ? 'text-amber-500' : 'text-muted-foreground opacity-70 group-hover:opacity-100 focus-within:opacity-100'
                          }`}
                        title={note.isPinned ? t.notes.unpin : t.notes.pin}
                      >
                        <Pin className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-3 leading-relaxed">
                      {note.content ? note.content.replace(/<[^>]*>?/gm, '') : t.notes.emptyContent}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-border/40 flex items-center justify-between text-[10px] text-muted-foreground">
                    <div className="flex items-center gap-2">
                      {note.appId && (() => {
                        const linkedApp = apps.find((a) => a.id === note.appId);
                        if (!linkedApp) return null;
                        return (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] text-primary bg-primary/10 px-1.5 py-0.5 rounded font-medium border border-primary/20 shrink-0"
                            title={`مرتبط بتطبيق: ${linkedApp.name}`}
                          >
                            <Smartphone className="h-2.5 w-2.5" />
                            <span>{linkedApp.name}</span>
                          </span>
                        );
                      })()}
                      <span className="font-mono">{formatRelativeTime(note.updatedAt)}</span>
                    </div>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      {apps.length > 0 && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                              title={isRTL ? 'تغيير ارتباط التطبيق' : 'Reassign app'}
                            >
                              <Layers className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align={isRTL ? 'start' : 'end'} className="min-w-[170px]">
                            <div className="px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase font-mono">
                              {isRTL ? 'ارتباط الملاحظة' : 'Note Scope'}
                            </div>
                            <DropdownMenuItem
                              onClick={async () => {
                                const res = await notesRepository.update({ id: note.id, appId: null });
                                if (res.success) refreshNotes(); else alert(res.error);
                              }}
                              className={`flex items-center justify-between text-xs cursor-pointer ${
                                !note.appId ? 'bg-secondary font-bold text-primary' : ''
                              }`}
                            >
                              <span>{isRTL ? 'عام على مستوى المشروع' : 'Project-wide'}</span>
                              {!note.appId && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                            </DropdownMenuItem>
                            {apps.map((a) => (
                              <DropdownMenuItem
                                key={a.id}
                                onClick={async () => {
                                  const res = await notesRepository.update({ id: note.id, appId: a.id });
                                  if (res.success) refreshNotes(); else alert(res.error);
                                }}
                                className={`flex items-center justify-between text-xs cursor-pointer ${
                                  note.appId === a.id ? 'bg-secondary font-bold text-primary' : ''
                                }`}
                              >
                                <div className="flex items-center gap-2 truncate">
                                  <Smartphone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                  <span className="truncate">{a.name}</span>
                                </div>
                                {note.appId === a.id && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteNote(note.id)}
                        className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
                        title={isRTL ? 'حذف الملاحظة' : 'Delete note'}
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

      </AppDetailView>

      <NewTaskModal isOpen={createForApp === 'tasks'} onClose={() => setCreateForApp(null)}
        defaultProjectId={projectId} defaultAppId={creationAppId ?? undefined} onSuccess={() => loadData(false)} />
      <EditTaskModal task={editingTask} onClose={() => setEditingTask(null)} onSaved={refreshTasks} />
      <DeleteConfirmDialog
        isOpen={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => { if (deletingTask) void handleDeleteTask(deletingTask.id); }}
        title={isRTL ? 'حذف المهمة؟' : 'Delete task?'}
        description={isRTL ? `سيتم حذف «${deletingTask?.title || ''}» نهائياً.` : `“${deletingTask?.title || ''}” will be permanently deleted.`}
      />
      <NewIssueModal isOpen={createForApp === 'issues'} onClose={() => setCreateForApp(null)}
        defaultProjectId={projectId} defaultAppId={creationAppId ?? undefined} onSuccess={() => loadData(false)} />
      <NewServiceModal isOpen={createForApp === 'services'} onClose={() => setCreateForApp(null)}
        defaultProjectId={projectId} defaultAppId={creationAppId ?? undefined} onSuccess={() => loadData(false)} />
      {/* Service Details Modal */}
      <IssueNoteLinkModal issue={linkingIssue} onClose={() => setLinkingIssue(null)} onSuccess={refreshIssues} />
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
