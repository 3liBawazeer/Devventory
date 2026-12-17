"use client";

import { needsRenewal } from '@/shared/features/services/service-renewal';
import { useRenewalClock } from './useServiceRenewals';
import { ServiceRenewalBadge } from './components/ServiceRenewalBadge';
import { NewServiceModal } from './components/NewServiceModal';
import { systemGateway } from '@/core/system.gateway';
import { servicesRepository } from '@/features/services/data/services.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { ProjectFilter, ProjectFilterValue, matchesProjectFilter, projectIdForFilter } from '@/components/common/ProjectFilter';
import { issueStatusLabel, noteTypeLabel, billingCycleLabel, serviceStatusLabel } from '@/lib/entity-labels';
import { EntityScopeBadge } from '@/components/common/EntityScopeBadge';
import { useAppNames } from '@/hooks/useAppNames';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { PageHeader, SearchField, FilterTabs, LoadingState, NoResults, LoadError } from '@/components/common/PageLayout';
import React, { useEffect, useState } from 'react';
import { Server, Plus, Search, Trash2, ExternalLink, Edit } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ServiceItem } from '@/shared/features/services/service.types';
import { formatCurrency, formatDate } from '@/lib/formatters';
import { EmptyState } from '@/components/common/EmptyState';

interface ServicesViewProps {
  onOpenNewServiceModal: (projectId?: number | null) => void;
  onNavigateToProject: (projectId: number) => void;
}

