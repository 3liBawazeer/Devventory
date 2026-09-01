import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createTaskSchema } from '@shared/validators/task.schema';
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
import { useLanguage } from '../../lib/i18n/LanguageContext';

interface NewTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultProjectId?: number;
}

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultProjectId,
}) => {
  const { isRTL, t } = useLanguage();
  const [projectsList, setProjectsList] = useState<any[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      projectId: defaultProjectId || undefined,
      title: '',
      description: '',
      priority: 'medium' as const,
      status: 'todo' as const,
      dueDate: '',
    },
  });

  const selectedProjectId = watch('projectId');

  useEffect(() => {
    if (isOpen) {
      window.api.projects.getAll().then((res) => {
        if (res.success && res.data) {
          setProjectsList(res.data);
          if (defaultProjectId) {
            setValue('projectId', defaultProjectId);
          } else if (res.data.length > 0 && !selectedProjectId) {
            setValue('projectId', res.data[0].id);
          }
        }
      });
    }
  }, [isOpen, defaultProjectId]);

  const onSubmit = async (values: any) => {
    try {
      const res = await window.api.tasks.create(values);
      if (res.success) {
        reset();
        onSuccess();
        onClose();
      } else {
        alert(res.error || (isRTL ? 'تعذر إنشاء المهمة' : 'Failed to create task'));
      }
    } catch (err: any) {
      console.error(err);
      alert(isRTL ? 'حدث خطأ أثناء حفظ المهمة' : 'Error saving task');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {isRTL ? 'إضافة مهمة جديدة' : 'Add New Task'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'المشروع *' : 'Project *'}
            </label>
            <Select
              key={`task-proj-select-${selectedProjectId}`}
              value={selectedProjectId ? String(selectedProjectId) : undefined}
              onValueChange={(val) => setValue('projectId', Number(val))}
            >
              <SelectTrigger>
                <SelectValue placeholder={isRTL ? 'اختر المشروع...' : 'Select project...'} />
              </SelectTrigger>
              <SelectContent>
                {projectsList.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.projectId && <p className="text-rose-400 mt-1">{errors.projectId.message as string}</p>}
          </div>

          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'عنوان المهمة *' : 'Task Title *'}
            </label>
            <Input
              {...register('title')}
              placeholder={isRTL ? 'مثال: إصلاح خطأ استعلام الدفع في خادم Production' : 'e.g. Fix checkout session timeout in production'}
            />
            {errors.title && <p className="text-rose-400 mt-1">{errors.title.message as string}</p>}
          </div>

          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'الوصف التفصيلي' : 'Detailed Description'}
            </label>
            <textarea
              {...register('description')}
              rows={2}
              placeholder={isRTL ? 'خطوات التنفيذ، ملاحظات التعديل...' : 'Implementation details or notes...'}
              className="w-full rounded-md border border-input bg-background/50 p-2 text-xs outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">{t.common.priority}</label>
              <Select defaultValue="medium" onValueChange={(val: any) => setValue('priority', val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">{t.tasks.priorities.low}</SelectItem>
                  <SelectItem value="medium">{t.tasks.priorities.medium}</SelectItem>
                  <SelectItem value="high">{t.tasks.priorities.high}</SelectItem>
                  <SelectItem value="urgent">{t.tasks.priorities.urgent}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block font-semibold mb-1">
                {isRTL ? 'تاريخ الاستحقاق' : 'Due Date'}
              </label>
              <Input type="date" {...register('dueDate')} />
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
