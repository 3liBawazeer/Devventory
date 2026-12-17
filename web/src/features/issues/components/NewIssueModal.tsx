"use client";

import { issuesRepository } from '@/features/issues/data/issues.repository';
import { notesRepository } from '@/features/notes/data/notes.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { Note } from '@/shared/features/notes/note.types';
import { AppScopeSelect } from '@/components/common/AppScopeSelect';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createIssueSchema } from '@/shared/features/issues/issue.schema';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { useLanguage } from '@/lib/i18n/LanguageContext';

interface NewIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultProjectId?: number | null;
  defaultAppId?: number;
  defaultNoteId?: number;
}

export const NewIssueModal: React.FC<NewIssueModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultProjectId,
  defaultAppId,
  defaultNoteId,
}) => {
  const { isRTL, t } = useLanguage();
  const [notesList, setNotesList] = useState<Note[]>([]);
  const [projectsList, setProjectsList] = useState<any[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createIssueSchema),
    defaultValues: {
      projectId: defaultProjectId ?? null,
      appId: (defaultAppId ?? null) as number | null,
      noteId: (defaultNoteId ?? null) as number | null,
      title: '',
      description: '',
      priority: 'high' as const,
      severity: 'medium' as const,
      status: 'open' as const,
    },
  });

  const selectedProjectId = watch('projectId');

  useEffect(() => {
    if (isOpen) {
      setValue('projectId', defaultProjectId ?? null);
      setValue('appId', defaultAppId ?? null);
      setValue('noteId', defaultNoteId ?? null);
      projectsRepository.getAll().then((res) => {
        if (res.success && res.data) {
          setProjectsList(res.data);
          if (defaultProjectId) {
            setValue('projectId', defaultProjectId);

          }
        }
      });
    }
  }, [isOpen, defaultProjectId, defaultAppId, defaultNoteId]);

  useEffect(() => {
    let active = true;
    if (isOpen) notesRepository.getAll(selectedProjectId ?? undefined).then((response) => {
      if (active && response.success) setNotesList((response.data || []).filter((note: Note) => note.projectId === selectedProjectId));
    });
    return () => { active = false; };
  }, [isOpen, selectedProjectId]);

  const onSubmit = async (values: any) => {
    try {
      const res = await issuesRepository.create(values);
      if (res.success) {
        reset();
        onSuccess();
        onClose();
      } else {
        alert(res.error || (isRTL ? 'تعذر تسجيل المشكلة' : 'Failed to report issue'));
      }
    } catch (err: any) {
      console.error(err);
      alert(isRTL ? 'حدث خطأ أثناء حفظ المشكلة' : 'Error saving issue');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-foreground">
            {isRTL ? 'تسجيل مشكلة جديدة (Issue)' : 'Report Technical Issue'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'المشروع (اختياري)' : 'Project (optional)'}
            </label>
            <Select
              key={`issue-proj-select-${selectedProjectId}`}
              value={selectedProjectId ? String(selectedProjectId) : 'general'}
              onValueChange={(val) => { setValue('projectId', (val === 'general' ? null : Number(val))); setValue('appId', null); setValue('noteId', null); }}
            >
              <SelectTrigger>
                <SelectValue placeholder={isRTL ? 'اختر المشروع...' : 'Select project...'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">{isRTL ? 'عام' : 'General'}</SelectItem>
                {projectsList.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.projectId && <p className="text-destructive mt-1">{errors.projectId.message as string}</p>}
          </div>

          {selectedProjectId !== null && <div>
            <AppScopeSelect projectId={selectedProjectId} value={watch('appId')}
              onChange={(value) => setValue('appId', value)} />
          </div>}

          <div>
            <label className="block font-semibold mb-1">{isRTL ? 'الملاحظة المرتبطة (اختياري)' : 'Linked note (optional)'}</label>
            <Select value={watch('noteId') ? String(watch('noteId')) : 'none'} onValueChange={(value) => {
              const note = notesList.find((item) => item.id === Number(value));
              setValue('noteId', value === 'none' ? null : Number(value));
              if (note) setValue('appId', note.appId ?? null);
            }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="none">{isRTL ? 'بدون ملاحظة' : 'No note'}</SelectItem>{notesList.map((note) => <SelectItem key={note.id} value={String(note.id)}>{note.title}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'عنوان المشكلة *' : 'Issue Title *'}
            </label>
            <Input
              {...register('title')}
              placeholder={isRTL ? 'مثال: API الدفع يرجع 500 Internal Server Error' : 'e.g. Payment webhook returns 500 status'}
            />
            {errors.title && <p className="text-destructive mt-1">{errors.title.message as string}</p>}
          </div>

          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'تفاصيل ورسالة الخطأ' : 'Error Details & Logs'}
            </label>
            <textarea
              {...register('description')}
              rows={3}
              placeholder={isRTL ? 'وصف المشكلة، السلوك المتوقع مقارنة بالسلوك الفعلي...' : 'Expected vs actual behavior, stack trace...'}
              className="w-full rounded-md border border-input bg-background/50 p-2 text-xs outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">{t.common.priority}</label>
              <Select defaultValue="high" onValueChange={(val: any) => setValue('priority', val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">{t.tasks.priorities.low}</SelectItem>
                  <SelectItem value="medium">{t.tasks.priorities.medium}</SelectItem>
                  <SelectItem value="high">{t.tasks.priorities.high}</SelectItem>
                  <SelectItem value="critical">{t.tasks.priorities.urgent}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                {isRTL ? 'درجة الخطورة (Severity)' : 'Severity'}
              </label>
              <Select defaultValue="medium" onValueChange={(val: any) => setValue('severity', val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">{t.issues.severities.low}</SelectItem>
                  <SelectItem value="medium">{t.issues.severities.medium}</SelectItem>
                  <SelectItem value="high">{t.issues.severities.high}</SelectItem>
                  <SelectItem value="critical">{t.issues.severities.critical}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              {t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
