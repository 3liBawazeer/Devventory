import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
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
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent } from '../../components/ui/card';
import { Project, ProjectStatus } from '@shared/types/project.types';
import { Task, TaskStatus } from '@shared/types/task.types';
import { Note } from '@shared/types/note.types';
import { Issue } from '@shared/types/issue.types';
import { ServiceItem } from '@shared/types/service.types';
import { formatCurrency, formatDate, formatRelativeTime } from '../../lib/formatters';
import { EmptyState } from '../../components/common/EmptyState';
import { OpenInAppMenu } from '../../components/projects/OpenInAppMenu';

interface ProjectDetailViewProps {
  projectId: number;
  onBack: () => void;
  onOpenTaskModalForProject: (projectId: number) => void;
  onOpenNoteModalForProject: (projectId: number) => void;
  onOpenEditNoteModal?: (note: Note) => void;
  onOpenIssueModalForProject: (projectId: number) => void;
  onOpenServiceModalForProject: (projectId: number) => void;
  onOpenLinkModalForProject: (projectId: number) => void;
  onConvertNoteToTask: (note: Note) => void;
}

type TabType = 'tasks' | 'notes' | 'issues' | 'services';

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  projectId,
  onBack,
  onOpenTaskModalForProject,
  onOpenNoteModalForProject,
  onOpenEditNoteModal,
  onOpenIssueModalForProject,
  onOpenServiceModalForProject,
  onConvertNoteToTask,
}) => {
  const [project, setProject] = useState<any>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [activeTab, setActiveTab] = useState<TabType>('tasks');
  const [isLoading, setIsLoading] = useState(true);
  const [copiedPath, setCopiedPath] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [projRes, tasksRes, notesRes, issuesRes, servRes] = await Promise.all([
        window.api.projects.getById(projectId),
        window.api.tasks.getAll(projectId),
        window.api.notes.getAll(projectId),
        window.api.issues.getAll(projectId),
        window.api.services.getAll(projectId),
      ]);

      if (projRes.success) setProject(projRes.data);
      if (tasksRes.success) setTasks(tasksRes.data || []);
      if (notesRes.success) setNotes(notesRes.data || []);
      if (issuesRes.success) setIssues(issuesRes.data || []);
      if (servRes.success) setServices(servRes.data || []);
    } catch (err) {
      console.error('Failed to load project details:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const handleLinkOrChangeFolder = async () => {
    try {
      if (!window.api?.system?.selectFolder) {
        alert('يرجى إعادة تشغيل التطبيق لتحديث إعدادات النظام.');
        return;
      }
      const res = await window.api.system.selectFolder();
      if (res && res.success && res.folderPath) {
        await window.api.projects.update({
          id: project.id,
          folderPath: res.folderPath,
        });
        loadData();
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
      loadData();
    }
  };

  const handleToggleNotePin = async (noteId: number) => {
    try {
      await window.api.notes.togglePin(noteId);
      loadData();
    } catch (err) {
      console.error('Failed to toggle note pin:', err);
    }
  };

  const handleDeleteTask = async (id: number) => {
    try {
      await window.api.tasks.delete(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete task:', err);
    }
  };

  const handleDeleteNote = async (id: number) => {
    try {
      await window.api.notes.delete(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete note:', err);
    }
  };

  const handleResolveIssue = async (issue: Issue) => {
    try {
      await window.api.issues.update({
        id: issue.id,
        status: issue.status === 'resolved' ? 'open' : 'resolved',
      });
      loadData();
    } catch (err) {
      console.error('Failed to resolve issue:', err);
    }
  };

  const handleDeleteIssue = async (id: number) => {
    try {
      await window.api.issues.delete(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete issue:', err);
    }
  };

  const handleDeleteService = async (id: number) => {
    try {
      await window.api.services.delete(id);
      loadData();
    } catch (err) {
      console.error('Failed to delete service:', err);
    }
  };

  const openExternal = (url?: string | null) => {
    if (url) {
      window.api.system.openExternal(url);
    }
  };

  if (isLoading || !project) {
    return (
      <div className="p-8 text-center text-xs text-muted-foreground py-20">
        جاري تحميل تفاصيل المشروع...
      </div>
    );
  }

  // Calculate costs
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
    ({ active: 'نشط', paused: 'متوقف', completed: 'مكتمل', archived: 'مؤرشف' }[s] || s);
  const statusColor = (s: ProjectStatus) =>
    ({
      active: 'bg-emerald-500',
      paused: 'bg-amber-500',
      completed: 'bg-primary',
      archived: 'bg-muted-foreground',
    }[s] || 'bg-muted-foreground');

  const pendingTasksCount = tasks.filter((t) => t.status !== 'done').length;
  const openIssuesCount = issues.filter((i) => i.status !== 'resolved' && i.status !== 'closed').length;

  const tabs: { id: TabType; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'tasks', label: 'المهام', count: pendingTasksCount, icon: CheckSquare },
    { id: 'notes', label: 'الملاحظات', count: notes.length, icon: FileText },
    { id: 'issues', label: 'المشاكل', count: openIssuesCount, icon: AlertTriangle },
    { id: 'services', label: 'الخدمات والتكاليف', count: services.length, icon: Server },
  ];

  return (
    <div className="p-6 space-y-5 w-full animate-in fade-in-0 duration-200">
      {/* Back Button */}
      <div>
        <Button
          onClick={onBack}
          variant="ghost"
          size="sm"
          className="h-7 px-2 gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
        >
          <ArrowRight className="h-3.5 w-3.5" />
          <span>العودة إلى قائمة المشاريع</span>
        </Button>
      </div>

      {/* Project Overview Card Header */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg font-bold text-foreground">{project.name}</h1>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
                  <span className={`h-2 w-2 rounded-full ${statusColor(project.status)}`} />
                  {statusLabel(project.status)}
                </span>
                <Badge variant="outline" className="text-[10px] font-mono uppercase">
                  {project.priority}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-3xl">
                {project.description || 'لا يوجد وصف مضاف لهذا المشروع.'}
              </p>
            </div>

            {/* External Links & Folder Actions */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {/* Folder & App Launch Actions */}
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
                  className="h-7 gap-1.5 text-[11px] border-emerald-500/30 text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                >
                  <Globe className="h-3 w-3" />
                  <span>Production</span>
                  <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                </Button>
              )}
              {project.stagingUrl && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openExternal(project.stagingUrl)}
                  className="h-7 gap-1.5 text-[11px] border-amber-500/30 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                >
                  <Server className="h-3 w-3" />
                  <span>Staging</span>
                  <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                </Button>
              )}
            </div>
          </div>

          {/* Folder Path Bar if linked */}
          {project.folderPath && (
            <div className="flex items-center justify-between gap-2 p-2 rounded-md bg-secondary/70 border border-border/50 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <Folder className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="font-mono text-muted-foreground truncate ltr text-left dir-ltr">
                  {project.folderPath}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyPath}
                  className="h-6 px-1.5 rounded hover:bg-card text-muted-foreground hover:text-foreground text-[10px] flex items-center gap-1 font-mono transition-colors"
                  title="نسخ المسار"
                >
                  {copiedPath ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedPath ? 'تم النسخ' : 'نسخ'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLinkOrChangeFolder}
                  className="h-6 px-1.5 rounded hover:bg-card text-primary text-[10px] font-semibold transition-colors"
                >
                  تغيير المجلد
                </button>
              </div>
            </div>
          )}

          {/* Tech Stack */}
          {project.technologies && project.technologies.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1">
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

          {/* Action Row & Quick Adds */}
          <div className="pt-3 border-t border-border/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={() => onOpenTaskModalForProject(projectId)}
                size="sm"
                className="h-7 px-2.5 text-[11px] font-semibold bg-primary text-white gap-1 rounded-md"
              >
                <Plus className="h-3 w-3" />
                <span>إضافة مهمة</span>
              </Button>
              <Button
                onClick={() => onOpenNoteModalForProject(projectId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-[11px] font-semibold gap-1 border-amber-500/30 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 rounded-md"
              >
                <Plus className="h-3 w-3" />
                <span>إضافة ملاحظة</span>
              </Button>
              <Button
                onClick={() => onOpenIssueModalForProject(projectId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-[11px] font-semibold gap-1 border-rose-500/30 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-md"
              >
                <Plus className="h-3 w-3" />
                <span>تسجيل مشكلة</span>
              </Button>
              <Button
                onClick={() => onOpenServiceModalForProject(projectId)}
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-[11px] font-semibold gap-1 border-purple-500/30 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-950/30 rounded-md"
              >
                <Plus className="h-3 w-3" />
                <span>إضافة خدمة</span>
              </Button>
            </div>

            <div className="text-[11px] text-muted-foreground flex items-center gap-4">
              <span>التكلفة/شهر: <strong className="text-emerald-500 font-bold">{formatCurrency(monthlyTotal)}</strong></span>
              <span>التكلفة/سنة: <strong className="text-purple-500 font-bold">{formatCurrency(yearlyTotal)}</strong></span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metric Counters Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-card border border-border/60 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1 text-[11px] text-muted-foreground">
            <CheckSquare className="h-3.5 w-3.5 text-primary" />
            <span>المهام المتبقية</span>
          </div>
          <p className="text-lg font-bold text-foreground">
            {pendingTasksCount} <span className="text-xs text-muted-foreground font-normal">/ {tasks.length}</span>
          </p>
        </div>
        <div className="bg-card border border-border/60 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1 text-[11px] text-muted-foreground">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
            <span>المشاكل المفتوحة</span>
          </div>
          <p className="text-lg font-bold text-rose-500">{openIssuesCount}</p>
        </div>
        <div className="bg-card border border-border/60 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1 text-[11px] text-muted-foreground">
            <FileText className="h-3.5 w-3.5 text-amber-500" />
            <span>الملاحظات</span>
          </div>
          <p className="text-lg font-bold text-foreground">{notes.length}</p>
        </div>
        <div className="bg-card border border-border/60 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1 text-[11px] text-muted-foreground">
            <Server className="h-3.5 w-3.5 text-purple-500" />
            <span>الخدمات النشطة</span>
          </div>
          <p className="text-lg font-bold text-foreground">
            {services.filter((s) => s.status === 'active').length}
          </p>
        </div>
      </div>

      {/* Segmented Tabs Navigation */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-px bg-secondary p-0.5 rounded-lg">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1 text-[11px] rounded-md font-semibold flex items-center gap-1.5 transition-colors ${
                  isActive
                    ? 'bg-card text-foreground border border-border/60 shadow-2xs'
                    : 'text-muted-foreground hover:text-foreground border border-transparent'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isActive ? 'bg-secondary text-foreground' : 'text-muted-foreground'}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content Areas */}

      {/* Tasks Tab */}
      {activeTab === 'tasks' && (
        <>
          {tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="لا توجد مهام لهذا المشروع"
              description="أضف مهامًا لمتابعتها بشكل منظم وتحديد أولوية التنفيذ ومواعيد التسليم."
              actionLabel="إضافة أول مهمة"
              onAction={() => onOpenTaskModalForProject(projectId)}
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {tasks.map((task) => {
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
                            } else {
                              window.api.notes.getAll(projectId).then((res: any) => {
                                if (res.success && res.data) {
                                  const n = res.data.find((item: Note) => item.id === task.noteId);
                                  if (n) onOpenEditNoteModal(n);
                                }
                              });
                            }
                          }
                        }}
                        className={`flex items-center justify-between py-2.5 px-4 transition-colors group ${
                          isDone ? 'opacity-45' : 'hover:bg-secondary/60'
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
                            className={`h-[18px] w-[18px] shrink-0 rounded-[5px] border flex items-center justify-center transition-colors ${
                              isDone
                                ? 'bg-primary border-primary text-white'
                                : 'border-border hover:border-primary'
                            }`}
                          >
                            {isDone && <Check className="h-3 w-3" />}
                          </button>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p
                                className={`text-xs font-semibold truncate ${
                                  isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                                } ${hasNote ? 'group-hover:text-primary transition-colors' : ''}`}
                              >
                                {task.title}
                              </p>
                              {hasNote && (
                                <span
                                  className="inline-flex items-center gap-1 text-[10px] text-amber-500 bg-amber-500/10 px-1.5 py-0.2 rounded font-mono shrink-0"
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
                            className="text-[10px] font-mono"
                          >
                            {task.priority}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTask(task.id);
                            }}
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
        </>
      )}

      {/* Notes Tab */}
      {activeTab === 'notes' && (
        <>
          {notes.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="لا توجد ملاحظات مضافة"
              description="دون قرارات الأسلوب المعماري، أو الملاحظات التقنية، أو الأفكار البرمجية."
              actionLabel="إضافة ملاحظة جديدة"
              onAction={() => onOpenNoteModalForProject(projectId)}
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {notes.map((note) => (
                    <div
                      key={note.id}
                      onClick={() => onOpenEditNoteModal && onOpenEditNoteModal(note)}
                      className="py-3 px-4 hover:bg-secondary/60 transition-colors group cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">{note.title}</p>
                            {note.isPinned && (
                              <Pin className="h-3 w-3 text-amber-500 fill-amber-500 shrink-0" />
                            )}
                            <Badge variant="outline" className="text-[10px]">
                              {note.noteType}
                            </Badge>
                            {note.images && note.images.length > 0 && (
                              <span className="text-[10px] text-primary bg-primary/10 px-1.5 py-0.2 rounded font-mono">
                                🖼️ {note.images.length}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-muted-foreground mt-1 font-mono">
                            {formatRelativeTime(note.createdAt)}
                          </div>
                          {note.content && (
                            <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed whitespace-pre-wrap font-mono line-clamp-2">
                              {note.content}
                            </p>
                          )}
                        </div>

                        <div
                          className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleToggleNotePin(note.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-amber-500"
                            title="تثبيت"
                          >
                            <Pin className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onConvertNoteToTask(note)}
                            className="h-6 w-6 text-muted-foreground hover:text-emerald-500"
                            title="تحويل لمهمة"
                          >
                            <CheckSquare className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteNote(note.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            title="حذف"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Issues Tab */}
      {activeTab === 'issues' && (
        <>
          {issues.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="لا توجد مشاكل مسجلة"
              description="تتبع الأخطاء البرمجية (Bugs) والمشاكل الفنية لحلها ومتابعة حالة الحل."
              actionLabel="تسجيل مشكلة جديدة"
              onAction={() => onOpenIssueModalForProject(projectId)}
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-border/40">
                  {issues.map((issue) => {
                    const isResolved = issue.status === 'resolved' || issue.status === 'closed';
                    return (
                      <div
                        key={issue.id}
                        className={`flex items-center justify-between py-2.5 px-4 transition-colors group ${
                          isResolved ? 'opacity-45' : 'hover:bg-secondary/60'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                isResolved ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                            <p className="text-xs font-semibold text-foreground">{issue.title}</p>
                            <Badge
                              variant={isResolved ? 'success' : 'destructive'}
                              className="text-[10px]"
                            >
                              {issue.status}
                            </Badge>
                          </div>
                          {issue.description && (
                            <p className="text-[10px] text-muted-foreground mt-0.5 mr-4 line-clamp-1">
                              {issue.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Badge variant="outline" className="text-[10px] font-mono">
                            {issue.severity}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleResolveIssue(issue)}
                            className="h-6 px-2 text-[10px] text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            <CheckCircle2 className="h-3 w-3 ml-1" />
                            {isResolved ? 'فتح' : 'حل'}
                          </Button>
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
        </>
      )}

      {/* Services Tab */}
      {activeTab === 'services' && (
        <>
          {services.length === 0 ? (
            <EmptyState
              icon={Server}
              title="لا توجد خدمات مضافة"
              description="سجل الخوادم، الاستضافات، وموردو الخدمات البرمجية لمعرفة مصاريفك الشهرية والسنوية والتجديدات."
              actionLabel="إضافة خدمة جديدة"
              onAction={() => onOpenServiceModalForProject(projectId)}
            />
          ) : (
            <Card>
              <CardContent className="p-0">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="text-muted-foreground border-b border-border/40">
                      <th className="py-2.5 px-4 font-medium text-[11px]">الخدمة</th>
                      <th className="py-2.5 px-4 font-medium text-[11px]">المزود</th>
                      <th className="py-2.5 px-4 font-medium text-[11px]">الحساب</th>
                      <th className="py-2.5 px-4 font-medium text-[11px]">التكلفة</th>
                      <th className="py-2.5 px-4 font-medium text-[11px]">تاريخ التجديد</th>
                      <th className="py-2.5 px-4 font-medium text-[11px]">الحالة</th>
                      <th className="py-2.5 px-4 font-medium text-[11px] w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/30">
                    {services.map((s) => (
                      <tr key={s.id} className="hover:bg-secondary/60 transition-colors group">
                        <td className="py-2.5 px-4 font-semibold text-foreground">{s.serviceName}</td>
                        <td className="py-2.5 px-4 text-muted-foreground">{s.provider || '—'}</td>
                        <td className="py-2.5 px-4 text-muted-foreground font-mono text-[10px]">
                          {s.emailAccount || '—'}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-emerald-500">
                          {formatCurrency(s.cost, s.currency)}
                          <span className="text-muted-foreground font-normal">/{s.billingCycle}</span>
                        </td>
                        <td className="py-2.5 px-4 text-muted-foreground font-mono text-[10px]">
                          {formatDate(s.renewalDate)}
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="inline-flex items-center gap-1.5 text-[10px]">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                s.status === 'active' ? 'bg-emerald-500' : 'bg-muted-foreground'
                              }`}
                            />
                            {s.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-4">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteService(s.id)}
                            className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
