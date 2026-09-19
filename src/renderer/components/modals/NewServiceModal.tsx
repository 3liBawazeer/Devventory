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
import { Check } from 'lucide-react';
import { ServiceItem } from '@shared/types/service.types';
import { useLanguage } from '../../lib/i18n/LanguageContext';

import { z } from 'zod';

interface NewServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultProjectId?: number | null;
  defaultAppId?: number;
  serviceToEdit?: ServiceItem | null;
}

export const NewServiceModal: React.FC<NewServiceModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultProjectId,
  defaultAppId,
  serviceToEdit,
}) => {
  const { isRTL, t } = useLanguage();
  const [projectsList, setProjectsList] = useState<any[]>([]);
  const [appsList, setAppsList] = useState<any[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof createServiceSchema>>({
    resolver: zodResolver(createServiceSchema),
    defaultValues: {
      projectId: defaultProjectId ?? null,
      appId: null,
      appIds: [],
      serviceName: '',
      provider: '',
      emailAccount: '',
      planName: '',
      cost: 0,
      currency: 'USD',
      billingCycle: 'monthly',
      renewalDate: '',
      dashboardUrl: '',
      localFolderPath: '',
      notes: '',
      status: 'active',
    },
  });

  const selectedProjectId = watch('projectId');

  useEffect(() => {
    if (selectedProjectId) {
      window.api.apps.getAll(selectedProjectId).then((res) => {
        if (res.success && res.data) {
          setAppsList(res.data);
        } else {
          setAppsList([]);
        }
      });
    } else {
      setAppsList([]);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    if (isOpen) {
      window.api.projects.getAll().then((res) => {
        if (res.success && res.data) {
          setProjectsList(res.data);
        }
      });

      if (serviceToEdit) {
        setValue('projectId', serviceToEdit.projectId);
        const initialAppIds = serviceToEdit.appIds || (serviceToEdit.appId ? [serviceToEdit.appId] : []);
        setValue('appIds', initialAppIds);
        setValue('appId', initialAppIds[0] || null);
        setValue('serviceName', serviceToEdit.serviceName);
        setValue('provider', serviceToEdit.provider || '');
        setValue('emailAccount', serviceToEdit.emailAccount || '');
        setValue('planName', serviceToEdit.planName || '');
        setValue('cost', serviceToEdit.cost);
        setValue('currency', serviceToEdit.currency || 'USD');
        setValue('billingCycle', serviceToEdit.billingCycle);
        setValue('renewalDate', serviceToEdit.renewalDate ? serviceToEdit.renewalDate.split('T')[0] : '');
        setValue('dashboardUrl', serviceToEdit.dashboardUrl || '');
        setValue('localFolderPath', serviceToEdit.localFolderPath || '');
        setValue('notes', serviceToEdit.notes || '');
        setValue('status', serviceToEdit.status);
      } else {
        reset({
          projectId: defaultProjectId ?? null,
          appId: defaultAppId ?? null,
          appIds: defaultAppId ? [defaultAppId] : [],
          serviceName: '',
          provider: '',
          emailAccount: '',
          planName: '',
          cost: 0,
          currency: 'USD',
          billingCycle: 'monthly',
          renewalDate: '',
          dashboardUrl: '',
          localFolderPath: '',
          notes: '',
          status: 'active',
        });
        if (defaultProjectId) {
          setValue('projectId', defaultProjectId);
        }
      }
    }
  }, [isOpen, defaultProjectId, serviceToEdit]);

  const onSubmit = async (values: any) => {
    try {
      if (serviceToEdit) {
        const res = await window.api.services.update({
          id: serviceToEdit.id,
          ...values,
        });
        if (res.success) {
          reset();
          onSuccess();
          onClose();
        } else {
          alert(res.error || (isRTL ? 'تعذر تحديث الخدمة' : 'Failed to update service'));
        }
      } else {
        const res = await window.api.services.create(values);
        if (res.success) {
          reset();
          onSuccess();
          onClose();
        } else {
          alert(res.error || (isRTL ? 'تعذر إضافة الخدمة' : 'Failed to add service'));
        }
      }
    } catch (err: any) {
      console.error(err);
      alert(isRTL ? 'حدث خطأ أثناء حفظ الخدمة' : 'Error saving service');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-foreground">
            {serviceToEdit ? t.services.editService : t.services.addServiceToProject}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">
              {isRTL ? 'المشروع (اختياري)' : 'Project (optional)'}
            </label>
            <Select
              key={`service-proj-select-${selectedProjectId}`}
              value={selectedProjectId ? String(selectedProjectId) : 'general'}
              onValueChange={(val) => { setValue('projectId', (val === 'general' ? null : Number(val))); setValue('appIds', []); setValue('appId', null); }}
            >
              <SelectTrigger>
                <SelectValue placeholder={isRTL ? 'اختر المشروع...' : 'Select project...'} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">{isRTL ? 'عام — بدون مشروع' : 'General — no project'}</SelectItem>
                {projectsList.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.projectId && <p className="text-destructive mt-1">{errors.projectId.message as string}</p>}
          </div>

          {/* Associated Apps (Multiple selection supported) */}
          {appsList.length > 0 && (
            <div className="space-y-1.5 p-3 rounded-lg bg-secondary/30 border border-border/50">
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-foreground text-xs">
                  {t.services.fields.linkedApp}
                </label>
                <span className="text-[10px] text-muted-foreground font-medium">
                  {(watch('appIds') || []).length === 0
                    ? (isRTL ? 'للمشروع — بدون تطبيق' : 'General project service')
                    : isRTL
                    ? `${(watch('appIds') || []).length} تطبيق مرتبط`
                    : `${(watch('appIds') || []).length} linked apps`}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {isRTL
                  ? 'يمكنك ربط الخدمة بأكثر من تطبيق في نفس الوقت (مثل قاعدة بيانات مشتركة بين الويب والباك إند).'
                  : 'You can link this service to multiple apps simultaneously (e.g. shared database).'}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {appsList.map((app) => {
                  const currentAppIds = watch('appIds') || [];
                  const isSelected = currentAppIds.includes(app.id);
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        let newIds: number[];
                        if (isSelected) {
                          newIds = currentAppIds.filter((id: number) => id !== app.id);
                        } else {
                          newIds = [...currentAppIds, app.id];
                        }
                        setValue('appIds', newIds);
                        setValue('appId', newIds.length > 0 ? newIds[0] : null);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-primary/10 border-primary/40 text-primary'
                          : 'bg-secondary/50 border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary'
                      }`}
                    >
                      <div
                        className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-[10px] transition-colors ${
                          isSelected
                            ? 'bg-primary border-primary text-primary-foreground'
                            : 'border-muted-foreground/40 bg-transparent'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </div>
                      <span>{app.name}</span>
                      <span className="text-[10px] opacity-60">({app.appType})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.serviceName}</label>
              <Input {...register('serviceName')} placeholder={t.services.fields.serviceNamePlaceholder} />
              {errors.serviceName && <p className="text-destructive mt-1">{errors.serviceName.message as string}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.provider}</label>
              <Input {...register('provider')} placeholder={t.services.fields.providerPlaceholder} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.emailAccount}</label>
              <Input {...register('emailAccount')} placeholder={t.services.fields.emailAccountPlaceholder} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.planName}</label>
              <Input {...register('planName')} placeholder={t.services.fields.planNamePlaceholder} />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.cost}</label>
              <Input type="number" step="0.01" {...register('cost', { valueAsNumber: true })} placeholder="20.00" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.currency}</label>
              <Input {...register('currency')} defaultValue="USD" />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.billingCycle}</label>
              <Select
                value={watch('billingCycle')}
                onValueChange={(val: any) => setValue('billingCycle', val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">{t.services.billing.monthly}</SelectItem>
                  <SelectItem value="yearly">{t.services.billing.yearly}</SelectItem>
                  <SelectItem value="one_time">{t.services.billing.one_time}</SelectItem>
                  <SelectItem value="free">{t.services.billing.free}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.renewalDate}</label>
              <Input type="date" {...register('renewalDate')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">{t.services.fields.status}</label>
              <Select
                value={watch('status')}
                onValueChange={(val: any) => setValue('status', val)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t.services.statusLabels.active}</SelectItem>
                  <SelectItem value="cancelled">{t.services.statusLabels.cancelled}</SelectItem>
                  <SelectItem value="expired">{t.services.statusLabels.expired}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">{t.services.fields.dashboardUrl}</label>
            <Input {...register('dashboardUrl')} placeholder={t.services.fields.dashboardUrlPlaceholder} />
          </div>

          <div>
            <label className="block font-semibold mb-1">{t.services.fields.notes}</label>
            <Input {...register('notes')} placeholder={t.services.fields.notesPlaceholder} />
          </div>

          <DialogFooter className="pt-4 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            >
              {serviceToEdit ? t.common.saveChanges : t.services.addServiceToProject}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
