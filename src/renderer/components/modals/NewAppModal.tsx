import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createAppSchema } from '@shared/validators/app.schema';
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
import { FolderOpen, Smartphone, Globe, Server, LayoutDashboard, Package, Code } from 'lucide-react';
import { ProjectApp, AppType } from '@shared/types/app.types';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import { z } from 'zod';

interface NewAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  projectId: number;
  appToEdit?: ProjectApp | null;
}

export const NewAppModal: React.FC<NewAppModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  projectId,
  appToEdit,
}) => {
  const { isRTL, t } = useLanguage();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof createAppSchema>>({
    resolver: zodResolver(createAppSchema),
    defaultValues: {
      projectId,
      name: '',
      appType: 'web',
      folderPath: '',
      port: undefined,
      devUrl: '',
      liveUrl: '',
      repoUrl: '',
      runCommand: '',
      techStack: '',
      notes: '',
    },
  });

  const selectedType = watch('appType') as AppType;
  const currentFolderPath = watch('folderPath');

  useEffect(() => {
    if (isOpen) {
      if (appToEdit) {
        reset({
          projectId: appToEdit.projectId,
          name: appToEdit.name,
          appType: appToEdit.appType,
          folderPath: appToEdit.folderPath || '',
          port: appToEdit.port || undefined,
          devUrl: appToEdit.devUrl || '',
          liveUrl: appToEdit.liveUrl || '',
          repoUrl: appToEdit.repoUrl || '',
          runCommand: appToEdit.runCommand || '',
          techStack: appToEdit.techStack || '',
          notes: appToEdit.notes || '',
        });
      } else {
        reset({
          projectId,
          name: '',
          appType: 'web',
          folderPath: '',
          port: undefined,
          devUrl: '',
          liveUrl: '',
          repoUrl: '',
          runCommand: '',
          techStack: '',
          notes: '',
        });
      }
    }
  }, [isOpen, appToEdit, projectId, reset]);

  const handleSelectFolder = async () => {
    try {
      const res = await window.api.system.selectFolder();
      if (res && res.success && res.folderPath) {
        setValue('folderPath', res.folderPath, { shouldValidate: true, shouldDirty: true });
        const currentName = watch('name');
        if (!currentName || !currentName.trim()) {
          const folderName = res.folderPath.split(/[/\\]/).filter(Boolean).pop();
          if (folderName) {
            setValue('name', folderName, { shouldValidate: true, shouldDirty: true });
          }
        }
      } else if (res && !res.success && res.error) {
        alert(res.error);
      }
    } catch (err) {
      console.error('Failed to select folder:', err);
    }
  };

  const onSubmit = async (values: z.infer<typeof createAppSchema>) => {
    try {
      let res;
      if (appToEdit) {
        res = await window.api.apps.update({
          ...values,
          id: appToEdit.id,
          port: values.port ? Number(values.port) : null,
        });
      } else {
        res = await window.api.apps.create({
          ...values,
          projectId,
          port: values.port ? Number(values.port) : undefined,
        });
      }

      if (res && res.success) {
        onSuccess();
        onClose();
      } else {
        alert(res?.error || 'تعذر حفظ التطبيق');
      }
    } catch (err: any) {
      console.error('Failed to save app:', err);
      alert('حدث خطأ أثناء حفظ التطبيق');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Code className="h-4 w-4 text-muted-foreground" />
            {appToEdit ? t.apps.editApp : t.apps.newApp}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs mt-2">
          {/* App Name & Type */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">
                {t.apps.fields.appName}
              </label>
              <Input
                {...register('name')}
                placeholder={t.apps.fields.appNamePlaceholder}
                autoFocus
              />
              {errors.name && <p className="text-destructive mt-1">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block font-semibold mb-1">
                {t.apps.fields.appType}
              </label>
              <Select
                value={selectedType}
                onValueChange={(val: AppType) => setValue('appType', val, { shouldValidate: true })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="web">
                    <span className="flex items-center gap-2">
                      <Globe className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      {t.apps.types.web}
                    </span>
                  </SelectItem>
                  <SelectItem value="mobile">
                    <span className="flex items-center gap-2">
                      <Smartphone className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      {t.apps.types.mobile}
                    </span>
                  </SelectItem>
                  <SelectItem value="backend">
                    <span className="flex items-center gap-2">
                      <Server className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      {t.apps.types.backend}
                    </span>
                  </SelectItem>
                  <SelectItem value="admin">
                    <span className="flex items-center gap-2">
                      <LayoutDashboard className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      {t.apps.types.admin}
                    </span>
                  </SelectItem>
                  <SelectItem value="package">
                    <span className="flex items-center gap-2">
                      <Package className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      {t.apps.types.package}
                    </span>
                  </SelectItem>
                  <SelectItem value="other">
                    <span className="flex items-center gap-2">
                      <Code className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      {t.apps.types.other}
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Local Code Folder */}
          <div>
            <label className="block font-semibold mb-1">
              {t.apps.fields.folderPath}
            </label>
            <div className="flex gap-2">
              <Input
                {...register('folderPath')}
                placeholder={t.apps.fields.folderPlaceholder}
                className="font-mono text-[11px]"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleSelectFolder}
                className="shrink-0 flex items-center gap-1.5 px-3 bg-secondary/70 hover:bg-secondary"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>{isRTL ? 'تصفح' : 'Browse'}</span>
              </Button>
            </div>
            {currentFolderPath && (
              <p className="text-[10px] text-muted-foreground mt-1 truncate font-mono">
                {currentFolderPath}
              </p>
            )}
          </div>

          {/* Local Port & Dev URL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">
                {t.apps.fields.port}
              </label>
              <Input
                type="number"
                {...register('port', {
                  setValueAs: (v) => (v === '' || v === null ? undefined : Number(v)),
                })}
                placeholder={t.apps.fields.portPlaceholder}
                className="font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">
                {t.apps.fields.devUrl}
              </label>
              <Input
                {...register('devUrl')}
                placeholder={t.apps.fields.devUrlPlaceholder}
                className="font-mono text-[11px]"
              />
            </div>
          </div>

          {/* Run Command & Tech Stack */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">
                {t.apps.fields.runCommand}
              </label>
              <Input
                {...register('runCommand')}
                placeholder={t.apps.fields.runCommandPlaceholder}
                className="font-mono text-[11px]"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">
                {t.apps.fields.techStack}
              </label>
              <Input
                {...register('techStack')}
                placeholder={t.apps.fields.techStackPlaceholder}
              />
            </div>
          </div>

          {/* Git Repo URL & Live URL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1">
                {t.apps.fields.repoUrl}
              </label>
              <Input
                {...register('repoUrl')}
                placeholder={t.apps.fields.repoUrlPlaceholder}
                className="font-mono text-[11px]"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">
                {t.apps.fields.liveUrl}
              </label>
              <Input
                {...register('liveUrl')}
                placeholder={t.apps.fields.liveUrlPlaceholder}
                className="font-mono text-[11px]"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block font-semibold mb-1">
              {t.apps.fields.notes}
            </label>
            <textarea
              {...register('notes')}
              rows={2}
              placeholder={t.apps.fields.notesPlaceholder}
              className="w-full rounded-md border border-input bg-background/50 p-2 text-xs outline-none focus:ring-1 focus:ring-ring"
            />
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="bg-secondary/70 hover:bg-secondary"
            >
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-foreground text-background hover:bg-foreground/90 font-semibold"
            >
              {isSubmitting ? (isRTL ? 'جاري الحفظ...' : 'Saving...') : t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
