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
        alert(res.error || 'تعذر إنشاء المهمة');
      }
    } catch (err: any) {
      console.error(err);
      alert('حدث خطأ أثناء حفظ المهمة');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">إضافة مهمة جديدة</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">المشروع *</label>
            <Select
              key={`task-proj-select-${selectedProjectId}`}
              value={selectedProjectId ? String(selectedProjectId) : undefined}
              onValueChange={(val) => setValue('projectId', Number(val))}
            >
              <SelectTrigger>
                <SelectValue placeholder="اختر المشروع..." />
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
            <label className="block font-semibold mb-1">عنوان المهمة *</label>
            <Input {...register('title')} placeholder="مثال: إصلاح خطأ استعلام الدفع في خادم Production" />
            {errors.title && <p className="text-rose-400 mt-1">{errors.title.message as string}</p>}
          </div>

          <div>
            <label className="block font-semibold mb-1">الوصف التفصيلي</label>
            <textarea
              {...register('description')}
              rows={2}
              placeholder="خطوات التنفيذ، ملاحظات التعديل..."
              className="w-full rounded-md border border-input bg-background/50 p-2 text-xs outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">الأولوية</label>
              <Select defaultValue="medium" onValueChange={(val: any) => setValue('priority', val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">منخفضة</SelectItem>
                  <SelectItem value="medium">متوسطة</SelectItem>
                  <SelectItem value="high">عالية</SelectItem>
                  <SelectItem value="urgent">عاجلة (Urgent)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block font-semibold mb-1">تاريخ الاستحقاق</label>
              <Input type="date" {...register('dueDate')} />
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              حفظ المهمة
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
