import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createServiceSchema } from '@shared/validators/service.schema';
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
import { FolderOpen } from 'lucide-react';

interface NewServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultProjectId?: number;
}

export const NewServiceModal: React.FC<NewServiceModalProps> = ({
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
    resolver: zodResolver(createServiceSchema),
    defaultValues: {
      projectId: defaultProjectId || undefined,
      serviceName: '',
      provider: '',
      emailAccount: '',
      planName: '',
      cost: 0,
      currency: 'USD',
      billingCycle: 'monthly' as const,
      renewalDate: '',
      dashboardUrl: '',
      localFolderPath: '',
      notes: '',
      status: 'active' as const,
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
      const res = await window.api.services.create(values);
      if (res.success) {
        reset();
        onSuccess();
        onClose();
      } else {
        alert(res.error || 'تعذر إضافة الخدمة');
      }
    } catch (err: any) {
      console.error(err);
      alert('حدث خطأ أثناء إضافة الخدمة');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-purple-400">إضافة خدمة / اشتراك جديد</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">المشروع *</label>
            <Select
              key={`service-proj-select-${selectedProjectId}`}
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">اسم الخدمة *</label>
              <Input {...register('serviceName')} placeholder="مثال: Vercel Pro Hosting" />
              {errors.serviceName && <p className="text-rose-400 mt-1">{errors.serviceName.message as string}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">المزود (Provider)</label>
              <Input {...register('provider')} placeholder="مثال: Vercel, Hetzner, AWS" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">البريد الإلكتروني المستخدم</label>
              <Input {...register('emailAccount')} placeholder="dev@company.com (بدون كلمات سر)" />
            </div>
            <div>
              <label className="block font-semibold mb-1">اسم الخطة (Plan Name)</label>
              <Input {...register('planName')} placeholder="Pro Team Plan" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1">التكلفة (Cost) *</label>
              <Input type="number" step="0.01" {...register('cost', { valueAsNumber: true })} placeholder="20.00" />
            </div>
            <div>
              <label className="block font-semibold mb-1">العملة</label>
              <Input {...register('currency')} defaultValue="USD" />
            </div>
            <div>
              <label className="block font-semibold mb-1">دورة الفوترة</label>
              <Select defaultValue="monthly" onValueChange={(val: any) => setValue('billingCycle', val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">شهرياً (Monthly)</SelectItem>
                  <SelectItem value="yearly">سنوياً (Yearly)</SelectItem>
                  <SelectItem value="one_time">دفعة واحدة (One-time)</SelectItem>
                  <SelectItem value="free">مجاني (Free)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">تاريخ التجديد القادم</label>
              <Input type="date" {...register('renewalDate')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">رابط لوحة التحكم (Dashboard URL)</label>
              <Input {...register('dashboardUrl')} placeholder="https://..." />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">مجلد محلي (مسار المشروع)</label>
            <div className="flex items-center gap-2">
              <Input
                {...register('localFolderPath')}
                placeholder="/Users/.../my-project"
                className="flex-1"
                readOnly
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  try {
                    const res = await window.api.system.selectFolder();
                    if (res.success && res.folderPath) {
                      setValue('localFolderPath', res.folderPath);
                    }
                  } catch (err) {
                    console.error(err);
                  }
                }}
                className="h-8 px-3 gap-1.5 shrink-0"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                اختيار
              </Button>
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="bg-purple-600 hover:bg-purple-700 text-white">
              حفظ الخدمة
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
