"use client";

import { notesRepository } from '@/features/notes/data/notes.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { ProjectFilter, ProjectFilterValue, matchesProjectFilter, projectIdForFilter } from '@/components/common/ProjectFilter';
import { issueStatusLabel, noteTypeLabel, billingCycleLabel, serviceStatusLabel } from '@/lib/entity-labels';
import { EntityScopeBadge } from '@/components/common/EntityScopeBadge';
import { useAppNames } from '@/hooks/useAppNames';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { PageHeader, SearchField, FilterTabs, LoadingState, NoResults, LoadError } from '@/components/common/PageLayout';
import React, { useEffect, useState } from 'react';
import { FileText, Plus, Search, Pin, Trash2, CheckSquare, Image as ImageIcon, Edit3 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Note } from '@/shared/features/notes/note.types';
import { formatRelativeTime } from '@/lib/formatters';
import { EmptyState } from '@/components/common/EmptyState';

interface NotesViewProps {
  onOpenNewNoteModal: (projectId?: number | null) => void;
  onOpenEditNoteModal: (note: Note) => void;
  onNavigateToProject: (projectId: number) => void;
  onConvertNoteToTask: (note: Note) => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  onOpenNewNoteModal,
  onOpenEditNoteModal,
  onNavigateToProject,
  onConvertNoteToTask,
}) => {
  const { isRTL, t } = useLanguage();
  const [notesList, setNotesList] = useState<Note[]>([]);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const appNames = useAppNames([...projectsMap.keys()]);
  const [projectFilter, setProjectFilter] = useState<ProjectFilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchNotesData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [notesRes, projRes] = await Promise.all([
        notesRepository.getAll(),
        projectsRepository.getAll(),
      ]);
      if (!notesRes.success) throw new Error(notesRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (!projRes.success) throw new Error(projRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (notesRes.success && notesRes.data) setNotesList(notesRes.data);
      if (projRes.success && projRes.data) {
        setProjectsMap(new Map<number, string>(projRes.data.map((p: any) => [p.id, p.name] as [number, string])));
      }
    } catch (err: any) {
      setLoadError(err.message || (isRTL ? 'تعذر الاتصال بقاعدة البيانات' : 'Unable to load data'));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotesData();
  }, []);

  const handleTogglePin = async (id: number) => {
    try {
      await notesRepository.togglePin(id);
      fetchNotesData();
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleDeleteNote = async (id: number) => {
    try {
      await notesRepository.delete(id);
      fetchNotesData();
    } catch (err: any) {
      console.error(err);
    }
  };

  const filteredNotes = notesList.filter(
    (n) =>
      matchesProjectFilter(n.projectId, projectFilter) && (n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.content && n.content.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  return (
    <div className="page-shell">
      <PageHeader title={isRTL ? 'الملاحظات والتوثيق' : 'Notes and documentation'} description={isRTL ? 'الأفكار والقرارات والتوثيق عبر المشاريع وتطبيقاتها.' : 'Ideas, decisions and documentation across projects and applications.'} count={notesList.length}>
        <Button size="sm" className="h-8 px-2.5 sm:h-9 sm:px-3.5 text-xs gap-1.5" onClick={() => onOpenNewNoteModal(projectIdForFilter(projectFilter))}><Plus className="h-3.5 w-3.5" />{isRTL ? 'ملاحظة جديدة' : 'New note'}</Button>
      </PageHeader>
      <div className="page-toolbar">
        <ProjectFilter value={projectFilter} onChange={setProjectFilter} projects={projectsMap} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder={isRTL ? 'بحث...' : 'Search...'} />
      </div>

      {isLoading ? <LoadingState /> : loadError ? <LoadError message={loadError} onRetry={fetchNotesData} /> : filteredNotes.length === 0 && (projectFilter !== 'all' || searchQuery) ? <NoResults onReset={() => { setSearchQuery(''); setProjectFilter('all'); }} /> : filteredNotes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={isRTL ? 'لا توجد ملاحظات' : 'No notes yet'}
          description={isRTL ? 'دوّن أفكارك وقراراتك المعمارية في محرر الملاحظات المتقدم.' : 'Document ideas and decisions in the note editor.'}
          actionLabel={isRTL ? 'إضافة ملاحظة جديدة' : 'New note'}
          onAction={() => onOpenNewNoteModal(projectIdForFilter(projectFilter))}
        />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <div className="divide-y divide-border/40">
              {filteredNotes.map((note) => {
                const projectName = (note.projectId === null ? (isRTL ? 'عام' : 'General') : projectsMap.get(note.projectId)) || (isRTL ? 'مشروع غير معروف' : 'Unknown project');
                return (
                  <div
                    key={note.id}
                    onClick={() => onOpenEditNoteModal(note)}
                    className="py-3 px-4 hover:bg-secondary/60 transition-colors group cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">
                            {note.title}
                          </p>
                          {note.isPinned && (
                            <Pin className="h-3 w-3 text-amber-500 fill-amber-500 shrink-0" />
                          )}
                          <Badge variant="outline" className="text-[10px]">
                            {noteTypeLabel(note.noteType, isRTL)}
                          </Badge>
                          {note.images && note.images.length > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] text-primary font-mono bg-primary/10 px-1.5 py-0.2 rounded">
                              <ImageIcon className="h-2.5 w-2.5" />
                              <span>{note.images.length}</span>
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              note.projectId !== null && onNavigateToProject(note.projectId);
                            }}
                            className={note.projectId === null ? 'text-muted-foreground' : 'text-primary hover:underline cursor-pointer font-medium'}
                          >
                            {projectName}
                          </span>
                          <EntityScopeBadge projectId={note.projectId} appId={note.appId} names={appNames} />
                          <span>•</span>
                          <span className="font-mono">{formatRelativeTime(note.createdAt)}</span>
                        </div>
                        {note.content && (
                          <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                            {note.content}
                          </p>
                        )}
                      </div>
                      <div
                        className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onOpenEditNoteModal(note)}
                          className="h-6 w-6 text-muted-foreground hover:text-foreground"
                          title="تعديل الملاحظة"
                        >
                          <Edit3 className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleTogglePin(note.id)}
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
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