export const ServicesView: React.FC<ServicesViewProps> = ({ onOpenNewServiceModal, onNavigateToProject }) => {
  const { isRTL, language, t } = useLanguage();
  const now = useRenewalClock();
  const [renewalsOnly, setRenewalsOnly] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [servicesList, setServicesList] = useState<ServiceItem[]>([]);
  const [projectsMap, setProjectsMap] = useState<Map<number, string>>(new Map());
  const appNames = useAppNames([...projectsMap.keys()]);
  const [projectFilter, setProjectFilter] = useState<ProjectFilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchServicesData = async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [servRes, projRes] = await Promise.all([servicesRepository.getAll(), projectsRepository.getAll()]);
      if (!servRes.success) throw new Error(servRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (!projRes.success) throw new Error(projRes.error || (isRTL ? 'تعذر جلب البيانات' : 'Unable to fetch data'));
      if (servRes.success) setServicesList(servRes.data || []);
      if (projRes.success && projRes.data) {
        const pMap = new Map<number, string>();
        projRes.data.forEach((p: any) => pMap.set(p.id, p.name));
        setProjectsMap(pMap);
      }
    } catch (err: any) {
      setLoadError(err.message || (isRTL ? 'تعذر الاتصال بقاعدة البيانات' : 'Unable to load data'));
      console.error('Failed to load services:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchServicesData();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('هل أنت متأكد من رغبتك في حذف هذه الخدمة؟')) return;
    try {
      await servicesRepository.delete(id);
      fetchServicesData();
    } catch (err: any) {
      console.error('Failed to delete service:', err);
    }
  };

  const dueCount = servicesList.filter((s) => matchesProjectFilter(s.projectId, projectFilter) && needsRenewal(s, now)).length;
  const filteredServices = servicesList.filter((s) => {
    const query = searchQuery.toLowerCase();
    const serviceName = (s.serviceName || '').toLowerCase();
    const provider = (s.provider || '').toLowerCase();
    const projectName = ((s.projectId === null ? (isRTL ? 'عام' : 'General') : projectsMap.get(s.projectId)) || '').toLowerCase();
    return (!renewalsOnly || needsRenewal(s, now)) && matchesProjectFilter(s.projectId, projectFilter) && (serviceName.includes(query) || provider.includes(query) || projectName.includes(query));
  });

  return (
    <div className="page-shell">
      <PageHeader title={isRTL ? 'الخدمات والاشتراكات' : 'Services and subscriptions'} description={isRTL ? 'جميع خدمات المشاريع والتطبيقات وتكاليفها ومواعيد تجديدها.' : 'Project and application services, costs and renewal dates.'} count={servicesList.length}>
        <Button size="sm" className="h-8 px-2.5 sm:h-9 sm:px-3.5 text-xs gap-1.5" onClick={() => onOpenNewServiceModal(projectIdForFilter(projectFilter))}><Plus className="h-3.5 w-3.5" />{isRTL ? 'إضافة خدمة' : 'Add service'}</Button>
      </PageHeader>
      <div className="page-toolbar">
        <ProjectFilter value={projectFilter} onChange={setProjectFilter} projects={projectsMap} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder={isRTL ? 'بحث...' : 'Search...'} />
        <Button
          variant={renewalsOnly ? 'default' : 'outline'}
          size="sm"
          aria-pressed={renewalsOnly}
          onClick={() => setRenewalsOnly((value) => !value)}
          className="h-9 gap-1.5 shrink-0"
        >
          {isRTL ? 'تجديد خلال ١٥ يومًا أو متأخر' : 'Due within 15 days or overdue'}
          <Badge variant="secondary">{dueCount}</Badge>
        </Button>
      </div>

      <Card>
        <CardContent className="p-0 overflow-x-auto">
          {isLoading ? (
            <LoadingState />
          ) : loadError ? <LoadError message={loadError} onRetry={fetchServicesData} /> : filteredServices.length === 0 && (projectFilter !== 'all' || searchQuery || renewalsOnly) ? (<NoResults onReset={() => { setSearchQuery(''); setProjectFilter('all'); setRenewalsOnly(false); }} />) : filteredServices.length === 0 ? (
            <EmptyState
              icon={Server}
              title={isRTL ? 'لا توجد خدمات مضافة' : 'No services yet'}
              description={isRTL ? 'أضف استضافتك، خدمات التحليلات، أو بوابات الدفع لمتابعة تكاليفها وتواريخ تجديدها' : 'Add services to track their costs and renewal dates.'}
              actionLabel={isRTL ? 'إضافة خدمة جديدة' : 'New service'}
              onAction={() => onOpenNewServiceModal(projectIdForFilter(projectFilter))}
            />
          ) : (
            <table className="data-table w-full text-start text-xs">
              <thead>
                <tr className="text-muted-foreground border-b border-border/40">
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">الخدمة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">المشروع</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">المزود</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">الحساب</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">التكلفة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">التجديد</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">لوحة التحكم</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] text-start">الحالة</th>
                  <th className="py-2.5 px-4 font-medium text-[11px] w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredServices.map((s) => {
                  const projectName = (s.projectId === null ? (isRTL ? 'عام' : 'General') : projectsMap.get(s.projectId)) || (isRTL ? 'مشروع غير معروف' : 'Unknown project');
                  return (
                    <tr key={s.id} className="hover:bg-secondary/60 transition-colors group">
                      <td className="py-2.5 px-4 font-semibold text-foreground">{s.serviceName}</td>
                      <td className="py-2.5 px-4">
                        <span onClick={() => s.projectId !== null && onNavigateToProject(s.projectId)} className={s.projectId === null ? 'text-muted-foreground' : 'text-primary hover:underline cursor-pointer font-medium'}>{projectName}</span><div className="mt-2"><EntityScopeBadge projectId={s.projectId} appId={s.appId} names={appNames} appIds={s.appIds} /></div>
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground">{s.provider || '—'}</td>
                      <td className="py-2.5 px-4 text-muted-foreground font-mono text-[10px]">{s.emailAccount || '—'}</td>
                      <td className="py-2.5 px-4 font-semibold text-foreground">
                        {formatCurrency(s.cost, s.currency)}<span className="text-muted-foreground font-normal">/{billingCycleLabel(s.billingCycle, isRTL)}</span>
                      </td>
                      <td className="py-2.5 px-4 text-muted-foreground font-mono text-[10px]">{formatDate(s.renewalDate, language)}<div className="mt-1"><ServiceRenewalBadge service={s} now={now} /></div></td>
                      <td className="py-2.5 px-4">
                        {s.dashboardUrl ? (
                          <button
                            onClick={() => systemGateway.openExternal(s.dashboardUrl!)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary hover:bg-primary/10 hover:text-primary text-[10px] border border-border/40 transition-colors font-medium cursor-pointer"
                            title={s.dashboardUrl}
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>لوحة التحكم</span>
                          </button>
                        ) : (
                          <span className="text-muted-foreground text-[10px]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-1.5 text-[10px]">
                          <span className={`h-2 w-2 rounded-full ${s.status === 'active' ? 'bg-emerald-500' : 'bg-muted-foreground'}`} />
                          {serviceStatusLabel(s.status, isRTL)}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <Button variant="ghost" size="icon" aria-label={isRTL ? 'تعديل الخدمة' : 'Edit service'} onClick={() => setEditingService(s)} className="h-6 w-6 text-muted-foreground hover:text-primary"><Edit className="h-3 w-3" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)}
                          className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
      <NewServiceModal isOpen={editingService !== null} serviceToEdit={editingService} onClose={() => setEditingService(null)} onSuccess={() => { setEditingService(null); void fetchServicesData(); }} />
    </div>
  );
};
