import React, { useEffect, useState } from 'react';
import { FileText, Plus, Search, Pin, Trash2, CheckSquare, Image as ImageIcon, Edit3 } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Note } from '@shared/types/note.types';
import { formatRelativeTime } from '../../lib/formatters';
import { EmptyState } from '../../components/common/EmptyState';

interface NotesViewProps {
  onOpenNewNoteModal: () => void;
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
  const [notesList, setNotesList] = useState<Note[]>([]);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchNotesData = async () => {
    setIsLoading(true);
    try {
      const [notesRes, projRes] = await Promise.all([
        window.api.notes.getAll(),
        window.api.projects.getAll(),
      ]);
      if (notesRes.success && notesRes.data) setNotesList(notesRes.data);
      if (projRes.success && projRes.data) {
        setProjectsMap(new Map<number, string>(projRes.data.map((p: any) => [p.id, p.name] as [number, string])));
      }
    } catch (err) {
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
      await window.api.notes.togglePin(id);
      fetchNotesData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNote = async (id: number) => {
    try {
      await window.api.notes.delete(id);
      fetchNotesData();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredNotes = notesList.filter(
    (n) =>
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.content && n.content.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="p-6 space-y-5 w-full animate-in fade-in-0 duration-200">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-bold text-foreground">الملاحظات والتوثيق</h1>
        <Button
          onClick={onOpenNewNoteModal}
          size="sm"
          className="h-7 px-3 text-[11px] gap-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-md"
        >
          <Plus className="h-3 w-3" />
          ملاحظة جديدة
        </Button>
      </div>

      <div className="relative w-64">
        <Search className="h-3.5 w-3.5 absolute right-2.5 top-[7px] text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="بحث في الملاحظات..."
          className="pr-8 h-7 text-[11px]"
        />
      </div>

      {filteredNotes.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="لا توجد ملاحظات"
          description="دوّن أفكارك وقراراتك المعمارية في محرر الملاحظات المتقدم."
          actionLabel="إضافة ملاحظة جديدة"
          onAction={onOpenNewNoteModal}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border/40">
              {filteredNotes.map((note) => {
                const projectName = projectsMap.get(note.projectId) || 'عام';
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
                            {note.noteType}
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
                              onNavigateToProject(note.projectId);
                            }}
                            className="text-primary hover:underline cursor-pointer font-medium"
                          >
                            {projectName}
                          </span>
                          <span>•</span>
                          <span className="font-mono">{formatRelativeTime(note.createdAt)}</span>
                        </div>
                        {note.content && (
                          <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed font-mono">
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
