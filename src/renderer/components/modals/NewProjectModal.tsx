import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createProjectSchema } from '@shared/validators/project.schema';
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
import { CreateProjectInput, Project } from '@shared/types/project.types';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  projectToEdit?: Project | null;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  projectToEdit,
}) => {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: '',
      description: '',
      status: 'active',
      priority: 'medium',
      folderPath: '',
      repoFrontend: '',
      repoBackend: '',
      liveUrl: '',
      stagingUrl: '',
      documentationUrl: '',
    },
  });

  const currentFolderPath = watch('folderPath');

  useEffect(() => {
    if (isOpen) {
      if (projectToEdit) {
        reset({
          name: projectToEdit.name || '',
          description: projectToEdit.description || '',
          status: projectToEdit.status || 'active',
          priority: projectToEdit.priority || 'medium',
          folderPath: projectToEdit.folderPath || '',
          repoFrontend: projectToEdit.repoFrontend || '',
          repoBackend: projectToEdit.repoBackend || '',
          liveUrl: projectToEdit.liveUrl || '',
          stagingUrl: projectToEdit.stagingUrl || '',
          documentationUrl: projectToEdit.documentationUrl || '',
        });
      } else {
        reset({
          name: '',
          description: '',
          status: 'active',
          priority: 'medium',
          folderPath: '',
          repoFrontend: '',
          repoBackend: '',
          liveUrl: '',
          stagingUrl: '',
          documentationUrl: '',
        });
      }
    }
  }, [isOpen, projectToEdit, reset]);

  const handleSelectFolder = async () => {
    try {
      const res = await window.api.system.selectFolder();
      if (res && res.success && res.folderPath) {
        setValue('folderPath', res.folderPath, { shouldValidate: true, shouldDirty: true });
      }
    } catch (err) {
      console.error('Failed to select folder:', err);
    }
  };

  const onSubmit = async (values: any) => {
    try {
      if (projectToEdit) {
        const res = await window.api.projects.update({
          id: projectToEdit.id,
          ...values,
        });
        if (res.success) {
          reset();
          onSuccess();
          onClose();
        } else {
          alert(res.error || 'تعذر تعديل المشروع');
        }
      } else {
        const res = await window.api.projects.create(values);
        if (res.success) {
          reset();
          onSuccess();
          onClose();
        } else {
          alert(res.error || 'تعذر إنشاء المشروع');
        }
      }
    } catch (err: any) {
      console.error(err);
      alert('حدث خطأ غير متوقع أثناء حفظ المشروع');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {projectToEdit ? 'تعديل بيانات المشروع' : 'إضافة مشروع جديد'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1">اسم المشروع *</label>
            <Input {...register('name')} placeholder="مثال: متجر سندباد الإلكتروني" />
            {errors.name && <p className="text-rose-400 mt-1">{errors.name.message as string}</p>}
          </div>

          <div>
            <label className="block font-semibold mb-1">الوصف المختصر</label>
            <textarea
              {...register('description')}
              rows={2}
              placeholder="وصف هدف المشروع والوظائف الأساسية..."
              className="w-full rounded-md border border-input bg-background/50 p-2 text-xs outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          {/* Folder Path with Native Picker Button */}
          <div>
            <label className="block font-semibold mb-1">مجلد المشروع المحلي (Local Folder)</label>
            <div className="flex items-center gap-2">
              <Input
                {...register('folderPath')}
                placeholder="/Users/.../my-project أو C:\Projects\..."
                className="font-mono text-[11px] ltr text-left"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSelectFolder}
                className="h-8 gap-1.5 shrink-0 text-xs"
              >
                <FolderOpen className="h-3.5 w-3.5 text-primary" />
                <span>استعراض...</span>
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              ربط المشروع بمجلد يتيح لك فتحه مباشرة في مدير الملفات ومحرر الأكواد (VS Code / Cursor / Terminal).
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">الحالة</label>
              <Select
                defaultValue={projectToEdit?.status || 'active'}
                onValueChange={(val: any) => setValue('status', val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">نشط (Active)</SelectItem>
                  <SelectItem value="paused">متوقف (Paused)</SelectItem>
                  <SelectItem value="completed">مكتمل (Completed)</SelectItem>
                  <SelectItem value="archived">مؤرشف (Archived)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block font-semibold mb-1">الأولوية</label>
              <Select
                defaultValue={projectToEdit?.priority || 'medium'}
                onValueChange={(val: any) => setValue('priority', val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">منخفضة (Low)</SelectItem>
                  <SelectItem value="medium">متوسطة (Medium)</SelectItem>
                  <SelectItem value="high">عالية (High)</SelectItem>
                  <SelectItem value="critical">حرجة (Critical)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">مستودع Frontend (URL)</label>
              <Input {...register('repoFrontend')} placeholder="https://github.com/..." />
            </div>
            <div>
              <label className="block font-semibold mb-1">مستودع Backend (URL)</label>
              <Input {...register('repoBackend')} placeholder="https://github.com/..." />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">رابط الموقع الحي (Live Production)</label>
              <Input {...register('liveUrl')} placeholder="https://app.com" />
            </div>
            <div>
              <label className="block font-semibold mb-1">رابط بيئة التجربة (Staging)</label>
              <Input {...register('stagingUrl')} placeholder="https://staging.app.com" />
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="bg-primary">
              {projectToEdit ? 'حفظ التعديلات' : 'حفظ المشروع'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
