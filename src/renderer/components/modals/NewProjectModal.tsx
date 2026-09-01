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
import { useLanguage } from '../../lib/i18n/LanguageContext';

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
  const { isRTL, t } = useLanguage();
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
          alert(res.error || (isRTL ? 'تعذر تعديل المشروع' : 'Failed to update project'));
        }
      } else {
        const res = await window.api.projects.create(values);
        if (res.success) {
          reset();
          onSuccess();
          onClose();
        } else {
          alert(res.error || (isRTL ? 'تعذر إنشاء المشروع' : 'Failed to create project'));
        }
      }
    } catch (err: any) {
      console.error(err);
      alert(isRTL ? 'حدث خطأ غير متوقع أثناء حفظ المشروع' : 'An unexpected error occurred while saving');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-bold">
            {projectToEdit
              ? (isRTL ? 'تعديل بيانات المشروع' : 'Edit Project Details')
              : (isRTL ? 'إضافة مشروع جديد' : 'New Project')}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'اسم المشروع *' : 'Project Name *'}
            </label>
            <Input {...register('name')} placeholder={isRTL ? 'مثال: متجر سندباد الإلكتروني' : 'e.g. Next.js SaaS Platform'} />
            {errors.name && <p className="text-rose-400 mt-1">{errors.name.message as string}</p>}
          </div>

          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'الوصف المختصر' : 'Short Description'}
            </label>
            <textarea
              {...register('description')}
              rows={2}
              placeholder={isRTL ? 'وصف هدف المشروع والوظائف الأساسية...' : 'Brief overview of project goals...'}
              className="w-full rounded-md border border-input bg-background/50 p-2 text-xs outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          {/* Folder Path with Native Picker Button */}
          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'مجلد المشروع الرئيسي (Root Folder)' : 'Project Root Folder'}
            </label>
            <div className="flex items-center gap-2">
              <Input
                {...register('folderPath')}
                placeholder={isRTL ? '/Users/.../my-project أو C:\\Projects\\...' : '/Users/.../my-project or C:\\Projects\\...'}
                className="font-mono text-[11px] text-start"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSelectFolder}
                className="h-8 gap-1.5 shrink-0 text-xs"
              >
                <FolderOpen className="h-3.5 w-3.5 text-primary" />
                <span>{isRTL ? 'استعراض...' : 'Browse...'}</span>
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              {isRTL
                ? 'ربط المشروع بمجلد يتيح لك فتحه مباشرة في مدير الملفات ومحرر الأكواد (VS Code / Cursor / Terminal).'
                : 'Linking a folder allows launching it directly in VS Code, Cursor, Terminal, or Finder.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">{t.common.status}</label>
              <Select
                defaultValue={projectToEdit?.status || 'active'}
                onValueChange={(val: any) => setValue('status', val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t.common.active}</SelectItem>
                  <SelectItem value="paused">{t.common.paused}</SelectItem>
                  <SelectItem value="completed">{t.common.completed}</SelectItem>
                  <SelectItem value="archived">{t.common.archived}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block font-semibold mb-1">{t.common.priority}</label>
              <Select
                defaultValue={projectToEdit?.priority || 'medium'}
                onValueChange={(val: any) => setValue('priority', val)}
              >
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
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">
                {isRTL ? 'مستودع Frontend (URL)' : 'Frontend Repo URL'}
              </label>
              <Input {...register('repoFrontend')} placeholder="https://github.com/..." />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                {isRTL ? 'مستودع Backend (URL)' : 'Backend Repo URL'}
              </label>
              <Input {...register('repoBackend')} placeholder="https://github.com/..." />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">
                {isRTL ? 'رابط الموقع الحي (Production)' : 'Production Live URL'}
              </label>
              <Input {...register('liveUrl')} placeholder="https://app.com" />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                {isRTL ? 'رابط بيئة التجربة (Staging)' : 'Staging URL'}
              </label>
              <Input {...register('stagingUrl')} placeholder="https://staging.app.com" />
            </div>
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting} className="bg-primary">
              {projectToEdit ? t.common.saveChanges : t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
