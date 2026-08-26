import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createIssueSchema } from '@shared/validators/issue.schema';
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

interface NewIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultProjectId?: number;
}

export const NewIssueModal: React.FC<NewIssueModalProps> = ({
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
    resolver: zodResolver(createIssueSchema),
    defaultValues: {
      projectId: defaultProjectId || undefined,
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
      const res = await window.api.issues.create(values);
      if (res.success) {
        reset();
        onSuccess();
        onClose();
      } else {
        alert(res.error || 'تعذر تسجيل المشكلة');
      }
    } catch (err: any) {
      console.error(err);
      alert('حدث خطأ أثناء حفظ المشكلة');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-rose-400">تسجيل مشكلة جديدة (Issue)</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">المشروع *</label>
            <Select
              key={`issue-proj-select-${selectedProjectId}`}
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
            <label className="block font-semibold mb-1">عنوان المشكلة *</label>
            <Input {...register('title')} placeholder="مثال: API الدفع يرجع 500 Internal Server Error" />
            {errors.title && <p className="text-rose-400 mt-1">{errors.title.message as string}</p>}
          </div>

          <div>
            <label className="block font-semibold mb-1">تفاصيل ورسالة الخطأ</label>
            <textarea
              {...register('description')}
              rows={3}
              placeholder="وصف المشكلة، السلوك المتوقع مقارنة بالسلوك الفعلي، وسجلات السيرفر..."
              className="w-full rounded-md border border-input bg-background/50 p-2 text-xs outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">الأولوية</label>
              <Select defaultValue="high" onValueChange={(val: any) => setValue('priority', val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">منخفضة</SelectItem>
                  <SelectItem value="medium">متوسطة</SelectItem>
                  <SelectItem value="high">عالية</SelectItem>
                  <SelectItem value="critical">حرجة جدًا (Critical)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block font-semibold mb-1">درجة الخطورة (Severity)</label>
              <Select defaultValue="medium" onValueChange={(val: any) => setValue('severity', val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">طفيفة (Low)</SelectItem>
                  <SelectItem value="medium">متوسطة (Medium)</SelectItem>
                  <SelectItem value="high">كبيرة (High)</SelectItem>
                  <SelectItem value="critical">كارثية (Critical)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="bg-rose-600 hover:bg-rose-700 text-white">
              حفظ وتسجيل المشكلة
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
