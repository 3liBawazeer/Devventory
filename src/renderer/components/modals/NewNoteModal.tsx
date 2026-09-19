import { AppScopeSelect } from '../projects/AppScopeSelect';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createNoteSchema } from '@shared/validators/note.schema';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../ui/select';

interface NewNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultProjectId?: number | null;
  defaultAppId?: number;
}

export const NewNoteModal: React.FC<NewNoteModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultProjectId,
  defaultAppId,
}) => {
  const [projectsList, setProjectsList] = useState<any[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createNoteSchema),
    defaultValues: {
      projectId: defaultProjectId ?? null,
      appId: (defaultAppId ?? null) as number | null,
      title: '',
      content: '',
      noteType: 'general' as const,
      isPinned: false,
    },
  });

  const selectedProjectId = watch('projectId');

  useEffect(() => {
    if (isOpen) {
      setValue('projectId', defaultProjectId ?? null);
      setValue('appId', defaultAppId ?? null);
      window.api.projects.getAll().then((res) => {
        if (res.success && res.data) {
          setProjectsList(res.data);
          if (defaultProjectId) {
            setValue('projectId', defaultProjectId);

          }
        }
      });
    }
  }, [isOpen, defaultProjectId]);

  const onSubmit = async (values: any) => {
    try {
      const res = await window.api.notes.create(values);
      if (res.success) {
        reset();
        onSuccess();
        onClose();
      } else {
        alert(res.error || 'تعذر حفظ الملاحظة');
      }
    } catch (err: any) {
      console.error(err);
      alert('حدث خطأ أثناء حفظ الملاحظة');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">إضافة ملاحظة جديدة</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">المشروع (اختياري)</label>
            <Select
              key={`note-proj-select-${selectedProjectId}`}
              value={selectedProjectId ? String(selectedProjectId) : 'general'}
              onValueChange={(val) => { setValue('projectId', (val === 'general' ? null : Number(val))); setValue('appId', null); }}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر المشروع..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">عام — بدون مشروع</SelectItem>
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
            <label className="block font-semibold mb-1">عنوان الملاحظة *</label>
            <Input {...register('title')} placeholder="مثال: هيكلة جداول قاعدة البيانات الجديدة" />
            {errors.title && <p className="text-destructive mt-1">{errors.title.message as string}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">نوع الملاحظة</label>
              <Select defaultValue="general" onValueChange={(val: any) => setValue('noteType', val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">عامة (General)</SelectItem>
                  <SelectItem value="idea">فكرة (Idea)</SelectItem>
                  <SelectItem value="documentation">توثيق (Documentation)</SelectItem>
                  <SelectItem value="decision">قرار معماري (Decision)</SelectItem>
                  <SelectItem value="debug">تنقيح وتتبع (Debug)</SelectItem>
                  <SelectItem value="meeting">اجتماع (Meeting)</SelectItem>
                  <SelectItem value="deployment">نشر (Deployment)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  {...register('isPinned')}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>تثبيت الملاحظة في الأعلى (Pin)</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">المحتوى والنص التفصيلي</label>
            <textarea
              {...register('content')}
              rows={5}
              placeholder="اكتب التوثيق أو الملاحظة هنا..."
              className="w-full rounded-md border border-input bg-background/50 p-2.5 text-xs outline-none focus:ring-1 focus:ring-ring font-sans"
            />
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="bg-primary hover:bg-primary/90 text-primary-foreground">
              حفظ الملاحظة
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
